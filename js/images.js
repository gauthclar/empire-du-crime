/* Les petites images du panneau : icônes, silhouettes, boutiques, véhicules et vues des villes.
   Icônes : 24 x 24, trois tons. a = l'encre, b = la couleur de la ville, c = un trou qui laisse voir le fond. */
(function (racine) {
  'use strict';
  const P = racine.Personnages, D = racine.Decor;
  const o = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const b = (x, y, l, h, r = 0) => r ? `M${x + r} ${y}h${l - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - l}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z` : `M${x} ${y}h${l}v${h}h${-l}Z`;

  const COFFRE = [['a', b(2, 3, 20, 16.5, 2) + 'M4.5 19h3.4v3H4.5ZM16.1 19h3.4v3h-3.4Z'], ['c', b(4.4, 5.4, 15.2, 11.7, 1)], ['b', o(10.6, 11.2, 3.9)], ['c', o(10.6, 11.2, 1.4)], ['a', b(16, 8.2, 1.8, 6, 0.9)]];
  const TABLEAU = [['a', b(2, 3.5, 20, 17, 1)], ['c', b(4.8, 6.3, 14.4, 11.4)], ['b', 'M4.8 17.7 9.8 10.4l3.4 4.6 2-2.4 4 5.1Z' + o(15.7, 9.4, 1.5)]];
  const GANT = [['a', 'M6 10.4C6 5.4 9 2.8 13.2 2.8 17.8 2.8 20.4 5.8 20.4 10v3.4c0 2.2-1 3.8-2.8 4.8H8.6C6.9 16.6 6 14 6 10.4Z'], ['a', 'M7 7.8C4 7 2.4 9 2.9 11.4c.5 2.3 2.3 3.4 4.8 3.1Z'], ['c', 'M9.2 9.6h6v1.3h-6Z'], ['b', b(8.2, 18.9, 10, 3.6, 1.2)]];
  const ICONES = {
    // la rue, la casse, la contrebande
    rue0: [['a', 'M.8 12Q12 1 23.2 12 12 23 .8 12Z'], ['c', o(12, 12, 5.3)], ['b', o(12, 12, 3.8)], ['a', o(12, 12, 1.5)]],
    rue1: [['b', 'M7.4 9h9.2l3 9.4H4.4Z'], ['a', 'M10.9 22V7h2.2v15ZM7.2 22.6v-2.2h9.6v2.2ZM6.6 7.6 9.4 2.2h5.2l2.8 5.4Z']],
    rue2: [['b', o(7.4, 7.4, 6)], ['c', o(6.4, 6.4, 2)], ['a', 'M9.6 12.6 12.6 9.6 22.4 19.4v3.2h-4v-2.3h-2.3V18h-2.3v-2.2h-1Z']],
    casse0: [['a', o(12, 12, 10.6)], ['c', o(12, 12, 7.8)], ['a', 'M3.4 10.2h17.2v3.2h-6l-1.2 7.4h-2.8l-1.2-7.4h-6Z'], ['b', o(12, 12, 2.7)]],
    casse1: [['a', 'M21.7 6.2 18 9.9 14.1 6l3.7-3.7a6.3 6.3 0 0 0-7.9 8L2.3 17.9a2.6 2.6 0 0 0 3.8 3.8l7.6-7.6a6.3 6.3 0 0 0 8-7.9Z'], ['b', o(18.5, 18.5, 3.9)], ['c', o(18.5, 18.5, 1.5)]],
    casse2: COFFRE,
    contrebande0: [['a', b(2.2, 4.6, 19.6, 16.4, 1)], ['c', b(4.6, 7, 14.8, 2.8) + b(4.6, 11.3, 14.8, 2.8) + b(4.6, 15.6, 14.8, 2.9)], ['b', 'M4.6 7h3.6l11.2 11.5h-3.6Z']],
    contrebande1: [['a', 'M.8 9.8 12 2.6l11.2 7.2v11.8h-3.4v-9.4H4.2v9.4H.8Z'], ['b', b(6, 14.6, 5.4, 7) + b(12.6, 14.6, 5.4, 7)], ['c', b(6, 17.6, 5.4, 0.9) + b(12.6, 17.6, 5.4, 0.9)]],
    contrebande2: [['b', b(3.6, 8.8, 4.4, 4.2) + b(8.8, 8.8, 4.4, 4.2) + b(8.8, 3.8, 4.4, 4.2)], ['a', 'M14.4 13V4.4h5V13ZM.8 14.2h22.4l-3 7H4.4Z'], ['c', b(15.8, 6.2, 2.2, 1.9)]],
    // la nuit, le jeu
    nuit0: [['a', 'M2.2 3.4h19.6L13.3 13v6h4.4v2.6H6.3V19h4.4v-6Z'], ['c', 'M6.2 5.4h11.6L12 12Z'], ['b', 'M7.8 7.2h8.4L12 12ZM' + o(18.4, 3.6, 2.2).slice(1)]],
    nuit1: [['a', 'M7.8 5.2 20.8 1.8v13.9a3.5 3 0 1 1-2.5-2.8V7.6l-8 2.1v9.1a3.5 3 0 1 1-2.5-2.8Z'], ['b', 'M10.3 5.8l8-2.1v2.6l-8 2.1Z']],
    nuit2: [['a', b(11.3, 0.4, 1.4, 5) + o(12, 13.8, 9.2)], ['b', b(7.6, 9.8, 3.8, 3) + b(12.6, 14.4, 3.8, 3) + b(4.4, 14.4, 2.6, 3) + b(12.6, 5.6, 2.8, 2.8) + b(17.2, 9.8, 2.6, 3) + b(8, 18.8, 3.2, 2.4)], ['c', b(3, 13, 18, 1) + b(4.4, 8.4, 15.2, 1) + b(4.4, 17.6, 15.2, 0.9)]],
    jeu0: [['b', b(10.6, 10.6, 11.6, 11.6, 2)], ['c', o(13.8, 13.8, 1.2) + o(19, 19, 1.2) + o(13.8, 19, 1.2) + o(19, 13.8, 1.2)], ['a', 'M3 4.6 12.6 1.8a1.2 1.2 0 0 1 1.5.8l2.8 9.6a1.2 1.2 0 0 1-.8 1.5L6.500 16.500a1.200 1.200 0 0 1-1.500-.8L2.200 6.100a1.200 1.200 0 0 1 .8-1.500Z'], ['c', o(6.6, 7.4, 1.2) + o(9.6, 9.2, 1.2) + o(12.6, 11, 1.2)]],
    jeu1: [['a', b(2.4, 2, 15.4, 20, 2.4) + 'M18.6 9h1.4V6.400h1.800V13h-3.200Z'], ['b', o(20.9, 5.2, 2.2) + b(6.4, 16.6, 7.4, 2.4, 1.2)], ['c', b(4.6, 6, 11, 7.6, 0.8)], ['b', 'M5.500 7.600h2.900v1.100l-1.400 3.500H5.700l1.300-3.300H5.500ZM8.900 7.600h2.900v1.100l-1.400 3.500H9.100l1.300-3.300H8.900ZM12.300 7.600h2.900v1.100l-1.400 3.500h-1.300l1.300-3.300h-1.500Z']],
    jeu2: [['a', b(3.8, 1.2, 16.4, 21.6, 2.2)], ['c', b(5.4, 2.8, 13.2, 18.4, 1)], ['b', 'M12 5.600C14.800 9 17.400 10.600 17.400 13.200a2.700 2.700 0 0 1-4.500 2l1 3.400h-3.800l1-3.400a2.700 2.700 0 0 1-4.500-2C6.600 10.600 9.200 9 12 5.600Z']],
    // le faux, le réseau, les cols blancs
    faux0: [['a', b(1.4, 4.2, 21.2, 15.6, 2)], ['c', b(12.8, 7.8, 7.4, 1.7) + b(12.8, 11.1, 7.4, 1.7) + b(12.8, 14.4, 4.8, 1.7)], ['b', o(7.2, 9.8, 2.5) + 'M3.200 17a4 3.900 0 0 1 8 0Z']],
    faux1: [['b', b(4.6, 3.6, 18.2, 11, 1)], ['a', b(1.2, 8.4, 18.2, 11.6, 1)], ['c', o(10.3, 14.2, 3.9) + o(4.2, 11.4, 1.1) + o(16.4, 17, 1.1)], ['b', o(10.3, 14.2, 2.1)]],
    faux2: TABLEAU,
    cyber0: [['a', 'M2.600 14v-2a9.400 9.400 0 0 1 18.800 0v2h-2.600v-2a6.800 6.800 0 0 0-13.600 0v2Z'], ['b', b(1.8, 12.8, 5.4, 8.8, 2) + b(16.8, 12.8, 5.4, 8.8, 2)]],
    cyber1: [['a', b(1.2, 2.6, 21.6, 15, 1.8) + 'M9.200 17h5.600v3h3.200v2.200H6V20h3.200Z'], ['c', b(3.8, 5.2, 16.4, 9.8, 0.6)], ['b', 'M5.800 7.300 7.300 6l4 4.100-4 4.100-1.500-1.300 2.700-2.800ZM12 11.900h5.200v2H12Z']],
    cyber2: [['a', 'M1.600 2h2.800v17.200H22.400V22H1.600Z'], ['b', 'M6 14.800 10.600 9l3.400 3.100 4-5.300-2-1.500 6-1.300v6l-2-1.500-5.700 7.600-3.500-3.200-3 3.800Z']],
    cols0: [['a', 'M8 6.200V2.800h8v3.400h6.400v14H1.600v-14ZM10.200 6.200h3.600V5h-3.600Z'], ['c', b(1.6, 11.8, 20.8, 1.4)], ['b', b(9.8, 10.2, 4.4, 4.6, 0.8)]],
    cols1: [['a', 'M5.800 3.800h2.800V22H5.800ZM.8 4.200h21.800v2.500H.8ZM3 20h8.400v2.400H3ZM7.200.6 18 4.200H7.200ZM17.200 6.600h1.400v6.800h-1.400Z' + b(0.8, 6.4, 3.4, 3.4)], ['b', b(14.4, 13.2, 7, 5.6, 0.6)]],
    cols2: [['a', 'M12 1 22.800 7.800v2.600H1.200V7.800ZM3.400 11.600h3.200v6.800H3.400ZM10.400 11.600h3.200v6.800h-3.200ZM17.400 11.600h3.200v6.800h-3.200ZM1.200 19.600h21.600v2.800H1.200Z'], ['b', o(12, 6.4, 1.9)]],
    // l'arsenal
    battes: [['a', 'M20.900 1.600c1.700 1.300 1.900 3.200.6 4.700L9 19.700l-2-1.700L17 2.500c1-1.700 2.600-1.900 3.900-.9Z'], ['b', 'M8.800 20 6.600 22.400 4.200 20.300 6.500 18Z'], ['a', 'M2.600 3.400 4.200 2l6.400 7.600-1.200 1.800Z']],
    pistolets: [['a', 'M1.600 5.800h20.600v5H12.800l-1 2.800H9L7.400 21H2.400l2.200-10.200H1.600Z'], ['b', b(1.6, 5.8, 20.6, 1.9)], ['c', 'M9.200 10.900h1.900l-.6 1.600H8.800Z']],
    fusils: [['a', 'M.8 13.200 7.400 9.400h15.800v2.700H12.400l-1.500 2.200H7.800L3 18.800H.8Z'], ['b', b(13.4, 12.8, 6.4, 2.2, 1)]],
    rafales: [['a', 'M.8 9.200h5.200V7.600h17v2.500h-7.800v1.700h-3.400L10.600 18H8l1.200-6.200H5.800L3 15.400H.8Z'], ['b', o(14.8, 14.4, 3.7)], ['c', o(14.8, 14.4, 1.3)]],
    // la marchandise
    herbe: [['b', 'M12 1.400c1.800 3.200 2 6.600 1 9.800 2-2.900 4.700-4.600 8.100-5-.6 3.400-2.800 6-6 7.600 2.500-.2 4.700.3 6.700 1.900-2.800 1.700-5.700 2-8.800 1H11c-3.100 1-6 .7-8.800-1 2-1.600 4.200-2.100 6.700-1.900-3.200-1.600-5.400-4.200-6-7.600 3.400.4 6.100 2.100 8.100 5-1-3.200-.8-6.600 1-9.800Z'], ['a', b(11.1, 14, 1.8, 8.6, 0.8)]],
    shit: [['b', 'M1.600 12.800 14 5.800l8.400 3.700L10 16.700Z'], ['a', 'M1.600 13.900 10 17.900v4.500l-8.400-4ZM11 17.900l11.400-7.100v4.500L11 22.400Z']],
    cachets: [['a', 'M12.600 5a4.900 4.900 0 0 1 6.900 6.900l-4 4L8.600 9Z'], ['b', 'M7.800 9.800l6.900 6.900-3.100 3.100a4.900 4.900 0 0 1-6.900-6.900Z' + o(19, 19, 3.2)], ['c', b(16.4, 18.4, 5.2, 1.2)]],
    coke: [['a', 'M4.800 5.200h14.400l1.400 17H3.400Z' + b(3.8, 1.8, 16.4, 2.8, 0.9)], ['c', 'M6.800 8h10.400l1 12H5.800Z'], ['b', 'M6.100 15.800q2.800-3.200 5.900-1.300t6-.9l.4 6.400H5.800Z']],
    heroine: [['a', b(2.6, 4.6, 18.8, 15, 1.6)], ['b', b(10.8, 4.6, 2.4, 15) + b(2.6, 10.9, 18.800, 2.4) + 'M12 4.800Q7.600 4.400 8.200 1.800 11 1.200 12 4.800 13 1.200 15.800 1.800 16.400 4.400 12 4.800Z']],
    crack: [['b', 'M12 1.400 16.400 8 12 22.400 7.600 8Z'], ['a', 'M4.600 9.800 8.200 13.200 10.600 21.800 5.400 18.800ZM19.400 9.800 15.800 13.200 13.400 21.800l5.200-3Z']],
    // les placements
    musique: [['a', o(12, 12, 10.8)], ['c', o(12, 12, 8.4) + o(12, 12, 7.8) + o(12, 12, 6.2) + o(12, 12, 5.6)], ['b', o(12, 12, 3.9)], ['c', o(12, 12, 1.1)]],
    boxe: GANT,
    mode: [['a', 'M8 2.200 1 6.200l2.600 5.400 2.700-1.300v11.500h11.400V10.300l2.700 1.300L23 6.200 16 2.200a4 3.600 0 0 1-8 0Z'], ['b', 'M12 9l1.300 2.700 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900-2.100-2 2.900-.4Z']],
    film: [['a', b(1.8, 9.2, 20.4, 12.6, 1) + 'M1.800 8.400 1.100 4.200 21 .8l.8 4.100Z'], ['c', 'M5.500 7.700 4 3.700l2.800-.5 1.500 4ZM11.500 6.700 10 2.700l2.800-.5 1.500 4ZM17.500 5.700 16 1.700l2.800-.5 1.500 4Z'], ['b', 'M9.800 12.200 15.600 15.500 9.800 18.800Z']],
    course: [['a', b(2.4, 1.6, 2.4, 21, 1)], ['b', b(4.8, 2.6, 17.4, 12)], ['a', b(4.8, 2.6, 4.35, 4) + b(13.5, 2.6, 4.35, 4) + b(9.15, 6.6, 4.35, 4) + b(17.85, 6.6, 4.35, 4) + b(4.8, 10.6, 4.35, 4) + b(13.5, 10.6, 4.35, 4)]],
    festival: [['a', 'M12 3.400 22.600 11.400V22h-7v-6.200H8.400V22h-7V11.400Z'], ['b', 'M12 3.400 15.800 11.400H8.200ZM11.200 3.600V.6l5 1.500-3.600 1.500Z']],
    jeune: [['a', 'M12 .8c4 3.200 5.800 7.200 5.400 12.400l3 4.200v3.400L16 18.400H8l-4.400 2.400v-3.400l3-4.200C6.200 8 8 4 12 .8Z'], ['c', o(12, 9, 2.300)], ['b', 'M9.200 19.200h5.600L12 23.800Z']],
    palace: [['a', b(3.6, 5.800, 16.8, 16.4)], ['c', b(6, 8.4, 2.8, 2.800) + b(10.6, 8.4, 2.8, 2.8) + b(15.2, 8.4, 2.8, 2.8) + b(6, 13, 2.8, 2.8) + b(10.6, 13, 2.8, 2.8) + b(15.2, 13, 2.8, 2.8)], ['b', b(10.2, 17.600, 3.6, 4.6) + 'M12 .200l.9 1.700 1.900.3-1.400 1.300.3 1.900-1.700-.9-1.700.9.3-1.900-1.400-1.300 1.900-.3Z']],
    // les coups
    recette: [['a', 'M3.600 10.200h16.800l2.200 7H1.400Z' + b(1.4, 18.2, 21.2, 4.2, 0.8) + b(5, 2, 10.4, 5.6, 0.8) + b(9, 7, 2, 4)], ['b', b(6.4, 3.400, 7.6, 2.8) + b(9.6, 19.600, 4.8, 1.4, 0.7)], ['c', o(7, 13.6, 1) + o(10.300, 13.6, 1) + o(13.700, 13.6, 1) + o(17, 13.6, 1)]],
    fourgon: [['a', 'M.8 5.600h14.200v12H.8ZM15.900 8.400h4.200l3.100 4.200v5h-7.300Z' + o(6, 18.4, 3) + o(18, 18.4, 3)], ['c', 'M17.400 10h2l1.700 2.400h-3.700Z' + o(6, 18.4, 1.200) + o(18, 18.4, 1.2)], ['b', 'M5 7.600h5.800v3.700q0 2.400-2.900 3.500Q5 13.700 5 11.300Z']],
    container: [['a', b(0.8, 6.8, 22.4, 12.4, 0.6) + 'M11.300 2h1.400v2.200l5.300 2.600H6l5.300-2.600Z'], ['c', b(3, 9, 1.1, 8) + b(5.600, 9, 1.1, 8) + b(8.2, 9, 1.1, 8) + b(10.800, 9, 1.1, 8) + b(13.4, 9, 1.1, 8)], ['b', b(16.200, 9, 5, 8)]],
    gala: [['b', 'M19.200 7.400 21 1.200l2.400 1.200-2 6Z'], ['a', 'M1.200 8.400Q6.500 4.800 12 8q5.500-3.200 10.800.4Q23 16.400 17.600 17.400 14 18 12 14 10 18 6.400 17.400 1 16.400 1.200 8.400Z'], ['c', 'M4.800 10.400q2.900-1.100 4.900 1.100-2.200 2-4.900-1.100ZM19.200 10.400q-2.900-1.100-4.900 1.100 2.200 2 4.900-1.100Z']],
    coffre: COFFRE, musee: TABLEAU,
    virement: [['b', 'M1.600 4.800h13V1L22.400 6.700l-7.800 5.700V8.600h-13Z'], ['a', 'M22.400 15.400H9.400v-3.800L1.600 17.300l7.800 5.700v-3.800h13Z']],
    opa: [['a', 'M10.800 3.200a9.800 9.800 0 1 0 10 10h-10Z'], ['b', 'M13.200.8v10h10A9.900 9.900 0 0 0 13.200.8Z']],
    // les grands projets
    stade: [['a', 'M12 4.200C19 4.200 23.200 7.600 23.200 12.400S19 20.600 12 20.600.8 17.200.8 12.400 5 4.200 12 4.200Z'], ['c', 'M12 7c5.200 0 8.400 2.200 8.400 5.400S17.200 17.800 12 17.800s-8.400-2.200-8.400-5.400S6.800 7 12 7Z'], ['b', b(6.2, 9.4, 11.6, 6, 0.6)], ['c', b(11.5, 9.4, 1, 6)]],
    port: [['a', b(10.7, 7, 2.600, 15) + 'M1.600 13.400h3c.6 3.500 3 5.500 7.400 5.800 4.400-.3 6.800-2.300 7.400-5.800h3c-.6 5.500-4.600 9.100-10.400 9.400-5.800-.3-9.800-3.900-10.400-9.400Z' + o(12, 4.300, 3.4)], ['c', o(12, 4.300, 1.500)], ['b', b(6, 9.200, 12, 2.600, 1.300)]],
    hopital: [['a', b(2.4, 3.400, 19.2, 19, 1)], ['b', b(10.300, 5.800, 3.400, 9.4) + b(7.3, 8.800, 9.400, 3.4)], ['c', b(10, 17.600, 4, 4.8) + b(4.800, 17.600, 2.600, 2.4) + b(16.600, 17.600, 2.600, 2.4)]],
    tour: [['a', 'M6.200 5 12 .8 17.800 5V22.600H6.200Z' + b(2.600, 20.2, 18.8, 2.4)], ['c', b(8.2, 10.4, 7.6, 1.300) + b(8.2, 13.200, 7.6, 1.300) + b(8.2, 16, 7.6, 1.300)], ['b', b(8.2, 6.6, 7.6, 2.200)]],
    // les aménagements
    vente: [['a', 'M1.600 1.600h10L22.600 12.500 12.500 22.600 1.600 11.600Z'], ['c', o(6.2, 6.2, 1.8)], ['b', 'M9.600 12.900l3.300-3.300 4.800 4.800-3.300 3.300Z']],
    caisse: [['a', b(1.6, 18.8, 9.8, 3.4, 1.6) + b(1.6, 14.700, 9.8, 3.4, 1.6) + b(1.6, 10.6, 9.8, 3.4, 1.6)], ['b', b(12.600, 18.8, 9.8, 3.4, 1.6) + b(12.6, 14.7, 9.8, 3.4, 1.6) + b(12.6, 10.6, 9.8, 3.4, 1.6) + b(12.6, 6.500, 9.8, 3.4, 1.6) + b(12.6, 2.4, 9.8, 3.4, 1.6)]],
    planque: [['a', 'M.8 12Q12 1 23.200 12 12 23 .8 12Z'], ['c', o(12, 12, 5.3)], ['a', o(12, 12, 2.6)], ['c', 'M1.800 4.400 4.400 1.800 22.200 19.600l-2.600 2.600Z'], ['b', 'M2.600 4.200 4.200 2.600 21.400 19.800l-1.600 1.600Z']],
    bastion: [['a', 'M12 1 22 4.800V12q0 7.400-10 11Q2 19.400 2 12V4.800Z'], ['b', 'M12 4.200v15.400Q5 16.600 5 12V6.900Z']],
  };
  const NS = 'http://www.w3.org/2000/svg';
  function icone(nom) {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icone'); s.setAttribute('aria-hidden', 'true');
    (ICONES[nom] || []).forEach(([ton, d]) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', ton); p.setAttribute('d', d); p.setAttribute('fill-rule', 'evenodd'); s.append(p); });
    return s;
  }
  // Une icône dans un cercle ; le tour se remplit jusqu'au prochain palier quand on lui donne --p.
  function sceau(nom, jauge) { const e = document.createElement('span'); e.className = 'vignette sceau' + (jauge ? ' jauge-palier' : ''); e.append(icone(nom)); return e; }

  // ---- Petits canevas ----------------------------------------------------
  function toile(l, h, dessiner, classe) {
    const d = Math.min(3, racine.devicePixelRatio || 1), cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = Math.round(l * d); cv.height = Math.round(h * d); cv.style.width = l + 'px'; cv.style.aspectRatio = `${l} / ${h}`; cv.className = classe || 'vignette'; cv.setAttribute('aria-hidden', 'true');
    c.scale(d, d); dessiner(c); return cv;
  }
  // Les couleurs d'une ville, même si on n'y est pas : lues dans la feuille de style.
  const memo = {};
  function lumiere(ville, n = 0) {
    const cle = ville + n; if (memo[cle]) return memo[cle];
    const e = document.createElement('i'); e.dataset.ville = ville; document.body.append(e); const s = getComputedStyle(e), pal = {};
    ['ciel', 'horizon', 'soleil', 'ombre', 'titre', 'accent', 'fond', 'carte', 'doux', 'casta', 'anciens', 'dockers'].forEach((k) => { pal[k] = s.getPropertyValue('--' + k).trim(); }); e.remove();
    return (memo[cle] = D.lumiere(pal, n));
  }
  const boutique = (ville, id, etat, nom, paliers, l = 76) => toile(l, l * 0.93, (c) => { const e = l / 57; c.scale(e, e); c.translate(1.5, 52); D.boutique(c, id, etat, nom, lumiere(ville), paliers); }, 'vignette boutique');
  const TAILLES = { scooter: [1.5, 0], berline: [0.86, 0], camion: [0.82, 0], blinde: [0.86, 0], helico: [0.74, -6] };
  const vehicule = (ville, id, l = 84) => toile(l, l * 0.62, (c) => { const [k, dy] = TAILLES[id], e = l / 96; c.scale(e, e); c.translate(48, 54); D.voile(c, 0.25, () => P.rond(c, '#05070f', 0, 0, 40, 3)); c.scale(k, k); c.translate(0, dy); D.vehicule(c, id, ville, 0, { vol: id === 'helico' ? 1 : 0 }); }, 'vignette vehicule');
  // Une ville vue de loin, pour choisir où s'installer.
  const vue = (ville, l = 132, h = 80) => toile(l, h, (c) => { const L = lumiere(ville, 0.12), u = l / 236; D.ciel(c, l, h, h * 0.86, u * 1.15, L, ville); c.save(); c.translate(l * 0.5, h * 0.82); c.scale(u * 0.76, u * 0.76); D.PAYSAGES[ville](c, L); c.restore(); c.save(); c.translate(0, h + 12); c.scale(u, u); for (let m = 2; m >= 0; m--) D.rangee(c, m, ville, L, 0, l / u, 0.6); c.restore(); }, 'vignette vue-ville');

  // Quelqu'un des pieds à la tête, avec ce qu'il tient.
  const enPied = (look, h = 104, humeur, pose) => toile(h * 0.6, h, (c) => { const e = h / 116, L = { ...P.completer(look), taille: 1 }, n = pose || (look.canne ? 'canne' : look.pose) || 'repos'; c.scale(e, e); c.translate(34.8, 111); c.save(); c.globalAlpha = 0.25; P.rond(c, '#05070f', 0, 0.6, 17, 2.4); c.restore(); P.dessiner(c, L, P.pose(n), { humeur: humeur || L.humeur || 'calme', tientD: n === 'canne' ? 'canne' : null, bouche: L.bouche }); }, 'silhouette');
  // Un détail à la main : montre ou bague.
  function detail(look, taille, quoi) {
    const L = { ...P.completer(look), taille: 1 }, p = P.pose(quoi === 'main' ? 'montre' : 'hanche'), essai = document.createElement('canvas').getContext('2d'), pts = P.dessiner(essai, L, p, {}), m = quoi === 'main' ? pts.g || pts.d : pts.d || pts.g;
    return toile(taille, taille, (c) => { const e = taille / 26; c.scale(e, e); c.translate(13 - m[0], 12 - m[1]); P.dessiner(c, L, p, { humeur: 'calme' }); }, 'portrait');
  }
  /* Un tapissage : la même personne à quatre moments de sa vie, contre le mur gradué du commissariat. 100 unités = la taille du personnage, 1,80 m.
     quatre : [look, humeur, pose] ; la pose « barreaux » met quelqu'un derrière les siens. haut : la hauteur du mur, en unités. */
  const tapissage = (quatre, l, haut = 124, mur = '#1f4d5b') => toile(l, l * haut / 320, (c) => {
    const sol = haut - 8, k = l / 320; c.scale(k, k); D.boite(c, mur, 0, 0, 320, haut);
    c.font = '600 6.6px Archivo, sans-serif'; c.textBaseline = 'bottom';
    for (let cm = 90; cm <= 190; cm += 10) { const y = sol - cm / 1.8, gros = cm % 20 === 0; D.boite(c, P.clair(mur, gros ? 0.3 : 0.14), 0, y, 320, gros ? 0.7 : 0.45); if (gros) { c.fillStyle = P.clair(mur, 0.55); c.fillText((cm / 100).toFixed(2).replace('.', ','), 3, y - 0.3); } }
    D.boite(c, P.fonce(mur, 0.38), 0, sol, 320, 8); D.boite(c, P.fonce(mur, 0.2), 0, sol, 320, 1.2);
    quatre.forEach(([look, humeur, pose], i) => {
      const L = { ...P.completer(look), taille: 1 }, n = pose || (look.canne ? 'canne' : look.pose) || 'repos'; c.save(); c.translate(40 + i * 80, sol + 3); c.save(); c.globalAlpha = 0.3; P.rond(c, '#05070f', 0, 0.6, 17, 2.4); c.restore();
      const m = P.dessiner(c, L, P.pose(n), { humeur, tientD: n === 'canne' ? 'canne' : null, bouche: L.bouche });
      if (n === 'barreaux') { const e = Math.abs(m.d[0] - m.g[0]); for (let x = -1; x <= 2; x++) { D.boite(c, '#242b31', (x - 0.5) * e - 1.7, -sol - 4, 3.4, sol + 9); D.boite(c, '#56656f', (x - 0.5) * e - 1, -sol - 4, 0.9, sol + 9); } [m.g, m.d].forEach(([x, y]) => { P.rond(c, L.peau, x, y, 3.1, 3.4); [-0.6, 1.2].forEach((d) => P.trait(c, P.fonce(L.peau, 0.25), 0.6, x - 2.4, y + d, x + 2.4, y + d)); }); }
      c.restore(); });
  }, 'tapissage');
  racine.Images = { ICONES, icone, sceau, toile, lumiere, boutique, vehicule, vue, enPied, tapissage, detail, portrait: P.portrait };
})(window);
