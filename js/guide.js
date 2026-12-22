/* L'aide : un seul conseil à la fois, jamais bloquant.
   ETAPES : dans l'ordre, la première non faite s'affiche dès que `quand` est vrai.
   ALERTES : passent devant, une seule fois chacune, au moment où le sujet se présente. */
(function (racine) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('./moteur.js') : racine.Moteur;
  const rien = (o) => Object.keys(o).length === 0;

  const ETAPES = [
    { id: 'deal', cible: 'deal', texte: 'Clique sur « Dealer » pour gagner tes premiers billets.', fait: (S) => S.sale >= 10 || !rien(S.affaires) },
    { id: 'guetteur', onglet: 'affaires', cible: 'rue0', texte: 'Achète ta première affaire : elle rapporte toute seule, même quand tu ne cliques pas.', fait: (S) => M.niv(S, 'rue0') >= 1 },
    { id: 'bulles', onglet: 'affaires', cible: 'rue0', texte: 'Un doute sur un bouton, une jauge ou un onglet ? Passe la souris dessus, ou fais un appui long sur téléphone : une bulle t\'explique.', fait: () => false },
    { id: 'palier', onglet: 'affaires', cible: 'rue0', texte: 'Monte-la au niveau 10 : à chaque palier, son revenu double.', fait: (S) => M.niv(S, 'rue0') >= 10 || S.rang > 0 },
    { id: 'laverie', onglet: 'facades', cible: 'laverie', texte: 'Achète une laverie. Elle transforme une part de ton argent sale en argent propre, indispensable pour progresser.', fait: (S) => !rien(S.facades) },
    { id: 'amelio', onglet: 'affaires', cible: 'rue0', texte: 'Dépense ton argent propre dans « Améliorer » : l\'affaire rapporte le double.', fait: (S) => !rien(S.amelio) },
    { id: 'produit', onglet: 'produits', cible: 'produits', texte: 'Trouve un fournisseur pour une nouvelle marchandise : tu choisis ensuite quoi vendre dans chaque quartier.', fait: (S) => !rien(S.produits) },
    { id: 'grade', onglet: 'affaires', cible: 'promo', texte: 'Ton but : réunir assez d\'argent propre pour monter en grade. D\'ici là, achète des affaires et des laveries.', fait: (S) => S.rang >= 1 },
    { id: 'decisions', onglet: 'decisions', cible: 'decisions', texte: 'Chaque grade t\'impose des décisions définitives. Les choix risqués rapportent plus, mais un échec remplit ton dossier.', fait: (S) => S.rang >= 1 && !M.decisionsEnAttente(S).length },
    { id: 'coup', onglet: 'equipe', cible: 'coups', texte: 'Lance un coup : un gros gain après un peu d\'attente, avec un risque de se faire remarquer.', fait: (S) => S.coups.length > 0 || S.coupsReussis > 0 },
    { id: 'homme', onglet: 'equipe', cible: 'hommes', texte: 'Recrute un lieutenant : il multiplie les revenus de son milieu, et t\'attendra en prison s\'il est loyal.', fait: (S) => !rien(S.hommes) },
    { id: 'placement', onglet: 'facades', cible: 'placements', texte: 'Tente un placement : mise de l\'argent sale sur un artiste ou un club, il ressort propre si ça marche.', fait: (S) => S.placements.length > 0 || S.cartons > 0 },
  ];
  const ALERTES = [
    { id: 'quartier', onglet: 'produits', cible: 'quartiers', texte: 'Un nouveau quartier s\'ouvre, avec d\'autres goûts. Choisis quoi y vendre : tous les clients ne veulent pas la même chose.', quand: (S) => S.rang >= 1 && !S.ventes.campus && !M.decisionsEnAttente(S).length, fait: (S) => !!S.ventes.campus },
    { id: 'appel', cible: 'appel', texte: 'Quelqu\'un t\'appelle. Prends ton temps, la partie continue. Ta réponse aura des conséquences.', quand: (S) => !!S.evenement, fait: (S) => !S.evenement },
    { id: 'dossier', onglet: 'police', cible: 'dossier', texte: 'Ton dossier grossit. À 100, c\'est le procès, et peut-être la prison. Tu peux payer pour l\'alléger.', quand: (S) => S.dossier >= 35, fait: (S) => S.dossier < 25 },
    { id: 'chaleur', onglet: 'police', cible: 'chaleur', texte: 'La police te cherche. À 100, c\'est la descente. Paie des contacts, ou passe un milieu en « Discret » dans Affaires.', quand: (S) => S.chaleur >= 55, fait: (S) => S.chaleur < 40 },
    { id: 'dynastie', onglet: 'dynastie', cible: 'dynastie', texte: 'Tu peux désormais passer la main : ton héritier repart de zéro dans une autre ville, mais bien plus fort.', quand: (S) => S.rang >= M.EQ.rangHeritage && S.generation === 1, fait: (S) => S.generation > 1 },
  ];
  const TOUTES = [...ETAPES, ...ALERTES];

  // S.aides[id] : 1 = montré, 2 = fait ou passé.
  function conseil(S) {
    if (S.justice) return null;
    ETAPES.forEach((e) => { if (S.aides[e.id] !== 2 && e.fait(S)) S.aides[e.id] = 2; });
    ALERTES.forEach((e) => { if (S.aides[e.id] === 1 && e.fait(S)) S.aides[e.id] = 2; });
    if (S.aideCoupee) return null;
    const c = ALERTES.find((e) => S.aides[e.id] !== 2 && e.quand(S)) || ETAPES.find((e) => S.aides[e.id] !== 2);
    if (c && !S.aides[c.id]) S.aides[c.id] = 1;
    return c || null;
  }
  function passer(S, id) { if (TOUTES.some((e) => e.id === id)) S.aides[id] = 2; }

  // Un onglet n'apparaît que lorsqu'il sert à quelque chose.
  function ongletVisible(S, id) {
    if (S.rang >= 1 || S.peines > 0 || S.generation > 1) return id !== 'dynastie' || S.rang >= 4 || S.peines > 0 || S.generation > 1;
    if (id === 'facades') return M.niv(S, 'rue0') >= 5 || !rien(S.facades);
    if (id === 'produits') return !rien(S.facades);
    if (id === 'police') return S.chaleur >= 20 || S.dossier > 0;
    return id === 'affaires' || id === 'carnet';
  }

  const RESUME = [
    ['À quoi sert ce bouton ?', 'Passe la souris dessus, ou fais un appui long sur téléphone. S\'il est grisé, la bulle dit ce qu\'il te manque.'],
    ['Argent sale', 'Tes affaires en rapportent en continu. Il achète des affaires et des commerces.'],
    ['Argent propre', 'Il sort de l\'onglet Blanchiment. Il paie les grades, les améliorations, les lieutenants et la police.'],
    ['Marchandise', 'Un produit par quartier. Les drogues dures rapportent là où on en veut, font fuir les autres clients et attirent la police.'],
    ['Grades', 'Chaque grade ouvre un milieu et demande des décisions. Le but est de finir parrain.'],
    ['Chaleur', 'Elle monte avec tes affaires, surtout en style agressif. À 100, descente de police.'],
    ['Dossier', 'Les descentes, les échecs et les mauvais choix le remplissent. À 100, procès, et souvent la prison.'],
    ['Prison', 'Tu perds presque tout, mais tu gardes des contacts et tes lieutenants fidèles, et tu remontes trois fois plus vite.'],
    ['Grands nombres', 'k : mille. M : million. Md : milliard. Bn : mille milliards. Bd, Tn, Td, Qa, Qd : mille fois plus à chaque fois.'],
    ['En ton absence', 'Tes affaires tournent encore, au ralenti, pendant 8 heures. Aucune descente quand tu n\'es pas là.'],
  ];
  const G = { ETAPES, ALERTES, RESUME, conseil, passer, ongletVisible };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
  else racine.Guide = G;
})(typeof window !== 'undefined' ? window : globalThis);
