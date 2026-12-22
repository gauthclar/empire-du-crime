/* La grille des prix, en francs de 1993. Tout l'équilibrage de l'argent se règle ici.
   Un jour de jeu dure JOUR secondes ; les revenus et les capacités sont donnés par jour. */
(function (racine) {
  'use strict';
  const JOUR = 10;
  // [prix du premier niveau, jours pour le rembourser], dans l'ordre des milieux (trois affaires chacun).
  // Le revenu par jour s'en déduit : un guetteur se rembourse en quelques jours, une banque en un an ou deux.
  const AFFAIRES = [
    [100, 4], [300, 8], [900, 16],
    [1500, 35], [3000, 45], [5000, 55],
    [7000, 80], [11000, 95], [17000, 110],
    [22000, 140], [30000, 155], [42000, 175],
    [12000, 170], [35000, 210], [70000, 240],
    [25000, 240], [75000, 290], [110000, 320],
    [50000, 340], [100000, 390], [170000, 430],
    [130000, 480], [250000, 540], [500000, 600],
  ].map(([prix, jours]) => [prix, Number((prix / jours).toPrecision(2))]);
  // [prix d'un niveau, argent blanchi par jour et par niveau]
  const FACADES = {
    laverie: [1000, 400], kebab: [2500, 700], snack: [6000, 1300], barber: [9000, 1800], lavage: [18000, 3000],
    salon: [35000, 5000], restaurant: [80000, 10000], galerie: [160000, 18000], club: [350000, 35000], fondation: [700000, 65000],
  };
  const HOMMES = { momo: 8000, vera: 15000, capitaine: 30000, lola: 60000, croupier: 100000, encre: 180000, zero: 300000, notaire: 500000 };
  const CONTACTS = { agent: 3000, greffier: 10000, commissaire: 80000, journaliste: 120000, juge: 400000 };
  const PRODUITS = { herbe: 0, shit: 1500, cachets: 8000, coke: 50000, heroine: 150000, crack: 300000 };
  // Par grade : ce qu'il faut payer pour y accéder, et les recettes d'une journée normale (étalon des petits frais).
  const RANGS = [0, 10000, 80000, 400000, 1500000, 4000000, 15000000, 45000000, 120000000];
  const TRAIN = [500, 3000, 15000, 60000, 200000, 600000, 1500000, 3000000, 6000000];
  const HOMME_DE_MAIN = [1500, 2000, 3000, 4000, 6000, 8000, 11000, 15000, 20000];
  const ZONE = 15000; // première zone rachetée ; +70 % à chaque zone tenue
  // Monnaie de chaque ville, pour un franc.
  const TAUX = { marseille: 1, chicago: 0.05, miami: 0.2, tokyo: 20, neoparis: 1 };
  // Les bonus permanents s'écrivent en grand dans les données et s'appliquent au quart de leur valeur.
  const adoucir = (x) => (x > 1 ? Math.round((1 + (x - 1) * 0.25) * 100) / 100 : x);
  const E = { JOUR, AFFAIRES, FACADES, HOMMES, CONTACTS, PRODUITS, RANGS, TRAIN, HOMME_DE_MAIN, ZONE, TAUX, adoucir };
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  else racine.Economie = E;
})(typeof window !== 'undefined' ? window : globalThis);
