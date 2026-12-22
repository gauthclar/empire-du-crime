/* La grille des prix, en francs de 1993. Tout l'équilibrage de l'argent se règle ici.
   Un jour de jeu dure JOUR secondes ; les revenus et les capacités sont donnés par jour. */
(function (racine) {
  'use strict';
  const JOUR = 60;
  // [prix du premier niveau, jours pour le rembourser], dans l'ordre des milieux (trois affaires chacun).
  // Le revenu par jour s'en déduit : un guetteur se rembourse en quelques jours, une banque en deux ou trois ans.
  const AFFAIRES = [
    [100, 5], [300, 12], [900, 24],
    [1500, 60], [3000, 80], [5000, 100],
    [7000, 150], [11000, 175], [17000, 200],
    [22000, 240], [30000, 270], [42000, 300],
    [12000, 320], [35000, 370], [70000, 410],
    [25000, 440], [75000, 500], [110000, 540],
    [50000, 600], [100000, 660], [170000, 720],
    [130000, 800], [250000, 880], [500000, 960],
  ].map(([prix, jours]) => [prix, Number((prix / jours).toPrecision(2))]);
  // [prix d'un niveau, argent blanchi par jour et par niveau]
  const FACADES = {
    laverie: [1000, 400], kebab: [2500, 700], snack: [6000, 1300], barber: [9000, 1800], lavage: [18000, 3000],
    salon: [35000, 5000], restaurant: [80000, 10000], galerie: [160000, 18000], club: [350000, 35000], fondation: [700000, 65000],
  };
  const HOMMES = { momo: 12000, vera: 25000, capitaine: 60000, lola: 180000, croupier: 500000, encre: 1200000, zero: 3000000, notaire: 6000000 };
  const CONTACTS = { agent: 3000, greffier: 10000, commissaire: 80000, journaliste: 120000, juge: 400000 };
  const PRODUITS = { herbe: 0, shit: 1500, cachets: 12000, coke: 70000, heroine: 300000, crack: 1000000 };
  // Par grade : ce qu'il faut payer pour y accéder, et les recettes d'une journée normale (étalon des petits frais).
  const RANGS = [0, 10000, 300000, 1500000, 5000000, 16000000, 50000000, 130000000, 320000000];
  const TRAIN = [1500, 10000, 30000, 90000, 220000, 450000, 1000000, 2000000, 3000000];
  const AMELIO = [6, 30, 75, 190]; // les quatre améliorations d'une affaire, en prix du premier niveau
  const HOMME_DE_MAIN = [1500, 2000, 3000, 4000, 6000, 8000, 11000, 15000, 20000];
  const ZONE = 15000; // première zone rachetée ; +70 % à chaque zone tenue
  // Monnaie de chaque ville, pour un franc.
  const TAUX = { marseille: 1, chicago: 0.05, miami: 0.2, tokyo: 20, neoparis: 1 };
  // Les bonus permanents s'écrivent en grand dans les données et s'appliquent au quart de leur valeur.
  const adoucir = (x) => (x > 1 ? Math.round((1 + (x - 1) * 0.25) * 100) / 100 : x);
  const E = { JOUR, AFFAIRES, FACADES, HOMMES, CONTACTS, PRODUITS, RANGS, TRAIN, AMELIO, HOMME_DE_MAIN, ZONE, TAUX, adoucir };
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  else racine.Economie = E;
})(typeof window !== 'undefined' ? window : globalThis);
