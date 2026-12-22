/* Armes et véhicules.
   Armes : une par homme, les meilleures d'abord ; force = ce qu'elle ajoute à un homme qui vaut 1.
   Véhicules : quelques exemplaires, chacun avec son effet. Prix en secondes de revenus. */
(function (racine) {
  'use strict';
  const ARMES = [
    { id: 'battes', nom: 'Battes et barres de fer', rang: 1, force: 0.25, prix: 0.6, trace: 0, texte: 'Officiellement, vous montez une équipe de base-ball.' },
    { id: 'pistolets', nom: 'Pistolets', rang: 2, force: 0.6, prix: 1.5, trace: 2, texte: 'Discrets sous une veste, bruyants partout ailleurs.' },
    { id: 'fusils', nom: 'Fusils à pompe', rang: 3, force: 1, prix: 3, trace: 4, texte: 'On les montre surtout. En général, ça suffit.' },
    { id: 'rafales', nom: 'Armes automatiques', rang: 5, force: 1.8, prix: 6, trace: 8, texte: 'Le quartier change de trottoir, puis de quartier.' },
  ];
  // noms : un par ville, dans l'ordre de VILLES.
  const VEHICULES = [
    { id: 'scooter', rang: 1, max: 5, prix: 40, texte: 'Tes hommes sont prêts à réattaquer 15 % plus vite.', noms: ['Scooters', 'Motos', 'Scooters', 'Scooters', 'Scooters volants'] },
    { id: 'berline', rang: 2, max: 5, prix: 70, texte: '+4 points de réussite pour tous les coups.', noms: ['Berlines allemandes', 'Ford V8', 'Décapotables', 'Berlines noires', 'Berlines autonomes'] },
    { id: 'camion', rang: 2, max: 5, prix: 90, texte: 'La contrebande rapporte 15 % de plus.', noms: ['Go-fast et camions', 'Camions à double fond', 'Hors-bord', 'Camions frigo', 'Barges fantômes'] },
    { id: 'blinde', rang: 4, max: 5, prix: 150, texte: '12 % d\'hommes perdus en moins à chaque attaque.', noms: ['4x4 blindés', 'Limousines blindées', '4x4 blindés', 'Fourgons blindés', 'Exosquelettes'] },
    { id: 'helico', rang: 6, max: 1, prix: 900, texte: 'Permet d\'attaquer n\'importe quelle zone, même loin des tiennes.', noms: ['Hélicoptère', 'Avion de l\'Aéropostale', 'Hélicoptère', 'Hélicoptère', 'Navette orbitale'] },
  ];
  function creer({ revenuBase, payer, prix, effectif, indiceVille }) {
    const a = (id) => ARMES.find((x) => x.id === id), v = (id) => VEHICULES.find((x) => x.id === id);
    const n = (S, id) => S.arsenal[id] || 0;
    const nom = (S, x) => x.noms ? x.noms[indiceVille(S)] : x.nom;
    // Force moyenne d'un homme : 1 à mains nues, davantage selon les armes disponibles.
    function puissance(S) {
      const hommes = Math.round(effectif(S)); if (!hommes) return 1;
      let reste = hommes, bonus = 0;
      for (const x of [...ARMES].reverse()) { const k = Math.min(reste, n(S, x.id)); bonus += k * x.force; reste -= k; }
      return 1 + bonus / hommes;
    }
    const armes = (S) => ARMES.reduce((s, x) => s + n(S, x.id), 0);
    const cout = (S, id, q) => a(id) ? q * (a(id).prix * revenuBase(S) + 5 * a(id).prix * prix(S)) : (v(id).prix * revenuBase(S) + 150 * prix(S)) * 0.4 * 1.7 ** n(S, id);
    function acheter(S, id, q) {
      const x = a(id) || v(id); if (!x || S.justice || x.rang > S.rang || (x.max && n(S, id) >= x.max)) return false;
      const k = x.max ? 1 : q; if (!(k > 0) || !payer(S, x.max ? 'propre' : 'sale', cout(S, id, k))) return false;
      S.arsenal[id] = n(S, id) + k; return true;
    }
    // Descente : un cinquième des armes saisi ; rend les points à ajouter au dossier (la pire arme trouvée).
    function saisie(S) {
      const pire = Math.max(0, ...ARMES.filter((x) => n(S, x.id)).map((x) => x.trace));
      ARMES.forEach((x) => { if (n(S, x.id)) S.arsenal[x.id] = Math.floor(n(S, x.id) * 0.8); });
      return pire;
    }
    return { n, nom, puissance, armes, cout, acheter, saisie, recuperation: (S) => 1 - 0.15 * n(S, 'scooter'), pertes: (S) => 1 - 0.12 * n(S, 'blinde'), vole: (S) => n(S, 'helico') > 0, coups: (S) => 0.04 * n(S, 'berline'), contrebande: (S) => 1 + 0.15 * n(S, 'camion') };
  }
  const X = { ARMES, VEHICULES, creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Arsenal = X;
})(typeof window !== 'undefined' ? window : globalThis);
