/* Tout le contenu du jeu : textes, villes, milieux, évènements. Aucune logique ici. */
(function (racine) {
  'use strict';

  // Un milieu s'ouvre à chaque rang (milieu n = rang n).
  const MILIEUX = [
    { id: 'rue', nom: 'La rue', expo: 22, perk: 'Chaque client servi rapporte 5 % de plus' },
    { id: 'casse', nom: 'La casse', expo: 18, perk: 'Les coups rapportent +10 %' },
    { id: 'contrebande', nom: 'La contrebande', expo: 16, perk: 'Sans toi, tes affaires tournent à 5 %, et 0,5 % de plus' },
    { id: 'nuit', nom: 'La nuit', expo: 12, perk: 'Les commerces blanchissent +10 %' },
    { id: 'jeu', nom: 'Le jeu', expo: 14, perk: 'Les jackpots de la maison grossissent' },
    { id: 'faux', nom: 'Le faux', expo: 12, perk: 'Tous les milieux sont 2 % moins voyants' },
    { id: 'cyber', nom: 'Le réseau', expo: 16, perk: 'Tous les revenus montent de 3 %' },
    { id: 'cols', nom: 'Les cols blancs', expo: 14, perk: 'La commission de blanchiment baisse de 1 point' },
  ];

  const RANGS = [
    { nom: 'Petit dealer', texte: 'Un coin de rue, un blouson trop fin, et personne ne connaît ton nom.' },
    { nom: 'Chef de bande', texte: 'Quatre gars t\'attendent en bas. Ils veulent du matériel, pas des promesses.' },
    { nom: 'Trafiquant', texte: 'Ta marchandise passe les frontières plus facilement que toi.' },
    { nom: 'Caïd', texte: 'On baisse la musique quand tu entres. Puis on la remonte, un peu plus fort.' },
    { nom: 'Patron de clan', texte: 'Tu ne portes plus rien sur toi. D\'autres portent pour toi.' },
    { nom: 'Baron', texte: 'Des gens que tu n\'as jamais vus travaillent pour toi depuis des mois.' },
    { nom: 'Éminence grise', texte: 'La police cherche un homme de ta taille. Elle se trompe de quartier.' },
    { nom: 'Bras droit', texte: 'Le vieux ne décide plus rien sans te regarder d\'abord.' },
    { nom: 'Parrain', texte: 'La ville est à toi. On t\'embrasse la main, et on compte tes doigts.' },
  ];

  // affaires : 8 milieux x 3, dans l'ordre de MILIEUX
  const VILLES = [
    { id: 'marseille', nom: 'Marseille', annee: 1993, famille: 'La maison mère. Ta chambre est restée comme tu l\'avais laissée, trappe comprise.', dore: 'scooter doré', dame: 'Mme Silva', devise: 'F', gen: 1, prix: 1, expo: 1, bonus: {},
      regle: 'Aucune règle particulière. C\'est là que tout commence.',
      affaires: ['Guetteurs', 'Coin de deal', 'Appartement planque', 'Vol de scooters', 'Garage maquilleur', 'Équipe de braqueurs',
        'Cigarettes sous le manteau', 'Hangar au port', 'Cargo de nuit', 'Bar à pastis', 'Cabaret', 'Discothèque du littoral',
        'Bonneteau', 'Machines à sous', 'Cercle de jeu', 'Faux papiers', 'Atelier de billets', 'Faussaire de tableaux',
        'Écoutes téléphoniques', 'Pirates du minitel', 'Fichiers bancaires', 'Marchés truqués', 'Promoteur immobilier', 'Banque suisse'] },
    { id: 'chicago', nom: 'Chicago', annee: 1929, famille: 'Du côté des arrière-grands-parents. Officiellement, une épicerie.', dore: 'cabriolet doré', dame: 'Mme O\'Hara', devise: '$', gen: 2, prix: 1.8, expo: 1, bonus: { contrebande: 1.5, nuit: 1.5, cyber: 0.5 },
      regle: 'Prohibition : contrebande et nuit +50 %, réseau ÷2.',
      affaires: ['Crieurs de journaux', 'Ruelle à flasques', 'Arrière-boutique', 'Vol de Ford T', 'Atelier de carrosserie', 'Gang des banques',
        'Bière du Canada', 'Distillerie clandestine', 'Convoi du lac', 'Speakeasy', 'Club de jazz', 'Grand hôtel',
        'Paris de rue', 'Salle de billard', 'Champ de courses', 'Fausses ordonnances', 'Presse à dollars', 'Titres falsifiés',
        'Standardistes', 'Télégraphe détourné', 'Tuyaux de la Bourse', 'Syndicat des dockers', 'Abattoirs', 'Mairie'] },
    { id: 'miami', nom: 'Miami', annee: 1986, famille: 'La branche dont on ne parle pas à table.', dore: 'scooter doré', dame: 'Mme Ortega', devise: '$', gen: 3, prix: 2.6, expo: 1.35, bonus: { rue: 1.5, casse: 1.3, contrebande: 1.3 },
      regle: 'Argent facile : rue +50 %, casse et contrebande +30 %, mais la chaleur monte 35 % plus haut.',
      affaires: ['Vendeurs de plage', 'Parking du front de mer', 'Villa louée', 'Vol de décapotables', 'Casse automobile', 'Pillards de yachts',
        'Hors-bord', 'Piste dans les marais', 'Avions de nuit', 'Bar à cocktails', 'Club néon', 'Palace Art déco',
        'Paris sportifs', 'Combats de boxe', 'Casino flottant', 'Permis bidon', 'Montres contrefaites', 'Galerie complaisante',
        'Bipeurs', 'Cartes clonées', 'Serveurs piratés', 'Agence immobilière', 'Compagnie aérienne', 'Banque des îles'] },
    { id: 'tokyo', nom: 'Tokyo', annee: 1999, famille: 'Quelqu\'un devait y faire un stage de trois mois. C\'était il y a longtemps.', dore: 'scooter doré', dame: 'Mme Sato', devise: '¥', gen: 4, prix: 3.5, expo: 0.8, bonus: { jeu: 1.8, cols: 1.3, rue: 0.5 },
      regle: 'Code d\'honneur : jeu +80 %, cols blancs +30 %, rue ÷2. La chaleur monte 20 % moins haut.',
      affaires: ['Rabatteurs', 'Ruelle de Kabukicho', 'Studio discret', 'Vol de scooters', 'Atelier de tuning', 'Perceurs de coffres',
        'Électronique importée', 'Quai de Yokohama', 'Porte-conteneurs', 'Karaoké', 'Bar à hôtes', 'Tour de clubs',
        'Salle de pachinko', 'Mah-jong clandestin', 'Paris du sumo', 'Faux tampons', 'Sacs de luxe copiés', 'Estampes refaites',
        'Forums cachés', 'Salle de serveurs', 'Virus de commande', 'Extorsion d\'assemblées', 'Chantiers de la baie', 'Conglomérat'] },
    { id: 'neoparis', nom: 'Néo-Paris', annee: 2084, famille: 'Les petits-enfants, sous un autre dôme.', dore: 'scooter volant doré', dame: 'Mme Nova', devise: '₡', gen: 5, prix: 5, expo: 1.15, bonus: { cyber: 2, faux: 1.5, contrebande: 0.5 },
      regle: 'Tout est connecté : réseau ×2, faux +50 %, contrebande ÷2. La chaleur monte 15 % plus haut.',
      affaires: ['Drones guetteurs', 'Distributeur piraté', 'Capsule planque', 'Vol de taxis volants', 'Atelier d\'implants', 'Casseurs de coffres quantiques',
        'Eau pure', 'Tunnel du métro noyé', 'Ascenseur orbital', 'Bar à souvenirs', 'Club en apesanteur', 'Quartier holographique',
        'Dés truqués', 'Courses de drones', 'Casino virtuel', 'Fausses identités', 'Visages de rechange', 'Clones d\'artistes',
        'Botnet', 'Voleurs de rêves', 'IA de contrebande', 'Lobby', 'Arrondissement privé', 'Banque centrale'] },
  ];

  /* La marchandise, vendue quartier par quartier. Joue sur la rue et, à moitié, sur la contrebande.
     gain et expo multiplient revenus et visibilité ; trace s'ajoute au dossier à chaque descente.
     noms : un par ville, dans l'ordre de VILLES. */
  const PRODUITS = [
    { id: 'herbe', rang: 0, gain: 1, expo: 1, trace: 0, texte: 'Le quartier ferme les yeux. Ça paie le loyer, pas plus.',
      noms: ['de l\'herbe', 'de la bière', 'de l\'herbe', 'de l\'herbe', 'de l\'herbe de synthèse'] },
    { id: 'shit', rang: 0, gain: 1.2, expo: 1.15, trace: 0, texte: 'Se cache mieux, se vend plus vite, et revient chaque vendredi.',
      noms: ['du shit', 'du gin de baignoire', 'du haschich', 'du shit', 'du shit orbital'] },
    { id: 'cachets', rang: 1, gain: 1.5, expo: 1.35, trace: 2, texte: 'Une clientèle de fêtards, bruyante et fidèle.',
      noms: ['de l\'ecstasy', 'du whisky', 'des cachets', 'de l\'ecstasy', 'des bonbons à rêves'] },
    { id: 'coke', rang: 2, dure: true, gain: 2.2, expo: 1.8, trace: 5, texte: 'Les beaux quartiers t\'appellent enfin. Les stups aussi.',
      noms: ['de la cocaïne', 'de l\'opium', 'de la cocaïne', 'de la cocaïne', 'de la neige bleue'] },
    { id: 'heroine', rang: 3, dure: true, gain: 2.8, expo: 2.4, trace: 8, texte: 'Énormément d\'argent. Le quartier, lui, ne te pardonne pas.',
      noms: ['de l\'héroïne', 'de la morphine', 'de l\'héroïne', 'de l\'héroïne', 'du souvenir pur'] },
    { id: 'crack', rang: 5, dure: true, gain: 3.5, expo: 3, trace: 12, texte: 'Rien ne rapporte autant, rien ne détruit autant. Chaque descente pèse lourd.',
      noms: ['du crack', 'de l\'héroïne', 'du crack', 'de la meth', 'du vide liquide'] },
  ];

  /* Les quartiers où l'on vend, un produit chacun.
     clients : part de la clientèle qui achète, par produit et dans l'ordre de PRODUITS (1 = clientèle normale). */
  const QUARTIERS = [
    { id: 'cite', rang: 0, clients: [1, 1.2, 0.5, 0.3, 0.15, 0.1], texte: 'Des habitués et des familles. Pas de drogue dure devant les petits.',
      noms: ['La cité', 'Le West Side', 'Les motels', 'La banlieue nord', 'Les tours basses'] },
    { id: 'campus', rang: 1, clients: [1.1, 1, 1.1, 0.35, 0.1, 0.05], texte: 'Des étudiants curieux, mais que le dur fait fuir.',
      noms: ['La fac', 'Le campus', 'Le campus', 'Shibuya', 'L\'académie'] },
    { id: 'boites', rang: 2, clients: [0.4, 0.4, 1.3, 1, 0.2, 0.15], texte: 'On y danse jusqu\'à midi. Il faut tenir.',
      noms: ['Les boîtes du port', 'Les clubs de jazz', 'Ocean Drive', 'Kabukicho', 'Les niveaux néon'] },
    { id: 'friche', rang: 3, clients: [0.3, 0.5, 0.3, 0.3, 1, 1.1], texte: 'Ceux que la ville a oubliés. Ils prennent ce qu\'il y a de plus fort.',
      noms: ['La friche', 'Les abattoirs', 'Les docks', 'Le port', 'La zone inondée'] },
    { id: 'beaux', rang: 4, clients: [0.5, 0.4, 0.6, 1.4, 0.4, 0.05], texte: 'Paient cher, exigent du haut de gamme et de la discrétion.',
      noms: ['Les beaux quartiers', 'La Gold Coast', 'Les villas', 'Ginza', 'Les dômes'] },
  ];

  // x : affaire (0 à 23) dont le commerce reprend l'échelle de prix ; son rang est celui de cette affaire.
  // noms : facultatif, un par ville, dans l'ordre de VILLES.
  const FACADES = [
    { id: 'laverie', x: 0, nom: 'Laverie', texte: 'Des tambours qui tournent à vide toute la nuit.' },
    { id: 'kebab', x: 1, nom: 'Kebab', texte: 'La broche tourne jour et nuit. La caisse enregistreuse aussi.',
      noms: ['Kebab', 'Delicatessen', 'Kebab de la plage', 'Kebab de Shinjuku', 'Kebab moléculaire'] },
    { id: 'snack', x: 3, nom: 'Snack', texte: 'Trois clients, quatre cents additions.' },
    { id: 'barber', x: 4, nom: 'Barber shop', texte: 'Six fauteuils, douze barbiers, zéro client. Le dégradé est à cent balles.' },
    { id: 'lavage', x: 6, nom: 'Lavage auto', texte: 'La même voiture passe douze fois par jour.' },
    { id: 'salon', x: 9, nom: 'Salon de coiffure', texte: 'Coupes au prix du marché, si le marché était fou.' },
    { id: 'restaurant', x: 12, nom: 'Restaurant étoilé', texte: 'La cave vaut plus cher que l\'immeuble.' },
    { id: 'galerie', x: 15, nom: 'Galerie d\'art', texte: 'Un point rouge sur une toile blanche, vendue deux fois.' },
    { id: 'club', x: 18, nom: 'Club de football', texte: 'Un avant-centre que personne n\'a jamais vu jouer.' },
    { id: 'fondation', x: 21, nom: 'Fondation caritative', texte: 'Les enfants sourient sur la brochure.' },
  ];

  /* Placements : on mise de l'argent sale, il ressort propre (ou pas).
     issues = [chance, multiplicateur] pour carton et correct ; le reste est un bide (x bide, et une trace au dossier).
     jours : la plus grosse mise acceptée, en jours de recettes normales. noms : un par ville, dans l'ordre de VILLES. */
  const PLACEMENTS = [
    { id: 'musique', rang: 0, duree: 1200, jours: 2, carton: [0.2, 2], correct: [0.45, 0.7], bide: 0.1, trace: 5,
      noms: ['Rappeur du quartier', 'Trompettiste de jazz', 'Groupe de rap de Miami', 'Idole pop', 'Rappeur holographique'],
      textes: ['Disque d\'or. La moitié des exemplaires est dans ton garage.', 'Il passe à la radio, tard, mais il passe.', 'L\'album s\'est vendu à sa mère. Le fisc a trouvé ça louche.'] },
    { id: 'boxe', rang: 1, duree: 2700, jours: 2, carton: [0.1, 1.5], correct: [0.8, 0.75], bide: 0.3, trace: 4,
      noms: ['Club de boxe', 'Salle de boxe', 'Salle de musculation', 'Écurie de sumo', 'Ligue de combats augmentés'],
      textes: ['Ton poulain est champion. Il te dédie la ceinture.', 'Beaucoup de licenciés, dont certains existent.', 'Il s\'est couché au premier round. Tu n\'avais rien demandé.'] },
    { id: 'mode', rang: 2, duree: 5400, jours: 3, carton: [0.25, 1.8], correct: [0.4, 0.75], bide: 0.2, trace: 7,
      noms: ['Marque de survêtements', 'Chapellerie', 'Marque de maillots de bain', 'Marque de streetwear', 'Vêtements à humeur variable'],
      textes: ['Toute la ville porte ton logo, police comprise.', 'Le stock s\'écoule, surtout sur le papier.', 'Les coutures ont lâché. Un inspecteur aussi en a acheté un.'] },
    { id: 'film', rang: 3, duree: 9000, jours: 3, carton: [0.2, 2.6], correct: [0.4, 0.7], bide: 0.1, trace: 9,
      noms: ['Film policier', 'Film muet', 'Série de flics en veste blanche', 'Film de yakuzas', 'Film à souvenirs'],
      textes: ['Prix de la mise en scène. Tu remercies ta mère.', 'Trois semaines à l\'affiche dans des salles à toi.', 'Le scénario était inspiré de faits réels. Trop réels.'] },
    { id: 'course', rang: 4, duree: 14400, jours: 3, carton: [0.3, 1.9], correct: [0.35, 0.8], bide: 0.2, trace: 8,
      noms: ['Écurie de rallye', 'Chevaux de course', 'Équipe de hors-bord', 'Courses de drift', 'Écurie de drones'],
      textes: ['Première place. Le champagne est déclaré, pour une fois.', 'Au milieu du classement, là où personne ne regarde.', 'Abandon au premier virage. Les pièces étaient volées.'] },
    { id: 'festival', rang: 5, duree: 21600, jours: 4, carton: [0.25, 2.2], correct: [0.45, 0.8], bide: 0.15, trace: 10,
      noms: ['Festival de rap', 'Bal de charité', 'Festival sur la plage', 'Festival de feux d\'artifice', 'Concert en orbite'],
      textes: ['Cent mille entrées, et presque autant de spectateurs.', 'Il a plu, mais la billetterie, elle, n\'a pas pris l\'eau.', 'Annulé. On cherche encore qui a vendu les billets.'] },
    { id: 'jeune', rang: 6, duree: 28800, jours: 4, carton: [0.15, 3.6], correct: [0.35, 0.9], bide: 0.05, trace: 10,
      noms: ['Start-up internet', 'Compagnie d\'aviation', 'Fabricant d\'ordinateurs', 'Console de jeux', 'Start-up de téléportation'],
      textes: ['Rachetée une fortune. Personne ne sait ce qu\'elle faisait.', 'Elle ne gagne rien, mais elle le fait très proprement.', 'Le fondateur a disparu avec la machine à café et le reste.'] },
    { id: 'palace', rang: 7, duree: 43200, jours: 5, carton: [0.2, 1.8], correct: [0.65, 0.95], bide: 0.4, trace: 12,
      noms: ['Palace sur la Corniche', 'Gratte-ciel', 'Île privée', 'Tour de Ginza', 'Hôtel lunaire'],
      textes: ['Complet pour dix ans, au triple du prix.', 'Des chambres vides, réglées d\'avance.', 'Le permis de construire était de Madame Encre.'] },
  ];

  const CONTACTS = [
    { id: 'agent', nom: 'Agent de quartier', rang: 1, texte: 'Il regarde ailleurs, et il regarde bien.' },
    { id: 'greffier', nom: 'Greffier', rang: 2, texte: 'Les dossiers se perdent plus vite qu\'ils ne s\'ouvrent.' },
    { id: 'commissaire', nom: 'Adjoint {duflic}', rang: 4, texte: 'Il sait perdre une adresse, si on l\'appelle à temps.' },
    { id: 'journaliste', nom: 'Rédacteur en chef', rang: 5, texte: 'En première page, toujours quelqu\'un d\'autre.' },
    { id: 'juge', nom: 'Juge', rang: 7, texte: 'Un vice de procédure par affaire. Il en fait collection.' },
  ];

  const HOMMES = [
    { id: 'momo', nom: 'Momo la Puce', milieu: 'rue', texte: 'Quinze ans de trottoir, connaît chaque porche.' },
    { id: 'vera', nom: 'Véra Pied-de-biche', milieu: 'casse', texte: 'N\'a jamais rencontré une serrure sympathique.' },
    { id: 'capitaine', nom: 'Le Capitaine', milieu: 'contrebande', texte: 'Radié de la marine, jamais de la mer.' },
    { id: 'lola', nom: 'Lola Minuit', milieu: 'nuit', texte: 'Tient douze établissements et autant de secrets.' },
    { id: 'croupier', nom: 'Neuf-de-Pique', milieu: 'jeu', texte: 'Perd uniquement quand on le lui demande.' },
    { id: 'encre', nom: 'Madame Encre', milieu: 'faux', texte: 'Sa signature n\'existe pas. La tienne, elle la fait très bien.' },
    { id: 'zero', nom: 'Zéro', milieu: 'cyber', texte: 'Personne n\'a vu son visage, pas même sa mère.' },
    { id: 'notaire', nom: 'Le Notaire', milieu: 'cols', texte: 'Tout est légal, puisqu\'il l\'a écrit.' },
  ];

  // duree et gain en secondes (le gain = secondes de revenus)
  const COUPS = [
    { id: 'recette', nom: 'La recette du tabac', milieu: 'rue', duree: 120, gain: 30, chance: 0.9, chaleur: 4 },
    { id: 'fourgon', nom: 'Le fourgon du mardi', milieu: 'casse', duree: 600, gain: 120, chance: 0.75, chaleur: 12 },
    { id: 'container', nom: 'Le conteneur fantôme', milieu: 'contrebande', duree: 1500, gain: 270, chance: 0.8, chaleur: 9 },
    { id: 'gala', nom: 'Le vestiaire du gala', milieu: 'nuit', duree: 2700, gain: 420, chance: 0.75, chaleur: 8 },
    { id: 'coffre', nom: 'La chambre forte du casino', milieu: 'jeu', duree: 5400, gain: 700, chance: 0.6, chaleur: 20 },
    { id: 'musee', nom: 'La toile du musée', milieu: 'faux', duree: 10800, gain: 1100, chance: 0.7, chaleur: 15 },
    { id: 'virement', nom: 'Le virement de trop', milieu: 'cyber', duree: 21600, gain: 1700, chance: 0.65, chaleur: 18 },
    { id: 'opa', nom: 'L\'OPA nocturne', milieu: 'cols', duree: 36000, gain: 2400, chance: 0.7, chaleur: 15 },
  ];

  /* Effets : sale/propre en secondes de revenus (60 = un jour), chaleur en points,
     loyaute [homme, points], mult [facteur, secondes]. p = chance de réussite.
     dossier, sur l'appel lui-même : n'arrive qu'à partir de ce dossier. sauf : les villes où il n'aurait aucun sens. */
  const EVENEMENTS = [
    { id: 'cousin', rang: 0, qui: 'Ta tante', texte: 'Ton cousin sort de prison vendredi. Il cherche du travail. N\'importe quoi, elle précise.', choix: [
      { nom: 'Le prendre avec toi', p: 0.6, ok: { r: 'Il bosse dur et ne parle pas. La famille a du bon.', mult: [1.25, 180] }, ko: { r: 'Il a parlé de toi à tout le bar. Fièrement.', chaleur: 12 } },
      { nom: 'Lui donner une enveloppe', ok: { r: 'Ta tante pleure au téléphone. Tu es un bon garçon.', sale: -40, chaleur: -6 } }] },
    { id: 'patrouille', rang: 0, qui: 'Un guetteur', texte: 'Une voiture banalisée tourne depuis ce matin. Deux types, un seul journal.', choix: [
      { nom: 'Fermer une heure', ok: { r: 'Ils repartent bredouilles. Toi aussi.', mult: [0.5, 60], chaleur: -15 } },
      { nom: 'Continuer comme si de rien', p: 0.5, ok: { r: 'Ils attendaient le voisin du troisième.', sale: 60 }, ko: { r: 'C\'était bien pour toi.', chaleur: 20 } }] },
    { id: 'sac', rang: 0, qui: 'Le gardien de la gare', texte: 'Un sac de sport dort à la consigne depuis trois semaines. Il pèse lourd.', choix: [
      { nom: 'Ouvrir le sac', p: 0.7, ok: { r: 'Des billets, en vrac, sans propriétaire.', sale: 150 }, ko: { r: 'Des boules de pétanque, et deux inspecteurs derrière le casier.', chaleur: 16 } },
      { nom: 'Le laisser où il est', ok: { r: 'Le lendemain, la gare est pleine de policiers. Bien vu.', chaleur: -8 } }] },
    { id: 'rival', rang: 1, qui: 'Les frères Casta', texte: 'Ils ont planté leurs gars à deux rues de chez toi. Ils disent que la rue est à tout le monde.', choix: [
      { nom: 'Les chasser', p: 0.6, ok: { r: 'Leur coin est à toi, avec les clients.', mult: [1.5, 180], chaleur: 10 }, ko: { r: 'Ils étaient plus nombreux. La police aussi.', sale: -90, chaleur: 15 } },
      { nom: 'Partager le trottoir', ok: { r: 'On se serre la main. Longtemps, en se regardant.', sale: 45 } }] },
    { id: 'gala', rang: 1, qui: 'Le curé', texte: 'Le toit de l\'église fuit. Il ne demande rien. Il le dit juste devant toi.', choix: [
      { nom: 'Payer le toit', ok: { r: 'Le quartier s\'en souviendra le jour où l\'on posera des questions.', propre: -60, chaleur: -20 } },
      { nom: 'Offrir un seau', ok: { r: 'Il te remercie, en regardant le ciel.', chaleur: 3 } }] },
    { id: 'douanes', rang: 2, qui: 'Un docker', texte: 'Contrôle surprise au quai 4. Ta caisse est au quai 4.', choix: [
      { nom: 'Acheter le douanier', ok: { r: 'Il compte vite, et il tamponne plus vite encore.', propre: -60, mult: [1.25, 240] } },
      { nom: 'Jeter la caisse à l\'eau', ok: { r: 'Les poissons passent une excellente semaine.', sale: -60, chaleur: -10 } },
      { nom: 'Tenter le bluff', p: 0.45, ok: { r: '« Pièces détachées. » Il a hoché la tête.', sale: 240 }, ko: { r: 'Il a demandé des pièces détachées de quoi.', sale: -120, chaleur: 18 } }] },
    { id: 'balance', rang: 2, qui: 'Un avocat', texte: 'Un des tiens négocie avec le procureur. Il ne sait pas lequel, mais il connaît le tarif.', choix: [
      { nom: 'Payer pour le nom', ok: { r: 'Le bavard déménage loin, et vite.', propre: -90, chaleur: -25 } },
      { nom: 'Attendre qu\'il se trahisse', p: 0.5, ok: { r: 'Il a craqué tout seul, et t\'a tout rendu.', sale: 120 }, ko: { r: 'Il a craqué, mais au commissariat.', chaleur: 25 } }] },
    { id: 'chanteur', rang: 3, qui: 'Une vedette', texte: 'La vedette du moment veut chanter chez toi. Son cachet est indécent.', choix: [
      { nom: 'Signer le chèque', p: 0.7, ok: { r: 'Salle comble, trois soirs de suite.', propre: -60, mult: [1.75, 240] }, ko: { r: 'Extinction de voix. Le chèque, lui, est passé.', propre: -60 } },
      { nom: 'Refuser poliment', ok: { r: 'La chanson suivante parle de toi. Pas en bien.', chaleur: 5 } }] },
    { id: 'journal', rang: 3, qui: 'Une journaliste', texte: 'Elle écrit un portrait de toi. Elle a de bonnes photos et une question.', choix: [
      { nom: 'Accorder l\'entretien', p: 0.5, ok: { r: '« Un entrepreneur discret. » Tu encadres l\'article.', mult: [1.3, 300], chaleur: -8 }, ko: { r: 'Elle a surtout publié les photos.', chaleur: 22 } },
      { nom: 'Acheter les photos', ok: { r: 'Les négatifs brûlent bien.', propre: -80, chaleur: -12 } }] },
    { id: 'tricheur', rang: 4, qui: 'La caisse du cercle', texte: 'Un client gagne depuis six heures. Il commande de l\'eau.', choix: [
      { nom: 'L\'embaucher', ok: { r: 'Il gagne toujours, mais pour toi.', sale: -45, mult: [1.4, 300] } },
      { nom: 'Changer le jeu de cartes', p: 0.65, ok: { r: 'Sa chance tourne à la troisième donne.', sale: 200 }, ko: { r: 'Il gagne encore. Il te laisse un pourboire.', sale: -120 } }] },
    { id: 'expert', rang: 5, qui: 'Un musée', texte: 'Ils veulent faire expertiser la toile que tu leur as prêtée. Celle que Madame Encre a finie mardi.', choix: [
      { nom: 'Choisir l\'expert toi-même', ok: { r: '« Une œuvre majeure. » Elle prend de la valeur.', propre: -100, mult: [1.5, 300] } },
      { nom: 'Faire voler la toile', p: 0.6, ok: { r: 'L\'assurance rembourse un faux au prix du vrai.', propre: 200, chaleur: 8 }, ko: { r: 'L\'alarme, elle, était authentique.', chaleur: 24 } }] },
    { id: 'taupe', rang: 5, qui: 'L\'adjoint {duflic}', texte: 'Les stups ont infiltré quelqu\'un chez toi. Il te vend l\'information, pas l\'amitié.', choix: [
      { nom: 'Payer', ok: { r: 'Tu nourris la taupe de fausses adresses.', propre: -90, chaleur: -30 } },
      { nom: 'Changer toutes les planques', ok: { r: 'Une nuit de camions. Au matin, plus rien.', mult: [0.6, 120], chaleur: -20 } }] },
    { id: 'panne', rang: 6, sauf: ['chicago'], qui: 'Un inconnu', texte: 'Il a tes comptes sur une disquette. Il demande une somme ronde, et il est poli.', choix: [
      { nom: 'Verser la somme', ok: { r: 'Il tient parole. C\'est presque décevant.', propre: -120 } },
      { nom: 'Remonter la piste', p: 0.55, ok: { r: 'C\'était un étudiant. Il travaille pour toi depuis ce matin.', mult: [1.6, 300] }, ko: { r: 'Il a envoyé une copie au ministère.', chaleur: 30 } }] },
    { id: 'elections', rang: 7, qui: 'Un candidat', texte: 'Il lui manque des affiches, des voix et des scrupules. Tu peux fournir les deux premiers.', choix: [
      { nom: 'Financer sa campagne', p: 0.7, ok: { r: 'Élu au premier tour. Il te doit tout.', propre: -120, mult: [2, 300], chaleur: -20 }, ko: { r: 'Battu. Il écrit ses mémoires, tu es au chapitre 4.', propre: -120, chaleur: 10 } },
      { nom: 'Financer son adversaire', p: 0.5, ok: { r: 'Un outsider élu : ça coûtait moins cher.', propre: -40, mult: [1.5, 300] }, ko: { r: 'Le vainqueur a appris pour les affiches d\'en face.', chaleur: 20 } }] },
    { id: 'diner', rang: 7, qui: 'Les autres familles', texte: 'Un dîner, cinq chaises, une nappe blanche. Ils insistent pour que tu viennes seul.', choix: [
      { nom: 'Y aller seul', p: 0.6, ok: { r: 'Au dessert, ils se partagent les restes. Tu prends le plat.', sale: 300 }, ko: { r: 'Tu ressors par la cuisine, plus léger.', sale: -150 } },
      { nom: 'Envoyer des fleurs', ok: { r: 'Ils ont compté les roses. Nombre pair.', chaleur: -5, sale: -30 } }] },
    { id: 'scooter', rang: 0, qui: 'Un voisin bien informé', texte: 'Il y a un {dore} garé devant l\'épicerie. Plaqué or, du guidon au pot. Les clés sont dessus.', choix: [
      { nom: 'Le voler tout de suite', p: 0.55, ok: { r: 'Tu traverses la ville sur un {dore}. Le receleur en pleure de joie.', sale: 240, chaleur: 6 }, ko: { r: 'Un {dore}, ça se repère de loin. Surtout avec toi dessus.', chaleur: 22 } },
      { nom: 'Attendre la nuit', p: 0.8, ok: { r: 'Revendu en pièces avant l\'aube. Chacune brillait.', sale: 120 }, ko: { r: 'Quelqu\'un avait eu la même idée, et la police aussi.', chaleur: 14 } },
      { nom: 'Demander à qui il est', ok: { r: 'À quelqu\'un de très susceptible. Il apprécie que tu aies demandé.', sale: 40, chaleur: -5 } }] },
    { id: 'coupe', rang: 0, qui: 'Un client', texte: 'Ta dernière livraison a un goût bizarre, dit-il. Il n\'est pas le seul à le dire.', choix: [
      { nom: 'Jeter le lot', ok: { r: 'Tu perds de l\'argent, pas ta réputation.', sale: -45, chaleur: -5 } },
      { nom: 'Écouler quand même', p: 0.45, ok: { r: 'Personne n\'a réclamé. Cette fois.', sale: 90 }, ko: { r: 'Trois clients à l\'hôpital, et ils ont donné ton prénom.', chaleur: 22 } }] },
    { id: 'voisins', rang: 0, qui: 'Une voisine du troisième', texte: 'Elle en a assez du passage dans le hall. Elle a un carnet, avec les heures.', choix: [
      { nom: 'Déplacer le point de vente', ok: { r: 'Le hall est calme. La caisse aussi, un moment.', mult: [0.7, 90], chaleur: -12 } },
      { nom: 'Lui monter ses courses', ok: { r: 'Elle garde le carnet, mais elle a cessé d\'écrire.', sale: -30, chaleur: -5 } },
      { nom: 'L\'ignorer', p: 0.4, ok: { r: 'Elle s\'est lassée la première.' }, ko: { r: 'Le carnet est au commissariat.', chaleur: 15 } }] },
    { id: 'fournisseur', rang: 1, qui: 'Ton fournisseur', texte: 'Il augmente ses prix. Il dit que c\'est la route, la guerre, la météo.', choix: [
      { nom: 'Payer', ok: { r: 'Il te garde la meilleure part du lot.', sale: -75, mult: [1.3, 240] } },
      { nom: 'Passer par son concurrent', p: 0.6, ok: { r: 'Moins cher, et meilleur.', mult: [1.5, 240] }, ko: { r: 'Le concurrent était un policier très patient.', chaleur: 24 } }] },
    { id: 'overdose', rang: 2, dure: true, qui: 'Un guetteur', texte: 'Quelqu\'un du bloc est aux urgences. Il achetait chez toi.', choix: [
      { nom: 'Payer les soins, sans le dire', ok: { r: 'Il s\'en sort. Sa mère a compris. Elle ne te salue plus.', propre: -90, dossier: -5 } },
      { nom: 'Arrêter la vente quelques jours', ok: { r: 'Le bloc respire un peu. Toi, tu comptes les pertes.', mult: [0.5, 180], chaleur: -15 } },
      { nom: 'Faire comme si de rien n\'était', p: 0.3, ok: { r: 'Personne n\'a parlé. Personne ne t\'a regardé non plus.' }, ko: { r: 'Sa mère, elle, est allée parler au juge.', chaleur: 30 } }] },
    { id: 'chimiste', rang: 3, dure: true, qui: 'Un étudiant en chimie', texte: 'Il prétend pouvoir doubler tes marges. Il a des lunettes et aucun ami.', choix: [
      { nom: 'L\'engager', p: 0.6, ok: { r: 'Il tenait parole. Il lui faut juste une meilleure hotte.', propre: -60, mult: [1.75, 300] }, ko: { r: 'Le garage a brûlé. On l\'a vu depuis la préfecture.', propre: -60, chaleur: 28 } },
      { nom: 'Le renvoyer à ses examens', ok: { r: 'Il aura mention bien.', chaleur: -4 } }] },
    { id: 'livreur', rang: 0, sauf: ['chicago'], qui: 'Un livreur', texte: 'Il s\'est trompé d\'adresse. Il y a quarante téléviseurs dans ton hall, et il attend une signature.', choix: [
      { nom: 'Signer d\'un autre nom', p: 0.65, ok: { r: 'Quarante télés, revendues avant le journal de vingt heures.', sale: 130 }, ko: { r: 'Il a recopié le nom sur la boîte aux lettres. Le tien.', chaleur: 14 } },
      { nom: 'Lui donner la bonne adresse', ok: { r: 'Il te doit un café, et il dit du bien de toi dans toute la zone.', chaleur: -6 } }] },
    { id: 'tisane', rang: 0, qui: 'Ta grand-mère', texte: 'Elle a trouvé un sachet dans ta veste. Elle croit que c\'est de la verveine, et elle a invité ses amies.', choix: [
      { nom: 'Y courir', ok: { r: 'Quatre dames très détendues et une belote sans fin. Personne n\'a rien dit.', sale: -20, chaleur: -4 } },
      { nom: 'La laisser servir', p: 0.5, ok: { r: 'Elles en redemandent. Et elles paient d\'avance.', mult: [1.25, 180] }, ko: { r: 'Le médecin de garde a posé beaucoup de questions.', chaleur: 15 } }] },
    { id: 'tuyau', rang: 0, qui: 'Un client', texte: 'Il n\'a pas d\'argent, mais il a un tuyau. Sixième course, le numéro 7.', choix: [
      { nom: 'Miser dessus', p: 0.4, ok: { r: 'Le 7 gagne d\'une oreille.', sale: 170 }, ko: { r: 'Le 7 court encore.', sale: -60, dossier: -6 } },
      { nom: 'Se faire payer en nature', ok: { r: 'Un grille-pain, presque neuf. Revendu dans l\'heure.', sale: 15 } }] },
    { id: 'cave', rang: 0, qui: 'Le gardien de l\'immeuble', texte: 'La porte de ta cave ne ferme plus. Il l\'a vu. Il a vu aussi ce qu\'il y a derrière.', choix: [
      { nom: 'Changer la serrure, et lui donner un double', ok: { r: 'Il dort mieux depuis qu\'il a un secret.', sale: -40 } },
      { nom: 'Tout déplacer cette nuit', ok: { r: 'Onze voyages en ascenseur. L\'ascenseur se souvient de toi.', mult: [0.7, 120], chaleur: -10 } },
      { nom: 'Lui dire qu\'il n\'a rien vu', p: 0.5, ok: { r: 'Il a de très mauvais yeux, finalement.' }, ko: { r: 'Il voit très mal, mais il écrit très bien. À la mairie.', chaleur: 12 } }] },
    { id: 'controle', rang: 1, qui: 'Un guetteur', texte: 'Contrôle routier à la sortie du tunnel. Ta voiture est la quatrième de la file.', choix: [
      { nom: 'Faire demi-tour', p: 0.5, ok: { r: 'Ils n\'ont pas bougé. Il faisait froid.' }, ko: { r: 'Ils avaient quelqu\'un exprès pour ceux qui font demi-tour.', chaleur: 16 } },
      { nom: 'Attendre ton tour, papiers en main', p: 0.75, ok: { r: '« Bonne route. » Tu as roulé à trente jusqu\'à la maison.', chaleur: -4 }, ko: { r: 'Ils ont ouvert le coffre.', sale: -90 } },
      { nom: 'Abandonner la voiture', ok: { r: 'Elle est sûrement très bien là où elle est.', sale: -70, chaleur: -6 } }] },
    { id: 'assureur', rang: 1, qui: 'Un assureur', texte: 'Il assure tes locaux contre le feu. Il précise qu\'il pense beaucoup au feu, ces temps-ci.', choix: [
      { nom: 'Payer la prime', ok: { r: 'Il a cessé d\'y penser.', sale: -70 } },
      { nom: 'Lui parler d\'accidents de voiture', p: 0.6, ok: { r: 'Il a résilié lui-même, et laissé un cadeau d\'adieu.', sale: 70 }, ko: { r: 'Les pompiers étaient déjà en bas. Lui aussi.', sale: -110, chaleur: 10 } }] },
    { id: 'maillots', rang: 1, qui: 'Le président du club', texte: 'Il lui manque un gardien de but pour dimanche, et un sponsor pour la saison.', choix: [
      { nom: 'Payer les maillots', ok: { r: 'Ton nom est dans leur dos. Il est même bien écrit.', propre: -60, chaleur: -12 } },
      { nom: 'Parier contre eux', p: 0.55, ok: { r: 'Quatre à zéro. Le gardien n\'est jamais venu.', sale: 130 }, ko: { r: 'Match nul. Tout le monde est fâché, toi compris.', sale: -60, dossier: -6 } }] },
    { id: 'recommande', rang: 1, dossier: 10, qui: 'Le facteur', texte: 'Une lettre du tribunal, à ton nom. Il te la montre de loin, par politesse.', choix: [
      { nom: 'Ne pas être là', p: 0.6, ok: { r: '« N\'habite pas à l\'adresse. » C\'est écrit, donc c\'est vrai.', dossier: -5 }, ko: { r: 'Il sonne toujours deux fois. La deuxième, il était accompagné.', chaleur: 6 } },
      { nom: 'Signer, et y aller', ok: { r: 'Convoqué comme témoin. Tu n\'as rien vu, et tu l\'as très bien raconté.', propre: -60, dossier: -3 } }] },
    { id: 'filature', rang: 1, dossier: 30, qui: 'Un homme transi', texte: 'Il te suit depuis lundi. Il a froid, il a faim, et il t\'a perdu deux fois. Il aimerait que tu marches moins vite.', choix: [
      { nom: 'Lui apporter un café', p: 0.6, ok: { r: 'Il a écrit « rien à signaler ». Avec ton stylo.', dossier: -8 }, ko: { r: 'Il a gardé le gobelet, et mis un nom dessus.' } },
      { nom: 'Le promener toute la nuit', ok: { r: 'Vingt-deux kilomètres. Il a demandé sa mutation.', mult: [0.8, 120], chaleur: -12 } }] },
    { id: 'perroquets', rang: 2, qui: 'Un marin', texte: 'La marchandise est arrivée. Avec des passagers : onze perroquets, et ils répètent tout.', choix: [
      { nom: 'Les vendre vite', p: 0.6, ok: { r: 'Onze clients ravis, et onze oiseaux qui récitent tes prix.', sale: 140 }, ko: { r: 'L\'un d\'eux a donné une adresse. La tienne.', chaleur: 18 } },
      { nom: 'Les relâcher', ok: { r: 'Depuis, la colline a un accent.', sale: -20, chaleur: -6 } }] },
    { id: 'banquier', rang: 2, qui: 'Un banquier', texte: 'Il trouve ton compte très vivant. Il propose un déjeuner, et un coffre sans numéro.', choix: [
      { nom: 'Prendre le coffre', ok: { r: 'Le coffre n\'a pas de numéro. Le banquier, lui, a un tarif.', propre: -80, dossier: -5 } },
      { nom: 'Lui confier une valise', p: 0.65, ok: { r: 'Une valise sale entre, une valise propre sort. Il n\'a rien ouvert.', sale: -120, propre: 280 }, ko: { r: 'La valise a été comptée deux fois. La seconde, par la police.', sale: -120, chaleur: 10 } },
      { nom: 'Accepter seulement le déjeuner', ok: { r: 'Le vin était bon. Il a parlé tout seul.', sale: 30 } }] },
    { id: 'conference', rang: 2, qui: 'Une école de commerce', texte: 'Ils cherchent un entrepreneur pour inspirer leurs étudiants. Ils n\'ont pas cherché longtemps.', choix: [
      { nom: 'Y aller', p: 0.7, ok: { r: 'Salle comble. Trois d\'entre eux ont demandé un poste.', mult: [1.25, 240] }, ko: { r: 'Une main s\'est levée : « Et votre chiffre d\'affaires ? » C\'était filmé.', chaleur: 14 } },
      { nom: 'Offrir une bibliothèque', ok: { r: 'Une étagère porte ton nom. Elle est vide, elle aussi.', propre: -60, chaleur: -10 } }] },
    { id: 'destockage', rang: 2, qui: 'Un confrère', texte: 'Il solde tout avant de partir en voyage. Il n\'a pas précisé pour combien d\'années.', choix: [
      { nom: 'Tout racheter', p: 0.65, ok: { r: 'Revendu avant qu\'il ait fini ses valises.', sale: 200 }, ko: { r: 'Son stock était surveillé depuis lundi.', sale: -100, chaleur: 16 } },
      { nom: 'En prendre un peu', ok: { r: 'Juste de quoi lui souhaiter bon voyage.', sale: 45 } }] },
    { id: 'syndicat', rang: 2, qui: 'Tes guetteurs', texte: 'Ils veulent une mutuelle, des tickets-restaurant, et qu\'on leur dise bonjour.', choix: [
      { nom: 'Dire oui à tout', ok: { r: 'Ils disent bonjour aussi. C\'est contagieux.', sale: -60, mult: [1.25, 240] } },
      { nom: 'Accorder le bonjour', p: 0.5, ok: { r: 'C\'était surtout ça, en fait.', mult: [1.25, 180] }, ko: { r: 'Grève. La rue est très calme, et très vide.', mult: [0.5, 120], dossier: -6 } }] },
    { id: 'broyeuse', rang: 2, dossier: 40, qui: 'Une greffière', texte: 'Ton dossier est sur son bureau, à côté de la broyeuse. Elle part en pause à midi.', choix: [
      { nom: 'Payer sa pause', p: 0.65, ok: { r: 'La pause a duré deux heures. La broyeuse aussi.', propre: -120, dossier: -15 }, ko: { r: 'Elle a broyé le mauvais. Un inconnu te remercie.', propre: -120 } },
      { nom: 'Lui souhaiter bon appétit', ok: { r: 'Elle a mangé devant. Il y a une tache page 12, la plus gênante.', dossier: -2 } }] },
    { id: 'campagne', rang: 2, dossier: 55, qui: 'Un témoin', texte: 'Il parle au juge demain. Il hésite entre la vérité et une maison de campagne.', choix: [
      { nom: 'La maison de campagne', ok: { r: 'Il a vu des poules, des pommiers, et rien d\'autre.', propre: -200, dossier: -12 } },
      { nom: 'La vérité, mais la tienne', p: 0.5, ok: { r: 'Il l\'a récitée sans une faute.', dossier: -15 }, ko: { r: 'Il a mélangé les deux versions dès la troisième question.', dossier: 4 } }] },
    { id: 'pompiers', rang: 3, qui: 'Le capitaine des pompiers', texte: 'Ta boîte est prévue pour deux cents personnes. Il en a compté neuf cents, puis il s\'est arrêté au bar.', choix: [
      { nom: 'Faire les travaux', ok: { r: 'Deux sorties de secours. Elles servent surtout à toi.', propre: -90, chaleur: -8 } },
      { nom: 'Lui offrir une table à l\'année', p: 0.65, ok: { r: 'Il compte beaucoup moins bien.', chaleur: -5, mult: [1.2, 180] }, ko: { r: 'Il ne boit pas. C\'était dans son rapport.', chaleur: 18 } }] },
    { id: 'voyante', rang: 3, qui: 'Une voyante', texte: 'Elle a vu ton avenir dans le marc de café. Elle te conseille de t\'asseoir.', choix: [
      { nom: 'Payer pour savoir', p: 0.5, ok: { r: '« Jeudi, ne dors pas chez toi. » Jeudi, ils sont venus.', sale: -40, chaleur: -20 }, ko: { r: '« Tu vas perdre de l\'argent. » Et elle a encaissé.', sale: -40, dossier: -6 } },
      { nom: 'Finir le café', ok: { r: 'Il était froid.' } }] },
    { id: 'tournage', rang: 3, qui: 'Une réalisatrice', texte: 'Elle tourne un film sur le milieu. Il lui manque quelqu\'un qui « fasse vrai » dans le rôle du méchant.', choix: [
      { nom: 'Jouer le rôle', p: 0.5, ok: { r: 'La critique est unanime : « On y croit. »', mult: [1.5, 240], chaleur: 6 }, ko: { r: 'On t\'a vu dans douze pays. Des victimes aussi.', chaleur: 22 } },
      { nom: 'Louer ton club pour le tournage', ok: { r: 'Ils ont trouvé le décor très convaincant.', sale: 60, chaleur: 3 } },
      { nom: 'Acheter le scénario', ok: { r: 'Il était beaucoup trop bien renseigné.', propre: -80, dossier: -4 } }] },
    { id: 'tonnes', rang: 3, qui: 'Un contrôleur des impôts', texte: 'Il a calculé : ta laverie lave onze tonnes de linge par jour. Il aimerait voir les machines tourner.', choix: [
      { nom: 'Louer onze tonnes de draps', p: 0.7, ok: { r: 'Les draps de quatre hôtels. Il a même aidé à plier.', propre: -60, dossier: -6 }, ko: { r: 'Il a ouvert un hublot. Vide.', propre: -60, dossier: 4 } },
      { nom: 'Payer le redressement', ok: { r: 'Un chiffre rond, un tampon, une poignée de main molle.', propre: -180, dossier: -7 } }] },
    { id: 'mariage', rang: 3, qui: 'Les Anciens', texte: 'Grand mariage samedi. Ils t\'ont mis à la table des inconnus. Ou des témoins, ce n\'est pas clair.', choix: [
      { nom: 'Venir avec un très gros cadeau', ok: { r: 'On t\'a changé de table avant le fromage.', sale: -90, mult: [1.3, 240], clan: ['anciens', 15] } },
      { nom: 'Envoyer un télégramme', ok: { r: 'Lu à voix haute, entre deux silences.', chaleur: 2, clan: ['anciens', -8] } }] },
    { id: 'the', rang: 3, dossier: 70, qui: 'Un juge d\'instruction', texte: 'Il t\'invite à prendre le thé. Dans son bureau, avec un greffier, et deux gendarmes pour le sucre.', choix: [
      { nom: 'Y aller avec ton avocat', ok: { r: 'Trois heures, onze tasses. Il n\'a rien obtenu, et toi non plus.', propre: -160, dossier: -6 } },
      { nom: 'Prendre l\'avion', p: 0.6, ok: { r: 'Il fait très beau là-bas. L\'enquête, elle, a pris froid.', mult: [0.5, 180], dossier: -14 }, ko: { r: 'On t\'attendait à la passerelle, avec le thé.', dossier: 4 } }] },
    { id: 'residence', rang: 4, qui: 'Un promoteur', texte: 'Il veut raser le bloc pour bâtir du standing. Il te garde un appartement au dernier étage.', choix: [
      { nom: 'Prendre l\'appartement', ok: { r: 'Le bloc déménage. Tout le monde t\'a vu signer.', sale: 200, chaleur: 14 } },
      { nom: 'Défendre le bloc', ok: { r: 'Une banderole, trente voisins, et toi au milieu. On t\'applaudit.', propre: -80, chaleur: -16 } }] },
    { id: 'arbitre', rang: 4, qui: 'Un arbitre', texte: 'Il siffle la finale samedi. Il a des dettes, et un sifflet très sensible.', choix: [
      { nom: 'Acheter la finale', p: 0.6, ok: { r: 'Penalty à la dernière minute. Personne n\'a compris, sauf ta caisse.', sale: 240 }, ko: { r: 'Il a sifflé dans le mauvais sens.', sale: -140, chaleur: 8 } },
      { nom: 'Racheter ses dettes', ok: { r: 'Il ne t\'oubliera pas. Surtout le dimanche.', propre: -90, chaleur: -10 } }] },
    { id: 'taxi', rang: 4, qui: 'Un chauffeur de taxi', texte: 'Son client d\'hier parlait de toi au téléphone, avec ton adresse. Il a gardé le reçu.', choix: [
      { nom: 'Acheter le reçu', ok: { r: 'Un procureur, pour une petite course. Pas de pourboire.', sale: -60, dossier: -5 } },
      { nom: 'L\'embaucher', ok: { r: 'Il prend toujours le chemin le plus long. Personne n\'arrive à vous suivre.', propre: -70, chaleur: -12 } }] },
    { id: 'memoires', rang: 5, qui: 'Un écrivain', texte: 'Il écrit tes mémoires. Tu ne lui as rien demandé. Il en est au chapitre où ça se gâte.', choix: [
      { nom: 'Relire le manuscrit', p: 0.6, ok: { r: 'Tu as changé trois dates. Il te remercie en préface.', dossier: -8 }, ko: { r: 'Tes corrections étaient écrites à la main.', dossier: 3 } },
      { nom: 'Acheter les droits', ok: { r: 'Ton histoire t\'appartient. C\'est bien le moins.', propre: -120, dossier: -4 } }] },
    { id: 'demicode', rang: 5, qui: 'Un notaire suisse', texte: 'Un client est mort sans famille. Il laisse un coffre, une clé, et la moitié d\'un code.', choix: [
      { nom: 'Chercher l\'autre moitié', p: 0.5, ok: { r: 'Sa date de naissance. Les gens ne se méfient de rien.', propre: 400 }, ko: { r: 'Au troisième essai, le coffre a prévenu Berne.', chaleur: 22 } },
      { nom: 'Vendre la clé', ok: { r: 'Quelqu\'un collectionne les clés. Il en a onze, et aucun coffre.', sale: 80 } }] },
    { id: 'ministre', rang: 5, qui: 'La cheffe de cabinet', texte: 'Le ministre visite le port. Il ne faudrait pas qu\'il voie le port.', choix: [
      { nom: 'Tout repeindre en une nuit', ok: { r: 'Il a félicité les dockers pour la propreté. Les dockers ont ri.', mult: [0.7, 120], chaleur: -18 } },
      { nom: 'Lui montrer le port', p: 0.45, ok: { r: 'Il a compris. Il a surtout compris combien.', mult: [1.6, 300] }, ko: { r: 'Il a posé une question à l\'Assemblée.', chaleur: 24 } }] },
    { id: 'sosie', rang: 6, qui: 'Quelqu\'un qui te ressemble', texte: 'On le salue dans la rue, on l\'insulte aussi. Il demande un dédommagement, ou un emploi.', choix: [
      { nom: 'L\'employer', ok: { r: 'On t\'a vu à l\'opéra pendant que tu étais ailleurs.', propre: -120, dossier: -7 } },
      { nom: 'Lui payer une nouvelle tête', p: 0.6, ok: { r: 'Il est plus beau que toi, maintenant.', propre: -40, chaleur: -14 }, ko: { r: 'Le chirurgien a demandé une photo de toi. Il l\'a gardée.', propre: -40 } }] },
    { id: 'cameras', rang: 6, sauf: ['chicago'], qui: 'Une ingénieure', texte: 'Elle a installé la moitié des caméras de la ville. Elle s\'ennuie de l\'autre moitié.', choix: [
      { nom: 'L\'engager', p: 0.65, ok: { r: 'Les caméras regardent ailleurs, toutes ensemble.', propre: -120, chaleur: -30 }, ko: { r: 'Il en restait une. Dans ton bureau.', propre: -120, chaleur: 20 } },
      { nom: 'Décliner poliment', ok: { r: 'Elle hoche la tête. Une caméra aussi.', chaleur: 3 } }] },
    { id: 'statue', rang: 7, qui: 'Le maire', texte: 'Le conseil vote une statue. Un bienfaiteur, discret, du pays. Il te demande de quel profil.', choix: [
      { nom: 'Le gauche', p: 0.6, ok: { r: 'Les pigeons te respectent déjà.', mult: [1.5, 300], chaleur: 8 }, ko: { r: 'Dévoilée un matin de pluie, avec des menottes peintes.', chaleur: 24 } },
      { nom: 'Offrir un jardin à la place', ok: { r: 'Des bancs, des arbres, et aucune plaque.', propre: -180, chaleur: -25 } }] },
    { id: 'cardinal', rang: 7, qui: 'Un cardinal', texte: 'Il accepte les dons anonymes. Il aimerait seulement savoir de qui.', choix: [
      { nom: 'Donner, et se taire', ok: { r: 'Il a prié pour toi. En disant ton nom.', propre: -200, dossier: -9 } },
      { nom: 'Donner, et demander un reçu', ok: { r: 'Un tampon vieux de cinq siècles. Aucun inspecteur n\'ose le vérifier.', sale: -240, propre: 420 } }] },
    // --- Patron de clan : le quartier te demande des choses
    { id: 'filleul', rang: 4, qui: 'Une mère du quartier', texte: 'Elle voudrait que tu sois le parrain de son fils. Le vrai parrain, avec le cierge.', choix: [
      { nom: 'Tenir le cierge', ok: { r: 'Le petit a pleuré. Toi, presque.', propre: -60, chaleur: -14 } },
      { nom: 'Envoyer un cadeau', ok: { r: 'Un vélo trop grand. Il grandira, lui aussi.', sale: -50, mult: [1.2, 180] } }] },
    { id: 'gymnase', rang: 4, qui: 'La directrice de l\'école', texte: 'Les élèves ont voté pour le nom du gymnase. Tu es arrivé premier. Et deuxième.', choix: [
      { nom: 'Accepter l\'honneur', p: 0.6, ok: { r: 'Les lettres font un mètre. Tout le quartier est fier, et il achète.', mult: [1.3, 240] }, ko: { r: 'Les lettres font un mètre. On les lit très bien du commissariat.', chaleur: 16 } },
      { nom: 'Proposer {dame}', ok: { r: 'Elle a coupé le ruban. Elle a gardé les ciseaux.', propre: -60, chaleur: -12 } }] },
    { id: 'banc', rang: 4, qui: 'Le retraité d\'en face', texte: 'Il a installé un banc, un thermos et un carnet devant chez toi. Il appelle ça sa retraite.', choix: [
      { nom: 'Lui offrir un jardin, loin', ok: { r: 'Il a des tomates, maintenant. Elles non plus ne disent rien.', propre: -80, dossier: -5 } },
      { nom: 'T\'asseoir à côté de lui', p: 0.55, ok: { r: 'Il notait les pigeons. Il en manque deux.', dossier: -8 }, ko: { r: 'Il notait les pigeons. Et les plaques.', chaleur: 12 } }] },
    // --- Baron : des gens que tu n'as jamais vus travaillent pour toi
    { id: 'employe', rang: 5, qui: 'Un de tes employés', texte: 'Il travaille pour toi depuis un an. Il voulait voir à quoi tu ressembles.', choix: [
      { nom: 'Lui serrer la main', ok: { r: 'Il l\'a raconté partout. On travaille mieux depuis, et de l\'autre main.', mult: [1.3, 240], chaleur: 4 } },
      { nom: 'Lui demander ce qu\'il fait', p: 0.5, ok: { r: 'Il ne savait pas non plus. En cherchant, vous avez retrouvé un camion.', sale: 180 }, ko: { r: 'Il tenait la caisse. Il la tient encore, mais ailleurs.', sale: -90 } }] },
    { id: 'copie', rang: 5, qui: 'Un confrère de province', texte: 'Il a copié ton organisation, tes prix et ton manteau. Il vient demander ce qu\'il a raté.', choix: [
      { nom: 'Lui vendre la méthode', ok: { r: 'Douze pages, reliées. Le manteau était en supplément.', sale: 200, dossier: 4 } },
      { nom: 'Lui donner un mauvais conseil', p: 0.65, ok: { r: 'Il a ouvert en face du commissariat. Ses clients sont à toi.', mult: [1.4, 300] }, ko: { r: 'Le conseil était bon. Il a pris ton quai.', sale: -110, chaleur: 10 } }] },
    // --- Éminence grise : la ville sait qui tu es, personne ne le dit
    { id: 'portraits', rang: 6, qui: 'Un dessinateur de la police', texte: 'Douze témoins t\'ont décrit. Il a douze portraits, aucun ne ressemble aux autres. Il te laisse choisir.', choix: [
      { nom: 'Le plus laid', ok: { r: 'On cherche quelqu\'un de très laid. Ton cousin a dû déménager.', propre: -110, chaleur: -24 } },
      { nom: 'Celui d\'un concurrent', p: 0.6, ok: { r: 'Arrêté mardi, relâché jeudi. Deux jours sans lui, c\'est court et c\'est bien.', mult: [1.6, 240] }, ko: { r: 'Il avait un alibi. Il dînait avec le préfet.', chaleur: 22 } }] },
    { id: 'ruban', rang: 6, qui: 'Le maire', texte: 'Le ruban est tendu, la fanfare est là. Il cherche quelqu\'un pour tenir les ciseaux.', choix: [
      { nom: 'Couper le ruban', ok: { r: 'Deux cents photos. Sur toutes, tu tiens quelque chose de tranchant.', mult: [1.5, 300], chaleur: 14 } },
      { nom: 'Lui laisser les ciseaux', ok: { r: 'Il a remercié « un ami de la ville ». Tout le monde s\'est tourné vers toi.', propre: -90, chaleur: -14, dossier: -3 } }] },
    { id: 'retraite', rang: 6, dossier: 20, sauf: ['chicago'], qui: 'Un commissaire à la retraite', texte: 'Il t\'a couru après pendant des années. Il voudrait savoir, juste pour lui, s\'il avait raison.', choix: [
      { nom: 'Lui dire oui', p: 0.6, ok: { r: 'Il a souri, puis il a brûlé ses carnets. Il dort mieux, toi aussi.', dossier: -11 }, ko: { r: 'Il avait encore son magnétophone. Par habitude.', dossier: 4 } },
      { nom: 'L\'inviter à dîner', ok: { r: 'Vous avez parlé de rugby. Il a compris quand même.', propre: -80, dossier: -4 } }] },
    // --- Bras droit : le vieux te regarde avant de décider
    { id: 'roses', rang: 7, qui: 'Le vieux', texte: 'Il veut te montrer ses roses. Il ne les montre qu\'à ceux qu\'il aime, ou qu\'il enterre.', choix: [
      { nom: 'Admirer les roses', p: 0.65, ok: { r: 'Il t\'a tendu le sécateur. Toute la ville a compris le geste.', mult: [1.8, 300] }, ko: { r: 'Il t\'a montré une place libre, entre deux rosiers.', sale: -160 } },
      { nom: 'Apporter de l\'engrais', ok: { r: 'Il a souri. La dernière fois, c\'était à son mariage.', propre: -120, chaleur: -16 } }] },
    { id: 'fille', rang: 7, qui: 'La fille du vieux', texte: 'Elle parle quatre langues, elle a fait du droit, et elle trouve que tu comptes trop sur tes doigts.', choix: [
      { nom: 'Lui confier les comptes', ok: { r: 'Elle a trouvé un trou et un voleur. Le voleur dormait dans le trou.', propre: -140, mult: [1.7, 300] } },
      { nom: 'Lui expliquer le métier', p: 0.45, ok: { r: 'Elle a écouté, puis elle a corrigé. Une heure bien payée.', sale: 280 }, ko: { r: 'Elle l\'a expliqué mieux que toi. Devant tout le monde.', sale: -130 } }] },
    { id: 'necro', rang: 7, qui: 'Un journaliste prévoyant', texte: 'Le journal a déjà écrit ta nécrologie, au cas où. Il manque la dernière ligne.', choix: [
      { nom: 'L\'écrire toi-même', ok: { r: '« Il aimait les chiens. » Personne n\'osera vérifier.', propre: -110, dossier: -8 } },
      { nom: 'Demander le journal de demain', p: 0.5, ok: { r: 'Tu n\'étais pas dedans. Tu as fêté ça.', mult: [1.7, 240] }, ko: { r: 'Tu étais en une. Vivant, mais en une.', chaleur: 24 } }] },
    // évènements liés aux lieutenants
    { id: 'h_maison', rang: 5, homme: true, qui: '{h}', texte: '{h} s\'est offert une maison plus grande que la tienne. Avec vue sur la tienne.', choix: [
      { nom: 'Venir à la crémaillère', ok: { r: '{h} t\'a montré la cave. Elle aussi est plus grande.', loyaute: 14, chaleur: 8 } },
      { nom: 'Demander d\'où vient l\'argent', p: 0.5, ok: { r: 'De toi. Il manquait une ligne dans les comptes, elle est revenue.', sale: 200, loyaute: -6 }, ko: { r: 'D\'un héritage. Un vrai. {h} t\'a montré la tombe.', loyaute: -18 } }] },
    { id: 'h_dispute', rang: 1, homme: true, qui: '{h}', texte: '« On me doit du respect, et une part. Dans cet ordre, ou dans l\'autre. »', choix: [
      { nom: 'Augmenter sa part', ok: { r: '{h} sourit pour la première fois depuis des mois.', propre: -60, loyaute: 25 } },
      { nom: 'Lui rappeler sa place', p: 0.4, ok: { r: '{h} baisse les yeux. Pour cette fois.', loyaute: 10, mult: [1.2, 180] }, ko: { r: '{h} quitte la table sans finir son verre.', loyaute: -20 } }] },
    { id: 'h_anniversaire', rang: 1, homme: true, qui: 'La cuisine du fond', texte: 'C\'est l\'anniversaire de {h}. Personne n\'ose le mentionner devant toi.', choix: [
      { nom: 'Offrir une montre', ok: { r: '{h} la porte déjà. Elle est à l\'heure, et volée.', sale: -45, loyaute: 20 } },
      { nom: 'Ne rien dire', ok: { r: '{h} a soufflé ses bougies sans toi.', loyaute: -8 } }] },
    { id: 'h_arrestation', rang: 2, homme: true, qui: 'Une voix pressée', texte: '{h} est en garde à vue depuis l\'aube, et n\'a rien dit. Pour l\'instant.', choix: [
      { nom: 'Envoyer le meilleur avocat', ok: { r: 'Dehors avant le dîner. {h} sait qui remercier.', propre: -90, loyaute: 30 } },
      { nom: 'Laisser passer l\'orage', p: 0.5, ok: { r: '{h} n\'a rien lâché. Il faudra s\'en souvenir.', loyaute: -10 }, ko: { r: '{h} a donné deux adresses. Les bonnes.', loyaute: -25, chaleur: 20 } }] },
  ];

  EVENEMENTS.push(
    { id: 'h_mariage', rang: 2, homme: true, qui: 'Un faire-part', texte: '{h} se marie. Dans la famille d\'un commissaire. C\'est sincère, paraît-il.', choix: [
      { nom: 'Donner ta bénédiction', p: 0.6, ok: { r: 'Le beau-père a dansé. Il a même chanté.', loyaute: 20, chaleur: -15 }, ko: { r: 'Au dessert, le beau-père a sorti un carnet.', loyaute: 10, chaleur: 16 } },
      { nom: 'Demander de choisir', ok: { r: '{h} a choisi. La bague est revenue par la poste.', loyaute: -15 } }] },
    { id: 'h_idee', rang: 3, homme: true, qui: '{h}', texte: '« J\'ai une idée. Elle est mauvaise, mais elle est à moi. »', choix: [
      { nom: 'Écouter jusqu\'au bout', p: 0.55, ok: { r: 'Elle était excellente. {h} n\'en revient pas.', loyaute: 10, mult: [1.5, 240] }, ko: { r: 'C\'était vraiment une mauvaise idée.', loyaute: 5, sale: -110 } },
      { nom: 'Dire non', ok: { r: '{h} range l\'idée, et un peu de respect avec.', loyaute: -10 } }] },
    { id: 'h_dette', rang: 4, homme: true, qui: 'La caisse d\'un autre casino', texte: '{h} leur doit une somme. Ils sont très polis, et ils sont trois.', choix: [
      { nom: 'Payer la dette', ok: { r: '{h} ne jouera plus. Avant dimanche.', propre: -120, loyaute: 25 } },
      { nom: 'Laisser faire', p: 0.5, ok: { r: '{h} a tout regagné dans la nuit. Personne n\'ose demander comment.', sale: 60, loyaute: -5 }, ko: { r: '{h} a misé ta voiture.', sale: -90, loyaute: -15 } }] });

  // Se déclenche quand un lieutenant passe sous 25 de loyauté.
  const TRAHISON = { id: 'h_trahison', rang: 0, homme: true, qui: 'Un barman qui te doit la vie', texte: '{h} dîne avec les frères Casta. Ils ont commandé du champagne.', choix: [
    { nom: 'Racheter sa fidélité', ok: { r: '{h} revient, un peu plus cher, un peu plus droit.', propre: -180, loyaute: 45 } },
    { nom: 'Pardonner, devant tout le monde', p: 0.5, ok: { r: '{h} pleure. La salle aussi. Tu tiens une légende.', loyaute: 50, mult: [1.25, 300] }, ko: { r: '{h} n\'a pas attendu le pardon. Le coffre non plus.', sale: -300, depart: true } },
    { nom: 'Couper les ponts', ok: { r: '{h} quitte la ville le soir même. La place est libre.', depart: true, chaleur: -5 } }] };

  const ATOUTS = [
    { id: 'nom', nom: 'Un nom qui pèse', texte: '+10 % de revenus par niveau', max: 10, cout: 2 },
    { id: 'poigne', nom: 'La poignée de main', texte: 'Chaque client servi rapporte 50 % de plus par niveau', max: 5, cout: 1 },
    { id: 'carnet', nom: 'Le carnet d\'adresses', texte: 'La génération suivante démarre un grade plus haut par niveau', max: 3, cout: 4 },
    { id: 'silence', nom: 'La loi du silence', texte: 'Tous les milieux sont 6 % moins voyants par niveau', max: 5, cout: 2 },
    { id: 'avocats', nom: 'Cabinet d\'avocats', texte: 'Les descentes saisissent moitié moins', max: 1, cout: 5 },
    { id: 'comptable', nom: 'Le comptable de famille', texte: '−3 points de commission de blanchiment par niveau', max: 5, cout: 2 },
    { id: 'insomnie', nom: 'La maison ne dort jamais', texte: '+1 h et +2 points de gains en ton absence par niveau', max: 4, cout: 2 },
    { id: 'reseau', nom: 'Équipe de rechange', texte: 'Un coup de plus en même temps par niveau', max: 2, cout: 6 },
  ];

  const SUCCES = [
    { id: 'clic1', nom: 'Première poignée de main', texte: 'Dealer une fois', test: (s) => s.clics >= 1 },
    { id: 'clic500', nom: 'Crampe du pouce', texte: 'Dealer 500 fois', test: (s) => s.clics >= 500 },
    { id: 'clic5000', nom: 'Infatigable', texte: 'Dealer 5 000 fois', test: (s) => s.clics >= 5000 },
    { id: 'million', nom: 'Premier million', texte: 'Gagner un million', test: (s) => s.gagneTotal >= 1e6 },
    { id: 'milliard', nom: 'Compte à huit zéros', texte: 'Gagner cent millions', test: (s) => s.gagneTotal >= 1e8 },
    { id: 'billion', nom: 'On ne compte plus, on pèse', texte: 'Gagner un milliard', test: (s) => s.gagneTotal >= 1e9 },
    { id: 'rang3', nom: 'On me connaît', texte: 'Devenir caïd', test: (s) => s.rangMax >= 3 },
    { id: 'rang5', nom: 'Titre de noblesse', texte: 'Devenir baron', test: (s) => s.rangMax >= 5 },
    { id: 'rang8', nom: 'Le fauteuil', texte: 'Devenir parrain', test: (s) => s.rangMax >= 8 },
    { id: 'cent', nom: 'Franchise', texte: 'Pousser une affaire au niveau 100', test: (s) => Object.values(s.affaires).some((n) => n >= 100) },
    { id: 'tousmilieux', nom: 'Touche-à-tout', texte: 'Tenir les huit milieux à la fois', test: (s) => MILIEUX.every((m) => [0, 1, 2].some((k) => s.affaires[m.id + k] > 0)) },
    { id: 'dures', nom: 'Point de non-retour', texte: 'Vendre une drogue dure', test: (s) => PRODUITS.some((p) => p.dure && Object.values(s.ventes).includes(p.id)) },
    { id: 'rafle1', nom: 'Six heures du matin', texte: 'Subir une descente', test: (s) => s.rafles >= 1 },
    { id: 'rafle10', nom: 'Client fidèle', texte: 'Subir dix descentes', test: (s) => s.rafles >= 10 },
    { id: 'brulant', nom: 'Funambule', texte: 'Atteindre 80 de chaleur', test: (s) => s.chaleur >= 80 },
    { id: 'coup1', nom: 'Sans accroc', texte: 'Réussir un coup', test: (s) => s.coupsReussis >= 1 },
    { id: 'coup25', nom: 'Vingt-cinq sur vingt-cinq', texte: 'Réussir 25 coups', test: (s) => s.coupsReussis >= 25 },
    { id: 'carton1', nom: 'Disque d\'or', texte: 'Faire un carton avec un placement', test: (s) => s.cartons >= 1 },
    { id: 'carton20', nom: 'Mécène', texte: 'Faire 20 cartons', test: (s) => s.cartons >= 20 },
    { id: 'equipe', nom: 'La Cène', texte: 'Réunir les huit lieutenants', test: (s) => Object.keys(s.hommes).length >= 8 },
    { id: 'loyal', nom: 'À la vie', texte: 'Porter un lieutenant à 100 de loyauté', test: (s) => Object.values(s.hommes).some((h) => h.loyaute >= 100) },
    { id: 'trahi', nom: 'À la mort', texte: 'Perdre un lieutenant', test: (s) => s.departs >= 1 },
    { id: 'peine1', nom: 'Vue sur cour', texte: 'Sortir de prison', test: (s) => s.peines >= 1 },
    { id: 'peine5', nom: 'Chambre réservée', texte: 'Purger cinq peines', test: (s) => s.peines >= 5 },
    { id: 'gen2', nom: 'L\'enfant prodigue', texte: 'Passer la main', test: (s) => s.generation >= 2 },
    { id: 'gen5', nom: 'Dynastie', texte: 'Atteindre la cinquième génération', test: (s) => s.generation >= 5 },
    { id: 'chantier25', nom: 'Casque obligatoire', texte: 'Terminer 25 chantiers', test: (s) => s.faits.chantiers >= 25 },
    { id: 'zones12', nom: 'Du port aux collines', texte: 'Tenir toi-même les douze zones d\'une ville', test: (s) => s.zones.every((z) => z.o === 'moi') },
    { id: 'contrats10', nom: 'Parole tenue', texte: 'Remplir dix contrats', test: (s) => s.contratsFaits >= 10 },
    { id: 'projet1', nom: 'Première pierre', texte: 'Terminer un grand projet', test: (s) => Object.keys(s.projets).length >= 1 },
    { id: 'projets4', nom: 'Permis de tout construire', texte: 'Terminer les quatre grands projets', test: (s) => Object.keys(s.projets).length >= 4 },
    { id: 'parade1', nom: 'Personne à cette adresse', texte: 'Échapper à une descente', test: (s) => s.parees >= 1 },
    { id: 'parade10', nom: 'Courant d\'air', texte: 'Échapper à dix descentes', test: (s) => s.parees >= 10 },
    { id: 'blanc', nom: 'Blanc comme neige', texte: 'Être baron avec un dossier sous 10', test: (s) => s.rang >= 5 && s.dossier < 10 },
    { id: 'an1', nom: 'Un an de maison', texte: 'Tenir un an sans jamais être allé en prison', test: (s) => s.jours >= 365 && !s.peines },
    { id: 'journee1', nom: 'Emploi du temps', texte: 'Faire les trois choses du jour', test: (s) => s.journees >= 1 },
    { id: 'journee7', nom: 'Heures supplémentaires', texte: 'Faire les trois choses du jour, sept fois', test: (s) => s.journees >= 7 },
    { id: 'journee30', nom: 'Employé du mois', texte: 'Faire les trois choses du jour, trente fois', test: (s) => s.journees >= 30 },
    { id: 'carnet25', nom: 'Personnage principal', texte: 'Remplir vingt-cinq lignes du carnet de la police', test: (s) => s.flic.notes.length >= 25 },
    { id: 'villes', nom: 'Le parrain des parrains', texte: 'Conquérir les cinq villes', test: (s) => s.conquises.length >= 5 },
  ];

  const D = { MILIEUX, RANGS, VILLES, PRODUITS, QUARTIERS, FACADES, PLACEMENTS, CONTACTS, HOMMES, COUPS, EVENEMENTS, TRAHISON, ATOUTS, SUCCES };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else racine.Donnees = D;
})(typeof window !== 'undefined' ? window : globalThis);
