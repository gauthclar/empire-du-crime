/* Le temps qui passe : la date, l'air du temps (ce qui agite la ville) et les trois choses à faire du vrai jour. */
(function (racine) {
  'use strict';
  /* L'air du temps dure quelques semaines de jeu, puis laisse place à autre chose.
     m : revenus par milieu ; expo : chaleur ; risque : descentes ; cap : blanchiment ; pots : prix des pots-de-vin ; clients : passage dans la rue. */
  const AIRS = [
    { id: 'prefet', nom: 'Nouveau préfet', texte: 'Il a promis des résultats. Il n\'a pas dit lesquels.', risque: 1.6 },
    { id: 'greve', nom: 'Grève au commissariat', texte: 'Les voitures de police ont les pneus à plat. Leurs conducteurs aussi.', risque: 0.4 },
    { id: 'finale', nom: 'Grande finale en ville', texte: 'Tout le monde crie, tout le monde parie, personne ne regarde.', m: { nuit: 1.25, jeu: 1.25 } },
    { id: 'penurie', nom: 'Pénurie', texte: 'Un bateau n\'est jamais arrivé. Les prix, eux, sont montés à bord.', m: { rue: 1.25, contrebande: 0.8 } },
    { id: 'elections', nom: 'Campagne électorale', texte: 'Tout le monde a besoin d\'argent, et tout le monde surveille tout le monde.', pots: 0.6, expo: 1.15 },
    { id: 'fisc', nom: 'Contrôles fiscaux', texte: 'Un homme en gris compte les clients de la laverie. Il en est à deux.', cap: 0.7 },
    { id: 'festival', mois: [4, 5, 6], nom: 'Festival', texte: 'Des semaines de musique. Les clients viennent de loin et ne dorment pas.', clients: 1.5, m: { nuit: 1.2 } },
    { id: 'canicule', mois: [5, 6], nom: 'Canicule', texte: 'Personne ne sort avant vingt heures. Ensuite, personne ne rentre.', m: { rue: 0.85, nuit: 1.25 } },
    { id: 'autre', nom: 'Le procès d\'un autre', texte: 'Toute la police est au tribunal, à regarder quelqu\'un qui n\'est pas toi.', expo: 0.75 },
    { id: 'vitrines', nom: 'Vitrines pleines', texte: 'Les magasins débordent. Les serrures, elles, datent.', m: { casse: 1.3 } },
    { id: 'tempete', mois: [9, 10, 11, 0], nom: 'Tempête', texte: 'Rien n\'entre au port, et rien n\'en sort.', m: { contrebande: 0.7 }, expo: 0.85 },
    { id: 'visite', nom: 'Visite officielle', texte: 'On repeint les murs, on vide les rues, on sourit aux fenêtres.', clients: 0.5, expo: 1.25 },
    { id: 'krach', nom: 'Krach', texte: 'Des messieurs très bien vendent leur montre. Les faussaires vendent la même.', m: { cols: 0.75, faux: 1.25 } },
    { id: 'panne', nom: 'Lignes en panne', texte: 'La moitié de la ville ne répond plus. Les secrets se reposent.', m: { cyber: 0.6 }, risque: 0.8 },
    { id: 'chantage', nom: 'Un ministre dans l\'embarras', texte: 'Il cherche des papiers, des photos et des amis. Tu as les trois.', m: { faux: 1.3, cols: 1.2 }, risque: 1.2 },
  ];
  const NEUTRE = { m: {}, expo: 1, risque: 1, cap: 1, pots: 1, clients: 1 };
  const PLEINS = Object.fromEntries(AIRS.map((a) => [a.id, { ...NEUTRE, ...a }]));
  const DEPUIS = 2; // grade à partir duquel la ville s'agite

  /* Trois choses à faire par vrai jour. lire : le compteur suivi ; sur : combien il en faut.
     rang : à partir de quand on peut la proposer. */
  const TACHES = [
    { id: 'clients', rang: 0, sur: () => 40, lire: (S) => S.clics, texte: (n) => `Servir ${n} clients toi-même` },
    { id: 'niveaux', rang: 0, sur: () => 12, lire: (S) => S.faits.niveaux, texte: (n) => `Acheter ${n} niveaux d'affaires` },
    { id: 'appels', rang: 0, sur: () => 3, lire: (S) => S.faits.appels, texte: (n) => `Répondre à ${n} appels` },
    { id: 'passants', rang: 0, sur: () => 4, lire: (S) => S.croises, texte: (n) => `Parler à ${n} passants dans la rue` },
    { id: 'calme', rang: 1, sur: () => 15, lire: (S) => S.faits.calme, texte: (n) => `Rester ${n} minutes sous 45 de chaleur` },
    { id: 'patrons', rang: 1, sur: () => 3, lire: (S) => S.faits.patrons, texte: (n) => `Négocier ${n} fois avec un patron`, si: (S, o) => o.patrons(S) },
    { id: 'chantier', rang: 1, sur: () => 1, lire: (S) => S.faits.chantiers, texte: () => 'Terminer un chantier' },
    { id: 'coup', rang: 2, sur: () => 2, lire: (S) => S.coupsReussis, texte: (n) => `Réussir ${n} coups` },
    { id: 'prime', rang: 2, sur: () => 1, lire: (S) => S.faits.primes, texte: () => 'Verser une prime à un lieutenant', si: (S) => Object.keys(S.hommes).length > 0 },
    { id: 'zone', rang: 2, sur: () => 1, lire: (S) => S.faits.zones, texte: () => 'Prendre ou acheter une zone', si: (S, o) => o.zone(S) },
    { id: 'clan', rang: 3, sur: () => 2, lire: (S) => S.faits.cadeaux, texte: (n) => `Faire ${n} cadeaux à un clan ou à un fournisseur` },
    { id: 'contrat', rang: 4, sur: () => 1, lire: (S) => S.contratsFaits, texte: () => 'Remplir un contrat' },
  ];
  const tache = (id) => TACHES.find((x) => x.id === id);

  function creer({ V, D, noter, ref, gagnerPropre, instruire, patronAttend, zonePrenable, FACADES }) {
    const outils = { zone: zonePrenable, patrons: (S) => FACADES.some((f) => patronAttend(S, f.id)) };
    // ---- La date : on part du 4 janvier de l'année de la ville.
    const date = (S) => new Date(Date.UTC(V[S.ville].annee, 0, 4) + Math.floor(S.jours) * 864e5);

    // ---- L'air du temps
    const air = (S) => (S.air ? PLEINS[S.air.id] : NEUTRE);
    const possibles = (S) => AIRS.filter((a) => a.id !== S.dernierAir && (!a.mois || a.mois.includes(date(S).getUTCMonth())) && (!a.m || Object.keys(a.m).every((m) => D.MILIEUX.findIndex((x) => x.id === m) <= S.rang)));
    function souffler(S, rng) {
      if (S.air && S.jours >= S.air.fin) { S.dernierAir = S.air.id; S.air = null; S.prochainAir = S.jours + 8 + rng() * 14; }
      if (S.air || Math.max(S.rang, S.rangMax) < DEPUIS || S.jours < S.prochainAir) return;
      const l = possibles(S), a = l[Math.min(l.length - 1, Math.floor(rng() * l.length))];
      S.air = { id: a.id, fin: S.jours + 35 + rng() * 25 }; noter(S, `${a.nom}. ${a.texte}`, '');
    }

    // ---- Les trois choses du jour. cle : le vrai jour, donné par la page.
    function journee(S, cle, rng) {
      if (S.justice || Math.max(S.rang, S.rangMax) < 1 || S.taches.cle === cle) return false;
      if (S.taches.liste.map((x, i) => encaisser(S, i)).some(Boolean)) noter(S, 'Ce que tu avais fini hier t\'a été payé.', 'bon');
      const l = TACHES.filter((x) => x.rang <= S.rang && (!x.si || x.si(S, outils))), choix = [];
      const hier = S.taches.liste.map((x) => x.id); // on évite de proposer deux jours de suite la même chose
      while (choix.length < 3 && l.length) { const frais = l.filter((x) => !hier.includes(x.id)), t = frais.length ? frais : l, x = t[Math.min(t.length - 1, Math.floor(rng() * t.length))]; l.splice(l.indexOf(x), 1); choix.push({ id: x.id, base: x.lire(S), sur: x.sur(S), pris: 0 }); }
      S.taches = { cle, liste: choix }; return true;
    }
    const avance = (S, x) => Math.max(0, Math.min(x.sur, tache(x.id).lire(S) - x.base));
    const paie = (S) => 1.5 * ref(S); // en argent propre
    const REPOS = 6; // points de dossier en moins quand les trois sont faites
    function encaisser(S, i) {
      const x = S.taches.liste[i]; if (!x || x.pris || S.justice || avance(S, x) < x.sur) return null;
      x.pris = 1; gagnerPropre(S, paie(S)); const tout = S.taches.liste.every((y) => y.pris);
      if (tout) { S.journees++; instruire(S, -REPOS); noter(S, 'Une bonne journée. Trois choses faites, et personne n\'a rien vu.', 'bon'); }
      return { tout };
    }
    const neuf = () => ({ jours: 0, air: null, dernierAir: '', prochainAir: 0, taches: { cle: '', liste: [] }, journees: 0, faits: { niveaux: 0, appels: 0, calme: 0, patrons: 0, chantiers: 0, primes: 0, zones: 0, cadeaux: 0 } });
    function valider(S, o) {
      const num = (x) => Number.isFinite(x) && x >= 0, a = o.air, t = o.taches, N = neuf();
      S.air = a && PLEINS[a.id] && num(a.fin) ? { id: a.id, fin: a.fin } : null;
      S.taches = t && typeof t.cle === 'string' && Array.isArray(t.liste) ? { cle: t.cle, liste: t.liste.filter((x) => x && tache(x.id) && num(x.base) && num(x.sur)).slice(0, 3).map((x) => ({ id: x.id, base: x.base, sur: x.sur, pris: x.pris ? 1 : 0 })) } : N.taches;
      const f = o.faits && typeof o.faits === 'object' ? o.faits : {}; S.faits = Object.fromEntries(Object.keys(N.faits).map((k) => [k, num(f[k]) ? f[k] : 0]));
    }
    return { date, air, souffler, journee, tache, avance, paie, REPOS, encaisser, neuf, valider };
  }
  const X = { AIRS, NEUTRE, TACHES, DEPUIS, creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Calendrier = X;
})(typeof window !== 'undefined' ? window : globalThis);
