/* Les décisions imposées à chaque palier, le procès et la prison.
   Effets durables : m {milieu: facteur}, tout, expo, cap, coup, deal, preuve (facteurs), com (points de commission).
   Effets immédiats : sale / propre (secondes de revenus), chaleur, dossier, loyaute (tous les lieutenants),
   clan [lequel, relations, part de ses hommes qui reste].
   p = chance que ça se passe bien ; sinon c'est `ko` qui s'applique. */
(function (racine) {
  'use strict';
  const PALIERS = {
    1: [
      { q: 'Qui recrutes-tu en premier ?', choix: [
        { nom: 'Des amis d\'enfance', ok: { r: 'Ils ne valent rien au volant, mais ils ne parleront jamais.', preuve: 0.8 } },
        { nom: 'Des durs, sortis hier', p: 0.7, ok: { r: 'La casse n\'a plus de secret pour eux.', m: { casse: 2 } }, ko: { r: 'L\'un d\'eux portait encore son bracelet.', m: { casse: 1.3 }, dossier: 15 } },
        { nom: 'Les habitués du café', ok: { r: 'Ils connaissent tout le monde. Tout le monde les connaît aussi.', m: { rue: 2 }, expo: 1.1 } }] },
      { q: 'Un témoin a tout vu. Que fais-tu ?', choix: [
        { nom: 'Lui payer des vacances', ok: { r: 'Il envoie une carte postale. Sans signature.', sale: -60 } },
        { nom: 'Lui faire peur', p: 0.5, ok: { r: 'Il a soudain très mauvaise vue.', deal: 1.5 }, ko: { r: 'Il a eu peur, et il est allé le dire.', dossier: 22 } }] },
      { q: 'Où caches-tu l\'argent ?', choix: [
        { nom: 'Chez ta grand-mère', ok: { r: 'Elle ne demande rien. Elle recompte.', com: -3 } },
        { nom: 'Dans une cave du bloc', ok: { r: 'Tout près des affaires, tout près des curieux.', tout: 1.15, expo: 1.1 } }] },
    ],
    2: [
      { q: 'Par où passe la marchandise ?', choix: [
        { nom: 'Par la mer', ok: { r: 'C\'est lent, c\'est lourd, et personne ne regarde.', m: { contrebande: 1.8 } } },
        { nom: 'Par la route', p: 0.65, ok: { r: 'Deux fois plus vite, et des motards très compréhensifs.', m: { contrebande: 3 } }, ko: { r: 'Barrage. Le chauffeur avait ton numéro.', m: { contrebande: 1.4 }, dossier: 18 } },
        { nom: 'Dans des cercueils', ok: { r: 'Les douaniers ôtent leur casquette. Le prêtre, lui, a noté.', m: { contrebande: 2.2 }, preuve: 1.2 } }] },
      { q: 'Un grossiste propose l\'exclusivité.', choix: [
        { nom: 'Signer', ok: { r: 'Un seul fournisseur, de meilleurs prix.', tout: 1.2, coup: 0.8 } },
        { nom: 'Rester libre', ok: { r: 'Personne ne tient ta laisse.', coup: 1.4 } },
        { nom: 'Le doubler', p: 0.45, ok: { r: 'Tu as son carnet, ses clients et sa voiture.', tout: 1.45 }, ko: { r: 'Il connaissait un inspecteur. Bien.', dossier: 25, sale: -120 } }] },
      { q: 'Que fais-tu des téléphones ?', choix: [
        { nom: 'On n\'en utilise plus', ok: { r: 'Des coursiers à vélo portent les messages.', preuve: 0.75, tout: 0.95 } },
        { nom: 'On parle en code', ok: { r: '« Le poisson est frais. » Tout le monde a compris.', tout: 1.1, preuve: 1.1 } }] },
    ],
    3: [
      { q: 'Ta première boîte ouvre samedi. Quelle clientèle ?', choix: [
        { nom: 'Le beau monde', ok: { r: 'Des notables qui te doivent une discrétion.', m: { nuit: 1.6 }, expo: 0.9 } },
        { nom: 'Le quartier', ok: { r: 'Salle pleine, videurs débordés.', m: { nuit: 2.5 }, expo: 1.1 } },
        { nom: 'Les flics du secteur', p: 0.6, ok: { r: 'Ils ont leur table. Et toi, la paix.', m: { nuit: 1.3 }, preuve: 0.7 }, ko: { r: 'L\'un d\'eux ne buvait que de l\'eau, et retenait tout.', m: { nuit: 1.3 }, dossier: 25 } }] },
      { q: 'Les frères Casta veulent la guerre.', choix: [
        { nom: 'La leur donner', p: 0.55, ok: { r: 'Les frères Casta rasent les murs. Les tiens.', tout: 1.5, chaleur: 20, clan: ['casta', -30, 0.5] }, ko: { r: 'Trois semaines de sirènes, et des photos de toi partout.', tout: 1.1, dossier: 28, chaleur: 25, clan: ['casta', -30] } },
        { nom: 'Proposer un mariage', ok: { r: 'Ta cousine et l\'aîné. Le buffet était neutre.', tout: 1.15, loyaute: 10, clan: ['casta', 60] } },
        { nom: 'Les dénoncer', ok: { r: 'La moitié de la bande tombe. Tes hommes savent comment.', tout: 1.3, loyaute: -20, clan: ['casta', -40, 0.5] } }] },
      { q: 'Qui tient ta comptabilité ?', choix: [
        { nom: 'Un vrai comptable', ok: { r: 'Tout est écrit. Magnifiquement écrit.', com: -6, preuve: 1.25 } },
        { nom: 'Toi, de tête', ok: { r: 'Rien sur le papier, quelques oublis.', preuve: 0.8, com: 2 } }] },
    ],
    4: [
      { q: 'La maison doit-elle tricher ?', choix: [
        { nom: 'Toujours', p: 0.6, ok: { r: 'Personne n\'a rien vu. Ils reviennent même.', m: { jeu: 3 } }, ko: { r: 'Un perdant était procureur adjoint.', m: { jeu: 1.5 }, dossier: 25 } },
        { nom: 'Jamais', ok: { r: 'Les mathématiques trichent assez pour toi.', m: { jeu: 1.7 }, preuve: 0.9 } }] },
      { q: 'Ton clan a besoin d\'une règle.', choix: [
        { nom: 'La famille d\'abord', ok: { r: 'On mange ensemble le dimanche. Tout le monde.', loyaute: 30 } },
        { nom: 'L\'argent d\'abord', ok: { r: 'Des primes, des chiffres, des regards.', tout: 1.35, loyaute: -15 } },
        { nom: 'Le silence d\'abord', ok: { r: 'Même les murs ont cessé d\'écouter.', preuve: 0.65 } }] },
      { q: 'Un juge joue gros chez toi, et perd.', choix: [
        { nom: 'Effacer sa dette', ok: { r: 'Il te doit bien plus que de l\'argent.', dossier: -25, sale: -120 } },
        { nom: 'Le faire chanter', p: 0.5, ok: { r: 'Il signe où tu veux.', preuve: 0.5 }, ko: { r: 'Il a préféré le scandale.', dossier: 35 } },
        { nom: 'Encaisser', ok: { r: 'Une dette est une dette.', sale: 300 } }] },
    ],
    5: [
      { q: 'Madame Encre peut tout imiter. Quoi en premier ?', choix: [
        { nom: 'Des billets', p: 0.6, ok: { r: 'Même la banque centrale les accepte.', m: { faux: 3.5 } }, ko: { r: 'Une faute d\'orthographe. Sur chaque billet.', m: { faux: 1.4 }, dossier: 25 } },
        { nom: 'Des tableaux', ok: { r: 'Trois musées, trois originaux.', m: { faux: 2 }, cap: 1.3 } },
        { nom: 'Ton casier judiciaire', ok: { r: 'Tu es né hier, et blanc comme neige.', dossier: -40 } }] },
      { q: 'Où vis-tu, maintenant que tu es riche ?', choix: [
        { nom: 'Une villa sur la colline', ok: { r: 'On la voit de partout. C\'était l\'idée.', tout: 1.35, expo: 1.2 } },
        { nom: 'Le même deux-pièces', ok: { r: 'La gardienne te monte ton courrier. Ouvert, mais complet.', expo: 0.8 } }] },
      { q: 'Un lieutenant demande à raccrocher.', choix: [
        { nom: 'Le laisser partir en paix', ok: { r: 'Les autres ont vu. Ils ont respiré.', loyaute: 25, propre: -60 } },
        { nom: 'Refuser', p: 0.5, ok: { r: 'Il reste. Il travaille même mieux.', tout: 1.25 }, ko: { r: 'Il est parti quand même, chez un magistrat.', dossier: 30, loyaute: -15 } }] },
    ],
    6: [
      { q: 'Zéro a trouvé une porte ouverte. Laquelle ?', choix: [
        { nom: 'Celle des banques', p: 0.6, ok: { r: 'Un centime par compte. Personne ne compte les centimes.', m: { cyber: 3 } }, ko: { r: 'C\'était un piège, avec une porte dessus.', m: { cyber: 1.4 }, dossier: 28 } },
        { nom: 'Celle de la police', ok: { r: 'Tu lis ton dossier avant eux. Tu en retires des pages.', m: { cyber: 1.3 }, preuve: 0.6 } },
        { nom: 'Celle des concurrents', ok: { r: 'Leurs livraisons arrivent chez toi.', tout: 1.3 } }] },
      { q: 'On te propose de disparaître officiellement.', choix: [
        { nom: 'Mettre en scène ta mort', p: 0.7, ok: { r: 'Bel enterrement. Tu as envoyé des fleurs.', dossier: -60, expo: 0.85 }, ko: { r: 'Le cercueil a paru léger au commissaire.', dossier: 20 } },
        { nom: 'Rester vivant', ok: { r: 'On craint un vivant davantage qu\'un mort.', tout: 1.2 } }] },
      { q: 'Tes gains dépassent tes façades.', choix: [
        { nom: 'Ouvrir à l\'étranger', ok: { r: 'Des plages, des boîtes aux lettres, des sociétés dedans.', cap: 1.8, com: 2 } },
        { nom: 'Racheter une petite banque', ok: { r: 'Le guichetier t\'appelle par ton prénom.', cap: 1.4, com: -4, expo: 1.1 } }] },
    ],
    7: [
      { q: 'Le vieux parrain est malade.', choix: [
        { nom: 'Veiller à son chevet', ok: { r: 'Il te confie les noms, un par un.', loyaute: 20, tout: 1.2 } },
        { nom: 'Prendre sa place maintenant', p: 0.5, ok: { r: 'Personne n\'a protesté assez fort.', tout: 1.8 }, ko: { r: 'Il était moins malade que prévu, et il avait un ami ministre.', dossier: 40, loyaute: -20 } }] },
      { q: 'Quel ministère t\'intéresse ?', choix: [
        { nom: 'Les travaux publics', ok: { r: 'Des ponts partout, même sans rivière.', m: { cols: 2.5 } } },
        { nom: 'L\'intérieur', ok: { r: 'Les descentes préviennent avant d\'entrer.', expo: 0.7 } },
        { nom: 'La justice', ok: { r: 'Des affaires classées, rangées, oubliées.', preuve: 0.55 } }] },
      { q: 'Un livre sur toi va sortir.', choix: [
        { nom: 'Racheter tout le tirage', ok: { r: 'Il cale désormais tous les meubles de la ville.', propre: -200, dossier: -15 } },
        { nom: 'Le laisser paraître', p: 0.5, ok: { r: 'Un succès. On te demande des dédicaces.', tout: 1.5 }, ko: { r: 'Le chapitre 12 est très précis.', dossier: 30 } }] },
    ],
    8: [
      { q: 'Tu es le parrain. Comment règnes-tu ?', choix: [
        { nom: 'Par la peur', ok: { r: 'Le silence se fait avant même que tu entres.', tout: 2, expo: 1.3, loyaute: -20 } },
        { nom: 'Par les faveurs', ok: { r: 'La moitié de la ville te doit un service.', tout: 1.5, loyaute: 30 } },
        { nom: 'Dans l\'ombre', ok: { r: 'On doute même que tu existes.', tout: 1.2, expo: 0.6, preuve: 0.6 } }] },
      { q: 'Que fais-tu des autres familles ?', choix: [
        { nom: 'Une table, des parts égales', ok: { r: 'La paix, et ses dividendes.', tout: 1.4 } },
        { nom: 'Une seule famille', p: 0.4, ok: { r: 'Il ne reste qu\'un nom sur les portes. Le tien.', tout: 2.5 }, ko: { r: 'Elles se sont unies, une fois, contre toi.', dossier: 45, sale: -600 } }] },
    ],
  };

  const PROCES = [
    { id: 'avocat', nom: 'Payer le meilleur cabinet du pays', texte: 'Coûte la moitié de ton argent propre.' },
    { id: 'livrer', nom: 'Livrer un de tes lieutenants', texte: 'Tu sors, le moins fidèle tombe, et les autres s\'en souviendront. Si ça rate, personne ne t\'attendra.' },
    { id: 'coupable', nom: 'Plaider coupable', texte: 'Prison assurée, mais tu gardes trois quarts de tes contacts au lieu de la moitié.' },
  ];
  const CELLULE = [
    { id: 'trafic', nom: 'Monter un trafic au parloir', texte: 'Tu sors avec un pécule pour redémarrer vite.' },
    { id: 'allies', nom: 'Se faire des alliés en promenade', texte: 'De retour en ville, tes revenus sont multipliés par 2,1 au lieu de 1,5, jusqu\'à ton ancien grade.' },
    { id: 'droit', nom: 'Lire tout le code pénal', texte: 'Ton dossier se remplit 40 % moins vite.' },
    { id: 'evasion', nom: 'Creuser un tunnel', texte: 'Si ça marche, tu gardes la moitié de ton grade. Sinon tu perds tous tes contacts.', p: 0.4 },
  ];
  const X = { PALIERS, PROCES, CELLULE };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Decisions = X;
})(typeof window !== 'undefined' ? window : globalThis);
