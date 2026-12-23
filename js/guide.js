/* L'aide : un seul conseil à la fois, jamais bloquant.
   ETAPES : dans l'ordre, la première non faite s'affiche dès que `quand` est vrai. Une étape ne parle jamais de ce qui n'est pas encore à l'écran.
   ALERTES : passent devant, une seule fois chacune, au moment où le sujet se présente. */
(function (racine) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('./moteur.js') : racine.Moteur;
  const rien = (o) => Object.keys(o).length === 0;

  const appris = (n) => (S) => S.rangMax >= n; // une leçon ne revient pas à qui est déjà plus loin
  // lire : une explication, à refermer avec « Compris ». systeme : attend que le grade l'ouvre.
  const ETAPES = [
    { id: 'deal', cible: 'deal', texte: 'Des clients attendent. Touche « Dealer » pour les servir : il en arrive un nouveau toutes les cinq secondes.', fait: (S) => S.sale >= 100 || !rien(S.affaires) },
    { id: 'guetteur', onglet: 'affaires', cible: 'rue0', texte: 'Tu ne peux pas être partout. Achète ta première affaire : elle vend à ta place, tout le temps. C\'est elle qui te fera grandir, pas tes clics. Ici, un jour passe en une minute.', fait: (S) => M.niv(S, 'rue0') >= 1 },
    { id: 'lecon-chaleur', lire: true, cible: 'j-chaleur', texte: 'Nouvelle jauge : la chaleur, l\'attention de la police. Elle monte avec tes affaires. Au-dessus de 35, une descente peut se préparer : tu auras une minute pour choisir ce que tu perds.', quand: (S) => M.niv(S, 'rue0') >= 5, fait: appris(1) },
    { id: 'toi', cible: 'b-heros', texte: 'C\'est toi, dans la rue. Touche ton personnage : il peut se faire discret, saluer le quartier ou compter la caisse. Et si quelqu\'un s\'arrête à côté de toi, touche-le aussi. L\'ignorer ne coûte rien.', quand: (S) => M.niv(S, 'rue0') >= 5 || S.rangMax > 0, fait: (S) => !rien(S.gestes) || S.croises > 0 || !!S.look.vu },
    { id: 'lecon-dossier', lire: true, cible: 'j-dossier', texte: 'Nouvelle jauge : le dossier, ce que la justice peut prouver. Descentes et faux pas le remplissent. À 30, 55 et 80, elle te complique la vie. À 100, c\'est le procès, et peut-être la prison.', quand: (S) => visible(S, 'dossier'), fait: appris(2) },
    { id: 'palier', onglet: 'affaires', cible: 'rue0', texte: 'Monte ta première affaire au niveau 10 : elle rapporte 25 % de plus, et l\'affaire suivante s\'ouvre.', quand: (S) => M.niv(S, 'rue0') >= 1, fait: (S) => M.niv(S, 'rue0') >= 10 || S.rang > 0 },
    { id: 'lecon-propre', lire: true, onglet: 'facades', cible: 'laverie', texte: 'Cet argent est sale : on te demandera d\'où il vient. Un commerce le fait passer pour sa recette, garde sa part et te rend de l\'argent propre, le seul qui paie les grades et les améliorations.', quand: (S) => ongletVisible(S, 'facades'), fait: appris(1) },
    { id: 'laverie', onglet: 'facades', cible: 'laverie', texte: 'Trouve de quoi blanchir. La laverie n\'est pas à vendre : lis le caractère de son patron, puis choisis comment le convaincre.', quand: (S) => ongletVisible(S, 'facades'), fait: (S) => !rien(S.facades) },
    { id: 'amelio', onglet: 'affaires', cible: 'rue0', texte: 'Voilà ton premier argent propre. Dépense-le dans « Améliorer » : après quelques minutes de travaux, l\'affaire rapporte 25 % de plus, pour de bon. Ton équipe ne fait qu\'un chantier à la fois.', quand: (S) => !rien(S.facades), fait: (S) => !rien(S.amelio) || S.chantiers.length > 0 },
    { id: 'produit', onglet: 'produits', cible: 'produits', texte: 'L\'herbe ne suffira pas. Trouve un fournisseur pour une deuxième marchandise, puis choisis laquelle vendre : elle rapporte plus, mais se remarque plus.', quand: (S) => ongletVisible(S, 'produits'), fait: (S) => !rien(S.produits) },
    { id: 'grade', onglet: 'affaires', cible: 'promo', texte: 'Tu maîtrises la rue. Monter en grade ouvre un nouveau type d\'affaires et quelques nouveautés. Cette carte dit quoi faire avant ; le grade se paie ensuite en argent propre.', quand: (S) => visible(S, 'grade'), fait: (S) => S.rang >= 1 },
    { id: 'decisions', systeme: 'decisions', onglet: 'decisions', cible: 'decisions', texte: 'Chaque grade t\'impose des décisions définitives, à quelques jours l\'une de l\'autre. Les choix risqués rapportent plus, mais un échec remplit ton dossier.', fait: (S) => S.rang >= 1 && !M.decisionsEnAttente(S).length },

    { id: 'journee', lire: true, onglet: 'affaires', cible: 'jour', texte: 'Chaque jour, trois choses à faire, payées en argent propre. Les trois faites, ton dossier maigrit un peu. Elles changent à minuit, à ta montre.', quand: (S) => S.taches.liste.length > 0, fait: (S) => S.journees > 0 || S.taches.liste.some((x) => x.pris) },
    { id: 'carte', systeme: 'carte', onglet: 'carte', cible: 'carte', texte: 'Voici la ville, ton vrai but. Chaque zone tenue amène des clients et 6 % de revenus. Touche une zone libre voisine de la tienne, puis achète-la ou attaque-la.', fait: (S) => M.Z.miennes(S) >= 2 },
    { id: 'homme', systeme: 'equipe', onglet: 'equipe', cible: 'hommes', texte: 'Recrute un lieutenant, ton capo : il fait rapporter davantage tout son milieu. Sa loyauté s\'use, une prime la remonte. Fidèle, il t\'attendra même si tu vas en prison ; négligé, il te vendra.', fait: (S) => !rien(S.hommes) },
    { id: 'coup', systeme: 'equipe', onglet: 'equipe', cible: 'coups', texte: 'Lance un coup : un gros gain d\'un seul tenant après un peu d\'attente. Raté, il attire la police. Un bon lieutenant améliore les chances.', fait: (S) => S.coups.length > 0 || S.coupsReussis > 0 },
    { id: 'preparer', systeme: 'equipe', onglet: 'equipe', cible: 'coups', texte: 'Un coup se prépare. Touche « Préparer » : en douceur, on te remarque moins ; en force, on rapporte plus. Ton choix est gardé pour la fois suivante, et « Lancer » suffit.', quand: (S) => S.coupsReussis >= 1, fait: (S) => Object.values(S.plans).some((p) => p.m !== 'prevu') || S.coupsReussis >= 8 },
    { id: 'complice', systeme: 'equipe', onglet: 'equipe', cible: 'coups', texte: 'Tu peux emmener un lieutenant sur un coup : chacun a son talent, écrit dans « Préparer ». Réussir ensemble rapproche, échouer fâche. Pendant ce temps, il ne tient plus sa zone.', quand: (S) => S.coupsReussis >= 2 && !rien(S.hommes), fait: (S) => Object.values(S.plans).some((p) => p.qui) || S.coupsReussis >= 12 },
    { id: 'placement', systeme: 'placements', onglet: 'facades', cible: 'placements', texte: 'Autre façon de blanchir : miser sur un artiste ou un club. L\'argent ressort propre, multiplié si ça marche, presque perdu si ça rate.', fait: (S) => S.placements.length > 0 || S.cartons > 0 },
    { id: 'fichier', systeme: 'equipe', onglet: 'carnet', cible: 'sauvegarde', texte: 'Ta partie ne vit que dans ce navigateur, et un iPhone efface les sites laissés une semaine sans visite. Télécharge un fichier de temps en temps : il sert aussi à changer d\'appareil.', fait: (S) => S.fichier > 0 },
    { id: 'air', lire: true, onglet: 'affaires', cible: 'air', texte: 'La ville a ses humeurs. Pendant quelques semaines, une grève, une finale ou un nouveau préfet change ce qui rapporte et ce qui est dangereux. À toi d\'en profiter, ou de te faire discret le temps que ça passe.', quand: (S) => !!S.air, fait: (S) => !!S.dernierAir },
    { id: 'lecon-clans', systeme: 'clans', lire: true, onglet: 'carte', cible: 'clans', texte: 'Les autres clans te prennent au sérieux. Ils peuvent maintenant attaquer tes zones, et toi les leurs. Des cadeaux améliorent vos relations, une trêve les arrête, un allié compte ses zones avec les tiennes.', fait: appris(4) },
    { id: 'armes', systeme: 'arsenal', onglet: 'arsenal', cible: 'arsenal', texte: 'Arme tes hommes avant d\'attaquer un clan : à nombre égal, le mieux équipé gagne.', fait: (S) => M.arsenal.armes(S) > 0 },
    { id: 'amenager', systeme: 'zones', onglet: 'carte', cible: 'zone', texte: 'Tes zones peuvent faire mieux que rapporter. Touche l\'une des tiennes et aménage-la : revenus, hommes gratuits, blanchiment, discrétion ou défense. Les travaux occupent une équipe.', fait: (S) => !rien(S.amenages) || S.chantiers.some((c) => c.quoi === 'zone') },
    { id: 'responsable', systeme: 'zones', onglet: 'carte', cible: 'zone', texte: 'Confie une zone à un lieutenant : elle se défend mieux et son aménagement rend plus. En échange, il n\'aide plus aux attaques.', fait: (S) => Object.keys(S.hommes).some((h) => M.gestion.poste(S, h) >= 0) },
    { id: 'contrat', systeme: 'contrats', onglet: 'equipe', cible: 'contrats', texte: 'Un clan te propose du travail. Accepte un contrat : il paie, et vous rapproche d\'une alliance.', fait: (S) => !!S.contrat || S.contratsFaits > 0 },
    { id: 'lecon-fournisseurs', systeme: 'fournisseurs', lire: true, onglet: 'produits', cible: 'produits', texte: 'Tes fournisseurs veulent être traités en partenaires. Leur confiance s\'use et fait varier ce que rapporte leur produit. Un cadeau de temps en temps suffit ; les menaces se paient.', fait: appris(6) },
    { id: 'projet', systeme: 'projets', onglet: 'projets', cible: 'projets', texte: 'Tu peux bâtir en grand : un stade, un port, un hôpital, une tour. C\'est cher, c\'est long, et leur effet dure. Un seul à la fois : commence par ce qui te manque le plus.', fait: (S) => !rien(S.projets) || S.chantiers.some((c) => c.quoi === 'projet') },
  ];
  const ALERTES = [
    { id: 'descente', cible: 'appel', texte: 'Une descente se prépare. Choisis avant la fin du compte à rebours ce que tu acceptes de perdre : de l\'argent, des hommes, ou ta chance. Sans réponse, ils trouvent tout.', quand: (S) => !!S.descente, fait: (S) => !S.descente },
    { id: 'habitude', cible: 'appel', texte: 'Encore une descente. Refaire la même réponse que la dernière fois marche moins bien : c\'est écrit en rouge sur le bouton. Change, et la première redevient bonne.', quand: (S) => !!S.descente && !!S.flic.ruse && S.aides.descente === 2, fait: (S) => !S.descente },
    { id: 'quartier', onglet: 'produits', cible: 'quartiers', texte: 'Un nouveau quartier s\'ouvre, avec d\'autres goûts. Choisis quoi y vendre : tous les clients ne veulent pas la même chose.', quand: (S) => M.quartiers(S).length > 1 && M.quartiers(S).slice(1).every((q) => !S.ventes[q.id]) && !M.decisionsEnAttente(S).length, fait: (S) => M.quartiers(S).slice(1).some((q) => S.ventes[q.id]) },
    { id: 'attaque', cible: 'appel', texte: 'Un clan marche sur une de tes zones. Choisis ce que tu perds avant la fin du compte à rebours. Sur la carte, tu peux aussi rappeler des hommes d\'une autre zone. Sans réponse, ceux qui sont sur place se débrouillent.', quand: (S) => !!S.attaque, fait: (S) => !S.attaque },
    { id: 'imprevu', onglet: 'equipe', cible: 'imprevu', texte: 'Un coup tourne autrement que prévu. Dans Équipe, choisis quoi faire avant leur retour. Sans réponse, ils se débrouillent, un peu moins bien.', quand: (S) => S.coups.some(M.coups.attend), fait: (S) => !S.coups.some(M.coups.attend) },
    { id: 'appel', cible: 'appel', texte: 'Quelqu\'un t\'appelle. Prends ton temps, la partie continue. Ta réponse aura des conséquences.', quand: (S) => !!S.evenement, fait: (S) => !S.evenement },
    { id: 'dossier', onglet: 'police', cible: 'dossier', texte: 'Ton dossier a passé 30 : on te suit, et la justice commence à te compliquer la vie. L\'onglet Police dit ce qui le fait grossir, et comment l\'alléger.', quand: (S) => S.dossier >= 30, fait: (S) => S.dossier < 20 },
    { id: 'chaleur', onglet: 'police', cible: 'chaleur', texte: 'La police s\'intéresse à toi. Au-dessus de 35, une descente peut arriver ; au-dessus de 40, ton dossier grossit. L\'onglet Police dit quel milieu se voit le plus : passe-le en « Discret ».', quand: (S) => S.chaleur >= 45 && visible(S, 'chaleur'), fait: (S) => S.chaleur < 35 },
    { id: 'dynastie', onglet: 'dynastie', cible: 'dynastie', texte: 'Tu peux désormais passer la main : quelqu\'un de la famille repart de zéro dans une autre ville, mais bien plus fort.', quand: (S) => S.rang >= M.EQ.rangHeritage && S.generation === 1, fait: (S) => S.generation > 1 },
  ];
  const TOUTES = [...ETAPES, ...ALERTES];

  const FETE = 1 / 6, SACRE = 1 / 2; // en jours : les dix secondes qui suivent une promotion sont à toi, pas au conseil. Devenir parrain en vaut trente
  // S.aides[id] : 1 = montré, 2 = fait ou passé.
  function conseil(S) {
    if (S.justice) return null;
    ETAPES.forEach((e) => { if (S.aides[e.id] !== 2 && e.fait(S)) S.aides[e.id] = 2; });
    ALERTES.forEach((e) => { if (S.aides[e.id] === 1 && e.fait(S)) S.aides[e.id] = 2; });
    if (S.aideCoupee) return null;
    const c = ALERTES.find((e) => S.aides[e.id] !== 2 && e.quand(S)) || !(S.rang && S.jours - S.jourRang < (S.rang < 8 ? FETE : SACRE)) && ETAPES.find((e) => S.aides[e.id] !== 2 && (!e.systeme || M.ouvert(S, e.systeme)) && (!e.quand || e.quand(S)));
    if (c && !S.aides[c.id]) S.aides[c.id] = 1;
    return c || null;
  }
  function passer(S, id) { if (TOUTES.some((e) => e.id === id)) S.aides[id] = 2; }

  // Au tout début, il n'y a qu'un bouton. Le reste apparaît quand il sert à quelque chose.
  function visible(S, id) {
    if (Math.max(S.rang, S.rangMax) >= 1 || S.peines > 0 || S.generation > 1) return true;
    const n = M.niv(S, 'rue0'), boutique = !rien(S.facades);
    if (id === 'affaires') return S.gagne >= 100 || !rien(S.affaires);
    if (id === 'debit') return !rien(S.affaires);
    if (id === 'chaleur') return n >= 5 || S.chaleur >= 20;
    if (id === 'quantites') return n >= 10;
    if (id === 'propre') return boutique || S.propre > 0;
    if (id === 'grade') return !rien(S.produits) || n >= 25;
    if (id === 'dossier') return S.dossier > 0;
    return true;
  }
  function ongletVisible(S, id) {
    if (M.OUVERTURES.some((o) => o.id === id)) return M.ouvert(S, id);
    if (id === 'toi') return !!S.look.vu || Math.max(S.rang, S.rangMax) >= 2 || S.peines > 0 || S.generation > 1; // le vestiaire attend le grade 2, ou qu'on l'ouvre
    if (id === 'police') return S.dossier > 0 || S.rangMax >= 2 || S.chaleur >= 30 || S.rafles + S.parees > 0;
    if (Math.max(S.rang, S.rangMax) >= 1 || S.peines > 0 || S.generation > 1) return true;
    if (id === 'affaires') return visible(S, 'affaires');
    if (id === 'facades') return M.niv(S, 'rue0') >= 10 || !rien(S.facades);
    if (id === 'produits') return !rien(S.produits) || !rien(S.facades) && (!rien(S.amelio) || M.niv(S, 'rue0') >= 25);
    return !rien(S.affaires); // carnet
  }

  // [titre, texte], ou [titre, système, texte] si le sujet n'existe qu'une fois ouvert.
  const RESUME = [
    ['Un bouton est grisé ?', 'Touche-le : il dit ce qu\'il te manque, et dans combien de temps tu l\'auras.'],
    ['Ton personnage', 'Touche-le dans la rue : chaque geste dit ce qu\'il change. Ceux qui s\'arrêtent à côté de lui ont quelque chose à proposer. Les boutiques et tes lieutenants se touchent aussi, et le trottoir te fait marcher.'],
    ['Argent sale', 'Tes affaires en rapportent en continu. Il achète des affaires et des commerces. Une descente emporte une part de ce qui dort en caisse : ce qui est dépensé ne se saisit pas.'],
    ['Argent propre', 'Il sort de l\'onglet Blanchiment. Il paie les grades, les améliorations, les lieutenants et la police.'],
    ['Marchandise', 'Un produit par quartier. Les drogues dures rapportent là où on en veut, font fuir les autres clients et attirent la police.'],
    ['Carte', 'carte', 'Tiens les 12 zones, seul ou avec un allié, pour devenir parrain. Chaque zone ajoute 6 % de revenus. Aucune attaque quand tu n\'es pas là.'],
    ['Zones', 'zones', 'Aménage chaque zone et confie-la à un lieutenant. Les commerces installés chez toi blanchissent plus, ceux qui sont chez un clan se font racketter.'],
    ['Coups', 'equipe', 'Un gros gain après un peu d\'attente. Règle la manière et qui y va ; ton choix reste pour la fois suivante. Si tu es là, un imprévu peut survenir à mi-chemin : une pastille s\'allume sur Équipe. En ton absence, tout suit le plan.'],
    ['Contrats', 'contrats', 'Des missions courtes pour les clans, dans Équipe. Elles paient et améliorent vos relations.'],
    ['Arsenal', 'arsenal', 'Les armes rendent chaque homme plus fort, en attaque et en défense. Les véhicules aident la guerre, les coups et la contrebande.'],
    ['Patrons et fournisseurs', 'fournisseurs', 'Un patron vend quand sa réticence tombe à 0 : lis son caractère pour choisir entre cadeau, offre, corruption et menace. Un fournisseur content livre mieux.'],
    ['Grades', 'Chaque grade ouvre un milieu et quelques nouveautés. Il faut avoir pris en main les précédentes pour monter. Le but est de finir parrain.'],
    ['Travaux', 'Améliorer une affaire ou aménager une zone occupe une équipe, de quelques minutes à quelques heures, même en ton absence. Une deuxième équipe te rejoint au grade de caïd, une troisième à celui d\'éminence grise.'],
    ['Grands projets', 'projets', 'Quatre bâtiments, un seul à la fois, entre seize et trente heures chacun. Leur effet vaut pour toute la partie.'],
    ['Chaleur', 'Ce que la police remarque. Elle monte avec tes affaires, surtout en style agressif. Au-dessus de 35, une descente peut se préparer ; au-dessus de 40, ton dossier grossit tout seul.'],
    ['Police', 'Une seule personne mène l\'enquête dans chaque ville. Elle surveille un de tes milieux à la fois, et la descente tombe là. Un agent de quartier te dit lequel ; dans la rue, tu peux aussi poser la question. Tout ce qu\'elle note se lit dans l\'onglet Police.'],
    ['Descente', 'Tu as une minute pour choisir ce que tu perds : une part de la caisse, trois hommes, un pot-de-vin, ou un pari. Sans réponse, ils trouvent tout. La même réponse deux fois de suite marche moins bien. Un milieu en style agressif laisse plus de traces au dossier, même si tu réagis à temps.'],
    ['Dossier', 'Ce que la justice peut prouver. À 30 on te suit, à 55 tes commerces blanchissent moins, à 80 tout empire. À 100, procès, et souvent la prison. Il ne maigrit tout seul que sous 35 de chaleur.'],
    ['Prison', 'Tu perds presque tout, mais tu gardes des contacts et tes lieutenants fidèles, et tes revenus sont multipliés par 1,5 jusqu\'à ton ancien grade.'],
    ['Choses du jour', 'Trois par jour, payées en argent propre. Elles changent à minuit, à ta montre. Les trois faites, ton dossier maigrit de 6 points.'],
    ['Le temps', 'Un jour de jeu dure une minute. Les revenus sont donnés par jour, dans la monnaie de la ville. Les travaux et les comptes à rebours se lisent en vraies minutes.'],
    ['En ton absence', 'Tes affaires tournent au ralenti pendant 8 heures, et les travaux avancent. Aucune nouvelle descente, aucune nouvelle attaque. Mais partir n\'arrête pas celles qui sont déjà en route.'],
  ];
  const G = { ETAPES, ALERTES, RESUME, conseil, passer, ongletVisible, visible };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
  else racine.Guide = G;
})(typeof window !== 'undefined' ? window : globalThis);
