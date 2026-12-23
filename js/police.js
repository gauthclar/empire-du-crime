/* La police : la chaleur (ce qui se voit), les descentes (ce qui arrive) et le dossier (ce qui reste).
   Rien ne la fait disparaître. On choisit ce qu'on accepte de perdre. */
(function (racine) {
  'use strict';
  const racineFlic = typeof module !== 'undefined' && module.exports ? require('./commissaire.js') : racine.Commissaire;
  const R = {
    echelle: 70, // pression qui donne 63 de chaleur ; la courbe plie, et n'atteint jamais 100 toute seule
    monte: 3, descend: 8, // jours pour rejoindre la chaleur visée, à la hausse puis à la baisse
    seuil: 35, risque: 0.25, // aucune descente sous ce seuil ; chance par jour quand la chaleur approche 100
    repit: 8, preavis: 60, parAgent: 6, // jours tranquilles après une descente ; secondes pour réagir
    caisse: 0.3, niveaux: 0.1, fermeture: 5, piece: 14, reste: 30, // ce que prend une descente, et la chaleur qu'elle laisse
    traces: 7, // dossier en plus quand le milieu visé tournait en « Agressif », même si on déménage à temps
    sursis: 40, enquete: 0.003, oubli: 35, prescription: 0.12, // au-dessus de sursis le dossier grossit, sous oubli il maigrit (par jour)
    parContact: 0.015, maxContacts: 0.45, maxPlanques: 0.35, plancher: 1 / 3, // on ne devient jamais invisible
    etouffe: 20, attenteEtouffe: 5, piecesOtees: 12, attentePieces: 10, pieceRatee: 6, oubliFaveur: 20, oubliPieces: 60, // jours pour qu'un service soit oublié, et cesse de faire monter les prix
  };
  // Le dossier pèse bien avant le procès.
  const SEUILS = [
    { a: 30, nom: 'Filature', texte: 'On te suit : la chaleur redescend deux fois moins vite.' },
    { a: 55, nom: 'Comptes épluchés', texte: 'Tes commerces blanchissent 30 % de moins.' },
    { a: 80, nom: 'Mise en examen', texte: 'Descentes moitié plus fréquentes, et chaque pot-de-vin coûte le double.' },
  ];
  const RUSES = ['vider', 'nier', 'tomber', 'commissaire']; // les réponses à une descente
  // Ce que chaque contact apporte en plus de sa part de discrétion.
  const ROLES = {
    agent: 'Te dit quel milieu est surveillé. Chaque niveau donne 6 secondes de plus pour réagir à une descente.', greffier: 'Indispensable pour faire disparaître des pièces, et 3 % de risque en moins à chaque fois.',
    commissaire: 'On peut l\'appeler pour annuler une descente. Chaque niveau ajoute 4 % de chances.', journaliste: 'Tes faux pas font 4 % de bruit en moins.', juge: '4 % de chances en plus au procès.',
  };

  function creer({ D, M, V, JOUR, niv, niveauMilieu, ferme, mode, perk, atout, mods, effetProduit, effetMarche, payer, ref, noter, fidelite, gestion, arsenal, air, flic }) {
    const contact = (S, id) => S.contacts[id] || 0, atteint = (S, i) => S.dossier >= SEUILS[i].a;
    const agir = (S, x) => { S.chaleur = Math.max(0, Math.min(100, S.chaleur + x)); };
    // Un journal bien tenu parle moins fort de tes erreurs.
    const chauffe = (S, x) => (x > 0 ? x * (1 - 0.04 * contact(S, 'journaliste')) : x);
    const chauffer = (S, x) => agir(S, chauffe(S, x));

    // ---- Chaleur : plus un milieu est gros, plus il se voit (1 pour 75 niveaux, 2 pour 300).
    const taille = (S, m) => Math.sqrt(niveauMilieu(S, m) / 75);
    const exposition = (S, m) => (!niveauMilieu(S, m) || ferme(S, m) ? 0 : M[m].expo * taille(S, m) * effetProduit(S, m, 'expo') * mode(S, m).expo);
    const brute = (S) => D.MILIEUX.reduce((s, m) => s + exposition(S, m.id), 0);
    const discretion = (S) => Math.min(R.maxContacts, R.parContact * Object.values(S.contacts).reduce((s, n) => s + n, 0));
    const couverture = (S) => Math.max(R.plancher, (1 - discretion(S)) * (1 - Math.min(R.maxPlanques, gestion().total(S, 'planque'))) * (1 - 0.02 * Math.min(12, perk(S, 'faux'))) * (1 - 0.06 * atout(S, 'silence')) * mods(S).expo);
    const pression = (S) => brute(S) * couverture(S) * V[S.ville].expo * air(S).expo;
    const cible = (S) => 100 * (1 - Math.exp(-pression(S) / R.echelle));
    // Ce qui se voit, milieu par milieu ; et celui que le commissaire surveille, si quelqu'un te l'a dit.
    const exposes = (S) => D.MILIEUX.map((m) => [m.id, exposition(S, m.id)]).filter(([, x]) => x > 0), surveille = (S) => (flic.sait(S, exposes(S)) ? S.flic.vise : '');
    // La part d'un milieu dans la chaleur visée.
    const part = (S, m) => { const b = brute(S); return b ? cible(S) * exposition(S, m) / b : 0; };
    // Chance qu'une descente se prépare, par jour.
    const risque = (S) => (S.chaleur >= 100 ? 1 : Math.min(1, R.risque * Math.max(0, (S.chaleur - R.seuil) / (100 - R.seuil)) ** 2 * (atteint(S, 2) ? 1.5 : 1) * air(S).risque));

    // ---- Descente : annoncée, puis subie ou parée
    function annoncer(S, rng) {
      const m = flic.viser(S, exposes(S), rng); if (!m) return;
      S.descente = { m, fin: S.t + R.preavis + R.parAgent * contact(S, 'agent'), agressif: S.modes[m] === 2 }; // le style est noté à l'annonce : se faire discret ensuite n'efface rien
      noter(S, flic.dire(S, `Trois camionnettes attendent, moteur éteint. {Flic} vise ce milieu : ${M[m].nom.toLowerCase()}.`), 'mauvais');
    }
    const traces = (S, m) => ((S.descente ? S.descente.agressif : S.modes[m] === 2) ? R.traces : 0);
    const plusGrosse = (S, m) => [0, 1, 2].map((k) => m + k).sort((a, b) => niv(S, b) - niv(S, a))[0];
    // Ce que coûte une descente qui trouve tout. Les mêmes chiffres servent à prévenir et à punir.
    function pleine(S, m) {
      const id = plusGrosse(S, m), n = niv(S, id), k = Math.min(n - 1, Math.max(1, Math.round(n * R.niveaux)));
      return { sale: -S.sale * R.caisse * (atout(S, 'avocats') ? 0.5 : 1), niveaux: k > 0 ? [id, k] : null, ferme: R.fermeture, dossier: R.piece + traces(S, m) + effetMarche(S, 'trace') + arsenal().pire(S), chaleur: Math.min(0, R.reste - S.chaleur), armes: true };
    }
    function subir(S, e, m) {
      if (e.sale) S.sale = Math.max(0, S.sale + e.sale);
      if (e.niveaux) S.affaires[e.niveaux[0]] -= e.niveaux[1];
      if (e.ferme) S.fermes[m] = S.t + e.ferme * JOUR;
      if (e.hommes) S.troupes = Math.max(0, S.troupes + e.hommes);
      if (e.loyaute) Object.keys(S.hommes).forEach((h) => fidelite(S, h, e.loyaute));
      if (e.armes) arsenal().saisie(S);
      if (e.chaleur) agir(S, e.chaleur);
      if (e.dossier) instruire(S, e.dossier);
    }
    // ruse : ce que tu avais tenté. Sans réponse, le commissaire n'apprend rien.
    function rafle(S, ruse = '') {
      const m = S.descente ? S.descente.m : D.MILIEUX.map((x) => x.id).sort((a, b) => exposition(S, b) - exposition(S, a))[0], e = pleine(S, m);
      S.descente = null; S.calme = S.t + R.repit * JOUR; S.rafles++; flic.libere(S); flic.retenir(S, ruse, 'subie'); subir(S, e, m);
      noter(S, `Descente de police. ${M[m].nom} : portes sous scellés, billets et matériel dans des cartons.`, 'mauvais');
      return { perte: -e.sale, milieu: m };
    }
    // Les réponses possibles. cout : en argent propre ; refus : pourquoi ce n'est pas possible.
    const service = (S) => 1.5 ** S.faveurs * (atteint(S, 2) ? 2 : 1) * air(S).pots;
    const coutCommissaire = (S) => 5 * ref(S) * service(S);
    // Refaire ce qu'on a fait la dernière fois coûte plus, ou marche moins : u compte les fois de suite.
    const F = racineFlic.REGLES, chance = (p, u) => Math.max(0.05, p - F.chance * u), pc = (x) => Math.round(100 * x), HOMMES = ['trois', 'quatre', 'cinq', 'six'];
    const chanceNier = (S) => chance(0.35 + 0.03 * contact(S, 'agent'), flic.usure(S, 'nier')), chanceCommissaire = (S) => chance(0.6 + 0.04 * contact(S, 'commissaire'), flic.usure(S, 'commissaire'));
    function parades(S) {
      if (!S.descente) return []; const { m } = S.descente, gens = Object.keys(S.hommes).length > 0, bande = Math.max(S.rang, S.rangMax) >= 1, tout = pleine(S, m);
      const part = 0.1 + F.caisse * flic.usure(S, 'vider'), tombent = 3 + F.homme * flic.usure(S, 'tomber'), prevu = (id, t) => (flic.usure(S, id) ? { attendu: flic.dire(S, `{Ilflic} s'y attend : ${t}.`) } : {}), moins = (id, p) => prevu(id, `${pc(p)} % de chances, au lieu de ${pc(p + F.chance * flic.usure(S, id))}`);
      const l = [
        { id: 'vider', nom: 'Tout déménager cette nuit', ...prevu('vider', `${pc(part)} % de la caisse, au lieu de 10`), ok: { sale: -S.sale * part, ferme: 4, dossier: 5 + traces(S, m), chaleur: -20, r: 'Ils ont trouvé un canapé, une plante verte et une facture payée. Ils ont noté la facture.' } },
        { id: 'nier', nom: 'Faire comme si de rien n\'était', p: chanceNier(S), ...moins('nier', chanceNier(S)), ok: { chaleur: -15, r: 'Ils se sont trompés d\'étage. Le voisin du dessus, lui, est très surpris.' }, ko: { ...tout, r: 'Ils savaient exactement où chercher.' } },
      ];
      if (bande) l.push({ id: 'tomber', nom: `Laisser ${HOMMES[tombent - 3]} hommes tomber`, ...prevu('tomber', `${HOMMES[tombent - 3]} hommes, au lieu de trois`), refus: S.troupes < tombent ? `il te faut ${HOMMES[tombent - 3]} hommes en réserve` : '', ok: { hommes: -tombent, ...(gens ? { loyaute: -8 } : {}), dossier: 7 + traces(S, m), chaleur: -20, r: 'Ils ont tout avoué, surtout ce qu\'ils n\'avaient pas fait.' } });
      if (contact(S, 'commissaire')) l.push({ id: 'commissaire', nom: 'Appeler son adjoint', cout: coutCommissaire(S), p: chanceCommissaire(S), ...moins('commissaire', chanceCommissaire(S)), ok: { chaleur: -15, r: 'Un pneu crevé, une adresse mal recopiée. Ça arrive aux meilleurs.' }, ko: { ...tout, r: flic.dire(S, 'L\'adjoint était en vacances. {Flic}, non.') } });
      return l;
    }
    function parer(S, id, rng) {
      const c = parades(S).find((x) => x.id === id); if (!c || c.refus || S.justice) return null;
      if (c.cout) { if (!payer(S, 'propre', c.cout)) return null; S.faveurs++; }
      const { m } = S.descente, reussi = c.p === undefined || rng() < c.p;
      if (!reussi) { rafle(S, id); return { reussi, texte: c.ko.r }; }
      S.descente = null; S.calme = S.t + R.repit * JOUR; S.parees++; flic.libere(S); flic.retenir(S, id, 'paree'); subir(S, c.ok, m); noter(S, c.ok.r, 'bon'); return { reussi, texte: c.ok.r };
    }

    // ---- Dossier
    function instruire(S, x) {
      const avant = S.dossier; S.dossier = Math.max(0, Math.min(100, S.dossier + (x > 0 ? x * mods(S).preuve : x)));
      SEUILS.forEach((s) => { if (avant < s.a && S.dossier >= s.a) noter(S, `${s.nom}. ${s.texte}`, 'mauvais'); });
      if (S.dossier >= 100 && !S.justice) { S.justice = 'proces'; S.descente = null; noter(S, 'Arrêté à l\'aube. Le procès s\'ouvre.', 'mauvais'); }
    }
    // Ce que le dossier gagne ou perd par jour, à cette chaleur.
    const pente = (S) => (S.chaleur > R.sursis ? R.enquete * (S.chaleur - R.sursis) * mods(S).preuve : S.chaleur < R.oubli ? -R.prescription : 0);

    // ---- Services : plus on en demande, plus ils coûtent ; le souvenir s'efface avec le temps.
    const coutEtouffer = (S) => 2.5 * ref(S) * service(S), attenteEtouffer = (S) => Math.max(0, S.pretEtouffer - S.t);
    function etouffer(S) {
      if (S.justice || S.chaleur < 1 || attenteEtouffer(S) || !payer(S, 'propre', coutEtouffer(S))) return false;
      S.faveurs++; S.pretEtouffer = S.t + R.attenteEtouffe * JOUR; agir(S, -R.etouffe); return true;
    }
    const coutNettoyer = (S) => 4 * ref(S) * 1.5 ** S.nettoyages * (atteint(S, 2) ? 2 : 1) * air(S).pots, attenteNettoyer = (S) => Math.max(0, S.pretNettoyer - S.t);
    const risqueNettoyer = (S) => Math.max(0.05, 0.3 - 0.03 * contact(S, 'greffier'));
    function nettoyer(S, rng) {
      if (S.justice || S.dossier < 1 || !contact(S, 'greffier') || attenteNettoyer(S) || !payer(S, 'propre', coutNettoyer(S))) return null;
      const rate = rng() < risqueNettoyer(S); S.nettoyages++; S.pretNettoyer = S.t + R.attentePieces * JOUR; instruire(S, rate ? R.pieceRatee : -R.piecesOtees);
      return rate ? { reussi: false, texte: 'On a surpris le greffier avec la mauvaise chemise. Elle est de retour, et plus épaisse.' } : { reussi: true, texte: 'Un dégât des eaux, très localisé. Quelques pages n\'y ont pas survécu.' };
    }

    const inertie = (S, c) => (c > S.chaleur ? R.monte : R.descend * (atteint(S, 0) ? 2 : 1)); // jours pour rejoindre la chaleur visée
    // ---- Le temps qui passe. Rend la descente si personne n'a réagi à temps.
    function passer(S, dt, rng) {
      const c = cible(S), j = dt / JOUR, jours = inertie(S, c);
      S.chaleur += (c - S.chaleur) * (1 - Math.exp(-j / jours));
      S.faveurs = Math.max(0, S.faveurs - j / R.oubliFaveur); S.nettoyages = Math.max(0, S.nettoyages - j / R.oubliPieces);
      if (S.chaleur < 45) S.faits.calme += j;
      const p = pente(S); if (p < 0) S.dossier = Math.max(0, S.dossier + p * j); else if (p) instruire(S, p * j / mods(S).preuve);
      if (S.justice) return null; flic.passer(S); if (!S.descente) flic.viser(S, exposes(S), rng);
      if (S.descente) return S.t >= S.descente.fin ? rafle(S) : null;
      const r = risque(S); if (r && (S.t >= S.calme || r >= 1) && rng() < 1 - (1 - Math.min(0.9999, r)) ** j) annoncer(S, rng);
      return null;
    }
    // En ton absence, personne ne débarque ; mais seul un empire discret se fait oublier.
    function absence(S, jours) {
      const c = cible(S); S.chaleur = c + (S.chaleur - c) * Math.exp(-jours / inertie(S, c)); if (S.chaleur < R.oubli) S.dossier = Math.max(0, S.dossier - R.prescription * jours);
      S.faveurs = Math.max(0, S.faveurs - jours / R.oubliFaveur); S.nettoyages = Math.max(0, S.nettoyages - jours / R.oubliPieces);
    }
    const neuf = () => ({ ...flic.neuf(), descente: null, calme: 0, faveurs: 0, nettoyages: 0, pretEtouffer: 0, pretNettoyer: 0, parees: 0 });
    function valider(S, o) { const d = o.descente; S.descente = d && M[d.m] && niveauMilieu(S, d.m) && Number.isFinite(d.fin) ? { m: d.m, fin: d.fin, agressif: d.agressif === true } : null; flic.valider(S, o, RUSES); }
    return { flic, surveille, exposes, chauffe, chauffer, taille, exposition, brute, discretion, couverture, pression, cible, part, risque, pente, atteint, annoncer, pleine, rafle, parades, parer, coutCommissaire, instruire, coutEtouffer, attenteEtouffer, etouffer, coutNettoyer, attenteNettoyer, risqueNettoyer, nettoyer, service, passer, absence, neuf, valider };
  }
  const X = { REGLES: R, SEUILS, ROLES, RUSES, creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Police = X;
})(typeof window !== 'undefined' ? window : globalThis);
