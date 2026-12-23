/* À quoi ressemblent les gens. Aucun dessin ici : seulement les tenues, les visages et la garde-robe.
   Un look : peau, cheveux, coiffure, barbe, haut [type, couleur, détail, chemise, doublure], bas, pieds, tete, etc.
   (voir js/personnages.js pour ce que chaque mot dessine). */
(function (racine) {
  'use strict';
  const PEAUX = ['#f1cfb0', '#e0ac82', '#c98d62', '#a56c43', '#7c4a2d', '#553222'];
  const CHEVEUX = [['Noir', '#17110f'], ['Brun', '#3a241a'], ['Châtain', '#6b4226'], ['Roux', '#a8481f'], ['Blond', '#d3a95e'], ['Gris', '#a9a6a2'], ['Blanc', '#ece8df'], ['Bleu', '#2f6fb0'], ['Rose', '#c9568f']];
  const COIFFURES = [['court', 'Court'], ['ras', 'Rasé'], ['degrade', 'Dégradé'], ['raie', 'Raie de côté'], ['plaque', 'Plaqué'], ['boucle', 'Bouclé'], ['afro', 'Afro'], ['carre', 'Carré'], ['long', 'Long'], ['ondule', 'Ondulé'], ['queue', 'Queue de cheval'], ['chignon', 'Chignon'], ['tresses', 'Tresses'], ['crete', 'Crête'], ['chauve', 'Chauve']];
  const BARBES = [['', 'Aucune'], ['rase', 'Trois jours'], ['fine', 'Moustache fine'], ['moustache', 'Moustache'], ['bouc', 'Bouc'], ['courte', 'Barbe courte'], ['longue', 'Barbe longue']];

  // Une tenue par grade, puis ses variantes pour les villes qui ont leur propre mode.
  const TENUES = [
    { nom: 'Capuche et survêtement', haut: ['sweat', '#b4473a', '#f1e3c8'], bas: ['jogging', '#2b3a46', '#f1e3c8'], pieds: ['baskets', '#ece6d8'], tete: ['capuche', '#b4473a'], pose: 'poches' },
    { nom: 'Bomber et casquette', haut: ['bomber', '#5f6d3d', '#272c1f'], bas: ['jean', '#34486a'], pieds: ['baskets', '#ece6d8'], tete: ['casquette', '#b4473a', '#f1e3c8'], pose: 'hanche' },
    { nom: 'Cuir et chaîne', haut: ['cuir', '#2e2b32', '#ece6d8'], bas: ['jean', '#2f3f59'], pieds: ['bottes', '#4a3121'], tete: null, chaine: '#e0b850', pose: 'croises' },
    { nom: 'Costume bordeaux', haut: ['costume', '#6c2f3f', null, '#efe3cb'], bas: ['pantalon', '#4a2230'], pieds: ['souliers', '#2a1a16'], tete: ['feutre', '#6c2f3f', '#2c141c'], chaine: '#e0b850', pose: 'poches' },
    { nom: 'Costume du patron', haut: ['costume', '#2f4468', '#b4303a'], bas: ['pantalon', '#2f4468'], pieds: ['souliers', '#20161a'], tete: ['feutre', '#2f4468', '#18233a'], pochette: '#f1ece0', bouche: 'cigare', pose: 'hanche' },
    { nom: 'Manteau de baron', haut: ['manteau', '#a87b48', '#2f5148', '#f1ece0', '#33313c'], bas: ['pantalon', '#33313c'], pieds: ['souliers', '#20161a'], tete: ['feutre', '#8a6238', '#3a2614'], bouche: 'cigare', pose: 'poches' },
    { nom: 'Gris croisé', haut: ['croise', '#7b7f8a', '#33363f'], bas: ['pantalon', '#7b7f8a'], pieds: ['souliers', '#1b1b21'], tete: null, lunettes: 'dorees', pochette: '#b4303a', pose: 'dos' },
    { nom: 'Manteau noir et écharpe', haut: ['manteau', '#2a2d38', '#7a2e2b', '#f1ece0', '#23262f'], bas: ['pantalon', '#20222b'], pieds: ['souliers', '#101116'], tete: ['feutre', '#2a2d38', '#7a2e2b'], echarpe: '#efe6d2', canne: 1, pose: 'canne' },
    { nom: 'Smoking à la rose', haut: ['smoking', '#1b1b24', '#17171c'], bas: ['pantalon', '#1b1b24'], pieds: ['souliers', '#101116'], tete: null, fleur: '#cf2f3c', bague: '#e0b850', bouche: 'cigare', canne: 1, pose: 'canne' },
  ];
  const MODES = {
    chicago: [
      { nom: 'Gilet et gavroche', haut: ['gilet', '#5b4a35', '#7a2e2b', '#e9e0c8'], bas: ['pantalon', '#4a4436'], pieds: ['souliers', '#3a2618'], tete: ['gavroche', '#6d5a3e'], pose: 'poches' },
      { nom: 'Veste de cuir et gavroche', haut: ['cuir', '#5a3a26', '#e9e0c8'], bas: ['pantalon', '#3f3c34'], pieds: ['bottes', '#2f1f16'], tete: ['gavroche', '#3f3c34'], pose: 'hanche' },
      { nom: 'Rayures de contrebandier', haut: ['croise', '#38404a', '#b4303a'], bas: ['pantalon', '#38404a'], pieds: ['souliers', '#ece6d8'], tete: ['feutre', '#38404a', '#ece6d8'], pose: 'croises' }],
    miami: [
      { nom: 'Chemise à fleurs', haut: ['motifs', '#1f8f8a', '#ffd06b'], bas: ['jean', '#e9dfc9'], pieds: ['baskets', '#ff7f8d'], tete: null, lunettes: 'soleil', pose: 'poches' },
      { nom: 'Survêtement pastel', haut: ['survet', '#ff8fa3', '#fff0f4'], bas: ['jogging', '#5b4bb0', '#fff0f4'], pieds: ['baskets', '#fff0f4'], tete: ['casquette', '#5ce0d2', '#2d2266'], pose: 'hanche' },
      { nom: 'Veste blanche, tee-shirt turquoise', haut: ['costume', '#f3ead9', null, '#46c7bf'], bas: ['pantalon', '#f3ead9'], pieds: ['souliers', '#d8c39a'], tete: null, lunettes: 'soleil', pose: 'poches' }],
    tokyo: [
      { nom: 'Survêtement de Kabukicho', haut: ['survet', '#23242c', '#e8e2d6'], bas: ['jogging', '#23242c', '#e8e2d6'], pieds: ['baskets', '#c22a34'], tete: null, pose: 'poches' },
      { nom: 'Blouson brodé', haut: ['bomber', '#7a2342', '#d9b45a'], bas: ['jean', '#23262f'], pieds: ['baskets', '#ece6d8'], tete: null, pose: 'hanche' },
      { nom: 'Costume noir, col ouvert', haut: ['costume', '#22222b', null, '#c22a34'], bas: ['pantalon', '#22222b'], pieds: ['souliers', '#101116'], tete: null, chaine: '#e0b850', pose: 'croises' }],
    neoparis: [
      { nom: 'Capuche connectée', haut: ['sweat', '#33457c', '#8ff0ff'], bas: ['jogging', '#141d38', '#ff8ad1'], pieds: ['baskets', '#ff8ad1'], tete: ['capuche', '#33457c'], pose: 'poches' },
      { nom: 'Blouson à néons', haut: ['bomber', '#1d2547', '#ff8ad1'], bas: ['jogging', '#141d38', '#8ff0ff'], pieds: ['bottes', '#3a4470'], tete: null, lunettes: 'cyber', pose: 'hanche' },
      { nom: 'Cuir synthétique', haut: ['cuir', '#5a2f7c', '#8ff0ff'], bas: ['pantalon', '#1a2240'], pieds: ['bottes', '#0e1226'], tete: null, lunettes: 'cyber', chaine: '#8ff0ff', pose: 'croises' }],
  };

  /* La garde-robe. place : un seul objet à la fois par place. prix en francs, payés en argent sale.
     allure : points d'allure ; chacun ajoute un peu à ce que rapporte un deal à la main. */
  const PLACES = [['tete', 'Sur la tête'], ['yeux', 'Lunettes'], ['cou', 'Autour du cou'], ['main', 'Au poignet'], ['doigt', 'Au doigt'], ['bouche', 'Au coin des lèvres'], ['appui', 'À la main'], ['tenue', 'Tenues de vitrine']];
  const GARDEROBE = [
    { id: 'bonnet', place: 'tete', nom: 'Bonnet', prix: 80, allure: 0, look: { tete: ['bonnet', '#2f5148'] } },
    { id: 'casquette', place: 'tete', nom: 'Casquette', prix: 150, allure: 1, look: { tete: ['casquette', '#1f2a44', '#f1e3c8'] } },
    { id: 'beret', place: 'tete', nom: 'Béret', prix: 220, allure: 1, look: { tete: ['beret', '#23242c'] } },
    { id: 'canotier', place: 'tete', nom: 'Canotier', prix: 450, allure: 1, look: { tete: ['canotier', '#e6cf96', '#b4303a'] } },
    { id: 'feutre', place: 'tete', nom: 'Chapeau de feutre', prix: 1200, allure: 2, look: { tete: ['feutre', '#3a3a44', '#15151b'] } },
    { id: 'couronne', place: 'tete', nom: 'Couronne', prix: 250000, allure: 6, texte: 'On n\'est jamais si bien couronné que par soi-même.', look: { tete: ['roi', '#e8bd4f'] } },
    { id: 'soleil', place: 'yeux', nom: 'Lunettes de soleil', prix: 400, allure: 1, look: { lunettes: 'soleil' } },
    { id: 'rondes', place: 'yeux', nom: 'Lunettes rondes', prix: 600, allure: 1, look: { lunettes: 'rondes' } },
    { id: 'dorees', place: 'yeux', nom: 'Monture en or', prix: 4500, allure: 2, look: { lunettes: 'dorees' } },
    { id: 'chaine', place: 'cou', nom: 'Chaîne en or', prix: 6000, allure: 2, look: { chaine: '#e0b850' } },
    { id: 'perles', place: 'cou', nom: 'Collier de perles', prix: 22000, allure: 3, look: { chaine: '#f7f1e4' } },
    { id: 'acier', place: 'main', nom: 'Montre en acier', prix: 2500, allure: 1, look: { montre: '#b9bec4' } },
    { id: 'or', place: 'main', nom: 'Montre en or', prix: 60000, allure: 4, look: { montre: '#e0b850' } },
    { id: 'chevaliere', place: 'doigt', nom: 'Chevalière', prix: 9000, allure: 2, look: { bague: '#e0b850' } },
    { id: 'curedent', place: 'bouche', nom: 'Cure-dent', prix: 5, allure: 0, texte: 'La boîte de cent. Le style, lui, n\'a pas de prix.', look: { bouche: 'curedent' } },
    { id: 'cigare', place: 'bouche', nom: 'Cigare', prix: 180, allure: 1, look: { bouche: 'cigare' } },
    { id: 'canne', place: 'appui', nom: 'Canne à pommeau', prix: 3500, allure: 2, look: { canne: 1 } },
    { id: 'dore', place: 'tenue', nom: 'Survêtement doré', prix: 2800, allure: 2, texte: 'Assorti à un certain scooter.', look: { haut: ['survet', '#d9a93a', '#fff3cf'], bas: ['jogging', '#d9a93a', '#fff3cf'], pieds: ['baskets', '#ece6d8'], tete: null, pose: 'poches' } },
    { id: 'blanc', place: 'tenue', nom: 'Costume blanc', prix: 12000, allure: 3, look: { haut: ['costume', '#f3ead9', '#23262f', '#4c4a55'], bas: ['pantalon', '#f3ead9'], pieds: ['souliers', '#ece6d8'], tete: null, pochette: '#b4303a', pose: 'hanche' } },
    { id: 'fourrure', place: 'tenue', nom: 'Manteau de fourrure', prix: 90000, allure: 5, texte: 'Synthétique, d\'après l\'étiquette. L\'étiquette est fausse.', look: { haut: ['fourrure', '#6b4a35', null, null, '#1d1b22'], bas: ['pantalon', '#1d1b22'], pieds: ['souliers', '#101116'], tete: null, chaine: '#e0b850', pose: 'poches' } },
  ];
  const objet = (id) => GARDEROBE.find((x) => x.id === id), NOM_MAX = 18;

  const depart = () => ({ nom: '', peau: 2, coiffure: 'court', cheveux: 0, barbe: '', tenue: -1, achats: {}, porte: {}, vu: 0 }); // vu : l'onglet « Toi » a été ouvert une fois
  // Garde ce qui a un sens, remplace le reste : une sauvegarde abîmée ne casse jamais le personnage.
  function valider(l, rangMax) {
    const N = depart(), o = l && typeof l === 'object' ? l : {}, entier = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
    if (typeof o.nom === 'string') N.nom = o.nom.replace(/\s+/g, ' ').trim().slice(0, NOM_MAX);
    if (entier(o.peau, PEAUX.length)) N.peau = o.peau;
    if (entier(o.cheveux, CHEVEUX.length)) N.cheveux = o.cheveux;
    if (COIFFURES.some(([id]) => id === o.coiffure)) N.coiffure = o.coiffure;
    if (BARBES.some(([id]) => id === o.barbe)) N.barbe = o.barbe;
    if (entier(o.tenue, TENUES.length) && o.tenue <= rangMax) N.tenue = o.tenue;
    N.vu = o.vu ? 1 : 0;
    const a = o.achats && typeof o.achats === 'object' ? o.achats : {}, p = o.porte && typeof o.porte === 'object' ? o.porte : {};
    GARDEROBE.forEach((x) => { if (a[x.id]) N.achats[x.id] = 1; });
    PLACES.forEach(([id]) => { const x = typeof p[id] === 'string' && objet(p[id]); if (x && x.place === id && N.achats[x.id]) N.porte[id] = x.id; else if (p[id] === 'rien') N.porte[id] = 'rien'; });
    return N;
  }
  const allure = (l) => Object.values(l.porte).reduce((s, id) => s + (objet(id) ? objet(id).allure : 0), 0);
  const tenue = (ville, rang) => (MODES[ville] && MODES[ville][rang]) || TENUES[rang];
  const VIDES = { tete: ['tete'], yeux: ['lunettes'], cou: ['chaine', 'echarpe'], bouche: ['bouche'], appui: ['canne'] };

  // Le personnage du joueur, tel qu'il est habillé en ce moment.
  function heros(S) {
    const l = S.look, vitrine = objet(l.porte.tenue), base = { peau: PEAUX[l.peau], cheveux: CHEVEUX[l.cheveux][1], coiffure: l.coiffure, barbe: l.barbe, cils: ['long', 'ondule', 'carre', 'queue', 'chignon'].includes(l.coiffure) && !l.barbe };
    if (S.justice === 'cellule') return { ...base, haut: ['detenu', '#c9c2b0', '#33363c'], bas: ['pantalon', '#a59e8c'], pieds: ['baskets', '#8d8778'], tete: null, matricule: 1, pose: 'barreaux' };
    const r = { ...base, ...tenue(S.ville, l.tenue < 0 ? S.rang : Math.min(l.tenue, S.rangMax)), ...(vitrine ? vitrine.look : {}) };
    for (const [place, id] of Object.entries(l.porte)) { if (place === 'tenue') continue; if (id === 'rien') (VIDES[place] || []).forEach((k) => { r[k] = null; }); else if (objet(id)) Object.assign(r, objet(id).look); }
    // Une capuche relevée cacherait un chapeau ou une coiffure choisis exprès : elle retombe.
    return r;
  }

  // ---- Les autres --------------------------------------------------------
  const COSTUME = (k, cr, ch) => ({ haut: ['costume', k, cr, ch], bas: ['pantalon', k], pieds: ['souliers', '#1b1518'] });
  const GENS = {
    // les lieutenants
    momo: { peau: '#a56c43', coiffure: 'degrade', tete: ['casquette_dos', '#e8b13f'], haut: ['survet', '#1f7a5a', '#f1ece0'], bas: ['jogging', '#1f7a5a', '#f1ece0'], pieds: ['baskets', '#ece6d8'], taille: 0.9, humeur: 'content', pose: 'poches' },
    vera: { peau: '#f1cfb0', cheveux: '#b1451f', coiffure: 'carre', cils: 1, taches: 1, cicatrice: 1, haut: ['cuir', '#5b3440', '#ece6d8'], bas: ['jean', '#2b3346'], pieds: ['bottes', '#2a1c18'], taille: 0.95, humeur: 'fier', tientD: 'pied', pose: 'hanche' },
    capitaine: { peau: '#e0ac82', cheveux: '#ece8df', barbe: 'longue', rides: 1, tete: ['marin', '#f1ece0', '#1f2f4c'], haut: ['marin', '#2a3d60', '#e9e2d0'], bas: ['pantalon', '#23304a'], pieds: ['bottes', '#17171c'], carrure: 1.35, bouche: 'pipe', pose: 'dos' },
    lola: { peau: '#c98d62', coiffure: 'ondule', cils: 1, levres: '#b3202e', boucles: '#e0b850', haut: ['tailleur', '#7a2350', '#e0b850', '#f7dfe6'], bas: ['pantalon', '#7a2350'], pieds: ['talons', '#2a1020'], taille: 0.97, humeur: 'fier', pose: 'hanche' },
    croupier: { peau: '#f1cfb0', coiffure: 'plaque', barbe: 'fine', visage: 'fin', tete: ['visiere', '#2f8a5a'], haut: ['gilet', '#22242e', '#b4303a', '#f1ece0'], bas: ['pantalon', '#22242e'], pieds: ['souliers', '#101116'], tientD: 'carte', pose: 'montre' },
    encre: { peau: '#e0ac82', cheveux: '#a9a6a2', coiffure: 'chignon', lunettes: 'rondes', cils: 1, rides: 1, levres: '#8f3a55', boucles: '#f1ece0', haut: ['cardigan', '#5a4b88', '#e0b850', '#efe6d2'], bas: ['pantalon', '#33313c'], pieds: ['talons', '#33313c'], taille: 0.9, pose: 'croises' },
    zero: { peau: '#553222', haut: ['sweat', '#262b3b', '#5ce0d2'], bas: ['jogging', '#191d2a', '#5ce0d2'], pieds: ['baskets', '#5ce0d2'], tete: ['capuche', '#262b3b'], masque: '#5ce0d2', taille: 0.94, pose: 'poches' },
    notaire: { peau: '#f1cfb0', cheveux: '#8d8a84', coiffure: 'couronne', visage: 'large', lunettes: 'rondes', rides: 1, carrure: 1.3, haut: ['croise', '#555a66', '#2f5148'], bas: ['pantalon', '#555a66'], pieds: ['souliers', '#1b1518'], tientD: 'valise', pose: 'repos' },
    // les contacts
    agent: { peau: '#e0ac82', barbe: 'moustache', cheveux: '#6b4226', tete: ['police', '#2f4a73', '#1d2f4c'], haut: ['uniforme', '#3a5a8a', '#e0b850'], bas: ['pantalon', '#23304a'], pieds: ['bottes', '#17171c'], carrure: 1.15 },
    greffier: { peau: '#c98d62', coiffure: 'raie', lunettes: 'carrees', visage: 'fin', humeur: 'inquiet', haut: ['cardigan', '#5f7a5a', '#e0b850', '#f1ece0'], bas: ['pantalon', '#4a4436'], pieds: ['souliers', '#2a1a16'], tientD: 'classeur' },
    commissaire: { peau: '#c98d62', cheveux: '#3a241a', coiffure: 'degrade', barbe: 'moustache', humeur: 'inquiet', haut: ['cuir', '#5a4636', '#e9e2d0'], bas: ['jean', '#34486a'], pieds: ['souliers', '#2a1a16'], montre: '#e0b850' }, // l'adjoint : c'est lui qui a un prix
    journaliste: { peau: '#7c4a2d', coiffure: 'chauve', barbe: 'courte', lunettes: 'carrees', humeur: 'fier', haut: ['gilet', '#6a4a35', '#2f4468', '#efe6d2'], bas: ['pantalon', '#4a4436'], pieds: ['souliers', '#2a1a16'], tientD: 'journal' },
    juge: { peau: '#f1cfb0', cheveux: '#ece8df', coiffure: 'raie', lunettes: 'dorees', rides: 1, haut: ['toge', '#1f1c26', '#a8303a'], bas: ['pantalon', '#1f1c26'], pieds: ['souliers', '#101116'], tientD: 'marteau' },
    // celui ou celle qui te court après, une personne par ville ; le carnet est de toutes les époques
    flic_marseille: { peau: '#e0ac82', cheveux: '#8d8a84', coiffure: 'court', barbe: 'rase', rides: 1, humeur: 'fatigue', haut: ['manteau', '#b49a6c', '#5a3440', '#e8dfcb', '#4a4650'], bas: ['pantalon', '#4a4650'], pieds: ['souliers', '#2a1a16'], tientD: 'carnet' },
    flic_chicago: { peau: '#f1cfb0', cheveux: '#6b4226', coiffure: 'plaque', visage: 'fin', humeur: 'calme', tete: ['feutre', '#3f4a5c'], haut: ['croise', '#52607a', '#2a3346', '#f1ece0'], bas: ['pantalon', '#52607a'], pieds: ['souliers', '#1b1518'], tientD: 'carnet' },
    flic_miami: { peau: '#a56c43', cheveux: '#17110f', coiffure: 'queue', cils: 1, lunettes: 'soleil', boucles: '#e0b850', humeur: 'calme', haut: ['tailleur', '#f3ead9', '#e0b850', '#3fb8ae'], bas: ['pantalon', '#f3ead9'], pieds: ['souliers', '#c9b48e'], tientD: 'carnet' },
    flic_tokyo: { peau: '#f1cfb0', cheveux: '#17110f', coiffure: 'raie', barbe: 'rase', lunettes: 'carrees', rides: 1, humeur: 'fatigue', haut: ['costume', '#3a4356', '#8a3a44', '#f1ece0'], bas: ['pantalon', '#3a4356'], pieds: ['souliers', '#1b1518'], tientD: 'carnet' },
    flic_neoparis: { peau: '#e0ac82', cheveux: '#dfe8f4', coiffure: 'carre', cils: 1, lunettes: 'cyber', cyber: '#ff8ad1', humeur: 'calme', haut: ['uniforme', '#2b5f9c', '#8ff0ff'], bas: ['pantalon', '#1f2f54'], pieds: ['bottes', '#3a4470'], tientD: 'carnet' },
    // les clans
    casta: { peau: '#c98d62', coiffure: 'plaque', barbe: 'moustache', visage: 'large', carrure: 1.35, chaine: '#e0b850', humeur: 'colere', haut: ['chemise', '#8a5238', null], bas: ['pantalon', '#3a2a22'], pieds: ['souliers', '#1b1518'] },
    anciens: { peau: '#f1cfb0', cheveux: '#ece8df', coiffure: 'plaque', barbe: 'fine', rides: 1, humeur: 'calme', ...COSTUME('#9f8fc4', '#4a3a66', '#f7f3ea'), pochette: '#f7f3ea', canne: 1 },
    dockers: { peau: '#e0ac82', cheveux: '#6b4226', barbe: 'courte', visage: 'large', carrure: 1.4, tete: ['bonnet', '#1d66c2'], humeur: 'fier', haut: ['marin', '#2b5592', '#e9e2d0'], bas: ['jean', '#26344a'], pieds: ['bottes', '#3a2618'] },
    // les fournisseurs
    'Le Belge': { peau: '#f1cfb0', cheveux: '#d3a95e', barbe: 'bacchantes', visage: 'large', carrure: 1.2, tete: ['beret', '#33313c'], haut: ['cardigan', '#7a5a30', null, '#efe6d2'], humeur: 'content' },
    'La Comtesse': { peau: '#f1cfb0', cheveux: '#ece8df', coiffure: 'chignon', cils: 1, levres: '#a8303a', chaine: '#f7f1e4', boucles: '#f7f1e4', haut: ['tailleur', '#5a3a72', null, '#f7f3ea'], humeur: 'fier' },
    'Petit Louis': { peau: '#e0ac82', cheveux: '#a8481f', taches: 1, taille: 0.84, tete: ['gavroche', '#6d5a3e'], haut: ['gilet', '#4a4436', '#b4303a', '#e9e0c8'], humeur: 'content' },
    'Le Docteur': { peau: '#7c4a2d', coiffure: 'ras', lunettes: 'rondes', visage: 'fin', haut: ['blouse', '#efece2', '#3a6ea8', '#5a7a8a'], tientD: 'fiole' },
    'Tante Rose': { peau: '#c98d62', cheveux: '#a9a6a2', cils: 1, rides: 1, levres: '#c9567f', tete: ['fichu', '#d97a94'], haut: ['cardigan', '#b8506c', '#f7dfe6', '#f7dfe6'], humeur: 'content' },
    'Le Muet': { peau: '#a56c43', barbe: 'rase', tete: ['bonnet', '#3a3f4c'], haut: ['manteau', '#3f4654', null, '#5a6070', '#23262f'], echarpe: '#6b707c', humeur: 'calme' },
    'Gros Paul': { peau: '#f1cfb0', cheveux: '#6b4226', coiffure: 'couronne', barbe: 'moustache', visage: 'large', carrure: 1.7, haut: ['tablier', '#b9c4c9', '#efece2'], humeur: 'rire' },
    'La Veuve': { peau: '#e0ac82', cils: 1, levres: '#7a1f2e', tete: ['fichu', '#1d1b22'], boucles: '#e0b850', haut: ['manteau', '#24212b', null, '#24212b', '#17151c'], humeur: 'triste' },
    'L\'Ingénieur': { peau: '#e0ac82', cheveux: '#3a241a', coiffure: 'raie', lunettes: 'carrees', haut: ['gilet', '#39536b', '#e0b850', '#f1ece0'], humeur: 'calme' },
    'Le Boiteux': { peau: '#c98d62', cheveux: '#a9a6a2', barbe: 'courte', cicatrice: 1, rides: 1, canne: 1, haut: ['manteau', '#5b4a35', null, '#8a7a5a', '#33302a'], tete: ['feutre', '#4a3c2c'], humeur: 'fatigue' },
    'Cent-Pour-Cent': { peau: '#553222', coiffure: 'crete', lunettes: 'soleil', chaine: '#e0b850', barbe: 'bouc', haut: ['survet', '#d9a93a', '#fff3cf'], humeur: 'rire' },
    'La Sirène': { peau: '#e0ac82', cheveux: '#2f8f94', coiffure: 'ondule', cils: 1, levres: '#c9568f', boucles: '#8ff0ff', haut: ['cuir', '#24505c', '#d8f3ee'], humeur: 'fier' },
    // ceux qui appellent
    tante: { peau: '#c98d62', cheveux: '#3a241a', coiffure: 'chignon', cils: 1, levres: '#b3202e', boucles: '#e0b850', haut: ['cardigan', '#a8472f', '#e0b850', '#f1ece0'], humeur: 'inquiet' },
    guetteur: { peau: '#7c4a2d', coiffure: 'ras', tete: ['capuche', '#4a5a66'], haut: ['sweat', '#4a5a66', '#e6dcc4'], humeur: 'inquiet', taille: 0.92 },
    gardien: { peau: '#e0ac82', cheveux: '#a9a6a2', barbe: 'moustache', tete: ['police', '#5a4a35', '#3a2f22'], haut: ['uniforme', '#7a6648', '#e0b850'], humeur: 'surpris' },
    cure: { peau: '#f1cfb0', cheveux: '#a9a6a2', coiffure: 'couronne', rides: 1, haut: ['soutane', '#23222b', '#e0b850'], humeur: 'calme' },
    avocat: { peau: '#a56c43', coiffure: 'plaque', lunettes: 'dorees', haut: ['toge', '#1f1c26', null], humeur: 'inquiet' },
    vedette: { peau: '#e0ac82', cheveux: '#d3a95e', coiffure: 'ondule', cils: 1, levres: '#c9304f', lunettes: 'soleil', boucles: '#e0b850', haut: ['fourrure', '#c9b48e', null, null, '#7a2350'], humeur: 'fier' },
    reportere: { peau: '#f1cfb0', cheveux: '#3a241a', coiffure: 'carre', cils: 1, lunettes: 'rondes', haut: ['manteau', '#4a6a72', null, '#f1ece0', '#33313c'], humeur: 'fier', tientD: 'appareil' },
    caissiere: { peau: '#c98d62', coiffure: 'queue', cils: 1, levres: '#a8303a', haut: ['gilet', '#22242e', '#e0b850', '#f1ece0'], humeur: 'inquiet' },
    musee: { peau: '#f1cfb0', cheveux: '#a9a6a2', coiffure: 'carre', cils: 1, lunettes: 'dorees', haut: ['tailleur', '#2f5148', '#e0b850', '#f1ece0'], humeur: 'calme' },
    inconnu: { peau: '#c98d62', haut: ['sweat', '#1d2029', '#8a8f9c'], tete: ['capuche', '#1d2029'], masque: '#ff8a5c', humeur: 'calme' },
    candidat: { peau: '#f1cfb0', cheveux: '#6b4226', coiffure: 'raie', ...COSTUME('#2f4a7a', '#b4303a'), pochette: '#f1ece0', humeur: 'rire' },
    jeune: { peau: '#a56c43', coiffure: 'boucle', haut: ['bomber', '#b4473a', '#2b2a33'], humeur: 'content', taille: 0.92 },
    client: { peau: '#f1cfb0', cheveux: '#d3a95e', coiffure: 'court', barbe: 'rase', haut: ['chemise', '#8a9a5a', null], humeur: 'triste' },
    voisine: { peau: '#e0ac82', cheveux: '#a9a6a2', coiffure: 'carre', cils: 1, rides: 1, lunettes: 'rondes', haut: ['cardigan', '#6a7a4a', '#efe6d2', '#efe6d2'], humeur: 'colere' },
    chimiste: { peau: '#f1cfb0', cheveux: '#3a241a', coiffure: 'boucle', lunettes: 'rondes', haut: ['blouse', '#efece2', '#b4303a', '#5a7a8a'], humeur: 'surpris', visage: 'fin' },
    cuisiniere: { peau: '#7c4a2d', cils: 1, tete: ['toque', '#f1ece0'], haut: ['tablier', '#b4473a', '#f1ece0'], humeur: 'inquiet' },
    barman: { peau: '#a56c43', coiffure: 'chauve', barbe: 'courte', haut: ['gilet', '#3a2a22', '#e0b850', '#f1ece0'], humeur: 'inquiet' },
    livreur: { peau: '#a56c43', coiffure: 'court', barbe: 'rase', tete: ['casquette', '#2f6fb0', '#f1ece0'], haut: ['chemise', '#5f8fc0', null], humeur: 'surpris' },
    grandmere: { peau: '#c98d62', cheveux: '#ece8df', coiffure: 'chignon', cils: 1, rides: 1, lunettes: 'rondes', haut: ['cardigan', '#7a8f6a', '#e0b850', '#f7dfe6'], humeur: 'content' },
    assureur: { peau: '#f1cfb0', cheveux: '#17110f', coiffure: 'plaque', barbe: 'fine', visage: 'fin', ...COSTUME('#5a5f4a', '#d9a93a'), humeur: 'rire' },
    president: { peau: '#e0ac82', cheveux: '#a9a6a2', coiffure: 'couronne', visage: 'large', carrure: 1.5, haut: ['survet', '#2f6fb0', '#f1ece0'], echarpe: '#e8b13f', humeur: 'inquiet' },
    facteur: { peau: '#7c4a2d', barbe: 'courte', tete: ['casquette', '#2b4a7a', '#e8c13f'], haut: ['chemise', '#7f9fc0', null], humeur: 'calme' },
    marin: { peau: '#c98d62', cheveux: '#ece8df', barbe: 'courte', rides: 1, tete: ['bonnet', '#b4303a'], haut: ['marin', '#2a3d60', '#e9e2d0'], humeur: 'surpris' },
    banquier: { peau: '#f1cfb0', cheveux: '#8d8a84', coiffure: 'raie', lunettes: 'rondes', ...COSTUME('#3f4654', '#2f5148'), pochette: '#f1ece0', humeur: 'calme' },
    directrice: { peau: '#553222', coiffure: 'chignon', cils: 1, lunettes: 'carrees', boucles: '#e0b850', haut: ['tailleur', '#8a3a2f', '#e0b850', '#f1ece0'], humeur: 'content' },
    confrere: { peau: '#a56c43', coiffure: 'plaque', barbe: 'bouc', lunettes: 'soleil', chaine: '#e0b850', haut: ['motifs', '#2f8a5a', '#ffe08a'], humeur: 'fier' },
    greffiere: { peau: '#e0ac82', cheveux: '#a8481f', coiffure: 'queue', cils: 1, taches: 1, lunettes: 'rondes', haut: ['cardigan', '#4a6a72', '#e0b850', '#f1ece0'], humeur: 'inquiet' },
    temoin: { peau: '#f1cfb0', cheveux: '#6b4226', coiffure: 'court', visage: 'fin', haut: ['tshirt', '#d9c38a', '#5a7a4a'], humeur: 'inquiet' },
    pompier: { peau: '#e0ac82', cheveux: '#6b4226', barbe: 'moustache', carrure: 1.3, tete: ['police', '#8a2430', '#3a1014'], haut: ['uniforme', '#2a2f42', '#e0b850'], humeur: 'calme' },
    voyante: { peau: '#c98d62', cheveux: '#17110f', coiffure: 'ondule', cils: 1, levres: '#8f3a55', boucles: '#e0b850', chaine: '#e0b850', tete: ['fichu', '#6a3a8c'], haut: ['cardigan', '#5a2f7c', '#e0b850', '#f1ece0'], humeur: 'calme' },
    realisatrice: { peau: '#7c4a2d', coiffure: 'afro', cils: 1, lunettes: 'carrees', haut: ['cuir', '#3a2f3c', '#ece6d8'], echarpe: '#b4473a', humeur: 'fier' },
    impots: { peau: '#f1cfb0', cheveux: '#8d8a84', coiffure: 'raie', lunettes: 'carrees', visage: 'fin', ...COSTUME('#8a8a84', '#5a5f6a'), humeur: 'calme' },
    promoteur: { peau: '#e0ac82', cheveux: '#17110f', coiffure: 'plaque', lunettes: 'dorees', visage: 'large', carrure: 1.35, ...COSTUME('#b08a5a', '#2f4468'), humeur: 'rire' },
    arbitre: { peau: '#a56c43', coiffure: 'court', haut: ['survet', '#23242c', '#e8c13f'], humeur: 'inquiet' },
    taxi: { peau: '#c98d62', cheveux: '#3a241a', barbe: 'moustache', tete: ['gavroche', '#4a4a44'], haut: ['cuir', '#6a4a35', '#ece6d8'], humeur: 'fatigue' },
    ecrivain: { peau: '#f1cfb0', cheveux: '#a9a6a2', coiffure: 'boucle', barbe: 'longue', lunettes: 'rondes', haut: ['cardigan', '#4a5a4a', '#e0b850', '#efe6d2'], echarpe: '#8a5238', humeur: 'calme' },
    suisse: { peau: '#f1cfb0', cheveux: '#ece8df', coiffure: 'court', rides: 1, lunettes: 'dorees', ...COSTUME('#2a2d38', '#b4303a'), humeur: 'calme' },
    cabinet: { peau: '#c98d62', cheveux: '#3a241a', coiffure: 'carre', cils: 1, boucles: '#f1ece0', haut: ['tailleur', '#2f4468', '#e0b850', '#f1ece0'], humeur: 'inquiet' },
    ingenieure: { peau: '#553222', coiffure: 'tresses', cils: 1, lunettes: 'carrees', haut: ['gilet', '#39536b', '#e0b850', '#f1ece0'], humeur: 'calme' },
    maire: { peau: '#f1cfb0', cheveux: '#ece8df', coiffure: 'raie', carrure: 1.35, visage: 'large', ...COSTUME('#2a3a5a', '#b4303a'), echarpe: '#3f6fc0', humeur: 'rire' },
    cardinal: { peau: '#e0ac82', cheveux: '#ece8df', coiffure: 'couronne', rides: 1, haut: ['soutane', '#a8202e', '#e0b850'], chaine: '#e0b850', humeur: 'calme' },
    vieuxflic: { peau: '#e0ac82', cheveux: '#ece8df', coiffure: 'couronne', barbe: 'moustache', rides: 1, haut: ['cardigan', '#7a6a4a', '#4a4650', '#e8dfcb'], humeur: 'content' },
    // gens de la rue
    civil: { peau: '#f1cfb0', cheveux: '#6b4226', barbe: 'moustache', lunettes: 'soleil', haut: ['manteau', '#8a7a5c', null, '#cfc6b0', '#4a4650'], bas: ['pantalon', '#4a4650'], pieds: ['souliers', '#2a1a16'], tete: ['feutre', '#6d5f45'], tientD: 'journal', humeur: 'calme' },
    photographe: { peau: '#e0ac82', cheveux: '#17110f', coiffure: 'court', haut: ['gilet', '#6d6a4a', '#33363f', '#c9c2a8'], bas: ['jean', '#34486a'], pieds: ['bottes', '#3a2618'], tete: ['casquette_dos', '#3a3f4c'], tientD: 'appareil', humeur: 'fier' },
    presse: { peau: '#7c4a2d', coiffure: 'court', ...COSTUME('#6a7a8c', '#e0b850'), humeur: 'inquiet' },
    dame: { peau: '#f1cfb0', cheveux: '#ece8df', coiffure: 'chignon', cils: 1, rides: 1, haut: ['manteau', '#7a5a7c', null, '#efe6d2', '#4a3a4c'], bas: ['pantalon', '#4a3a4c'], pieds: ['talons', '#33232f'], tientD: 'courses', tientG: 'courses', taille: 0.86, humeur: 'triste' },
    touriste: { peau: '#f1cfb0', cheveux: '#d3a95e', coiffure: 'raie', lunettes: 'soleil', tete: ['canotier', '#e6cf96', '#2f7a8a'], haut: ['motifs', '#d9744a', '#fff0c9'], bas: ['jean', '#c9b48e'], pieds: ['baskets', '#ece6d8'], tientD: 'journal', humeur: 'surpris', carrure: 1.2 },
    musicien: { peau: '#553222', coiffure: 'afro', barbe: 'bouc', lunettes: 'rondes', haut: ['chemise', '#a8602f', null], bas: ['jean', '#34486a'], pieds: ['bottes', '#3a2618'], tientD: 'micro', humeur: 'rire' },
  };
  // Qui décroche, évènement par évènement ; ceux d'un lieutenant montrent le lieutenant.
  const APPELS = { cousin: 'tante', patrouille: 'guetteur', sac: 'gardien', rival: 'casta', gala: 'cure', douanes: 'dockers', balance: 'avocat', chanteur: 'vedette', journal: 'reportere', tricheur: 'caissiere', expert: 'musee', taupe: 'commissaire',
    panne: 'inconnu', elections: 'candidat', diner: 'anciens', scooter: 'jeune', coupe: 'client', voisins: 'voisine', overdose: 'guetteur', chimiste: 'chimiste', h_anniversaire: 'cuisiniere', h_arrestation: 'inconnu', h_trahison: 'barman',
    livreur: 'livreur', tisane: 'grandmere', tuyau: 'client', cave: 'gardien', controle: 'guetteur', assureur: 'assureur', maillots: 'president', recommande: 'facteur', filature: 'civil', perroquets: 'marin', banquier: 'banquier', conference: 'directrice', destockage: 'confrere',
    syndicat: 'guetteur', broyeuse: 'greffiere', campagne: 'temoin', pompiers: 'pompier', voyante: 'voyante', tournage: 'realisatrice', tonnes: 'impots', mariage: 'anciens', the: 'juge', residence: 'promoteur', arbitre: 'arbitre', taxi: 'taxi', memoires: 'ecrivain', demicode: 'suisse',
    ministre: 'cabinet', sosie: 'client', cameras: 'ingenieure', statue: 'maire', cardinal: 'cardinal', h_mariage: 'vieuxflic', h_dette: 'caissiere', // le sosie, lui, prend ton propre visage
    filleul: 'voisine', gymnase: 'directrice', banc: 'gardien', employe: 'client', copie: 'confrere', portraits: 'ecrivain', ruban: 'maire', retraite: 'vieuxflic', roses: 'anciens', fille: 'cabinet', necro: 'inconnu' };

  const BAS = { bas: ['pantalon', '#3a3d49'], pieds: ['souliers', '#1f1a1c'] };
  function graine(t) { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = (h ^ (h >>> 13)) >>> 0; return () => (h = Math.imul(h, 48271) >>> 0 || 1, (h >>> 8) / 16777216); }
  const prend = (l, r) => l[Math.floor(r() * l.length) % l.length];
  // 'flic' est la même fonction partout, mais pas la même tête : elle dépend de la ville.
  const qui = (id, ville) => { const g = GENS[id === 'flic' ? 'flic_' + (GENS['flic_' + ville] ? ville : 'marseille') : id]; return g ? { ...BAS, ...g } : null; };

  // Un patron de commerce : toujours le même pour un nom donné, l'humeur suit son caractère.
  function patron(nom, caractere) {
    const r = graine(nom + caractere), femme = nom.startsWith('Mme'), age = r();
    return { ...BAS, peau: prend(PEAUX, r), cheveux: age > 0.6 ? prend(['#a9a6a2', '#ece8df'], r) : prend(['#17110f', '#3a241a', '#6b4226', '#a8481f'], r), rides: age > 0.6 ? 1 : 0, coiffure: femme ? prend(['chignon', 'carre', 'ondule', 'queue', 'boucle'], r) : prend(['court', 'raie', 'couronne', 'chauve', 'boucle', 'plaque'], r),
      barbe: femme ? '' : prend(['', '', 'moustache', 'courte', 'rase', 'bacchantes'], r), cils: femme ? 1 : 0, levres: femme && r() > 0.4 ? '#b3404f' : null, boucles: femme && r() > 0.5 ? '#e0b850' : null, lunettes: prend(['', '', 'rondes', 'carrees'], r), carrure: 0.9 + r() * 0.6, visage: prend(['', 'large', 'fin'], r),
      haut: prend([['tablier', '#7a94a0', '#f1ece0'], ['tablier', '#b0684a', '#efe3cb'], ['chemise', '#6f8f7a', null], ['cardigan', '#8a5a3a', '#e0b850', '#f1ece0'], ['gilet', '#4a4a5c', '#b4303a', '#f1ece0']], r),
      humeur: { peureux: 'inquiet', cupide: 'fier', honnete: 'calme', tetu: 'colere', sentimental: 'content' }[caractere] || 'calme' };
  }
  // Un passant ou un client, dans la mode de la ville.
  const VESTIAIRE = {
    chicago: { haut: [['gilet', '#4a4a44', '#7a2e2b', '#e9e0c8'], ['manteau', '#5a5548', '#33302a', '#e9e0c8', '#3a3832'], ['costume', '#5d6a66', '#7a2e2b'], ['croise', '#6a5a48', '#33302a'], ['cuir', '#5a3a26', '#e9e0c8']], bas: [['pantalon', '#4a4436'], ['pantalon', '#38404a']], pieds: [['souliers', '#3a2618']], tete: [['gavroche', '#5b5040'], ['feutre', '#4a4a44'], ['canotier', '#e0cf9c'], null] },
    miami: { haut: [['motifs', '#e0607a', '#ffe08a'], ['motifs', '#2f8fc0', '#fff0f4'], ['tshirt', '#fff0f4', '#ff7f8d'], ['debardeur', '#5ce0d2'], ['costume', '#f3c9d2', null, '#7a6ad0'], ['survet', '#7a6ad0', '#ffe08a']], bas: [['jean', '#6f86c0'], ['jogging', '#f3ead9'], ['pantalon', '#e9dfc9']], pieds: [['baskets', '#fff0f4'], ['baskets', '#ff7f8d']], tete: [null, null, ['casquette', '#ff7f8d'], ['canotier', '#f1dba4']] },
    tokyo: { haut: [['costume', '#33363f', '#6a2432'], ['costume', '#4a4f5c', '#2f4468'], ['bomber', '#c9b48e', '#5a3440'], ['sweat', '#8a9a9c', '#fff5ee'], ['tshirt', '#ece2d8', '#c22a34'], ['manteau', '#5a4a52', null, '#fff5ee', '#33232b']], bas: [['pantalon', '#33363f'], ['jean', '#2f3f59']], pieds: [['souliers', '#1b1518'], ['baskets', '#ece6d8']], tete: [null, null, null, ['bonnet', '#7a2342']] },
    neoparis: { haut: [['sweat', '#2f7a9c', '#ff8ad1'], ['bomber', '#3a2f6c', '#8ff0ff'], ['cuir', '#23506c', '#eafbff'], ['blouse', '#cfeef4', '#ff8ad1', '#23506c'], ['survet', '#6a3a7c', '#8ff0ff']], bas: [['jogging', '#141d38', '#8ff0ff'], ['pantalon', '#1f2f54']], pieds: [['bottes', '#3a4470'], ['baskets', '#8ff0ff']], tete: [null, null, ['bonnet', '#ff8ad1'], ['capuche', '#2f7a9c']] },
    marseille: { haut: [['survet', '#3a6ea8', '#f1ece0'], ['sweat', '#6f7f5a', '#f1e3c8'], ['bomber', '#33404c', '#c9743a'], ['tshirt', '#e6dcc4', '#3a6ea8'], ['chemise', '#7fa0b0', null], ['cuir', '#4a3428', '#ece6d8'], ['manteau', '#6a5a5c', null, '#efe6d2', '#33313c'], ['debardeur', '#ece6d8']], bas: [['jean', '#34486a'], ['jean', '#4a5a7a'], ['jogging', '#2b3a46', '#ece6d8'], ['pantalon', '#4a4436']], pieds: [['baskets', '#ece6d8'], ['baskets', '#3a6ea8'], ['bottes', '#3a2618']], tete: [null, null, null, ['casquette', '#33404c'], ['bonnet', '#a8472f'], ['capuche', '#6f7f5a']] },
  };
  function passant(cle, ville) {
    const r = graine('p' + cle), v = VESTIAIRE[ville] || VESTIAIRE.marseille, femme = r() < 0.48, haut = prend(v.haut, r), tete = prend(v.tete, r), age = r();
    return { peau: prend(PEAUX, r), cheveux: ville === 'neoparis' && r() > 0.6 ? prend(['#2f8fc0', '#c9568f', '#7fe0c9'], r) : age > 0.8 ? '#a9a6a2' : prend(['#17110f', '#3a241a', '#6b4226', '#a8481f', '#d3a95e'], r), coiffure: femme ? prend(['long', 'carre', 'queue', 'ondule', 'tresses', 'chignon', 'boucle'], r) : prend(['court', 'ras', 'degrade', 'raie', 'boucle', 'afro', 'plaque'], r),
      cils: femme ? 1 : 0, barbe: femme ? '' : prend(['', '', '', 'rase', 'courte', 'moustache'], r), haut, bas: prend(v.bas, r), pieds: prend(v.pieds, r), tete: tete && tete[0] === 'capuche' ? (haut[0] === 'sweat' ? ['capuche', haut[1]] : null) : tete, lunettes: r() > 0.82 ? prend(['rondes', 'soleil', 'carrees'], r) : '', taille: 0.88 + r() * 0.13, carrure: 0.85 + r() * 0.4, tientD: r() > 0.86 ? 'sac' : null };
  }

  const X = { PEAUX, CHEVEUX, COIFFURES, BARBES, TENUES, MODES, PLACES, GARDEROBE, GENS, APPELS, NOM_MAX, objet, depart, valider, allure, tenue, heros, qui, patron, passant };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Allures = X;
})(typeof window !== 'undefined' ? window : globalThis);
