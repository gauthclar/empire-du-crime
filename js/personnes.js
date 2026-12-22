/* Les gens à convaincre : patrons de commerces et fournisseurs.
   Patrons : effet = points de réticence retirés par chaque moyen ; risque = chance qu'une menace tourne mal. */
(function (racine) {
  'use strict';
  const NOMS = ['Morel', 'Costa', 'Haddad', 'Rossi', 'Nguyen', 'Petit', 'Garnier', 'Santos', 'Leroy', 'Weber', 'Diallo', 'Marchetti',
    'Lopez', 'Kowalski', 'Roux', 'Tanaka', 'Fontaine', 'Mercier', 'Silva', 'Novak', 'Brunet', 'Keller', 'Benali', 'Dumas'];
  const TEMPERAMENTS = [
    { id: 'peureux', indice: 'Sursaute dès qu\'une portière claque.', effet: { cadeau: 15, offre: 20, corrompre: 25, menacer: 60 }, risque: 0.1 },
    { id: 'cupide', indice: 'A déjà sorti sa calculatrice.', effet: { cadeau: 20, offre: 55, corrompre: 30, menacer: 20 }, risque: 0.35 },
    { id: 'honnete', indice: 'Une photo de son fils en uniforme trône près de la caisse.', effet: { cadeau: 25, offre: 30, corrompre: 10, menacer: 10 }, risque: 0.75 },
    { id: 'tetu', indice: 'Répète que son père a ouvert la boutique, et son grand-père la rue.', effet: { cadeau: 10, offre: 20, corrompre: 50, menacer: 30 }, risque: 0.4 },
    { id: 'sentimental', indice: 'Garde le premier billet gagné, encadré, et te demande des nouvelles de ta mère.', effet: { cadeau: 45, offre: 15, corrompre: 15, menacer: 20 }, risque: 0.4 },
  ];
  // prix : en nombre d'agrandissements du commerce au prix du moment ; bourse : ce qui paie.
  const MOYENS = [
    { id: 'cadeau', nom: 'Offrir un cadeau', prix: 0.8, bourse: 'sale', texte: 'Sans risque. Touche surtout les sentimentaux.' },
    { id: 'offre', nom: 'Faire une offre', prix: 5, bourse: 'sale', texte: 'Sans risque, mais cher. Parle surtout à ceux qui comptent leurs sous.' },
    { id: 'corrompre', nom: 'Corrompre la mairie', prix: 4, bourse: 'propre', texte: 'Un contrôle d\'hygiène, puis deux, puis dix. Use les plus têtus. Laisse une petite trace au dossier.' },
    { id: 'menacer', nom: 'Menacer', prix: 0, bourse: 'sale', texte: 'Gratuit. Très efficace sur les peureux. Mais certains appellent la police.' },
  ];
  // {Il} et {il} suivent la personne qui répond.
  const REPONSES = {
    cadeau: ['Il fallait pas. Mais posez ça là.', 'C\'est gentil. On reparlera.'],
    offre: ['Le chiffre lui plaît. {Il} le relit.', '{Il} demande si c\'est en liquide. Évidemment que c\'est en liquide.'],
    corrompre: ['L\'inspecteur a trouvé une souris. Il l\'avait apportée.', 'Fermeture administrative, quinze jours. Le moral baisse.'],
    menacer: ['Un silence. Puis {il} baisse le rideau de moitié.', 'Belle vitrine, as-tu dit. {Il} a très bien compris.'],
    rate: ['{Il} a décroché son téléphone devant toi, sans te quitter des yeux.', 'Tout l\'immeuble a entendu. Tout l\'immeuble a une bonne mémoire.'],
    vendu: ['{Il} signe. L\'enseigne ne change pas, le nom sur le bail si.', 'Les clés sont sur le comptoir. {Il} n\'a pas compté.'],
  };
  const accorder = (texte, nom) => { const elle = /^(Mme|Madame|La|Tante) /.test(nom); return texte.replaceAll('{Il}', elle ? 'Elle' : 'Il').replaceAll('{il}', elle ? 'elle' : 'il'); };

  const FOURNISSEURS = [
    { id: 'loyal', nom: 'de parole', texte: 'Sa confiance s\'use deux fois moins vite.', usure: 0.5, cadeau: 1, risque: 0.3 },
    { id: 'gourmand', nom: 'amateur de belles choses', texte: 'Les cadeaux comptent moitié plus.', usure: 1, cadeau: 1.5, risque: 0.3 },
    { id: 'nerveux', nom: 'nerveux', texte: 'Le menacer est très risqué.', usure: 1, cadeau: 1, risque: 0.65 },
  ];
  const SURNOMS = ['Le Belge', 'La Comtesse', 'Petit Louis', 'Le Docteur', 'Tante Rose', 'Le Muet', 'Gros Paul', 'La Veuve', 'L\'Ingénieur', 'Le Boiteux', 'Cent-Pour-Cent', 'La Sirène'];
  const X = { NOMS, TEMPERAMENTS, MOYENS, REPONSES, FOURNISSEURS, SURNOMS, accorder };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Personnes = X;
})(typeof window !== 'undefined' ? window : globalThis);
