/* Tout le contenu du jeu : textes, villes, milieux, évènements. Aucune logique ici. */
(function (racine) {
  'use strict';

  // Un milieu s'ouvre à chaque rang (milieu n = rang n).
  const MILIEUX = [
    { id: 'rue', nom: 'La rue', expo: 14, perk: 'Le deal à la main rapporte +20 %' },
    { id: 'casse', nom: 'La casse', expo: 12, perk: 'Les coups rapportent +10 %' },
    { id: 'contrebande', nom: 'La contrebande', expo: 10, perk: 'Les gains en ton absence montent de 1 point' },
    { id: 'nuit', nom: 'La nuit', expo: 10, perk: 'Les façades blanchissent +10 %' },
    { id: 'jeu', nom: 'Le jeu', expo: 10, perk: 'Les jackpots de la maison grossissent' },
    { id: 'faux', nom: 'Le faux', expo: 8, perk: 'Tous les milieux sont 2 % moins voyants' },
    { id: 'cyber', nom: 'Le réseau', expo: 14, perk: 'Tous les revenus montent de 3 %' },
    { id: 'cols', nom: 'Les cols blancs', expo: 12, perk: 'La commission de blanchiment baisse de 1 point' },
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
    { id: 'marseille', nom: 'Marseille', annee: 1993, dore: 'scooter doré', devise: 'F', gen: 1, prix: 1, expo: 1, bonus: {},
      regle: 'Aucune règle particulière. C\'est là que tout commence.',
      affaires: ['Guetteurs', 'Coin de deal', 'Appartement planque', 'Vol de scooters', 'Garage maquilleur', 'Équipe de braqueurs',
        'Cigarettes sous le manteau', 'Hangar au port', 'Cargo de nuit', 'Bar à pastis', 'Cabaret', 'Discothèque du littoral',
        'Bonneteau', 'Machines à sous', 'Cercle de jeu', 'Faux papiers', 'Atelier de billets', 'Faussaire de tableaux',
        'Écoutes téléphoniques', 'Pirates du minitel', 'Fichiers bancaires', 'Marchés truqués', 'Promoteur immobilier', 'Banque suisse'] },
    { id: 'chicago', nom: 'Chicago', annee: 1929, dore: 'cabriolet doré', devise: '$', gen: 2, prix: 1.8, expo: 1, bonus: { contrebande: 1.5, nuit: 1.5, cyber: 0.5 },
      regle: 'Prohibition : contrebande et nuit +50 %, réseau ÷2.',
      affaires: ['Crieurs de journaux', 'Ruelle à flasques', 'Arrière-boutique', 'Vol de Ford T', 'Atelier de carrosserie', 'Gang des banques',
        'Bière du Canada', 'Distillerie clandestine', 'Convoi du lac', 'Speakeasy', 'Club de jazz', 'Grand hôtel',
        'Paris de rue', 'Salle de billard', 'Champ de courses', 'Fausses ordonnances', 'Presse à dollars', 'Titres falsifiés',
        'Standardistes', 'Télégraphe détourné', 'Tuyaux de la Bourse', 'Syndicat des dockers', 'Abattoirs', 'Mairie'] },
    { id: 'miami', nom: 'Miami', annee: 1986, dore: 'scooter doré', devise: '$', gen: 3, prix: 2.6, expo: 1.35, bonus: { rue: 1.5, casse: 1.3, contrebande: 1.3 },
      regle: 'Argent facile : rue +50 %, casse et contrebande +30 %, mais la chaleur monte 35 % plus haut.',
      affaires: ['Vendeurs de plage', 'Parking du front de mer', 'Villa louée', 'Vol de décapotables', 'Casse automobile', 'Pillards de yachts',
        'Hors-bord', 'Piste dans les marais', 'Avions de nuit', 'Bar à cocktails', 'Club néon', 'Palace Art déco',
        'Paris sportifs', 'Combats de boxe', 'Casino flottant', 'Permis bidon', 'Montres contrefaites', 'Galerie complaisante',
        'Bipeurs', 'Cartes clonées', 'Serveurs piratés', 'Agence immobilière', 'Compagnie aérienne', 'Banque des îles'] },
    { id: 'tokyo', nom: 'Tokyo', annee: 1999, dore: 'scooter doré', devise: '¥', gen: 4, prix: 3.5, expo: 0.8, bonus: { jeu: 1.8, cols: 1.3, rue: 0.5 },
      regle: 'Code d\'honneur : jeu +80 %, cols blancs +30 %, rue ÷2. La chaleur monte 20 % moins haut.',
      affaires: ['Rabatteurs', 'Ruelle de Kabukicho', 'Studio discret', 'Vol de scooters', 'Atelier de tuning', 'Perceurs de coffres',
        'Électronique importée', 'Quai de Yokohama', 'Porte-conteneurs', 'Karaoké', 'Bar à hôtes', 'Tour de clubs',
        'Salle de pachinko', 'Mah-jong clandestin', 'Paris du sumo', 'Faux tampons', 'Sacs de luxe copiés', 'Estampes refaites',
        'Forums cachés', 'Salle de serveurs', 'Virus de commande', 'Extorsion d\'assemblées', 'Chantiers de la baie', 'Conglomérat'] },
    { id: 'neoparis', nom: 'Néo-Paris', annee: 2084, dore: 'scooter volant doré', devise: '₡', gen: 5, prix: 5, expo: 1.15, bonus: { cyber: 2, faux: 1.5, contrebande: 0.5 },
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
     noms : un par ville, dans l'ordre de VILLES. */
  const PLACEMENTS = [
    { id: 'musique', rang: 0, duree: 180, carton: [0.25, 2.2], correct: [0.5, 0.75], bide: 0.15, trace: 5,
      noms: ['Rappeur du quartier', 'Trompettiste de jazz', 'Groupe de rap de Miami', 'Idole pop', 'Rappeur holographique'],
      textes: ['Disque d\'or. La moitié des exemplaires est dans ton garage.', 'Il passe à la radio, tard, mais il passe.', 'L\'album s\'est vendu à sa mère. Le fisc a trouvé ça louche.'] },
    { id: 'boxe', rang: 1, duree: 300, carton: [0.1, 1.5], correct: [0.85, 0.8], bide: 0.4, trace: 4,
      noms: ['Club de boxe', 'Salle de boxe', 'Salle de musculation', 'Écurie de sumo', 'Ligue de combats augmentés'],
      textes: ['Ton poulain est champion. Il te dédie la ceinture.', 'Beaucoup de licenciés, dont certains existent.', 'Il s\'est couché au premier round. Tu n\'avais rien demandé.'] },
    { id: 'mode', rang: 2, duree: 600, carton: [0.3, 2], correct: [0.4, 0.8], bide: 0.25, trace: 7,
      noms: ['Marque de survêtements', 'Chapellerie', 'Marque de maillots de bain', 'Marque de streetwear', 'Vêtements à humeur variable'],
      textes: ['Toute la ville porte ton logo, police comprise.', 'Le stock s\'écoule, surtout sur le papier.', 'Les coutures ont lâché. Un inspecteur aussi en a acheté un.'] },
    { id: 'film', rang: 3, duree: 1200, carton: [0.2, 3], correct: [0.4, 0.8], bide: 0.1, trace: 9,
      noms: ['Film policier', 'Film muet', 'Série de flics en veste blanche', 'Film de yakuzas', 'Film à souvenirs'],
      textes: ['Prix de la mise en scène. Tu remercies ta mère.', 'Trois semaines à l\'affiche dans des salles à toi.', 'Le scénario était inspiré de faits réels. Trop réels.'] },
    { id: 'course', rang: 4, duree: 1800, carton: [0.35, 2.2], correct: [0.35, 0.9], bide: 0.3, trace: 8,
      noms: ['Écurie de rallye', 'Chevaux de course', 'Équipe de hors-bord', 'Courses de drift', 'Écurie de drones'],
      textes: ['Première place. Le champagne est déclaré, pour une fois.', 'Au milieu du classement, là où personne ne regarde.', 'Abandon au premier virage. Les pièces étaient volées.'] },
    { id: 'festival', rang: 5, duree: 2400, carton: [0.3, 2.4], correct: [0.4, 0.9], bide: 0.2, trace: 10,
      noms: ['Festival de rap', 'Bal de charité', 'Festival sur la plage', 'Festival de feux d\'artifice', 'Concert en orbite'],
      textes: ['Cent mille entrées, et presque autant de spectateurs.', 'Il a plu, mais la billetterie, elle, n\'a pas pris l\'eau.', 'Annulé. On cherche encore qui a vendu les billets.'] },
    { id: 'jeune', rang: 6, duree: 3600, carton: [0.15, 4], correct: [0.35, 0.9], bide: 0.05, trace: 10,
      noms: ['Start-up internet', 'Compagnie d\'aviation', 'Fabricant d\'ordinateurs', 'Console de jeux', 'Start-up de téléportation'],
      textes: ['Rachetée une fortune. Personne ne sait ce qu\'elle faisait.', 'Elle ne gagne rien, mais elle le fait très proprement.', 'Le fondateur a disparu avec la machine à café et le reste.'] },
    { id: 'palace', rang: 7, duree: 5400, carton: [0.25, 2.5], correct: [0.7, 1.1], bide: 0.5, trace: 12,
      noms: ['Palace sur la Corniche', 'Gratte-ciel', 'Île privée', 'Tour de Ginza', 'Hôtel lunaire'],
      textes: ['Complet pour dix ans, au triple du prix.', 'Des chambres vides, réglées d\'avance.', 'Le permis de construire était de Madame Encre.'] },
  ];

  const CONTACTS = [
    { id: 'agent', nom: 'Agent de quartier', rang: 1, texte: 'Il regarde ailleurs, et il regarde bien.' },
    { id: 'greffier', nom: 'Greffier', rang: 2, texte: 'Les dossiers se perdent plus vite qu\'ils ne s\'ouvrent.' },
    { id: 'commissaire', nom: 'Commissaire', rang: 4, texte: 'Il t\'appelle la veille des descentes.' },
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
    { id: 'recette', nom: 'La recette du tabac', milieu: 'rue', duree: 60, gain: 25, chance: 0.9, chaleur: 4 },
    { id: 'fourgon', nom: 'Le fourgon du mardi', milieu: 'casse', duree: 300, gain: 90, chance: 0.75, chaleur: 12 },
    { id: 'container', nom: 'Le conteneur fantôme', milieu: 'contrebande', duree: 600, gain: 150, chance: 0.8, chaleur: 9 },
    { id: 'gala', nom: 'Le vestiaire du gala', milieu: 'nuit', duree: 900, gain: 210, chance: 0.75, chaleur: 8 },
    { id: 'coffre', nom: 'La chambre forte du casino', milieu: 'jeu', duree: 1500, gain: 360, chance: 0.6, chaleur: 20 },
    { id: 'musee', nom: 'La toile du musée', milieu: 'faux', duree: 2400, gain: 480, chance: 0.7, chaleur: 15 },
    { id: 'virement', nom: 'Le virement de trop', milieu: 'cyber', duree: 3600, gain: 700, chance: 0.65, chaleur: 18 },
    { id: 'opa', nom: 'L\'OPA nocturne', milieu: 'cols', duree: 5400, gain: 1000, chance: 0.7, chaleur: 15 },
  ];

  /* Effets : sale/propre en secondes de revenus, chaleur en points,
     loyaute [homme, points], mult [facteur, secondes]. p = chance de réussite. */
  const EVENEMENTS = [
    { id: 'cousin', rang: 0, qui: 'Ta tante', texte: 'Ton cousin sort de prison vendredi. Il cherche du travail. N\'importe quoi, elle précise.', choix: [
      { nom: 'Le prendre avec toi', p: 0.6, ok: { r: 'Il bosse dur et ne parle pas. La famille a du bon.', mult: [1.5, 180] }, ko: { r: 'Il a parlé de toi à tout le bar. Fièrement.', chaleur: 12 } },
      { nom: 'Lui donner une enveloppe', ok: { r: 'Ta tante pleure au téléphone. Tu es un bon garçon.', sale: -40, chaleur: -6 } }] },
    { id: 'patrouille', rang: 0, qui: 'Un guetteur', texte: 'Une voiture banalisée tourne depuis ce matin. Deux types, un seul journal.', choix: [
      { nom: 'Fermer une heure', ok: { r: 'Ils repartent bredouilles. Toi aussi.', mult: [0.5, 60], chaleur: -15 } },
      { nom: 'Continuer comme si de rien', p: 0.5, ok: { r: 'Ils attendaient le voisin du troisième.', sale: 60 }, ko: { r: 'C\'était bien pour toi.', chaleur: 20 } }] },
    { id: 'sac', rang: 0, qui: 'Le gardien de la gare', texte: 'Un sac de sport dort à la consigne depuis trois semaines. Il pèse lourd.', choix: [
      { nom: 'Ouvrir le sac', p: 0.7, ok: { r: 'Des billets, en vrac, sans propriétaire.', sale: 150 }, ko: { r: 'Un traceur, et des boules de pétanque.', chaleur: 16 } },
      { nom: 'Le laisser où il est', ok: { r: 'Le lendemain, la gare est pleine de policiers. Bien vu.', chaleur: -8 } }] },
    { id: 'rival', rang: 1, qui: 'Les frères Casta', texte: 'Ils ont planté leurs gars à deux rues de chez toi. Ils disent que la rue est à tout le monde.', choix: [
      { nom: 'Les chasser', p: 0.6, ok: { r: 'Leur coin est à toi, avec les clients.', mult: [2, 180], chaleur: 10 }, ko: { r: 'Ils étaient plus nombreux. La police aussi.', sale: -90, chaleur: 15 } },
      { nom: 'Partager le trottoir', ok: { r: 'On se serre la main. Longtemps, en se regardant.', sale: 45 } }] },
    { id: 'gala', rang: 1, qui: 'Le curé', texte: 'Le toit de l\'église fuit. Il ne demande rien. Il le dit juste devant toi.', choix: [
      { nom: 'Payer le toit', ok: { r: 'Le quartier s\'en souviendra le jour où l\'on posera des questions.', propre: -60, chaleur: -20 } },
      { nom: 'Offrir un seau', ok: { r: 'Il te remercie, en regardant le ciel.', chaleur: 3 } }] },
    { id: 'douanes', rang: 2, qui: 'Un docker', texte: 'Contrôle surprise au quai 4. Ta caisse est au quai 4.', choix: [
      { nom: 'Acheter le douanier', ok: { r: 'Il compte vite, et il tamponne plus vite encore.', propre: -60, mult: [1.5, 240] } },
      { nom: 'Jeter la caisse à l\'eau', ok: { r: 'Les poissons passent une excellente semaine.', sale: -60, chaleur: -10 } },
      { nom: 'Tenter le bluff', p: 0.45, ok: { r: '« Pièces détachées. » Il a hoché la tête.', sale: 240 }, ko: { r: 'Il a demandé des pièces détachées de quoi.', sale: -120, chaleur: 18 } }] },
    { id: 'balance', rang: 2, qui: 'Un avocat', texte: 'Un des tiens négocie avec le procureur. Il ne sait pas lequel, mais il connaît le tarif.', choix: [
      { nom: 'Payer pour le nom', ok: { r: 'Le bavard déménage loin, et vite.', propre: -90, chaleur: -25 } },
      { nom: 'Attendre qu\'il se trahisse', p: 0.5, ok: { r: 'Il a craqué tout seul, et t\'a tout rendu.', sale: 120 }, ko: { r: 'Il a craqué, mais au commissariat.', chaleur: 25 } }] },
    { id: 'chanteur', rang: 3, qui: 'Une vedette', texte: 'La vedette du moment veut chanter chez toi. Son cachet est indécent.', choix: [
      { nom: 'Signer le chèque', p: 0.7, ok: { r: 'Salle comble, trois soirs de suite.', propre: -60, mult: [2.5, 240] }, ko: { r: 'Extinction de voix. Le chèque, lui, est passé.', propre: -60 } },
      { nom: 'Refuser poliment', ok: { r: 'La chanson suivante parle de toi. Pas en bien.', chaleur: 5 } }] },
    { id: 'journal', rang: 3, qui: 'Une journaliste', texte: 'Elle écrit un portrait de toi. Elle a de bonnes photos et une question.', choix: [
      { nom: 'Accorder l\'entretien', p: 0.5, ok: { r: '« Un entrepreneur discret. » Tu encadres l\'article.', mult: [1.6, 300], chaleur: -8 }, ko: { r: 'Elle a surtout publié les photos.', chaleur: 22 } },
      { nom: 'Acheter les photos', ok: { r: 'Les négatifs brûlent bien.', propre: -80, chaleur: -12 } }] },
    { id: 'tricheur', rang: 4, qui: 'La caisse du cercle', texte: 'Un client gagne depuis six heures. Il commande de l\'eau.', choix: [
      { nom: 'L\'embaucher', ok: { r: 'Il gagne toujours, mais pour toi.', sale: -45, mult: [1.8, 300] } },
      { nom: 'Changer le jeu de cartes', p: 0.65, ok: { r: 'Sa chance tourne à la troisième donne.', sale: 200 }, ko: { r: 'Il gagne encore. Il te laisse un pourboire.', sale: -120 } }] },
    { id: 'expert', rang: 5, qui: 'Un musée', texte: 'Ils veulent faire expertiser la toile que tu leur as prêtée. Celle que Madame Encre a finie mardi.', choix: [
      { nom: 'Choisir l\'expert toi-même', ok: { r: '« Une œuvre majeure. » Elle prend de la valeur.', propre: -100, mult: [2, 300] } },
      { nom: 'Faire voler la toile', p: 0.6, ok: { r: 'L\'assurance rembourse un faux au prix du vrai.', propre: 200, chaleur: 8 }, ko: { r: 'L\'alarme, elle, était authentique.', chaleur: 24 } }] },
    { id: 'taupe', rang: 5, qui: 'Le commissaire', texte: 'Les stups ont infiltré quelqu\'un chez toi. Il te vend l\'information, pas l\'amitié.', choix: [
      { nom: 'Payer', ok: { r: 'Tu nourris la taupe de fausses adresses.', propre: -90, chaleur: -30 } },
      { nom: 'Changer toutes les planques', ok: { r: 'Une nuit de camions. Au matin, plus rien.', mult: [0.6, 120], chaleur: -20 } }] },
    { id: 'panne', rang: 6, qui: 'Un inconnu', texte: 'Il a tes comptes sur une disquette. Il demande une somme ronde, et il est poli.', choix: [
      { nom: 'Verser la somme', ok: { r: 'Il tient parole. C\'est presque décevant.', propre: -120 } },
      { nom: 'Remonter la piste', p: 0.55, ok: { r: 'C\'était un gamin. Il travaille pour toi depuis ce matin.', mult: [2.2, 300] }, ko: { r: 'Il a envoyé une copie au ministère.', chaleur: 30 } }] },
    { id: 'elections', rang: 7, qui: 'Un candidat', texte: 'Il lui manque des affiches, des voix et des scrupules. Tu peux fournir les deux premiers.', choix: [
      { nom: 'Financer sa campagne', p: 0.7, ok: { r: 'Élu au premier tour. Il te doit tout.', propre: -120, mult: [3, 300], chaleur: -20 }, ko: { r: 'Battu. Il écrit ses mémoires, tu es au chapitre 4.', propre: -120, chaleur: 10 } },
      { nom: 'Financer son adversaire', p: 0.5, ok: { r: 'Un outsider élu : ça coûtait moins cher.', propre: -40, mult: [2, 300] }, ko: { r: 'Le vainqueur a appris pour les affiches d\'en face.', chaleur: 20 } }] },
    { id: 'diner', rang: 7, qui: 'Les autres familles', texte: 'Un dîner, cinq chaises, une nappe blanche. Ils insistent pour que tu viennes seul.', choix: [
      { nom: 'Y aller seul', p: 0.6, ok: { r: 'Au dessert, ils se partagent les restes. Tu prends le plat.', sale: 300 }, ko: { r: 'Tu ressors par la cuisine, plus léger.', sale: -150 } },
      { nom: 'Envoyer des fleurs', ok: { r: 'Ils ont compté les roses. Nombre pair.', chaleur: -5, sale: -30 } }] },
    { id: 'scooter', rang: 0, qui: 'Un petit du quartier', texte: 'Il y a un {dore} garé devant l\'épicerie. Plaqué or, du guidon au pot. Les clés sont dessus.', choix: [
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
      { nom: 'Payer', ok: { r: 'Il te garde la meilleure part du lot.', sale: -75, mult: [1.6, 240] } },
      { nom: 'Passer par son concurrent', p: 0.6, ok: { r: 'Moins cher, et meilleur.', mult: [2, 240] }, ko: { r: 'Le concurrent était un policier très patient.', chaleur: 24 } }] },
    { id: 'overdose', rang: 2, dure: true, qui: 'Un guetteur', texte: 'Un gamin du bloc est aux urgences. Il achetait chez toi.', choix: [
      { nom: 'Payer les soins, sans le dire', ok: { r: 'Il s\'en sort. Sa mère a compris. Elle ne te salue plus.', propre: -90, dossier: -5 } },
      { nom: 'Arrêter la vente quelques jours', ok: { r: 'Le bloc respire un peu. Toi, tu comptes les pertes.', mult: [0.5, 180], chaleur: -15 } },
      { nom: 'Faire comme si de rien n\'était', p: 0.3, ok: { r: 'Personne n\'a parlé. Personne ne t\'a regardé non plus.' }, ko: { r: 'Sa mère, elle, est allée parler au juge.', chaleur: 30 } }] },
    { id: 'chimiste', rang: 3, dure: true, qui: 'Un étudiant en chimie', texte: 'Il prétend pouvoir doubler tes marges. Il a des lunettes et aucun ami.', choix: [
      { nom: 'L\'engager', p: 0.6, ok: { r: 'Il tenait parole. Il lui faut juste une meilleure hotte.', propre: -60, mult: [2.5, 300] }, ko: { r: 'Le garage a brûlé. On l\'a vu depuis la préfecture.', propre: -60, chaleur: 28 } },
      { nom: 'Le renvoyer à ses examens', ok: { r: 'Il aura mention bien.', chaleur: -4 } }] },
    // évènements liés aux lieutenants
    { id: 'h_dispute', rang: 1, homme: true, qui: '{h}', texte: '« On me doit du respect, et une part. Dans cet ordre, ou dans l\'autre. »', choix: [
      { nom: 'Augmenter sa part', ok: { r: '{h} sourit pour la première fois depuis des mois.', propre: -60, loyaute: 25 } },
      { nom: 'Lui rappeler sa place', p: 0.4, ok: { r: '{h} baisse les yeux. Pour cette fois.', loyaute: 10, mult: [1.4, 180] }, ko: { r: '{h} quitte la table sans finir son verre.', loyaute: -20 } }] },
    { id: 'h_anniversaire', rang: 1, homme: true, qui: 'La cuisine du fond', texte: 'C\'est l\'anniversaire de {h}. Personne n\'ose le mentionner devant toi.', choix: [
      { nom: 'Offrir une montre', ok: { r: '{h} la porte déjà. Elle est à l\'heure, et volée.', sale: -45, loyaute: 20 } },
      { nom: 'Ne rien dire', ok: { r: '{h} a soufflé ses bougies sans toi.', loyaute: -8 } }] },
    { id: 'h_arrestation', rang: 2, homme: true, qui: 'Un numéro masqué', texte: '{h} est en garde à vue depuis l\'aube, et n\'a rien dit. Pour l\'instant.', choix: [
      { nom: 'Envoyer le meilleur avocat', ok: { r: 'Dehors avant le dîner. {h} sait qui remercier.', propre: -90, loyaute: 30 } },
      { nom: 'Laisser passer l\'orage', p: 0.5, ok: { r: '{h} n\'a rien lâché. Il faudra s\'en souvenir.', loyaute: -10 }, ko: { r: '{h} a donné deux adresses. Les bonnes.', loyaute: -25, chaleur: 20 } }] },
  ];

  // Se déclenche quand un lieutenant passe sous 25 de loyauté.
  const TRAHISON = { id: 'h_trahison', rang: 0, homme: true, qui: 'Un barman qui te doit la vie', texte: '{h} dîne avec les frères Casta. Ils ont commandé du champagne.', choix: [
    { nom: 'Racheter sa fidélité', ok: { r: '{h} revient, un peu plus cher, un peu plus droit.', propre: -180, loyaute: 45 } },
    { nom: 'Pardonner, devant tout le monde', p: 0.5, ok: { r: '{h} pleure. La salle aussi. Tu tiens une légende.', loyaute: 50, mult: [1.5, 300] }, ko: { r: '{h} n\'a pas attendu le pardon. Le coffre non plus.', sale: -300, depart: true } },
    { nom: 'Couper les ponts', ok: { r: '{h} quitte la ville le soir même. La place est libre.', depart: true, chaleur: -5 } }] };

  const ATOUTS = [
    { id: 'nom', nom: 'Un nom qui pèse', texte: '+10 % de revenus par niveau', max: 10, cout: 2 },
    { id: 'poigne', nom: 'La poignée de main', texte: 'Le deal à la main rapporte le double par niveau', max: 5, cout: 1 },
    { id: 'carnet', nom: 'Le carnet d\'adresses', texte: 'La génération suivante démarre un rang plus haut par niveau', max: 3, cout: 4 },
    { id: 'silence', nom: 'La loi du silence', texte: 'Tous les milieux sont 8 % moins voyants par niveau', max: 5, cout: 2 },
    { id: 'avocats', nom: 'Cabinet d\'avocats', texte: 'Les descentes saisissent moitié moins', max: 1, cout: 5 },
    { id: 'comptable', nom: 'Le comptable de famille', texte: '−3 points de commission de blanchiment par niveau', max: 5, cout: 2 },
    { id: 'insomnie', nom: 'La maison ne dort jamais', texte: '+1 h et +5 points de gains en ton absence par niveau', max: 4, cout: 2 },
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
    { id: 'brulant', nom: 'Funambule', texte: 'Atteindre 95 de chaleur sans descente', test: (s) => s.chaleur >= 95 },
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
    { id: 'villes', nom: 'Le parrain des parrains', texte: 'Conquérir les cinq villes', test: (s) => s.conquises.length >= 5 },
  ];

  const D = { MILIEUX, RANGS, VILLES, PRODUITS, QUARTIERS, FACADES, PLACEMENTS, CONTACTS, HOMMES, COUPS, EVENEMENTS, TRAHISON, ATOUTS, SUCCES };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else racine.Donnees = D;
})(typeof window !== 'undefined' ? window : globalThis);
