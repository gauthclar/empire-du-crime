/* Règles du jeu, sans affichage : tourne à l'identique dans le navigateur et sous Node. */
(function (racine) {
  'use strict';
  const D = typeof module !== 'undefined' && module.exports ? require('./donnees.js') : racine.Donnees;

  const X = typeof module !== 'undefined' && module.exports ? require('./decisions.js') : racine.Decisions;
  const N = typeof module !== 'undefined' && module.exports ? require('./personnes.js') : racine.Personnes;
  const G = typeof module !== 'undefined' && module.exports ? require('./territoire.js') : racine.Territoire;
  const R = typeof module !== 'undefined' && module.exports ? require('./arsenal.js') : racine.Arsenal;
  const E = typeof module !== 'undefined' && module.exports ? require('./gestion.js') : racine.Gestion;
  const ECO = typeof module !== 'undefined' && module.exports ? require('./economie.js') : racine.Economie;
  const W = typeof module !== 'undefined' && module.exports ? require('./vie.js') : racine.Vie;
  const B = typeof module !== 'undefined' && module.exports ? require('./police.js') : racine.Police;
  const L = typeof module !== 'undefined' && module.exports ? require('./chantiers.js') : racine.Chantiers;
  const J = typeof module !== 'undefined' && module.exports ? require('./calendrier.js') : racine.Calendrier;
  const SUITES = typeof module !== 'undefined' && module.exports ? require('./suites.js') : racine.Suites;

  // ---- Équilibrage -------------------------------------------------------
  const EQ = {
    croissance: 1.08, croissanceFacade: 1.05,
    paliers: [10, 25, 50, 100], bonusPalier: 0.25, niveauMax: 100, // chaque palier et chaque amélioration ajoutent 25 %
    ouvertures: [0, 10, 25], // niveau que l'affaire précédente du milieu doit atteindre pour ouvrir la suivante
    commission: 0.35,
    clients: 12, arrivee: 5, // clients qui patientent dans la rue, et secondes entre deux arrivées
    absenceHeures: 8, absencePart: 0.05,
    heritageSeuil: 1e7, heritageExp: 0.3, heritageBonus: 0.01, rangHeritage: 5, pecule: 10000, // pecule : le trafic au parloir, en francs
    retour: 1.5, // revenus multipliés jusqu'à l'ancien grade, après la prison
  };
  const MODES = [
    { nom: 'Discret', rev: 0.6, expo: 0.35 },
    { nom: 'Normal', rev: 1, expo: 1 },
    { nom: 'Agressif', rev: 1.6, expo: 2.2 },
  ];

  const AFFAIRES = [];
  D.MILIEUX.forEach((m, i) => { for (let k = 0; k < 3; k++) {
    const x = i * 3 + k;
    AFFAIRES.push({ id: m.id + k, x, milieu: m.id, rang: i,
      cout: ECO.AFFAIRES[x][0], rev: ECO.AFFAIRES[x][1] / ECO.JOUR });
  } });
  const parId = (liste) => Object.fromEntries(liste.map((e) => [e.id, e]));
  const A = parId(AFFAIRES), M = parId(D.MILIEUX), H = parId(D.HOMMES), C = parId(D.COUPS);
  const FACADES = D.FACADES.map((f) => ({ ...f, rang: AFFAIRES[f.x].rang, cout: ECO.FACADES[f.id][0], cap: ECO.FACADES[f.id][1] / ECO.JOUR }));
  const CONTACTS = D.CONTACTS.map((c) => ({ ...c, cout: ECO.CONTACTS[c.id] }));
  const F = parId(FACADES), K = parId(CONTACTS), T = parId(D.ATOUTS), V = parId(D.VILLES), I = parId(D.PLACEMENTS), P = parId(D.PRODUITS), Q = parId(D.QUARTIERS);
  const CONTACT_MAX = 10, AMELIO_MAX = ECO.AMELIO.length, LOYAUTE = 40; // loyauté d'un lieutenant à son arrivée
  // Bonus permanents ramenés à une échelle réaliste, une fois pour toutes : l'interface lit les mêmes valeurs.
  if (!X.adouci) { X.adouci = true;
    Object.values(X.PALIERS).flat().flatMap((d) => d.choix).flatMap((c) => [c.ok, c.ko]).filter(Boolean).forEach((e) => {
      ['tout', 'cap', 'coup', 'deal'].forEach((k) => { if (e[k]) e[k] = ECO.adoucir(e[k]); });
      if (e.m) Object.keys(e.m).forEach((m) => { e.m[m] = ECO.adoucir(e.m[m]); });
    }); }

  // ---- État --------------------------------------------------------------
  function nouveau() {
    return { v: 1, eco: 3, t: 0, sale: 0, propre: 0, chaleur: 0, gagne: 0, gagneTotal: 0, rang: 0, rangMax: 0, jourRang: 0, clients: EQ.clients,
      affaires: {}, amelio: {}, modes: {}, facades: {}, part: 0.4, contacts: {}, hommes: {}, coups: [],
      effets: [], fermes: {}, evenement: null, vus: [], prochainEvt: 240, prochainJackpot: 60, chantiers: [], projets: {},
      ville: 'marseille', generation: 1, choix: {}, bonusPeine: null, dossier: 0, justice: null, peines: 0, ancienRang: 0, conquises: [], heritage: 0, heritageTotal: 0, atouts: {},
      succes: {}, journal: [], clics: 0, rafles: 0, coupsReussis: 0, departs: 0, placements: [], cartons: 0, aides: {}, aideCoupee: 0, ventes: {}, produits: {}, locaux: {}, negos: {}, fournisseurs: {},
      zones: G.zonesDepart(), clans: G.clansDepart(), troupes: 2, attaque: null, prochainRaid: 600, pretAttaque: 0, arsenal: {},
      amenages: {}, chefs: {}, recrue: 0, offres: [], contrat: null, prochainesOffres: 0, contratsFaits: 0,
      fichier: 0, rappel: 0, // quand la partie a été téléchargée, et quand le Carnet a été ouvert
      entendus: {}, // combien de fois chacun a déjà appelé
      seances: [], // un vrai jour par ligne : date, secondes jouées, grade atteint
      une: '', matin: {}, vies: [], debut: { an: 0, n: 0, p: 0 }, // la page du journal à montrer, le titre du matin, l'album de famille, et ce qui était déjà compté au début de cette vie
      ...vie.neuf(), ...police.neuf(), ...temps.neuf() };
  }
  // qui : de qui il s'agit ; j : le jour. Une phrase déjà au journal n'y entre pas deux fois : elle remonte en tête, et on compte.
  function noter(S, texte, ton, qui = '') {
    const i = S.journal.findIndex((x) => x.texte === texte && (x.qui || '') === qui), n = i < 0 ? 1 : (S.journal.splice(i, 1)[0].n || 1) + 1;
    S.journal.unshift({ texte, qui, ton: ton || '', t: S.t, j: Math.floor(S.jours), n });
    S.journal.length = Math.min(S.journal.length, 30);
  }
  // « au grade de caïd », « au grade d'éminence grise »
  const auGrade = (r) => { const n = D.RANGS[r].nom.toLowerCase(); return 'au grade ' + (/^[aeiouyéèê]/.test(n) ? 'd\'' : 'de ') + n; };
  const niv = (S, id) => S.affaires[id] || 0;
  const atout = (S, id) => S.atouts[id] || 0;
  const niveauMilieu = (S, m) => niv(S, m + 0) + niv(S, m + 1) + niv(S, m + 2);
  const perk = (S, m) => Math.floor(niveauMilieu(S, m) / 25);
  const mode = (S, m) => MODES[S.modes[m] ?? 1];
  const ferme = (S, m) => (S.fermes[m] || 0) > S.t;
  const nbPaliers = (n) => EQ.paliers.filter((p) => n >= p).length;
  const prochainPalier = (n) => EQ.paliers.find((p) => p > n) || null;
  const nomAffaire = (S, a) => V[S.ville].affaires[a.x];

  // ---- Décisions de palier -----------------------------------------------
  const memo = new WeakMap();
  // Fusionne les effets durables des décisions prises et des grands projets terminés.
  function mods(S) {
    const cle = Object.keys(S.choix).length + (S.bonusPeine || '') + Object.keys(S.projets).join();
    const vu = memo.get(S);
    if (vu && vu.cle === cle && vu.src === S.choix) return vu.r;
    const r = { m: {}, tout: 1, expo: 1, cap: 1, coup: 1, deal: 1, preuve: 1, com: 0 };
    const appliquer = (e) => {
      for (const k of ['tout', 'expo', 'cap', 'coup', 'deal', 'preuve']) if (e[k]) r[k] *= e[k];
      if (e.com) r.com += e.com;
      if (e.m) for (const m of Object.keys(e.m)) r.m[m] = (r.m[m] || 1) * e.m[m];
    };
    for (const [k, c] of Object.entries(S.choix)) {
      const [rang, i] = k.split('-').map(Number), o = X.PALIERS[rang][i].choix[c.i];
      appliquer(c.ok ? o.ok : o.ko);
    }
    Object.keys(S.projets).forEach((id) => appliquer(L.projet(id).effet));
    if (S.bonusPeine === 'droit') r.preuve *= 0.6;
    memo.set(S, { cle, src: S.choix, r }); return r;
  }
  // Les décisions d'un grade arrivent l'une après l'autre : la première tout de suite, les autres au fil des jours.
  const delaiDecision = (S, r, i) => (r < S.rang || S.rang < S.rangMax ? 0 : Math.max(0, S.jourRang + i * (10 + 8 * r) - S.jours));
  function decisionsRestantes(S) {
    const l = [];
    for (let r = 1; r <= S.rang; r++) X.PALIERS[r].forEach((d, i) => { if (!S.choix[r + '-' + i]) l.push({ cle: r + '-' + i, rang: r, dans: delaiDecision(S, r, i), ...d }); });
    return l;
  }
  const decisionsEnAttente = (S) => decisionsRestantes(S).filter((d) => d.dans <= 0);
  function decider(S, cle, i, rng) {
    const d = decisionsEnAttente(S).find((x) => x.cle === cle), o = d && d.choix[i];
    if (!o || S.justice || decouvert(S, o)) return null; // une décision peut attendre : il y a toujours une réponse gratuite
    const ok = o.p === undefined || rng() < o.p, e = ok ? o.ok : o.ko;
    S.choix[cle] = { i, ok };
    immediat(S, e);
    if (e.loyaute) Object.keys(S.hommes).forEach((h) => fidelite(S, h, e.loyaute));
    noter(S, e.r, ok ? 'bon' : 'mauvais', o.nom);
    return { reussi: ok, texte: e.r };
  }
  function fidelite(S, h, x) { S.hommes[h].loyaute = Math.max(0, Math.min(100, S.hommes[h].loyaute + x)); }
  // Ce que vaut un effet en ce moment : sert à l'annoncer avant le choix, puis à l'appliquer.
  function bilan(S, e) {
    const r = revenuBase(S) + 1;
    return { sale: (e.sale || 0) * r, propre: (e.propre || 0) * r * 0.4, chaleur: police.chauffe(S, e.chaleur || 0), dossier: (e.dossier || 0) * (e.dossier > 0 ? mods(S).preuve : 1) };
  }
  // Ce qu'il manque en poche pour une réponse, mise perdue comprise ; null si on a la somme.
  function decouvert(S, c) {
    const l = [c.ok, c.ko].filter(Boolean).map((e) => bilan(S, e));
    return ['sale', 'propre'].map((bourse) => ({ bourse, cout: -Math.min(0, ...l.map((v) => v[bourse])) })).find((x) => S[x.bourse] < x.cout) || null;
  }
  // Au téléphone, il faut bien répondre : quand tout est trop cher, la réponse la moins chère reste ouverte, et on donne ce qu'on a.
  function manqueAppel(S, i) {
    const l = defEvt(S.evenement.id).choix.map((c) => decouvert(S, c)), m = l[i];
    return m && { ...m, ouverte: l.every(Boolean) && m.cout === Math.min(...l.map((x) => x.cout)) };
  }
  // Au téléphone, une erreur laisse toujours une trace au dossier.
  const echec = (c) => ({ ...c.ko, dossier: (c.ko.dossier || 0) + Math.max(6, (c.ko.chaleur || 0) * 0.6) });
  function immediat(S, e) {
    const v = bilan(S, e);
    if (v.sale > 0) gagner(S, v.sale); else if (v.sale) S.sale = Math.max(0, S.sale + v.sale);
    if (v.propre) S.propre = Math.max(0, S.propre + v.propre);
    if (e.chaleur) chauffer(S, e.chaleur);
    if (e.dossier) instruire(S, e.dossier);
    if (e.clan) Z.toucher(S, ...e.clan);
  }

  // ---- Procès, prison ----------------------------------------------------
  // La chaleur et le dossier vivent dans police.js ; ces deux raccourcis servent à toutes les autres règles.
  function chauffer(S, x) { police.chauffer(S, x); }
  function instruire(S, x) { police.instruire(S, x); }
  const moinsFidele = (S) => Object.keys(S.hommes).sort((a, b) => S.hommes[a].loyaute - S.hommes[b].loyaute)[0];
  function chanceProces(S, id) {
    if (id === 'avocat') return Math.min(0.85, 0.4 + 0.04 * (S.contacts.juge || 0) + 0.02 * (S.contacts.greffier || 0) + 0.15 * atout(S, 'avocats'));
    if (id === 'livrer') return moinsFidele(S) ? 0.75 : 0;
    return 0;
  }
  function plaider(S, id, rng) {
    if (S.justice !== 'proces' || !X.PROCES.some((p) => p.id === id)) return null;
    if (id === 'livrer' && !moinsFidele(S)) return null;
    const libre = rng() < chanceProces(S, id);
    if (id === 'avocat') S.propre /= 2;
    if (id === 'livrer') {
      delete S.hommes[moinsFidele(S)]; S.departs++;
      Object.keys(S.hommes).forEach((h) => fidelite(S, h, libre ? -25 : -100));
    }
    if (libre) { S.justice = null; S.dossier = 40; S.chaleur = Math.min(S.chaleur, 30); S.calme = S.t + 10 * ECO.JOUR; noter(S, 'Relaxé. Les photographes ont eu ton meilleur profil.', 'bon'); return { libre }; }
    S.justice = 'cellule'; S.une = 'chute'; S.peine = id === 'coupable' ? 0.75 : 0.5;
    noter(S, 'Condamné. La porte fait exactement le bruit que tu imaginais.', 'mauvais');
    return { libre };
  }
  // Le temps vraiment joué, un vrai jour par ligne : de quoi régler le jeu sur quelqu'un plutôt que sur un robot. Rien ne quitte la sauvegarde.
  function pointer(S, jour, dt) {
    let x = S.seances[S.seances.length - 1]; if (!x || x.j !== jour) { x = { j: jour, s: 0, r: 0 }; S.seances = [...S.seances, x].slice(-120); }
    x.s += dt; x.r = Math.max(x.r, S.rang);
  }
  // Une vie, pour le journal et l'album de famille : ses dates, son grade, et les descentes de cette vie-là. fin : 'prison', 'main', ou rien si elle continue.
  const annee = (S) => temps.date(S).getUTCFullYear();
  const vecu = (S, fin) => ({ ville: S.ville, de: S.debut.an || V[S.ville].annee, a: annee(S), rang: S.rang, descentes: Math.max(0, S.parees + S.rafles - S.debut.n), parees: Math.max(0, S.parees - S.debut.p), fin });
  const naitre = (S) => { S.debut = { an: annee(S), n: S.parees + S.rafles, p: S.parees }; };
  // Ce qui t'attend dehors : une part des contacts, et les lieutenants vraiment fidèles.
  function restes(S) {
    const part = S.peine || 0.5;
    const contacts = Object.fromEntries(Object.entries(S.contacts).filter(([, n]) => n > 0).map(([id, n]) => [id, Math.max(1, Math.floor(n * part))]));
    const fideles = Object.keys(S.hommes).filter((h) => S.hommes[h].loyaute >= 50);
    return { contacts, fideles, heritage: Math.floor(pointsHeritage(S) / 2) };
  }
  function purger(S, id, rng) {
    if (S.justice !== 'cellule' || !X.CELLULE.some((c) => c.id === id)) return null;
    const R = restes(S), N = nouveau(), evade = id === 'evasion' && rng() < X.CELLULE.find((c) => c.id === 'evasion').p;
    GARDES.concat(['ville', 'generation', 'heritage', 'heritageTotal']).forEach((k) => { N[k] = S[k]; });
    N.peines = S.peines + 1; N.ancienRang = Math.max(S.rang, S.ancienRang);
    N.jours = N.jourRang = S.jours + (evade ? 90 : 730); N.prochainAir = N.jours + 6; // deux ans à l'ombre, sauf tunnel
    N.vies = [...S.vies, vecu(S, 'prison')].slice(-12); naitre(N); if (evade) N.une = 'evasion';
    N.heritage += R.heritage; N.heritageTotal += R.heritage;
    N.contacts = id === 'evasion' && !evade ? {} : R.contacts;
    R.fideles.forEach((h) => { N.hommes[h] = { loyaute: S.hommes[h].loyaute }; });
    Z.donner(N, Math.min(6, 1 + R.fideles.length)); // chaque fidèle t'a gardé une zone
    if (id === 'allies' || id === 'droit') N.bonusPeine = id;
    appliquerCarnet(N);
    if (evade) { N.rang = Math.max(N.rang, Math.floor(S.rang / 2)); amorcer(N); }
    if (id === 'trafic') { N.rang = Math.max(N.rang, S.rang > 0 ? 1 : 0); N.sale = Math.max(N.sale, EQ.pecule * prix(N)); }
    noter(N, evade ? 'Le tunnel débouche derrière la boulangerie. Tu es libre, et tu as faim.'
      : id === 'evasion' ? 'Le tunnel débouchait dans le bureau du directeur. Tes contacts ne répondent plus.'
        : 'Libre. Il ne te reste presque rien, sauf quelques numéros que tu connais par cœur.', evade || id !== 'evasion' ? 'bon' : 'mauvais');
    return N;
  }
  // La ville se souvient de toi : tout va plus vite tant que tu n'as pas retrouvé ton ancien grade.
  const retour = (S) => (S.rang < S.ancienRang ? EQ.retour * (S.bonusPeine === 'allies' ? 1.4 : 1) : 1);

  // ---- Personnes ---------------------------------------------------------
  // Tirage stable : la même personne tant qu'on ne change ni de ville, ni de génération, ni de peine.
  function tirage(S, cle, n) {
    let h = 2166136261; for (const c of [S.ville, S.generation, S.peines, cle].join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h = (h ^ (h >>> 16)) >>> 0;
    return Math.floor(h / 4294967296 * n);
  }
  const auHasard = (l, rng) => l[Math.min(l.length - 1, Math.floor(rng() * l.length))];

  const REL = 50, MARGE_MAX = 5;
  // Douze surnoms pour six marchandises : un pour le premier fournisseur, un pour son remplaçant. Un surnom déjà pris passe au suivant.
  function surnom(S, id, no) {
    const pris = []; for (const p of D.PRODUITS) { let k = tirage(S, 'f' + p.id, 12); while (pris.includes(k)) k = (k + 1) % 12; pris.push(k); }
    const i = D.PRODUITS.findIndex((p) => p.id === id); return no % 2 ? N.SURNOMS.filter((_, k) => !pris.includes(k))[i] : N.SURNOMS[pris[i]];
  }
  const fournisseur = (S, id) => {
    const f = S.fournisseurs[id] || { rel: REL, marge: 0, no: 0, pret: 0 };
    return { ...f, nom: surnom(S, id, f.no), type: N.FOURNISSEURS[(tirage(S, 't' + id, 3) + f.no) % 3] };
  };
  // Sous 15 de confiance, il ne livre plus rien.
  const coupe = (S, id) => fournisseur(S, id).rel < 15;
  const effetFournisseur = (S, id) => { const f = S.fournisseurs[id]; return !f ? 1 : f.rel < 15 ? 0 : (0.7 + 0.6 * f.rel / 100) * (1 + 0.1 * f.marge); };
  function coutFournisseur(S, id, geste) {
    if (geste === 'cadeau') return ref(S);
    if (geste === 'changer') return Math.max(2 * ref(S), coutProduit(S, id) / 2);
    return 0;
  }
  function gererFournisseur(S, id, geste, rng) {
    if (!connait(S, id) || S.justice) return null;
    const v = fournisseur(S, id), bourse = geste === 'changer' ? 'propre' : 'sale';
    if ((geste === 'negocier' || geste === 'menacer') && (v.pret > S.t || v.marge >= MARGE_MAX || v.rel < 15)) return null;
    if (geste === 'cadeau' && v.rel >= 100) return null;
    if (!['cadeau', 'negocier', 'menacer', 'changer'].includes(geste) || !payer(S, bourse, coutFournisseur(S, id, geste))) return null;
    const f = S.fournisseurs[id] = { rel: v.rel, marge: v.marge, no: v.no, pret: v.pret }, bouge = (x) => { f.rel = Math.max(0, Math.min(100, f.rel + x)); };
    if (geste === 'cadeau') { bouge(Math.round(12 * v.type.cadeau)); S.faits.cadeaux++; return { reussi: true, texte: `${v.nom} apprécie le geste. Confiance à ${Math.round(f.rel)}.` }; }
    if (geste === 'changer') { Object.assign(f, { rel: 40, marge: 0, no: v.no + 1, pret: 0 }); return { reussi: true, texte: `${fournisseur(S, id).nom} prend le relais. Tout est à construire.` }; }
    if (geste === 'negocier') {
      f.pret = S.t + 600;
      if (rng() < v.rel / 100) { f.marge++; bouge(-5); return { reussi: true, texte: N.accorder(`${v.nom} lâche dix pour cent. {Il} a fait semblant d'hésiter.`, v.nom) }; }
      bouge(-15); return { reussi: false, texte: `${v.nom} n'a pas ri. La confiance en prend un coup.` };
    }
    f.pret = S.t + 900;
    if (rng() < v.type.risque) { bouge(-40); instruire(S, 8); chauffer(S, 10); return { reussi: false, texte: `${v.nom} avait des amis derrière la porte. Et l'un d'eux parle à la police.` }; }
    f.marge = Math.min(MARGE_MAX, f.marge + 2); bouge(-20); return { reussi: true, texte: N.accorder(`${v.nom} baisse ses prix, et les yeux. {Il} s'en souviendra.`, v.nom) };
  }

  // Un commerce = plusieurs locaux, chacun avec un patron à convaincre. Chaque local permet de grandir jusqu'au palier suivant.
  const LIMITES = [0, 10, 25, 50, 100, Infinity];
  const limiteFacade = (S, id) => LIMITES[Math.min(5, S.locaux[id] || 0)];
  const patronAttend = (S, id) => F[id].rang <= S.rang && (S.facades[id] || 0) >= limiteFacade(S, id);
  const premier = (S, id) => id === 'laverie' && !S.locaux[id]; // le tout premier patron est fatigué : il cède plus vite, et pour moins cher
  function patron(S, id) {
    const n = S.locaux[id] || 0, cle = 'p' + id + n, max = premier(S, id) ? 35 : Math.min(100, 60 + 10 * n);
    return { nom: (tirage(S, cle + 'g', 2) ? 'Mme ' : 'M. ') + N.NOMS[tirage(S, cle + 'n', N.NOMS.length)], temper: N.TEMPERAMENTS[tirage(S, cle, N.TEMPERAMENTS.length)],
      ...(S.negos[id] || { r: max, pret: 0, dernier: '' }), max };
  }
  const coutNego = (S, id, moyen) => { const m = N.MOYENS.find((x) => x.id === moyen); return m.prix * (m.bourse === 'propre' ? 0.4 : 1) * (premier(S, id) ? 0.4 : 1) * coutLot(F[id].cout * prix(S), EQ.croissanceFacade, S.facades[id] || 0, 1); };
  // Plus le commerce est important, plus son patron prend son temps pour réfléchir.
  const reflexion = (id) => 60 * (1 + F[id].rang / 2);
  // Répéter le même moyen deux fois de suite le rend moitié moins efficace.
  const effetNego = (S, id, moyen) => { const p = patron(S, id); return Math.round(p.temper.effet[moyen] * (p.dernier === moyen ? 0.5 : 1)); };
  function negocier(S, id, moyen, rng) {
    const m = N.MOYENS.find((x) => x.id === moyen);
    if (!m || S.justice || !patronAttend(S, id)) return null;
    const p = patron(S, id), dit = (cle) => `${p.nom} : ${N.accorder(auHasard(N.REPONSES[cle], rng), p.nom)}`;
    if (p.pret > S.t || !payer(S, m.bourse, coutNego(S, id, moyen))) return null;
    const nego = S.negos[id] = { r: p.r, pret: S.t + reflexion(id), dernier: moyen }; S.faits.patrons++;
    if (moyen === 'menacer' && rng() < p.temper.risque) {
      nego.r = Math.min(100, p.r + 15); nego.pret = S.t + 3 * reflexion(id); chauffer(S, 10); instruire(S, 8);
      return { reussi: false, texte: dit('rate') };
    }
    if (moyen === 'corrompre') instruire(S, 2);
    nego.r = p.r - Math.round(p.temper.effet[moyen] * (p.dernier === moyen ? 0.5 : 1));
    if (nego.r > 0) return { reussi: true, texte: dit(moyen) };
    delete S.negos[id]; S.locaux[id] = (S.locaux[id] || 0) + 1; S.facades[id] = (S.facades[id] || 0) + 1;
    return { reussi: true, vendu: true, texte: dit('vendu') };
  }

  // ---- Marchandise -------------------------------------------------------
  const nomProduit = (S, id) => P[id].noms[D.VILLES.findIndex((v) => v.id === S.ville)];
  const nomQuartier = (S, q) => Q[q].noms[D.VILLES.findIndex((v) => v.id === S.ville)];
  // On ne vend que là où l'on tient au moins une zone de ce genre.
  const quartiers = (S) => { const t = Z.types(S); return D.QUARTIERS.filter((q) => t.has(q.id)); };
  const vendu = (S, q) => S.ventes[q] || 'herbe';
  const clients = (q, id) => Q[q].clients[D.PRODUITS.indexOf(P[id])];
  // Ce que rapporte un produit dans un quartier : son prix, multiplié par ceux qui en veulent.
  const gainQuartier = (q, id) => P[id].gain * clients(q, id);
  // Le même, une fois compté l'état de tes relations avec le fournisseur.
  const gainVente = (S, q, id) => gainQuartier(q, id) * effetFournisseur(S, id);
  const moyenne = (S, f) => { const l = quartiers(S); return l.reduce((s, q) => s + f(q.id, vendu(S, q.id)), 0) / l.length; };
  // Chaque quartier de plus élargit la clientèle de 25 %, et la visibilité de 10 %.
  function effetMarche(S, cle) {
    const n = quartiers(S).length - 1;
    if (cle === 'gain') return moyenne(S, (q, id) => gainVente(S, q, id)) * (1 + 0.25 * n);
    if (cle === 'expo') return moyenne(S, (q, id) => P[id].expo) * (1 + 0.1 * n);
    return moyenne(S, (q, id) => P[id].trace);
  }
  const vendDur = (S) => quartiers(S).some((q) => P[vendu(S, q.id)].dure);
  // Plein effet dans la rue, atténué dans la contrebande, nul ailleurs.
  const effetProduit = (S, m, cle) => m === 'rue' ? effetMarche(S, cle) : m === 'contrebande' ? Math.sqrt(effetMarche(S, cle)) : 1;
  const connait = (S, id) => id === 'herbe' || !!S.produits[id];
  const coutProduit = (S, id) => prix(S) * ECO.PRODUITS[id];
  function debloquerProduit(S, id) {
    if (connait(S, id) || P[id].rang > S.rang || !payer(S, 'propre', coutProduit(S, id))) return false;
    S.produits[id] = 1;
    // On le met en vente là où il fait gagner le plus, et nulle part ailleurs.
    const gain = (q) => gainQuartier(q.id, id) - gainQuartier(q.id, vendu(S, q.id));
    const q = quartiers(S).sort((a, b) => gain(b) - gain(a))[0];
    if (gain(q) > 0) S.ventes[q.id] = id;
    return true;
  }
  function vendre(S, q, id) {
    if (!Q[q] || !quartiers(S).includes(Q[q]) || !P[id] || !connait(S, id)) return false;
    S.ventes[q] = id; return true;
  }

  // ---- Revenus -----------------------------------------------------------
  function multGlobal(S) {
    return (1 + EQ.heritageBonus * S.heritageTotal) * (1 + 0.1 * atout(S, 'nom')) *
      (1 + 0.01 * Object.keys(S.succes).length) * (1 + 0.03 * perk(S, 'cyber')) * 1.15 ** S.conquises.length * mods(S).tout * retour(S) * Z.multiplicateur(S) * (1 + gestion.total(S, 'vente'));
  }
  const prix = (S) => V[S.ville].prix;
  // Recettes d'une journée normale à ce grade : l'étalon des cadeaux, pots-de-vin et frais courants.
  const ref = (S) => prix(S) * ECO.TRAIN[S.rang];
  function multHomme(S, m) {
    const h = D.HOMMES.find((x) => x.milieu === m);
    return S.hommes[h.id] ? 1 + S.hommes[h.id].loyaute / 200 : 1;
  }
  // g : le multiplicateur commun, passé par qui fait la somme pour ne le calculer qu'une fois.
  function revenuAffaire(S, a, g = multGlobal(S)) {
    const n = niv(S, a.id);
    if (!n) return 0;
    return n * a.rev * (1 + EQ.bonusPalier * nbPaliers(n)) * (1 + EQ.bonusPalier * (S.amelio[a.id] || 0)) * mode(S, a.milieu).rev *
      multHomme(S, a.milieu) * (V[S.ville].bonus[a.milieu] || 1) * (mods(S).m[a.milieu] || 1) * (temps.air(S).m[a.milieu] || 1) * effetProduit(S, a.milieu, 'gain') * (a.milieu === 'contrebande' ? arsenal.contrebande(S) : 1) * g;
  }
  // Un milieu entier, par seconde : ce qu'on perd quand il ferme.
  const revenuMilieu = (S, m) => { const g = multGlobal(S); return AFFAIRES.reduce((s, a) => s + (a.milieu === m ? revenuAffaire(S, a, g) : 0), 0) * multEffets(S); };
  const multEffets = (S) => S.effets.reduce((p, e) => (e.fin > S.t ? p * e.val : p), 1);
  function revenuBase(S) { const g = multGlobal(S); return AFFAIRES.reduce((s, a) => s + revenuAffaire(S, a, g), 0); }
  function revenu(S) {
    const g = multGlobal(S); return AFFAIRES.reduce((s, a) => s + (ferme(S, a.milieu) ? 0 : revenuAffaire(S, a, g)), 0) * multEffets(S);
  }
  // Un client servi : quelques billets, plus une demi-seconde de recettes.
  function gainDeal(S) {
    return (10 * multGlobal(S) + 0.5 * revenu(S)) * Math.sqrt(gainVente(S, quartiers(S)[0].id, vendu(S, quartiers(S)[0].id))) * mods(S).deal * (1 + 0.05 * perk(S, 'rue')) * (1 + 0.5 * atout(S, 'poigne')) * vie.style(S);
  }
  function gagner(S, x) { S.sale += x; S.gagne += x; S.gagneTotal += x; }
  // Les clients arrivent à leur rythme : quand la file est vide, il faut attendre le suivant.
  const arrivee = (S) => temps.air(S).clients / EQ.arrivee; // clients par seconde
  const attenteClient = (S) => (S.clients >= 1 ? 0 : (1 - S.clients) / arrivee(S));
  function dealer(S) { if (S.justice || S.clients < 1) return 0; const g = gainDeal(S); S.clients--; gagner(S, g); S.clics++; return g; }

  const nomFacade = (S, f) => f.noms ? f.noms[D.VILLES.findIndex((v) => v.id === S.ville)] : f.nom;

  // ---- Blanchiment -------------------------------------------------------
  function capacite(S) {
    return FACADES.reduce((s, f) => { const n = S.facades[f.id] || 0; return s + n * f.cap * (1 + EQ.bonusPalier * nbPaliers(n)) * gestion.lieu(S, f.id); }, 0) * (1 + gestion.total(S, 'caisse')) *
      (1 + 0.1 * perk(S, 'nuit')) * mods(S).cap * temps.air(S).cap * (police.atteint(S, 1) ? 0.7 : 1) * multGlobal(S);
  }
  const commission = (S) => Math.max(0.05, EQ.commission + mods(S).com / 100 - 0.01 * Math.min(15, perk(S, 'cols')) - 0.03 * atout(S, 'comptable'));
  const debitBlanchi = (S, rev) => Math.min(capacite(S), rev * S.part);

  // Ce qu'un achat changerait, sans rien modifier.
  const essayer = (S, liste, id, k, mesure) => { const T = { ...S, [liste]: { ...S[liste], [id]: (S[liste][id] || 0) + k } }; return mesure(T) - mesure(S); };
  const gainAffaire = (S, id, k) => essayer(S, 'affaires', id, k, revenuBase);
  const gainFacade = (S, id, k) => essayer(S, 'facades', id, k, capacite);
  const gainAmelio = (S, id) => essayer(S, 'amelio', id, 1, revenuBase);
  // Secondes avant de pouvoir payer, au rythme actuel (Infinity si rien ne rentre).
  function attentePour(S, bourse, cout) {
    const rev = revenu(S), lav = debitBlanchi(S, rev), d = bourse === 'propre' ? lav * (1 - commission(S)) : rev - lav;
    return S[bourse] >= cout ? 0 : d > 0 ? (cout - S[bourse]) / d : Infinity;
  }

  // ---- Achats ------------------------------------------------------------
  function coutLot(base, r, n, q) { return base * r ** n * (r ** q - 1) / (r - 1); }
  function maxLot(base, r, n, argent) { return Math.max(0, Math.floor(Math.log(1 + argent * (r - 1) / (base * r ** n)) / Math.log(r) + 1e-9)); }
  // q : nombre, ou 'max', ou 'palier'
  function lot(argent, base, r, n, q) {
    let k = q;
    if (q === 'max') k = Math.max(1, maxLot(base, r, n, argent));
    if (q === 'palier') k = (prochainPalier(n) || n + 1) - n;
    let cout = coutLot(base, r, n, k);
    if (q === 'max' && k > 1 && cout > argent) { k--; cout = coutLot(base, r, n, k); }
    return { k, cout };
  }
  function lotAffaire(S, id, q) {
    const n = niv(S, id), base = A[id].cout * prix(S), l = lot(S.sale, base, EQ.croissance, n, q), reste = EQ.niveauMax - n;
    return l.k <= reste || reste <= 0 ? l : { k: reste, cout: coutLot(base, EQ.croissance, n, reste) };
  }
  function lotFacade(S, id, q) {
    const n = S.facades[id] || 0, base = F[id].cout * prix(S), l = lot(S.sale, base, EQ.croissanceFacade, n, q), reste = limiteFacade(S, id) - n;
    return l.k <= reste || reste <= 0 ? l : { k: reste, cout: coutLot(base, EQ.croissanceFacade, n, reste) };
  }
  function payer(S, bourse, cout) {
    if (!(S[bourse] >= cout)) return false;
    S[bourse] -= cout; return true;
  }
  // Dans un milieu, chaque affaire attend que la précédente ait fait ses preuves : { id, niveau } si elle est encore fermée.
  function verrou(S, id) {
    const k = A[id].x % 3, avant = k && AFFAIRES[A[id].x - 1].id;
    return k && !niv(S, id) && niv(S, avant) < EQ.ouvertures[k] ? { id: avant, niveau: EQ.ouvertures[k] } : null;
  }
  function acheterAffaire(S, id, q) {
    if (A[id].rang > S.rang || niv(S, id) >= EQ.niveauMax || verrou(S, id)) return false;
    const l = lotAffaire(S, id, q);
    if (!payer(S, 'sale', l.cout)) return false;
    S.affaires[id] = niv(S, id) + l.k; S.faits.niveaux += l.k; return true;
  }
  function acheterFacade(S, id, q) {
    if (F[id].rang > S.rang || (S.facades[id] || 0) >= limiteFacade(S, id)) return false;
    const l = lotFacade(S, id, q);
    if (!payer(S, 'sale', l.cout)) return false;
    S.facades[id] = (S.facades[id] || 0) + l.k; return true;
  }
  const coutAmelio = (S, id) => A[id].cout * prix(S) * ECO.AMELIO[Math.min(S.amelio[id] || 0, AMELIO_MAX - 1)];
  const coutContact = (S, id) => K[id].cout * prix(S) * 1.6 ** (S.contacts[id] || 0) * temps.air(S).pots * (police.atteint(S, 2) ? 2 : 1);
  // Un contact ne se livre pas d'un coup : deux niveaux de plus par grade.
  const plafondContact = (S, id) => Math.max(0, Math.min(CONTACT_MAX, 2 * (S.rang - K[id].rang + 1)));
  function corrompre(S, id) {
    if ((S.contacts[id] || 0) >= plafondContact(S, id) || !payer(S, 'propre', coutContact(S, id))) return false;
    S.contacts[id] = (S.contacts[id] || 0) + 1; return true;
  }
  const rangHomme = (id) => Math.max(1, D.MILIEUX.findIndex((m) => m.id === H[id].milieu));
  const coutHomme = (S, id) => prix(S) * ECO.HOMMES[id];
  function recruter(S, id) {
    if (S.hommes[id] || rangHomme(id) > S.rang || !payer(S, 'propre', coutHomme(S, id))) return false;
    S.hommes[id] = { loyaute: LOYAUTE }; noter(S, `${H[id].nom} rejoint tes rangs.`, 'bon'); return true;
  }
  const coutPrime = (S) => 1.5 * ref(S);
  function prime(S, id) {
    if (!S.hommes[id] || S.hommes[id].loyaute >= 100 || !payer(S, 'propre', coutPrime(S))) return false;
    S.hommes[id].loyaute = Math.min(100, S.hommes[id].loyaute + 10); S.faits.primes++; return true;
  }
  const coutRang = (S) => S.rang >= 8 ? Infinity : prix(S) * ECO.RANGS[S.rang + 1];
  // ---- Progression : chaque grade ouvre peu de choses, et demande d'avoir pris en main celles du grade précédent.
  const OUVERTURES = [
    { id: 'decisions', rang: 1, nom: 'les décisions' }, { id: 'carte', rang: 1, nom: 'la carte de la ville' },
    { id: 'equipe', rang: 2, nom: 'les coups et les lieutenants' }, { id: 'placements', rang: 2, nom: 'les placements (rap, boxe...)' },
    { id: 'clans', rang: 3, nom: 'la guerre et la diplomatie avec les clans' }, { id: 'arsenal', rang: 3, nom: 'l\'arsenal' },
    { id: 'zones', rang: 4, nom: 'l\'aménagement des zones et leurs responsables' }, { id: 'contrats', rang: 4, nom: 'les contrats' },
    { id: 'fournisseurs', rang: 5, nom: 'la gestion des fournisseurs' }, { id: 'dynastie', rang: 5, nom: 'la dynastie' },
    { id: 'projets', rang: 6, nom: 'les grands projets' },
  ];
  // rangMax : ce qu'on a appris reste acquis après la prison ou chez l'héritier.
  // Avant la version 16, les fournisseurs se géraient dès le grade 4 : qui avait commencé continue.
  const ouvert = (S, id) => { const r = Math.max(S.rang, S.rangMax); return r >= OUVERTURES.find((o) => o.id === id).rang || (id === 'fournisseurs' && r === 4 && Object.keys(S.fournisseurs).length > 0); };
  // Les trois affaires d'un milieu au même niveau : combien y sont déjà, et laquelle montrer.
  const trois = (texte, m, n) => ({ texte, onglet: 'affaires', etat: (S) => [[0, 1, 2].filter((k) => niv(S, m + k) >= n).length, 3], cible: (S) => m + Math.max(0, [0, 1, 2].findIndex((k) => niv(S, m + k) < n)) });
  const PROPRE = { texte: 'Un dossier sous 50', onglet: 'police', cible: 'dossier', etat: (S) => [S.dossier < 50 ? 1 : 0, 1] }; // personne ne nomme quelqu'un que la police attend en bas
  // cible : l'endroit de l'onglet que « Voir ce qu'il reste » fait clignoter.
  const EPREUVES = [
    [{ texte: 'Première affaire au niveau 25', onglet: 'affaires', cible: 'rue0', etat: (S) => [niv(S, 'rue0'), 25] }, { texte: 'Un commerce pour blanchir', onglet: 'facades', cible: 'laverie', etat: (S) => [Object.keys(S.facades).length, 1] }, { texte: 'Un chantier terminé', onglet: 'affaires', cible: 'rue0', etat: (S) => [S.faits.chantiers, 1] }],
    [trois('Les trois affaires de la rue au niveau 25', 'rue', 25), { texte: 'Une deuxième marchandise', onglet: 'produits', cible: 'produits', etat: (S) => [Object.keys(S.produits).length, 1] }],
    [{ texte: 'Un lieutenant recruté', onglet: 'equipe', cible: 'hommes', etat: (S) => [Object.keys(S.hommes).length, 1] }, { texte: 'Trois coups réussis', onglet: 'equipe', cible: 'coups', etat: (S) => [S.coupsReussis, 3] }, { texte: 'Trois sortes de commerces', onglet: 'facades', cible: 'commerces', etat: (S) => [Object.keys(S.facades).length, 3] }, PROPRE],
    [{ texte: 'Dix armes', onglet: 'arsenal', cible: 'arsenal', etat: (S) => [arsenal.armes(S), 10] }, trois('Les trois affaires de la contrebande au niveau 25', 'contrebande', 25), PROPRE],
    [{ texte: 'Deux zones aménagées', onglet: 'carte', cible: 'zone', etat: (S) => [Object.keys(S.amenages).filter((i) => S.zones[i].o === 'moi').length, 2] }, { texte: 'Un lieutenant responsable d\'une zone', onglet: 'carte', cible: 'zone', etat: (S) => [Object.keys(S.hommes).filter((h) => gestion.poste(S, h) >= 0).length, 1] }, { texte: 'Un lieutenant à 70 de loyauté', onglet: 'equipe', cible: 'hommes', etat: (S) => [Math.round(Math.max(0, ...Object.values(S.hommes).map((h) => h.loyaute))), 70] }, PROPRE],
    [{ texte: 'Trois contrats remplis', onglet: 'equipe', cible: 'contrats', etat: (S) => [S.contratsFaits, 3] }, trois('Les trois affaires du jeu au niveau 25', 'jeu', 25), PROPRE],
    [{ texte: 'Un grand projet terminé', onglet: 'projets', cible: 'projets', etat: (S) => [Object.keys(S.projets).length, 1] }, trois('Les trois affaires du faux au niveau 25', 'faux', 25), PROPRE],
    [{ texte: 'Trois grands projets terminés', onglet: 'projets', cible: 'projets', etat: (S) => [Object.keys(S.projets).length, 3] }, trois('Les trois affaires du réseau au niveau 25', 'cyber', 25), PROPRE],
  ];
  // Tout ce qu'il faut avant de pouvoir payer le grade suivant.
  function epreuves(S) {
    const l = S.rang < S.rangMax ? [] : (EPREUVES[S.rang] || []).map((e) => ({ texte: e.texte, onglet: e.onglet, cible: typeof e.cible === 'function' ? e.cible(S) : e.cible, a: e.etat(S)[0], sur: e.etat(S)[1] }));
    const n = zonesRequises(S), d = S.rang >= 1 && S.rang < 9 ? X.PALIERS[S.rang].length : 0;
    if (S.rang >= 1) l.unshift({ texte: 'Décisions de ton grade', onglet: 'decisions', cible: 'decisions', a: Math.max(0, d - decisionsRestantes(S).length), sur: d }, { texte: `${n} zones contrôlées`, onglet: 'carte', cible: 'carte', a: Z.controlees(S), sur: n });
    return l.map((e) => ({ ...e, ok: e.a >= e.sur }));
  }
  // Ce qu'il reste de plus utile à faire : une décision qui n'est pas encore arrivée ne se montre qu'en dernier.
  function resteAFaire(S) { const l = epreuves(S).filter((e) => !e.ok); return l.find((e) => e.onglet !== 'decisions' || decisionsEnAttente(S).length) || l[0] || null; }
  function monter(S) {
    if (S.rang >= 8 || S.justice || epreuves(S).some((e) => !e.ok) || !payer(S, 'propre', coutRang(S))) return false;
    S.rang++; S.rangMax = Math.max(S.rangMax, S.rang); S.jourRang = S.jours;
    noter(S, `Te voilà ${D.RANGS[S.rang].nom.toLowerCase()}.`, 'bon');
    if (S.rang === 8 && !S.conquises.includes(S.ville)) {
      S.conquises.push(S.ville); S.une = S.conquises.length === D.VILLES.length ? 'cinq' : 'sacre'; noter(S, `${V[S.ville].nom} est à toi. Revenus +15 % pour toute la lignée.`, 'bon');
    }
    return true;
  }

  // ---- Police, chantiers, calendrier -------------------------------------
  const police = B.creer({ D, M, V, JOUR: ECO.JOUR, niv, niveauMilieu, ferme, mode, perk, atout, mods, effetProduit, effetMarche, payer, ref, noter, fidelite, gestion: () => gestion, arsenal: () => arsenal, air: (S) => temps.air(S) });
  const chantiers = L.creer({ niv, nbPaliers, payer, ref, noter, ouvert, nomAffaire, A, cout: coutAmelio, gestion: () => gestion, AMELIO_MAX });
  const temps = J.creer({ V, D, noter, ref, gagnerPropre: (S, x) => { S.propre += x; }, instruire, patronAttend, zonePrenable: (S) => S.zones.some((z, i) => !Z.empeche(S, i)), FACADES });

  // ---- Territoire --------------------------------------------------------
  const arsenal = R.creer({ payer, prix, effectif: (S) => Z.effectif(S), indiceVille: (S) => D.VILLES.findIndex((v) => v.id === S.ville) });
  const Z = G.creer({ payer, prix, ref, ECO, chauffer, instruire, noter, arsenal, gestion: () => gestion, ouvert });
  const gestion = E.creer({ revenuBase, payer, ref, noter, instruire, fidelite, gagner, territoire: Z, G, ouvert, chantiers });
  const zonesRequises = (S) => G.BESOIN[S.rang + 1] || 0;
  const deVille = (S, txt) => txt.replaceAll('{dore}', V[S.ville].dore).replaceAll('{dame}', V[S.ville].dame); // les mots qui changent d'une ville à l'autre
  const vie = W.creer({ revenuBase, gainDeal, gagner, chauffer, instruire, noter, prix, fidelite, niv, deVille });

  // ---- Coups -------------------------------------------------------------
  const maxCoups = (S) => 1 + atout(S, 'reseau');
  const rangCoup = (id) => D.MILIEUX.findIndex((m) => m.id === C[id].milieu);
  function chanceCoup(S, id) {
    const h = D.HOMMES.find((x) => x.milieu === C[id].milieu);
    return Math.min(0.97, C[id].chance + (S.hommes[h.id] ? S.hommes[h.id].loyaute / 500 : 0) + arsenal.coups(S));
  }
  const gainCoup = (S, id) => C[id].gain * revenuBase(S) * (1 + 0.1 * perk(S, 'casse')) * mods(S).coup + 200;
  function lancerCoup(S, id) {
    if (S.justice || rangCoup(id) > S.rang || S.coups.length >= maxCoups(S) || S.coups.some((c) => c.id === id)) return false;
    S.coups.push({ id, fin: S.t + C[id].duree }); return true;
  }
  function finirCoups(S, rng) {
    const finis = S.coups.filter((c) => c.fin <= S.t);
    if (!finis.length) return;
    S.coups = S.coups.filter((c) => c.fin > S.t);
    finis.forEach(({ id }) => {
      if (rng() < chanceCoup(S, id)) {
        gagner(S, gainCoup(S, id)); S.coupsReussis++; chauffer(S, C[id].chaleur / 2);
        noter(S, `${C[id].nom} : réussi. Le butin est à la planque.`, 'bon');
      } else { chauffer(S, C[id].chaleur); instruire(S, C[id].chaleur / 2); noter(S, `${C[id].nom} : raté. Tout le monde est rentré, les mains vides.`, 'mauvais'); }
    });
  }

  // ---- Placements --------------------------------------------------------
  const nomPlacement = (S, id) => I[id].noms[D.VILLES.findIndex((v) => v.id === S.ville)];
  // Un artiste ou un club n'avale pas toute une caisse : la mise est plafonnée, en jours de recettes normales.
  const plafondMise = (S, id) => I[id].jours * ref(S);
  const mise = (S, id, part) => Math.min(S.sale * part, plafondMise(S, id));
  function placer(S, id, part) {
    if (S.justice || I[id].rang > S.rang || !(part > 0 && part <= 1) || S.placements.some((p) => p.id === id)) return false;
    const x = mise(S, id, part);
    if (x < 1) return false;
    S.sale -= x; S.placements.push({ id, mise: x, fin: S.t + I[id].duree }); return true;
  }
  function finirPlacements(S, rng) {
    const finis = S.placements.filter((p) => p.fin <= S.t);
    if (!finis.length) return;
    S.placements = S.placements.filter((p) => p.fin > S.t);
    finis.forEach(({ id, mise }) => {
      const d = I[id], x = rng(), i = x < d.carton[0] ? 0 : x < d.carton[0] + d.correct[0] ? 1 : 2;
      S.propre += mise * [d.carton[1], d.correct[1], d.bide][i];
      if (i === 0) S.cartons++;
      if (i === 2) instruire(S, d.trace);
      noter(S, nomPlacement(S, id) + ' : ' + d.textes[i], ['bon', '', 'mauvais'][i]);
    });
  }

  // ---- Évènements --------------------------------------------------------
  // Une fois sur deux, l'histoire continue : mêmes réponses, mêmes effets, autres mots (suites.js).
  const EVT = parId([...D.EVENEMENTS, D.TRAHISON]), BIS = Object.fromEntries(Object.values(EVT).filter((e) => SUITES[e.id]).map((e) => { const [texte, ...l] = SUITES[e.id];
    return [e.id, { ...e, texte, choix: e.choix.map((c, i) => ({ ...c, ok: { ...c.ok, r: l[i][0] }, ...(c.ko ? { ko: { ...c.ko, r: l[i][1] } } : {}) })) }]; }));
  const defEvt = (id, bis) => (bis && BIS[id]) || EVT[id];
  function appeler(S, id, homme) { const n = S.entendus[id] || 0; S.entendus[id] = n + 1; S.evenement = { id, homme, bis: n % 2 === 1 }; }
  const RECUL = 12; // appels entre une histoire et sa suite, au moins
  function tirerEvenement(S, rng) {
    const ids = Object.keys(S.hommes);
    const traitre = ids.find((h) => S.hommes[h].loyaute < 25);
    if (traitre) { appeler(S, D.TRAHISON.id, traitre); return; }
    // D'abord ceux qui ont encore du neuf à dire : leur histoire, puis sa suite, mais pas deux fois de près. Ensuite, chacun son tour.
    const tous = D.EVENEMENTS.filter((e) => e.rang <= S.rang && (!e.homme || ids.length) && (!e.dure || vendDur(S)) && (!e.dossier || S.dossier >= e.dossier) && !(e.sauf || []).includes(S.ville));
    const depuis = S.vus.slice(-RECUL); let poss = tous.filter((e) => (S.entendus[e.id] || 0) < 2 && !depuis.includes(e.id));
    if (!poss.length) poss = tous.filter((e) => !S.vus.includes(e.id));
    if (!poss.length) { S.vus = S.vus.slice(-3); poss = tous.filter((e) => !S.vus.includes(e.id)); }
    const e = poss[Math.min(poss.length - 1, Math.floor(rng() * poss.length))];
    appeler(S, e.id, e.homme ? ids[Math.floor(rng() * ids.length)] : null);
    S.vus.push(e.id);
  }
  function texteEvt(S, txt) {
    txt = deVille(S, txt);
    const h = S.evenement && S.evenement.homme; return h ? txt.replaceAll('{h}', H[h].nom) : txt; }
  function choisir(S, i, rng) {
    if (!S.evenement || S.justice) return null;
    const c = defEvt(S.evenement.id, S.evenement.bis).choix[i], m = c && manqueAppel(S, i);
    if (!c || m && !m.ouverte) return null;
    const reussi = c.p === undefined || rng() < c.p, e = reussi ? c.ok : echec(c);
    immediat(S, e);
    if (e.mult) S.effets.push({ val: e.mult[0], fin: S.t + e.mult[1] });
    const h = S.evenement.homme;
    if (h && S.hommes[h]) {
      if (e.loyaute) fidelite(S, h, e.loyaute);
      if (e.depart) { delete S.hommes[h]; S.departs++; }
    }
    const texte = texteEvt(S, e.r);
    noter(S, texte, reussi ? 'bon' : 'mauvais', texteEvt(S, defEvt(S.evenement.id).qui));
    S.evenement = null; S.faits.appels++; S.prochainEvt = S.t + 300 + rng() * 240;
    return { reussi, texte };
  }

  // ---- Temps -------------------------------------------------------------
  function tick(S, dt, rng) {
    if (S.justice) return { descente: null, nouveaux: [] }; // le temps s'arrête au tribunal et en cellule
    S.t += dt; S.jours += dt / ECO.JOUR;
    const rev = revenu(S), lav = debitBlanchi(S, rev);
    gagner(S, rev * dt);
    S.sale -= lav * dt; S.propre += lav * dt * (1 - commission(S));
    S.clients = Math.min(Math.max(EQ.clients, S.clients), S.clients + dt * arrivee(S));
    temps.souffler(S, rng);
    const descente = police.passer(S, dt, rng);
    Object.values(S.hommes).forEach((h) => { if (h.loyaute > 20) h.loyaute = Math.max(20, h.loyaute - dt / 600); });
    // La confiance d'un fournisseur s'use jusqu'à 35 : l'oubli coûte, mais ne coupe jamais les livraisons.
    if (ouvert(S, 'fournisseurs')) D.PRODUITS.filter((p) => connait(S, p.id)).forEach((p) => {
      const f = S.fournisseurs[p.id] || (S.fournisseurs[p.id] = { rel: REL, marge: 0, no: 0, pret: 0 });
      if (f.rel > 35) f.rel = Math.max(35, f.rel - dt / 480 * fournisseur(S, p.id).type.usure);
    });
    S.effets = S.effets.filter((e) => e.fin > S.t);
    chantiers.passer(S); finirCoups(S, rng); finirPlacements(S, rng);
    Z.passer(S, dt, rng); gestion.passer(S, dt, rng); vie.passer(S, dt, rng);
    if (S.t >= S.prochainJackpot) {
      S.prochainJackpot = S.t + 60;
      const p = perk(S, 'jeu');
      if (p && rng() < 0.2) { gagner(S, 4 * p * revenuBase(S)); noter(S, 'Jackpot : la maison ramasse la mise.', 'bon'); }
    }
    // Personne n'appelle un inconnu : pas d'évènement avant le premier commerce.
    if (!Object.keys(S.facades).length && S.rangMax < 1 && S.t >= S.prochainEvt - 60) S.prochainEvt = S.t + 60;
    if (!S.evenement && S.t >= S.prochainEvt) tirerEvenement(S, rng);
    const nouveaux = D.SUCCES.filter((s) => !S.succes[s.id] && s.test(S));
    nouveaux.forEach((s) => { S.succes[s.id] = true; noter(S, `Succès : ${s.nom}.`, 'bon'); });
    return { descente, nouveaux };
  }
  const heuresAbsence = (S) => EQ.absenceHeures + atout(S, 'insomnie');
  const partAbsence = (S) => Math.min(0.5, EQ.absencePart + 0.005 * perk(S, 'contrebande') + 0.02 * atout(S, 'insomnie'));
  // Pendant l'absence : gains réduits et plafonnés, jamais de descente. Les chantiers, les coups et les placements, eux, continuent pour de vrai.
  function absence(S, dt, rng) {
    if (S.justice || !(dt > 0)) return null; // l'horloge de la machine peut reculer
    if (S.descente && S.t + dt >= S.descente.fin) police.rafle(S); // partir n'arrête pas les camionnettes ; revenir à temps, si
    if (S.attaque && S.t + dt >= S.attaque.fin) Z.subir(S, rng); // ni les hommes déjà en route
    if (S.justice) return null;
    const eff = Math.min(dt, heuresAbsence(S) * 3600) * partAbsence(S), jours = eff / ECO.JOUR;
    const rev = revenuBase(S), lav = debitBlanchi(S, rev);
    const sale = (rev - lav) * eff, propre = lav * eff * (1 - commission(S));
    S.gagne += rev * eff; S.gagneTotal += rev * eff; S.sale += sale; S.propre += propre;
    S.t += dt; S.jours += jours; police.absence(S, jours); S.clients = Math.max(S.clients, Math.min(EQ.clients, S.clients + dt * arrivee(S)));
    S.effets = S.effets.filter((e) => e.fin > S.t);
    // Un procès ne s'ouvre jamais pendant l'absence : le dossier s'arrête juste avant.
    const d = S.dossier, finis = chantiers.passer(S); finirCoups(S, rng); finirPlacements(S, rng);
    if (S.justice) { S.justice = null; S.dossier = Math.max(d, 95); }
    S.prochainEvt = Math.max(S.prochainEvt, S.t + 20); S.prochainJackpot = S.t + 60; S.calme = Math.max(S.calme, S.t + 2 * ECO.JOUR);
    if (S.contrat) S.contrat.fin += dt;
    Object.values(S.clans).forEach((c) => { if (c.treve > S.t - dt) c.treve += dt; }); // une trêve se compte en temps de jeu, comme un contrat
    S.prochainRaid = Math.max(S.prochainRaid, S.t + 240); // aucune nouvelle attaque en ton absence
    S.rencontre = null; S.prochaineRencontre = S.t + 30;
    return { sale, propre, dt, jours, finis };
  }

  // ---- Héritage ----------------------------------------------------------
  const GARDES = ['gagneTotal', 'rangMax', 'conquises', 'atouts', 'succes', 'clics', 'rafles', 'coupsReussis', 'departs', 'part', 'peines', 'cartons', 'aides', 'aideCoupee', 'look', 'chien', 'croises', 'faits', 'journees', 'parees', 'vus', 'entendus', 'dernierAir', 'fichier', 'rappel', 'matin', 'seances'];
  const pointsHeritage = (S) => S.rang < EQ.rangHeritage ? 0 : Math.floor(5 * (1 + S.gagne / EQ.heritageSeuil) ** EQ.heritageExp);
  const villesOuvertes = (S, gen) => D.VILLES.filter((v) => v.gen <= gen);
  function passerLaMain(S, ville) {
    const pts = pointsHeritage(S);
    if (!pts || S.justice || !V[ville] || V[ville].gen > S.generation + 1) return null;
    const N = nouveau();
    GARDES.forEach((k) => { N[k] = S[k]; });
    N.ville = ville; N.generation = S.generation + 1; N.vies = [...S.vies, vecu(S, 'main')].slice(-12); naitre(N); N.une = 'main';
    N.heritage = S.heritage + pts; N.heritageTotal = S.heritageTotal + pts; N.prochainAir = 6; // on laisse le temps de poser ses valises
    appliquerCarnet(N);
    noter(N, `Génération ${N.generation}. ${V[ville].nom}, ${V[ville].annee}. Tout est à refaire, sauf le nom.`, 'bon');
    return N;
  }
  function amorcer(S) { Z.donner(S, G.BESOIN[S.rang]); if (S.rang > 0) S.sale = Math.max(S.sale, 4 * ref(S)); }
  function appliquerCarnet(S) { S.rang = Math.max(S.rang, atout(S, 'carnet')); amorcer(S); }
  const coutAtout = (S, id) => T[id].cout * (atout(S, id) + 1);
  function acheterAtout(S, id) {
    if (atout(S, id) >= T[id].max || !payer(S, 'heritage', coutAtout(S, id))) return false;
    S.atouts[id] = atout(S, id) + 1; return true;
  }

  // ---- Sauvegarde --------------------------------------------------------
  const estObjet = (x) => x && typeof x === 'object' && !Array.isArray(x);
  // Parties d'avant la grille de prix réaliste : grade, zones et décisions restent, les montants repartent à la bonne échelle.
  function convertir(S) {
    const borner = (l, max) => { for (const id of Object.keys(l)) l[id] = Math.min(l[id], max); };
    borner(S.affaires, 50); borner(S.facades, 50); borner(S.amelio, AMELIO_MAX);
    S.sale = Math.min(S.sale, 6 * ref(S)); S.propre = Math.min(S.propre, 3 * ref(S)); S.placements = [];
    S.gagne = Math.min(S.gagne, 100 * ref(S)); S.gagneTotal = Math.min(S.gagneTotal, S.gagne + 2e7 * (S.generation - 1));
    S.heritageTotal = Math.min(S.heritageTotal, 12 * (S.generation - 1 + S.peines)); S.heritage = Math.min(S.heritage, S.heritageTotal);
    S.contacts = Object.fromEntries(Object.entries(S.contacts).filter(([id]) => K[id].rang <= S.rang));
  }
  // Parties d'avant les journées d'une minute : on garde tout, et la nouvelle police laisse le temps de se retourner.
  function adapter(S) {
    S.eco = 3; S.jours = Math.floor(S.t / 10); S.nettoyages = Math.min(S.nettoyages, 2); S.chaleur = Math.min(S.chaleur, 30); S.dossier = Math.min(S.dossier, 35);
    S.calme = S.t + 5 * ECO.JOUR; S.faits.chantiers = Object.values(S.amelio).reduce((a, b) => a + b, 0); S.placements.forEach((p) => { p.fin = Math.min(p.fin, S.t + 60); });
    noter(S, 'La police a changé de méthode : elle débarque sans attendre 100 de chaleur, et elle n\'oublie plus rien.', 'mauvais');
  }
  // Changer de format : ajouter 1 à FORMAT et un pas à la fin de PAS (PAS[n] mène de n à n + 1), et garder une partie de l'ancien format dans les tests.
  const FORMAT = 3, PAS = [null, convertir, adapter], format = (o) => (Number.isInteger(o.eco) && o.eco > 0 ? o.eco : 1);
  const tropRecente = (texte) => { try { const o = JSON.parse(texte); return estObjet(o) && format(o) > FORMAT; } catch { return false; } };
  function charger(texte) {
    let o; try { o = JSON.parse(texte); } catch { return null; }
    if (!estObjet(o) || o.v !== 1 || format(o) > FORMAT) return null;
    const S = nouveau();
    for (const k of Object.keys(S)) {
      if (['zones', 'clans', 'attaque'].includes(k) || k === 'evenement' || k === 'justice' || k === 'bonusPeine' || !(k in o)) continue;
      const def = S[k], val = o[k];
      if (typeof def === 'number') { if (Number.isFinite(val) && val >= 0) S[k] = val; }
      else if (Array.isArray(def)) { if (Array.isArray(val)) S[k] = val; }
      else if (typeof def === typeof val && estObjet(def) === !!estObjet(val)) S[k] = val;
    }
    // On écarte tout identifiant inconnu et toute valeur non numérique.
    const nombres = (obj, connus) => Object.fromEntries(Object.entries(obj).filter(([id, n]) => connus[id] && Number.isFinite(n) && n >= 0));
    S.affaires = nombres(S.affaires, A); S.amelio = nombres(S.amelio, A); S.facades = nombres(S.facades, F);
    S.contacts = nombres(S.contacts, K); S.atouts = nombres(S.atouts, T); S.fermes = nombres(S.fermes, M); S.modes = nombres(S.modes, M);
    for (const m of Object.keys(S.modes)) if (!MODES[S.modes[m]]) delete S.modes[m];
    S.hommes = Object.fromEntries(Object.entries(S.hommes).filter(([id, h]) => H[id] && h && Number.isFinite(h.loyaute)));
    const num = (x) => Number.isFinite(x) && x >= 0;
    S.locaux = nombres(S.locaux, F);
    // Sauvegardes d'avant les patrons : les commerces déjà ouverts restent à toi.
    for (const id of Object.keys(S.facades)) while (S.facades[id] > limiteFacade(S, id)) S.locaux[id] = (S.locaux[id] || 0) + 1;
    S.negos = Object.fromEntries(Object.entries(S.negos).filter(([id, x]) => F[id] && x && num(x.r) && num(x.pret)).map(([id, x]) => [id, { r: x.r, pret: x.pret, dernier: String(x.dernier || '') }]));
    S.fournisseurs = Object.fromEntries(Object.entries(S.fournisseurs).filter(([id, x]) => P[id] && x && [x.rel, x.marge, x.no, x.pret].every(num)));
    S.coups = S.coups.filter((c) => c && C[c.id] && Number.isFinite(c.fin));
    S.placements = S.placements.filter((p) => p && I[p.id] && Number.isFinite(p.mise) && p.mise >= 0 && Number.isFinite(p.fin));
    S.effets = S.effets.filter((e) => e && Number.isFinite(e.val) && Number.isFinite(e.fin)); S.vus = S.vus.filter((id) => typeof id === 'string').slice(-200);
    S.entendus = o.entendus ? nombres(S.entendus, EVT) : Object.fromEntries(S.vus.filter((id) => EVT[id]).map((id) => [id, 1])); // parties d'avant les suites : ceux qui ont déjà appelé continuent leur histoire
    S.journal = S.journal.filter((x) => x && typeof x.texte === 'string').slice(0, 30).map((x) => ({ texte: x.texte, qui: typeof x.qui === 'string' ? x.qui : '', ton: String(x.ton || ''), t: num(x.t) ? x.t : 0, j: num(x.j) ? x.j : -1, n: Number.isInteger(x.n) && x.n > 1 ? x.n : 1 }));
    S.conquises = [...new Set(S.conquises.filter((v) => V[v]))];
    S.vies = S.vies.filter((v) => v && V[v.ville] && [v.de, v.a, v.rang, v.descentes, v.parees].every(num) && D.RANGS[v.rang]).slice(-12);
    S.seances = S.seances.filter((x) => x && typeof x.j === 'string' && num(x.s) && num(x.r)).slice(-120);
    if (![S.debut.an, S.debut.n, S.debut.p].every(num)) S.debut = { an: 0, n: 0, p: 0 };
    if (!(typeof S.matin.cle === 'string' && Array.isArray(S.matin.z) && num(S.matin.p) && num(S.matin.r))) S.matin = {};
    if (['sacre', 'cinq', 'chute'].includes(o.une) || ['evasion', 'main'].includes(o.une) && S.vies.length) S.une = o.une;
    if (!V[S.ville]) S.ville = 'marseille';
    S.rang = Math.min(8, Math.floor(S.rang)); Z.valider(S, o); S.troupes = Math.floor(S.troupes);
    S.arsenal = nombres(S.arsenal, parId([...R.ARMES, ...R.VEHICULES]));
    for (const x of R.VEHICULES) if (S.arsenal[x.id] > x.max) S.arsenal[x.id] = x.max;
    S.produits = nombres(S.produits, P); 
    S.ventes = Object.fromEntries(Object.entries(S.ventes).filter(([q, id]) => Q[q] && typeof id === 'string' && P[id] && connait(S, id)));
    // Anciennes sauvegardes : un seul produit partout. On le garde là où il se vend le mieux, sans rien proposer de plus dur.
    if (!o.ventes && typeof o.produit === 'string' && P[o.produit] && connait(S, o.produit)) quartiers(S).forEach((q) => {
      S.ventes[q.id] = D.PRODUITS.filter((p) => connait(S, p.id) && p.gain <= P[o.produit].gain).sort((a, b) => gainQuartier(q.id, b.id) - gainQuartier(q.id, a.id))[0].id;
    });
    S.rang = Math.min(8, Math.floor(S.rang)); S.part = Math.min(1, S.part);
    S.choix = Object.fromEntries(Object.entries(S.choix).filter(([k, c]) => {
      const [r, i] = k.split('-'), d = X.PALIERS[r] && X.PALIERS[r][i], opt = d && c && d.choix[c.i];
      return opt && (c.ok === true || opt.ko);
    }));
    S.dossier = Math.min(100, S.dossier); S.chaleur = Math.min(100, S.chaleur);
    if (['proces', 'cellule'].includes(o.justice)) S.justice = o.justice;
    if ([0.5, 0.75].includes(o.peine)) S.peine = o.peine;
    if (['allies', 'droit'].includes(o.bonusPeine)) S.bonusPeine = o.bonusPeine;
    const e = o.evenement;
    if (estObjet(e) && defEvt(e.id) && (!defEvt(e.id).homme || S.hommes[e.homme])) S.evenement = { id: e.id, homme: e.homme || null, bis: e.bis === true };
    gestion.valider(S, o); vie.valider(S, o); police.valider(S, o); temps.valider(S, o); chantiers.valider(S, o);
    for (let n = format(o); n < FORMAT; n++) PAS[n](S);
    S.eco = FORMAT;
    return S;
  }

  const Moteur = { EQ, ECO, ref, decouvert, manqueAppel, bilan, echec, multHomme, MODES, AFFAIRES, FACADES, CONTACTS, CONTACT_MAX, AMELIO_MAX, LOYAUTE, D, X, B, L, J, police, chantiers, temps, mods, decisionsRestantes, decisionsEnAttente, decider, instruire, moinsFidele, chanceProces, plaider, restes, purger, vecu, pointer, retour, V, M, H, C, T,
    nouveau, charger, tropRecente, auGrade, resteAFaire, tick, absence, dealer, attenteClient, gainDeal, revenu, revenuBase, revenuAffaire, revenuMilieu, multEffets, multGlobal, niv, niveauMilieu, perk, mode, ferme, verrou,
    prochainPalier, nomAffaire, capacite, commission, debitBlanchi, lotAffaire, lotFacade, acheterAffaire, acheterFacade,
    coutAmelio, coutContact, plafondContact, corrompre, rangHomme, coutHomme, recruter, coutPrime, prime, coutRang, monter,
    maxCoups, rangCoup, chanceCoup, gainCoup, lancerCoup, gainAffaire, gainFacade, gainAmelio, attentePour, nomFacade, nomPlacement, plafondMise, mise, placer, P, Q, N, F, G, Z, R, arsenal, E, gestion, vie, OUVERTURES, ouvert, epreuves, zonesRequises, gainVente, effetFournisseur, fournisseur, coupe, coutFournisseur, gererFournisseur, MARGE_MAX, limiteFacade, patronAttend, patron, coutNego, effetNego, negocier, nomProduit, nomQuartier, quartiers, vendu, clients, gainQuartier, effetMarche, vendDur, connait, coutProduit, debloquerProduit, vendre,
    defEvt, texteEvt, tirerEvenement, choisir, heuresAbsence, partAbsence, pointsHeritage, villesOuvertes, passerLaMain, appliquerCarnet, coutAtout, acheterAtout };
  if (typeof module !== 'undefined' && module.exports) module.exports = Moteur;
  else racine.Moteur = Moteur;
})(typeof window !== 'undefined' ? window : globalThis);
