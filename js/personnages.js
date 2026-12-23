/* Les gens : un pantin articulé dessiné à plat, comme sur une affiche. Le même sert au héros, aux passants,
   aux lieutenants et aux portraits. Unité : un centième de la taille. Origine : au sol, entre les pieds.
   Angles des membres en degrés : 0 pend vers le bas, positif part vers la droite de l'image. */
(function (racine) {
  'use strict';
  const rad = (d) => d * Math.PI / 180, TAU = Math.PI * 2;
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const memoTon = new Map();
  // Mélange deux couleurs #rrggbb ; t = part de la seconde.
  function mele(a, b, t) {
    const cle = a + b + t; let r = memoTon.get(cle);
    if (!r) { const x = hex(a), y = hex(b); r = '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); if (memoTon.size > 4000) memoTon.clear(); memoTon.set(cle, r); }
    return r;
  }
  const fonce = (c, t = 0.22) => mele(c, '#0a0a14', t), clair = (c, t = 0.2) => mele(c, '#ffffff', t);

  // ---- Poses -------------------------------------------------------------
  // bg, bd : bras gauche et droit [épaule, coude, longueur du bras, de l'avant-bras], les longueurs servant de raccourci ; jg, jd : jambes [hanche, genou]. tour : où regarde le visage, de -1 à 1.
  const REPOS = { hx: 0, saut: 0, torse: 0, tete: 0, tour: 0.25, haut: 0, ep: 0, bg: [-9, 10, 1, 1], bd: [9, -10, 1, 1], jg: [-4, 1], jd: [4, -1] };
  const POSES = {
    repos: {},
    poches: { bg: [-20, 47], bd: [20, -47], ep: 0.6 },
    croises: { bg: [-10, 106, 0.94, 1.1], bd: [10, -112, 0.94, 1.1], ep: 0.4 },
    hanche: { bg: [-34, 74], bd: [9, -10], jg: [-7, 1], jd: [3, -1] },
    dos: { bg: [-14, 26], bd: [14, -26], ep: -0.3 },
    tend: { torse: 4, tour: 0.9, bg: [-14, 40], bd: [34, 46] },
    recoit: { torse: 1, tour: 0.7, bg: [-14, 40], bd: [22, 30] },
    salue: { tour: 0.5, bd: [62, 104], tete: 3 },
    chapeau: { torse: 5, tete: 7, tour: 0.6, haut: -0.3, bd: [128, 88] },
    fume: { bd: [45, 163, 0.45], bg: [-20, 47], tour: 0.35 },
    baisse: { bd: [16, -4], bg: [-20, 47], tour: 0.35 },
    compte: { bg: [-16, 78], bd: [16, -78], tete: 4, haut: -0.9, tour: 0 },
    telephone: { bd: [44, 150, 0.55, 1.02], bg: [-20, 47], tour: -0.3, tete: 5 },
    hausse: { ep: 2.6, bg: [-26, -52], bd: [26, 52], tete: 5 },
    fete: { bg: [-140, -14], bd: [140, 14], saut: 2, tete: -3, haut: 0.5 },
    enlair: { bg: [-72, -96], bd: [72, 96], ep: 1.6 },
    pense: { bd: [12, 207, 0.4], bg: [-10, 103, 0.85], tete: 4, tour: -0.3 },
    montre: { bg: [-16, 96], bd: [10, -14], tete: 6, tour: -0.3, haut: -0.9 },
    penche: { torse: 38, tete: 6, tour: 0.8, haut: -0.8, bd: [8, 10], bg: [-20, 10], jg: [-12, 30], jd: [10, 26] },
    profil: { torse: 3, tete: 10, haut: -0.8, tour: 0.1, bg: [-20, 47], bd: [20, -47], ep: 1.2 },
    front: { bd: [104, 128, 0.45, 1.2], bg: [-9, 10], tete: 10, haut: -0.8 },
    pointe: { bd: [84, 6], bg: [-20, 47], tour: 0.9 },
    menottes: { bg: [-8, 58], bd: [8, -58], tete: 8, haut: -0.8, ep: 0.6 },
    barreaux: { bg: [-62, 118], bd: [62, -118], tour: 0, ep: 1 },
    canne: { bd: [20, -26], bg: [-9, 10] },
    assis: { assis: 1, bg: [-14, 50], bd: [14, -50], torse: 4, tete: 5, haut: -0.4 },
  };
  const copie = (p) => ({ ...p, bg: [...p.bg], bd: [...p.bd], jg: [...p.jg], jd: [...p.jd] });
  // Toujours une copie : une pose partagée ferait marcher sur place tous ceux qui attendent.
  const pose = (nom) => { const p = copie({ ...REPOS, ...(POSES[nom] || {}) }); [p.bg, p.bd].forEach((b) => { b[2] ??= 1; b[3] ??= 1; }); return p; };
  // Rapproche une pose d'une autre ; k = part du chemin parcourue.
  function vers(p, q, k) {
    for (const c in REPOS) { if (Array.isArray(REPOS[c])) for (let i = 0; i < REPOS[c].length; i++) p[c][i] += ((q[c][i] ?? 1) - p[c][i]) * k; else p[c] += ((q[c] ?? REPOS[c]) - p[c]) * k; }
    p.assis = (p.assis || 0) + ((q.assis || 0) - (p.assis || 0)) * k; return p;
  }
  // Cycle de marche ; f avance d'un tour par double pas. ampleur : 1 = marche, 2 = course.
  function marcher(p, f, ampleur = 1, bras = 1) {
    const s = Math.sin(f * TAU), c = Math.cos(f * TAU), a = 21 * ampleur;
    p.jg = [-s * a, -Math.max(0, c) * 34 * ampleur - 4]; p.jd = [s * a, -Math.max(0, -c) * 34 * ampleur - 4];
    if (bras) { p.bg = [s * a * 0.9 - 3, 16 * ampleur, 1, 1]; p.bd = [-s * a * 0.9 + 3, 16 * ampleur, 1, 1]; }
    p.torse = 3 * ampleur; return p;
  }

  // ---- Primitives --------------------------------------------------------
  function capsule(c, x0, y0, r0, x1, y1, r1) {
    const a = Math.atan2(y1 - y0, x1 - x0);
    c.beginPath(); c.arc(x0, y0, r0, a + Math.PI / 2, a - Math.PI / 2); c.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2); c.closePath(); c.fill();
  }
  const pt = (x, y, a, l) => [x + Math.sin(rad(a)) * l, y + Math.cos(rad(a)) * l];
  function trait(c, coul, l, ...pts) { c.strokeStyle = coul; c.lineWidth = l; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }
  function forme(c, coul, chemin) { c.fillStyle = coul; c.fill(typeof chemin === 'string' ? trace(chemin) : chemin); }
  const traces = new Map();
  const trace = (d) => { let p = traces.get(d); if (!p) { p = new Path2D(d); traces.set(d, p); } return p; };
  const rond = (c, coul, x, y, rx, ry = rx, a = 0) => { c.fillStyle = coul; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };

  // ---- Bas du corps ------------------------------------------------------
  const CUISSE = 22, TIBIA = 20.5, SEMELLE = 3;
  const BAS = { jogging: [6.4, 5, 3.5], jean: [5.9, 4.4, 3.6], pantalon: [6, 4.7, 4.3], large: [6.6, 5.6, 5.2], collant: [5.2, 3.6, 2.5] };
  function pied(c, type, coul, x, y, sens, a) {
    c.save(); c.translate(x, y); c.rotate(rad(a)); c.scale(sens, 1);
    if (type === 'baskets') { forme(c, coul, 'M-3-3.2 2.4-3.2Q4.6-1.2 7 0 8.4.8 8.2 2.2L-3.4 2.2Q-3.8-.6-3-3.2Z'); forme(c, '#f2efe6', 'M-3.6 1.5 8.4 1.5Q8.6 3 7.6 3L-3 3Q-3.8 3-3.6 1.5Z'); trait(c, clair(coul, 0.55), 0.7, 2.2, -2, 4, -0.4); }
    else if (type === 'bottes') { forme(c, coul, 'M-3.6-7 3.4-7 3.6-1.4Q7.6-.6 8.2 1.4L8.2 2.2-3.6 2.2Z'); forme(c, fonce(coul, 0.45), 'M-3.8 1.8 8.4 1.8 8.4 3-3.8 3Z'); }
    else if (type === 'talons') { forme(c, coul, 'M-2.6-2.4 2-2.4Q4.8 0 8 1.6 8.4 3 7 3L4 3Q.6 1.8-1.4.6L-1.8 3-2.8 3Z'); }
    else { forme(c, coul, 'M-3.2-2.6 2.6-2.6Q4.8-.9 8 .3 9.2 1 9 2.3L-3.4 2.3Q-3.8 0-3.2-2.6Z'); forme(c, fonce(coul, 0.5), 'M-3.6 1.9 9.1 1.9Q9.2 3 8.4 3L-3 3Q-3.7 3-3.6 1.9Z'); trait(c, clair(coul, 0.28), 0.6, 3.6, -0.6, 6.4, 0.6); }
    c.restore();
  }
  function jambe(c, L, x, y, [a, b], cote, sombre, marche) {
    const [type, coul0, raie] = L.bas, [r0, r1, r2] = BAS[type] || BAS.pantalon, coul = sombre ? fonce(coul0, 0.2) : coul0;
    const [gx, gy] = pt(x, y, a, CUISSE), [px, py] = pt(gx, gy, a + b, TIBIA);
    c.fillStyle = coul; capsule(c, x, y, r0, gx, gy, r1);
    { const n = rad(a + b), ux = Math.cos(n), uy = -Math.sin(n); c.beginPath(); c.arc(gx, gy, r1, -n + Math.PI, -n + TAU); c.lineTo(px + ux * r2, py + uy * r2); c.lineTo(px - ux * r2, py - uy * r2); c.closePath(); c.fill(); }
    if (raie) trait(c, raie, 1.3, x + cote * r0 * 0.7, y + 3, gx + cote * r1 * 0.72, gy, px + cote * r2 * 0.6, py);
    else if (type === 'pantalon') trait(c, fonce(coul, 0.22), 0.6, x, y + 6, gx, gy, px, py);
    if (type === 'jogging') trait(c, fonce(coul, 0.3), 1.6, px - Math.cos(rad(a + b)) * r2, py + Math.sin(rad(a + b)) * r2 - 0.4, px + Math.cos(rad(a + b)) * r2, py - Math.sin(rad(a + b)) * r2 - 0.4);
    pied(c, L.pieds[0], sombre ? fonce(L.pieds[1], 0.18) : L.pieds[1], px, py, marche ? marche : cote * 0.8, marche ? Math.max(-30, Math.min(38, -(a + b) * 0.8)) : 0);
  }

  // ---- Buste -------------------------------------------------------------
  // Repère : hanches en (0, 0), épaules vers y = -29.
  function silhouette(e, t, b, y0) {
    return `M-4.6-31.6Q${-e + 1.4}-31 ${-e}-26Q${-e + 1.6}-13 ${-t}-7L${-b} ${y0}Q0 ${y0 + 1.8} ${b} ${y0}L${t}-7Q${e - 1.6}-13 ${e}-26Q${e - 1.4}-31 4.6-31.6Z`;
  }
  const V = 'M-4.2-32 0-14 4.2-32Z';
  const revers = (c, coul, bas = -11, l = 8.2) => { forme(c, coul, `M-4.8-32-${l}-24-5.6-22.6-7-20.6 0 ${bas}Z`); forme(c, coul, `M4.8-32 ${l}-24 5.6-22.6 7-20.6 0 ${bas}Z`); };
  const cravate = (c, coul) => { forme(c, coul, 'M-1.5-30 1.5-30 1-27.4-1-27.4Z'); forme(c, coul, 'M-1-27.6 1-27.6 2-14 0-11.6-2-14Z'); };
  const papillon = (c, coul) => forme(c, coul, 'M0-28.6-4.2-30.8-4.2-26.4ZM0-28.6 4.2-30.8 4.2-26.4Z');
  const chemise = (c, coul) => { forme(c, coul, V); forme(c, clair(coul, 0.4), 'M-4.6-32.4-1-29-3.6-26.6ZM4.6-32.4 1-29 3.6-26.6Z'); };
  // [demi-épaules, demi-taille, demi-bas, bas] puis les détails ; manche : longue, courte, roulée, aucune.
  const HAUTS = {
    sweat: { f: [13, 12, 11, 2], d(c, a, b) { forme(c, fonce(a, 0.28), 'M-11.2.6Q0 3 11.2.6L11 3.6Q0 6-11 3.6Z'); trait(c, fonce(a, 0.3), 0.9, -7.6, -1.6, -5.4, -10, 5.4, -10, 7.6, -1.6);
      forme(c, fonce(a, 0.2), 'M-7.4-31.6Q0-24.6 7.4-31.6L5-34-5-34Z'); trait(c, b, 0.9, -2.4, -28, -2.8, -20.4); trait(c, b, 0.9, 2.4, -28, 2.9, -21.6); } },
    survet: { f: [13, 11.6, 10.6, 2], raies: 1, d(c, a, b) { trait(c, b, 1, 0, -30, 0, 2); forme(c, b, 'M-5.4-33.4-1-28.4-1-31.4-3-33.6ZM5.4-33.4 1-28.4 1-31.4 3-33.6Z'); trait(c, b, 1.1, -10.6, -22, 0, -18, 10.6, -22); forme(c, fonce(a, 0.3), 'M-10.8.4Q0 2.8 10.8.4L10.6 3.2Q0 5.4-10.6 3.2Z'); } },
    bomber: { f: [13.8, 13, 10.6, 1], d(c, a, b) { forme(c, b, 'M-10.8-.4Q0 2-10.8-.4L10.8-.4 10.4 3.6Q0 5.4-10.4 3.6Z'); trait(c, clair(a, 0.4), 0.9, 0, -29, 0, 1); forme(c, b, 'M-5.6-33Q0-27.4 5.6-33L4-34.6-4-34.6Z'); trait(c, fonce(a, 0.35), 0.8, -9.4, -7, -5.4, -12); trait(c, fonce(a, 0.35), 0.8, 9.4, -7, 5.4, -12); } },
    cuir: { f: [13.4, 11.6, 10.6, 2.6], d(c, a, b) { forme(c, b, V); revers(c, clair(a, 0.16), -9, 9); trait(c, '#cfd2cf', 0.8, 1.2, -13, 3.4, 2); trait(c, clair(a, 0.18), 0.8, -9.4, -6, -5, -8); forme(c, fonce(a, 0.35), 'M-10.6.4Q0 2.6 10.6.4L10.4 3.2Q0 5.2-10.4 3.2Z'); rond(c, '#cfd2cf', -0.6, 2.8, 1.2, 1); } },
    chemise: { f: [12.6, 10.8, 9.8, 1], manche: 'roulee', d(c, a, b, L) { forme(c, L.peau, 'M-3.4-32 0-21 3.4-32Z'); forme(c, clair(a, 0.3), 'M-5-33-1-26-4.6-23.6-6.4-30ZM5-33 1-26 4.6-23.6 6.4-30Z'); trait(c, fonce(a, 0.2), 0.7, 0, -21, 0, 1); [-17, -11, -5].forEach((y) => rond(c, fonce(a, 0.35), 0, y, 0.6)); } },
    motifs: { f: [13, 12, 11.6, 3], manche: 'courte', d(c, a, b, L) { [[-8, -22], [7, -16], [-6, -9], [5, -4], [-9, -2], [9, -25], [1, -13]].forEach(([x, y], i) => { c.save(); c.translate(x, y); c.rotate(i); forme(c, b, 'M0 0Q2.4-3 0-5-2.4-3 0 0ZM0 0Q3-1 4.4 1.4 1.4 2 0 0ZM0 0Q-3-1-4.4 1.4-1.4 2 0 0Z'); c.restore(); }); forme(c, L.peau, 'M-3.6-32 0-20 3.6-32Z'); forme(c, clair(a, 0.25), 'M-5-33-1-25-5-23-6.6-30ZM5-33 1-25 5-23 6.6-30Z'); } },
    gilet: { f: [12.4, 10.8, 9.6, 1.6], manche: 'roulee', chemise: 1, d(c, a, b, L) { forme(c, L.haut[3] || '#e9e2d0', silhouette(12.4, 10.8, 9.6, 1.6)); forme(c, a, 'M-8.4-31-10.8-27Q-10.4-13-10.8-7L-9.8 1.6 0 4.6 9.8 1.6 10.8-7Q10.4-13 10.8-27L8.4-31 0-15Z'); cravate(c, b); forme(c, a, 'M-3-19 0-15 3-19 3-9-3-9Z'); [-12, -7, -2].forEach((y) => rond(c, clair(a, 0.45), 0, y, 0.7)); trait(c, '#d9b45a', 0.6, 1, -7, 5.4, -4.6, 7.4, -7); } },
    costume: { f: [13.8, 11.2, 11.4, 5], poignet: 1, d(c, a, b, L) { chemise(c, L.haut[3] || '#f1ece0'); if (b) cravate(c, b); revers(c, clair(a, 0.13)); trait(c, fonce(a, 0.35), 0.8, 0, -11, 0.4, 5.6); rond(c, fonce(a, 0.5), 1.4, -8.4, 0.75); rond(c, fonce(a, 0.5), 1.5, -4.2, 0.75); trait(c, fonce(a, 0.3), 0.8, -9.4, -4, -5.4, -4); trait(c, fonce(a, 0.3), 0.8, 9.4, -4, 5.4, -4); if (L.pochette) forme(c, L.pochette, 'M5.4-20.4 6.2-23 7.4-21.2 8.8-22.6 9.2-20.4Z'); } },
    croise: { f: [14.4, 11.8, 11.8, 6], poignet: 1, d(c, a, b, L) { chemise(c, L.haut[3] || '#f1ece0'); if (b) cravate(c, b); revers(c, clair(a, 0.15), -8, 10.2); trait(c, fonce(a, 0.35), 0.8, 0, -8, 4.4, 6); [-7, -2].forEach((y) => { rond(c, '#cdb06a', -3.6, y, 0.8); rond(c, '#cdb06a', 3.8, y, 0.8); }); if (L.pochette) forme(c, L.pochette, 'M6-20 6.8-22.8 8-21 9.4-22.4 9.8-20Z'); } },
    smoking: { f: [13.8, 11.2, 11.4, 5], poignet: 1, d(c, a, b, L) { chemise(c, '#f7f3ea'); [-24, -20, -16].forEach((y) => rond(c, '#17171c', 0, y, 0.6)); papillon(c, b || '#17171c'); revers(c, clair(a, 0.24), -10); rond(c, clair(a, 0.4), 1.2, -7, 0.8); if (L.fleur) { rond(c, L.fleur, -7, -22.4, 2); rond(c, fonce(L.fleur, 0.25), -6.6, -22.2, 1.1); } } },
    manteau: { f: [15, 13, 15.4, 27], poignet: 1, long: 1, d(c, a, b, L) { forme(c, L.haut[4] || '#2b2a33', 'M-5-32-3.4 27 3.4 27 5-32Z'); chemise(c, L.haut[3] || '#f1ece0'); if (b) cravate(c, b); forme(c, clair(a, 0.12), 'M-4.8-33-10.4-25-7-22.6-8.4-20.4-2.4-6-3.2 28-6 28-7-6Z'); forme(c, clair(a, 0.12), 'M4.8-33 10.4-25 7-22.6 8.4-20.4 2.4-6 3.2 28 6 28 7-6Z'); trait(c, fonce(a, 0.3), 0.9, -11, 0, -6.6, 0.8); trait(c, fonce(a, 0.3), 0.9, 11, 0, 6.6, 0.8); if (L.echarpe) { forme(c, L.echarpe, 'M-7-33Q0-26 7-33L8-29Q0-22-8-29Z'); forme(c, fonce(L.echarpe, 0.12), 'M2-27 6.4-28 7-9 3.4-8.4Z'); } } },
    fourrure: { f: [16, 14.4, 15.4, 22], long: 1, d(c, a, b, L) { forme(c, L.haut[4] || '#1d1b22', 'M-4.6-32-3.6 22 3.6 22 4.6-32Z'); forme(c, L.peau, 'M-3-32 0-22 3-32Z'); for (let i = 0; i < 9; i++) { const y = -30 + i * 6; rond(c, i % 2 ? clair(a, 0.18) : clair(a, 0.1), -6.6 - (i > 5 ? 0 : 1), y, 3.4, 3.8); rond(c, i % 2 ? clair(a, 0.18) : clair(a, 0.1), 6.6 + (i > 5 ? 0 : 1), y, 3.4, 3.8); } [-5, 5].forEach((x) => rond(c, clair(a, 0.24), x, -31, 4.6, 3.6)); } },
    tshirt: { f: [12.6, 11, 10.4, 3], manche: 'courte', d(c, a, b) { trait(c, fonce(a, 0.25), 1, -4.2, -31.4, -2, -28.8, 2, -28.8, 4.2, -31.4); if (b) { c.save(); c.translate(0, -17); forme(c, b, 'M-5-3 5-3 5 0-5 0ZM-5 1.6 2 1.6 2 4-5 4Z'); c.restore(); } } },
    debardeur: { f: [11.6, 10.4, 9.8, 3], manche: 'aucune', d(c, a, b, L) { forme(c, L.peau, 'M-12-27.4-4.6-32.4 4.6-32.4 12-27.4 9.6-19.6Q7-25 5-31L3.2-27.6Q0-25-3.2-27.6L-5-31Q-7-25-9.6-19.6Z'); } },
    tablier: { f: [12.6, 11, 10.4, 2], manche: 'roulee', d(c, a, b) { forme(c, fonce(a, 0.18), 'M-4.4-32 0-26.6 4.4-32 2.4-33.6-2.4-33.6Z'); forme(c, b, 'M-6.4-22 6.4-22 9.6-8 10.6 14Q0 17-10.6 14L-9.6-8Z'); trait(c, b, 1.2, -6, -22, -4.4, -32); trait(c, b, 1.2, 6, -22, 4.4, -32); trait(c, fonce(b, 0.2), 0.8, -5, -2, 5, -2, 4.4, 5, -4.4, 5, -5, -2); } },
    uniforme: { f: [13.2, 11.2, 10.6, 2], d(c, a, b) { forme(c, clair(a, 0.18), 'M-5-33-1-28-5-25.6-6.6-30ZM5-33 1-28 5-25.6 6.6-30Z'); cravate(c, fonce(a, 0.5)); trait(c, fonce(a, 0.35), 0.8, 0, -16, 0, 2); forme(c, b, 'M5-22 6.4-24 7.8-22 7.4-19.6 6.4-18.6 5.4-19.6Z'); forme(c, '#15161c', 'M-11-.6Q0 1.8 11-.6L11 2.4Q0 4.8-11 2.4Z'); forme(c, '#d8d8d2', 'M-1.6.8 1.6.8 1.6 3.4-1.6 3.4Z'); forme(c, b, 'M-13-28.4-8.6-30.4-8.2-29-12.6-27ZM13-28.4 8.6-30.4 8.2-29 12.6-27Z'); } },
    blouse: { f: [13.6, 12.4, 13.4, 18], long: 1, d(c, a, b, L) { forme(c, L.haut[3] || '#58708a', V); revers(c, fonce(a, 0.08), -9); trait(c, fonce(a, 0.18), 0.8, 0, -9, 0.4, 18); trait(c, fonce(a, 0.18), 0.8, 5, -1, 10, -1, 10, 6, 5, 6, 5, -1); if (b) trait(c, b, 1.2, 7, -21, 7, -17.4); } },
    soutane: { f: [12.6, 11, 14, 38], long: 1, d(c, a, b) { forme(c, '#f5f1e6', 'M-2.4-31.8 2.4-31.8 2-28.8-2-28.8Z'); for (let y = -26; y < 34; y += 5) rond(c, clair(a, 0.3), 0, y, 0.6); if (b) { trait(c, b, 0.9, 0, -28, 0, -17); trait(c, b, 0.9, -2, -21.6, 2, -21.6); } } },
    toge: { f: [16, 15, 17, 36], long: 1, large: 1, d(c, a, b) { trait(c, clair(a, 0.18), 1, -7, -28, -8, 34); trait(c, clair(a, 0.18), 1, 7, -28, 8, 34); forme(c, '#f5f1e6', 'M-3-31.6 3-31.6 4.4-15 0-13-4.4-15Z'); [-2.4, 0, 2.4].forEach((x) => trait(c, '#cfc8b6', 0.5, x * 0.5, -30, x, -15)); if (b) forme(c, b, 'M-13-30-7-33-5-30-11-26Z'); } },
    robe: { f: [11.4, 8.6, 15, 31], manche: 'aucune', long: 1, d(c, a, b, L) { forme(c, L.peau, 'M-11.6-27-4.6-32.4 4.6-32.4 11.6-27 8.8-23Q4-26 0-24.6-4-26-8.8-23Z'); forme(c, fonce(a, 0.22), 'M-8.4-8.4Q0-5.6 8.4-8.4L8.4-5.6Q0-2.8-8.4-5.6Z'); trait(c, fonce(a, 0.2), 0.8, -4, 0, -7, 30); trait(c, fonce(a, 0.2), 0.8, 4, 0, 6, 30); } },
    tailleur: { f: [11.8, 9, 10.6, 4], poignet: 1, d(c, a, b, L) { forme(c, L.haut[3] || '#f1ece0', 'M-3.8-32 0-17 3.8-32Z'); revers(c, clair(a, 0.15), -13, 7); rond(c, clair(a, 0.5), 0.6, -10.6, 0.8); trait(c, fonce(a, 0.3), 0.8, 0, -13, 0.4, 4.4); if (b) rond(c, b, -6.6, -22, 1.2); } },
    cardigan: { f: [12.6, 12, 12.4, 6], d(c, a, b, L) { forme(c, L.haut[3] || '#e8dcc8', 'M-4.4-32-3 6 3 6 4.4-32Z'); trait(c, fonce(a, 0.22), 1.6, -4.6, -31.6, -3.2, 6); trait(c, fonce(a, 0.22), 1.6, 4.6, -31.6, 3.2, 6); [-14, -7, 0].forEach((y) => rond(c, b || fonce(a, 0.4), 4, y, 0.8)); } },
    marin: { f: [14.2, 12.6, 12.4, 6], d(c, a, b) { revers(c, clair(a, 0.13), -14, 9.4); forme(c, b, 'M-5-33.6Q0-30-5-33.6L5-33.6 4-27.6Q0-25-4-27.6Z'); [-11, -5, 1].forEach((y) => { rond(c, '#d9b45a', -3.8, y, 0.95); rond(c, '#d9b45a', 3.8, y, 0.95); }); } },
    detenu: { f: [12.8, 11.6, 11, 3], d(c, a, b) { trait(c, fonce(a, 0.22), 1, -4.4, -31.4, 0, -27, 4.4, -31.4); forme(c, '#f1ece0', 'M1.6-22 9-22 9-18 1.6-18Z'); trait(c, b || '#33363c', 0.9, 2.8, -20, 7.8, -20); trait(c, fonce(a, 0.22), 0.8, 0, -27, 0, 3); } },
  };

  // ---- Bras et mains -----------------------------------------------------
  const BRAS = 15, AVANT = 13.4;
  function bras(c, L, H, x, y, [a, b, u = 1, v = 1], cote, tient, o) {
    const [, coul0, det] = L.haut, m = L.manche || H.manche || 'longue', sombre = cote < 0, peau = sombre ? fonce(L.peau, 0.14) : L.peau;
    const tissu = H.chemise ? (L.haut[3] || '#e9e2d0') : coul0, coul = sombre ? fonce(tissu, 0.17) : tissu, g = (H.large ? 1.35 : 1) * (0.92 + 0.08 * L.carrure);
    const [ex, ey] = pt(x, y, a, BRAS * u), [px, py] = pt(ex, ey, a + b, AVANT * v), [mx, my] = pt(px, py, a + b, 2.6);
    if (m === 'aucune') { c.fillStyle = peau; capsule(c, x, y, 3.2, ex, ey, 2.7); capsule(c, ex, ey, 2.7, px, py, 2.1); }
    else if (m === 'courte') { c.fillStyle = peau; capsule(c, x, y, 3, ex, ey, 2.7); capsule(c, ex, ey, 2.7, px, py, 2.1); const [kx, ky] = pt(x, y, a, 8.6); c.fillStyle = coul; capsule(c, x, y, 3.9, kx, ky, 4.3); }
    else if (m === 'roulee') { c.fillStyle = peau; capsule(c, ex, ey, 2.6, px, py, 2.1); c.fillStyle = coul; capsule(c, x, y, 3.8, ex, ey, 3.3); const [rx, ry] = pt(ex, ey, a + b, 2.4); c.fillStyle = clair(coul, 0.2); capsule(c, ex, ey, 3.3, rx, ry, 3.2); }
    else {
      if (H.poignet) { const [qx, qy] = pt(px, py, a + b, 0.9); rond(c, '#f1ece0', qx, qy, 2.9); }
      c.fillStyle = coul; capsule(c, x, y, 3.9 * g, ex, ey, 3.4 * g); capsule(c, ex, ey, 3.4 * g, px, py, (H.large ? 3.8 : 2.9) * g);
      if (H.raies) { const n = [Math.cos(rad(a)) * 2 * cote, -Math.sin(rad(a)) * 2 * cote], k = [Math.cos(rad(a + b)) * 1.7 * cote, -Math.sin(rad(a + b)) * 1.7 * cote]; trait(c, det, 1.1, x + n[0], y + n[1], ex + n[0], ey + n[1]); trait(c, det, 1.1, ex + k[0], ey + k[1], px + k[0], py + k[1]); }
      if (['sweat', 'bomber'].includes(L.haut[0])) { const [qx, qy] = pt(px, py, a + b, -1.4); c.fillStyle = L.haut[0] === 'bomber' ? det : fonce(coul, 0.25); capsule(c, qx, qy, 3, px, py, 2.8); }
    }
    rond(c, L.gants || peau, mx, my, 2.75);
    { const [tx, ty] = pt(mx, my, a + b + cote * (b * cote < 0 ? 70 : -70), 2.2); c.strokeStyle = L.gants || peau; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(mx, my); c.lineTo(tx, ty); c.stroke(); c.lineCap = 'butt'; }
    if (L.montre && sombre) { const [qx, qy] = pt(px, py, a + b, m === 'longue' ? 0.4 : -1); c.save(); c.translate(qx, qy); c.rotate(-rad(a + b)); forme(c, L.montre, 'M-3-1.3 3-1.3 3 1.3-3 1.3Z'); rond(c, '#fdf6df', 0, 0, 1.6); c.restore(); }
    if (L.bague && !sombre) rond(c, L.bague, mx + 1, my + 1, 1);
    if (tient) { c.save(); c.translate(mx, my); objet(c, tient, a + b, L, o); c.restore(); }
    return [mx, my];
  }
  function objet(c, quoi, a, L, o) {
    if (quoi === 'cigarette' || quoi === 'cigare') { const g = quoi === 'cigare'; c.rotate(rad(g ? -20 : -24)); trait(c, g ? '#5b3520' : '#f6f2e8', g ? 1.9 : 1.1, 0, -1.4, g ? 7 : 5.4, -1.4); rond(c, '#ff8a3c', g ? 7.2 : 5.6, -1.4, g ? 1 : 0.7); }
    else if (quoi === 'pipe') { c.rotate(rad(8)); trait(c, '#3a2418', 1.1, -1, -1, 5.6, 0.4); forme(c, '#5b3520', 'M4.4-3.6 8.2-3.6 7.8 1.4Q6.4 2.6 4.8 1.4Z'); forme(c, '#ff8a3c', 'M4.9-3.9 7.7-3.9 7.7-3.2 4.9-3.2Z'); }
    else if (quoi === 'curedent') { c.rotate(rad(-16)); trait(c, '#e9d2a0', 0.7, -1, -0.6, 5.4, -0.6); }
    else if (quoi === 'billets') { c.rotate(rad(-14)); [[1.6, '#6fae86'], [0.6, '#8cc79c'], [-0.6, '#a9dcb4']].forEach(([d, k]) => { c.fillStyle = k; c.fillRect(-4.6 + d, -5.4 - d, 9.4, 5); }); rond(c, '#5c9a73', 0, -3.4, 1.3); }
    else if (quoi === 'billet') { c.rotate(rad(-10)); c.fillStyle = '#a9dcb4'; c.fillRect(-1, -4.6, 8.6, 4.8); rond(c, '#5c9a73', 3.4, -2.2, 1.2); }
    else if (quoi === 'sachet') { forme(c, '#e9ecdf', 'M-2.4 1 2.4 1 2.8 6.4-2.8 6.4Z'); forme(c, '#6f9a55', 'M-2 3 2 3 2.4 6-2.4 6Z'); }
    else if (quoi === 'telephone') { c.rotate(rad(8)); forme(c, '#22252b', 'M-1.8-7 1.8-7 1.8 4-1.8 4Z'); trait(c, '#22252b', 1, 1.2, -7, 1.2, -11); forme(c, '#9fc9b8', 'M-1.1-5.6 1.1-5.6 1.1-3-1.1-3Z'); }
    else if (quoi === 'combine') { c.rotate(rad(4)); forme(c, '#2a2a30', 'M-1.4-9 2.6-9.6 2.6-5.4.8-5.2.8 1.6 2.6 1.8 2.6 6-1.4 5.4Z'); }
    else if (quoi === 'canne') { c.rotate(0); trait(c, '#33231a', 1.8, 0.6, -2, 1.6, 44); rond(c, '#d9b45a', 0.4, -2.6, 2.1, 1.9); }
    else if (quoi === 'valise') { forme(c, '#5b3a24', 'M-8 3 8 3 8 14-8 14Z'); trait(c, '#3b2416', 1.3, -3, 3, -3, 0.6, 3, 0.6, 3, 3); trait(c, '#d9b45a', 1, -8, 7, 8, 7); }
    else if (quoi === 'sac') { forme(c, '#d8c6a0', 'M-5 2 5 2 6 15-6 15Z'); trait(c, '#b9a47c', 1, -2.6, 2, -2.6, -0.6, 2.6, -0.6, 2.6, 2); }
    else if (quoi === 'courses') { forme(c, '#c9b38a', 'M-5 3 5 3 5 16-5 16Z'); trait(c, '#7fae5a', 1.8, -2, 3, -3.4, -3); trait(c, '#d9a35a', 2, 2, 3, 3, -4); }
    else if (quoi === 'journal') { c.rotate(rad(-a)); forme(c, '#ece6d6', 'M-9-10 0-9 9-10 9 4 0 5-9 4Z'); trait(c, '#8b8778', 0.9, -7, -7, -2, -6.4); [-4, -1, 2].forEach((y) => { trait(c, '#b7b2a2', 0.6, -7, y, -1.6, y + 0.5); trait(c, '#b7b2a2', 0.6, 1.6, y + 0.5, 7, y); }); trait(c, '#cfc8b4', 0.8, 0, -9, 0, 5); }
    else if (quoi === 'appareil') { c.rotate(rad(-a)); forme(c, '#26272d', 'M-5-4-2-4-1-6 3-6 4-4 6-4 6 4-5 4Z'); rond(c, '#5d6b7a', 0.6, 0, 2.7); rond(c, '#b9d3e2', 0.6, 0, 1.4); }
    else if (quoi === 'parapluie') { c.rotate(rad(-a)); trait(c, '#2a2a30', 1.2, 0, 4, 0, -44); forme(c, L.parapluie || '#22242c', 'M-26-40Q-22-60 0-62 22-60 26-40 20-44 13-40 6-45 0-40-6-45-13-40-20-44-26-40Z'); }
    else if (quoi === 'pied') { c.rotate(rad(-a + 60)); trait(c, '#b0342c', 1.8, -2, 0, 20, 0, 23, -3); }
    else if (quoi === 'carte') { c.rotate(rad(-12)); c.fillStyle = '#f7f3ea'; c.fillRect(-2, -7.4, 6, 8); forme(c, '#17171c', 'M1-6 3-3.6 1.6-3 1.6-1.8.4-1.8.4-3-1-3.6Z'); }
    else if (quoi === 'classeur') { forme(c, '#a8472f', 'M-6-8 6-8 6 7-6 7Z'); forme(c, '#efe8d6', 'M-3.6-5 3.6-5 3.6-1.6-3.6-1.6Z'); }
    else if (quoi === 'carnet') { c.rotate(rad(-a - 8)); forme(c, '#2c3a55', 'M-4.8-7 4.4-7 4.4 5-4.8 5Z'); forme(c, '#f3e9cf', 'M-4-6 3.6-6 3.6 4.2-4 4.2Z'); [-3.8, -1.6, 0.6].forEach((y) => trait(c, '#8fa0b4', 0.6, -2.8, y, 2.4, y)); trait(c, '#d9a93a', 1.1, 6, -8.6, 2.2, -0.8); }
    else if (quoi === 'micro') { c.rotate(rad(-10)); trait(c, '#33343c', 1.8, 0, 4, 0, -4); rond(c, '#b9bcc2', 0, -5.6, 2.4); }
    else if (quoi === 'marteau') { trait(c, '#7a4b2b', 1.6, 0, 6, 0, -8); forme(c, '#5b3520', 'M-4.6-12 4.6-12 4.6-7.4-4.6-7.4Z'); }
    else if (quoi === 'fiole') { forme(c, '#cfe6e4', 'M-1.2-6 1.2-6 1.2-2.6 4 3-4 3-1.2-2.6Z'); forme(c, '#7fc27a', 'M-2.4 0 2.4 0 4 3-4 3Z'); }
    else if (quoi === 'fleurs') { trait(c, '#5b8a4a', 1.2, 0, 4, -2, -5); trait(c, '#5b8a4a', 1.2, 0, 4, 2, -6); rond(c, '#d9455f', -2.4, -6.4, 2.2); rond(c, '#e8708a', 2.4, -7.2, 2.2); rond(c, '#c93350', 0, -9, 2.2); }
  }

  // ---- Tête --------------------------------------------------------------
  // Repère : centre de la tête en (0, 0), menton vers y = 10, crâne vers y = -10.
  const HUMEURS = {
    calme: { s: [0, 0], b: 'droite' }, content: { s: [-0.5, 0], b: 'sourire' }, fier: { s: [0.5, -0.6], b: 'coin' }, inquiet: { s: [-1.7, 0.7], b: 'pince' },
    colere: { s: [1.4, -1.1], b: 'moue' }, triste: { s: [-1.6, 1], b: 'moue' }, surpris: { s: [-1.9, -1.9], b: 'o' }, fatigue: { s: [0.1, 0.9], b: 'droite', p: 0.55 }, rire: { s: [-0.9, -0.2], b: 'rire', p: 0.7 },
  };
  const VISAGE = 'M-7.7-3.4C-8.3 3-6.4 8.6 0 10.4 6.4 8.6 8.3 3 7.7-3.4 7.7-8.6 4-10.4 0-10.4-4-10.4-7.7-8.6-7.7-3.4Z', LARGE = 'M-8-3.4C-8.5 3.4-7.4 8.8-3 10.2L3 10.2C7.4 8.8 8.5 3.4 8-3.4 8-8.6 4.2-10.4 0-10.4-4.2-10.4-8-8.6-8-3.4Z', FIN = 'M-7.3-3.4C-7.7 2.6-5.4 8.4 0 10.8 5.4 8.4 7.7 2.6 7.3-3.4 7.3-8.6 3.8-10.4 0-10.4-3.8-10.4-7.3-8.6-7.3-3.4Z';
  const COIFFURES = {
    chauve: {}, ras: { a: 0.8, d: 'M-8-1.4Q-9-11.4 0-11.6 9-11.4 8-1.4L6.9-2Q7-7 4.6-8.2 0-9.4-4.6-8.2-7-7-6.9-2Z' },
    court: { d: 'M-8.4.4Q-10-12 0-13 10-12.4 8.4.4L7-.6Q7.4-5.6 4.8-7.4-1-5.6-5.4-8-7.4-5.8-7-.6Z' },
    raie: { d: 'M-8.4.6Q-10-11.6-1.6-13.2 9.6-13.8 8.4.6L7-.6Q7.2-6 4-8.4L-3.4-7.2Q-7.2-5-7-.6Z' },
    degrade: { d: 'M-7.6-5Q-9.6-13.6 0-14.4 9.6-13.6 7.6-5L6.2-7.6Q0-9.6-6.2-7.6Z', cotes: 0.45 },
    plaque: { d: 'M-8.3 1.4Q-9.8-11.4 0-12.2 9.8-11.4 8.3 1.4L7-1Q6.6-6.4 0-8.6-6.6-6.4-7-1Z', reflets: 1 },
    boucle: { boules: [[-7, -5, 3.4], [-5.6, -9, 3.8], [-1.4, -11.4, 4], [3, -11, 4], [6.6, -7.6, 3.8], [7.8, -3.4, 2.8]] },
    afro: { boules: [[-9, -4, 5], [-7.6, -10, 5.6], [-2.6, -14, 5.8], [3, -14, 5.8], [7.6, -10, 5.6], [9, -4, 5]] },
    long: { dos: 'M-9.4-4Q-11-13.6 0-13.8 11-13.6 9.4-4L11.4 15Q6 18 5 12L-5 12Q-6 18-11.4 15Z', d: 'M-8.6 2Q-10.4-12.4 0-13.2 10.4-12.4 8.6 2L7.2-1.4Q6.4-6.4 1.6-9.4-3.4-4.4-7.2-2.4Z' },
    ondule: { dos: 'M-9.6-4Q-11-14 0-14.2 11-14 9.6-4 13 2 11 7 13.6 12 10 16 6.4 18 5 12L-5 12Q-6.4 18-10 16-13.6 12-11 7-13 2-9.6-4Z', d: 'M-8.8 3Q-10.8-12.6 0-13.6 11-12.4 8.8 3L7.2-1.6Q8-7-2-9.2-6.6-6.4-7.2-1Z' },
    carre: { dos: 'M-9.4-4Q-11-13.8 0-14 11-13.8 9.4-4L10.4 8.6Q6 10.4 5.4 6L-5.4 6Q-6 10.4-10.4 8.6Z', d: 'M-8.8 4Q-10.4-12.4 0-13.4 10.4-12.4 8.8 4L7.4-3.4Q0-7.6-7.4-3.4Z' },
    queue: { dos: 'M4-10Q15-13 14.4-3 14 5 10.6 11 11 2 8-4Z', d: 'M-8.4.6Q-9.8-11.8 0-12.6 9.8-11.8 8.4.6L7-1.6Q5.6-7.4 0-8.4-5.6-7.4-7-1.6Z' },
    chignon: { dos: 'M-4.6-13.4A4.6 4.4 0 1 1 4.6-13.4 4.6 4.4 0 1 1-4.6-13.4Z', d: 'M-8.4 1Q-9.8-11.8 0-12.8 9.8-11.8 8.4 1L7-1.4Q6-7 0-9.4-6-7-7-1.4Z' },
    tresses: { dos: 'M-9-3-11.4 13-8.6 13.6-7 0ZM9-3 11.4 13 8.6 13.6 7 0Z', d: 'M-8.2-.4Q-9.6-11.8 0-12.2 9.6-11.8 8.2-.4L7-2Q6.6-7 0-8.8-6.6-7-7-2Z', raies: 1 },
    crete: { d: 'M-3.4-8.4-4-15.4-1.4-13-.4-17.6 1.4-13.4 3.6-15.6 3.4-8.4Z', cotes: 0.3 },
    couronne: { d: 'M-8.6 3Q-10-3-8-6L-6.8-3.4-7 1.6ZM8.6 3Q10-3 8-6L6.8-3.4 7 1.6Z' },
  };
  const CHAPEAUX = {
    capuche: { dos: (c, k) => forme(c, fonce(k, 0.3), 'M-11 9Q-14.6-14.6 0-15.4 14.6-14.6 11 9Q8 15 0 15-8 15-11 9Z'), d: (c, k) => { c.fillStyle = k; c.beginPath(); const p = trace('M-11.2 10Q-14.8-14.8 0-15.6 14.8-14.8 11.2 10 9.6 14 6 14.6 9 7 8.2-1.4 7.4-9.6 0-10-7.4-9.6-8.2-1.4-9 7-6 14.6-9.6 14-11.2 10Z'); c.fill(p); }, ombre: 1 },
    casquette: { d: (c, k, k2, t) => { forme(c, k, 'M-8.8-3.4Q-10-13.6 0-14 10-13.6 8.8-3.4Q0-6.6-8.8-3.4Z'); c.save(); c.translate(t * 2.6, 0); forme(c, fonce(k, 0.25), 'M-7.4-4.4Q0-8.4 7.4-4.4 11.6-2.6 11.4-1.2 5-4.6-1-3.8-6-3.4-8.6-1.6Q-9.4-3-7.4-4.4Z'); c.restore(); rond(c, k2 || clair(k, 0.5), t * 3, -8.8, 1.9, 1.7); }, cache: 1 },
    casquette_dos: { d: (c, k, k2) => { forme(c, k, 'M-8.8-4Q-10-13.6 0-14 10-13.6 8.8-4Q0-7.4-8.8-4Z'); forme(c, fonce(k, 0.3), 'M-3.4-6.4Q0-8 3.4-6.4L3-8.8Q0-10-3-8.8Z'); }, cache: 1 },
    bonnet: { d: (c, k) => { forme(c, k, 'M-8.8-4Q-10.4-15.6 0-16 10.4-15.6 8.8-4Z'); forme(c, clair(k, 0.14), 'M-9.2-7.4Q0-10.4 9.2-7.4L9-3.2Q0-6.2-9-3.2Z'); }, cache: 1 },
    feutre: { d: (c, k, k2, t) => { c.save(); c.translate(0, -6); c.rotate(-0.055 + t * 0.05); c.translate(0, 6); forme(c, fonce(k, 0.3), 'M-14.6-6.4Q-8-3.4 0-2.8 8-3.4 14.6-6.4 13-3.6 7-2.2 0-1.2-7-2.2-13-3.6-14.6-6.4Z'); forme(c, k, 'M-14.6-6.6Q-9-9.2 0-9.4 9-9.2 14.6-6.6 8-3.2 0-2.6-8-3.2-14.6-6.6Z'); forme(c, k, 'M-8.6-6.4-7.7-14.2Q-6.8-17-3.6-16.9-1.2-16.7 0-15.7 1.2-16.7 3.6-16.9 6.8-17 7.7-14.2L8.6-6.4Q0-4-8.6-6.4Z'); forme(c, fonce(k, 0.16), 'M-2.2-16.4Q0-11 2.2-16.4 1-16.4 0-15.7-1-16.4-2.2-16.4Z'); forme(c, k2 || fonce(k, 0.5), 'M-8.7-9Q0-6.4 8.7-9L8.6-6Q0-3.6-8.6-6Z'); c.restore(); }, cache: 1, ombre: 0.6 },
    gavroche: { d: (c, k) => { forme(c, k, 'M-10-5Q-13-12.6-4-14.6 8-16 11-9.4 12-6 9.4-4.6 0-8.4-10-5Z'); forme(c, fonce(k, 0.28), 'M-8-5.6Q0-9 8.6-5.2 11-3.4 10.4-2.4 2-6-8.6-3.2Z'); rond(c, fonce(k, 0.2), 0, -14.4, 1.1); trait(c, fonce(k, 0.16), 0.7, 0, -14, -4, -7); trait(c, fonce(k, 0.16), 0.7, 0, -14, 5, -7.4); }, cache: 1 },
    canotier: { d: (c, k, k2) => { rond(c, fonce(k, 0.16), 0, -5.4, 14, 3); rond(c, k, 0, -6, 14, 2.8); forme(c, k, 'M-8.4-6 -8-13.6Q0-15.4 8-13.6L8.4-6Q0-4-8.4-6Z'); forme(c, k2 || '#a8342c', 'M-8.4-8.8Q0-6.8 8.4-8.8L8.4-6Q0-4-8.4-6Z'); }, cache: 1 },
    marin: { d: (c, k, k2) => { forme(c, k, 'M-9.4-6Q-13-12.8 0-14.6 13-12.8 9.4-6Z'); forme(c, k2 || '#1c2a44', 'M-9-8Q0-10.6 9-8L8.8-4.8Q0-7.4-8.8-4.8Z'); forme(c, '#14161c', 'M-8.4-5Q0-8 8.4-5 9.6-3 8.6-2.6 0-5.8-8.6-2.6-9.6-3-8.4-5Z'); rond(c, '#d9b45a', 0, -8.4, 1.7); }, cache: 1 },
    police: { d: (c, k, k2) => { forme(c, k, 'M-9.6-7Q-12-13 0-14.4 12-13 9.6-7Z'); forme(c, k2 || fonce(k, 0.4), 'M-9-8.4Q0-10.8 9-8.4L8.8-5Q0-7.6-8.8-5Z'); forme(c, '#101218', 'M-8.4-5.2Q0-8.2 8.4-5.2 9.8-3 8.8-2.6 0-5.8-8.8-2.6-9.8-3-8.4-5.2Z'); rond(c, '#dfe3e6', 0, -9.8, 1.6, 1.9); }, cache: 1 },
    haut: { d: (c, k, k2) => { rond(c, fonce(k, 0.3), 0, -5.6, 13.4, 3.2); rond(c, k, 0, -6.2, 13.4, 3); forme(c, k, 'M-8-6.4-9-22Q0-24 9-22L8-6.4Q0-4.4-8-6.4Z'); forme(c, k2 || '#7a2e2b', 'M-8.2-9.6Q0-7.6 8.2-9.6L8-6.4Q0-4.4-8-6.4Z'); }, cache: 1 },
    beret: { d: (c, k) => { forme(c, k, 'M-9-5.4Q-14.6-10-6-13.6 6-16.4 11-10.6 12.6-6.4 8.4-4.8 0-8.6-9-5.4Z'); trait(c, k, 1.3, 1, -14, 2, -16.4); }, cache: 1 },
    foulard: { dos: (c, k) => forme(c, fonce(k, 0.2), 'M5-6 13-3 11 3 7 0 9 8 5 6Z'), d: (c, k) => { forme(c, k, 'M-8.6-3.4Q-9.8-13 0-13.4 9.8-13 8.6-3.4Q0-7.6-8.6-3.4Z'); [[-4, -9], [1, -11], [5, -7.6], [-1, -7.4]].forEach(([x, y]) => rond(c, clair(k, 0.6), x, y, 0.7)); }, cache: 1 },
    fichu: { dos: (c, k) => forme(c, fonce(k, 0.2), 'M-10 4Q-13-13.6 0-14.2 13-13.6 10 4L7 13-7 13Z'), d: (c, k) => { forme(c, k, 'M-9.4 6Q-12.4-13.6 0-14 12.4-13.6 9.4 6 7.6 10.6 2 12.4 7.4 6 7.2-1.6 6-7.6 0-8.6-6-7.6-7.2-1.6-7.4 6-2 12.4-7.6 10.6-9.4 6Z'); }, cache: 1 },
    toque: { d: (c, k) => { forme(c, k, 'M-8.4-5-8.2-11Q-13-15-7.4-18.4-4-21.6 0-19.6 4-21.6 7.4-18.4 13-15 8.2-11L8.4-5Q0-7.4-8.4-5Z'); trait(c, fonce(k, 0.14), 0.7, -3, -11, -3.6, -17); trait(c, fonce(k, 0.14), 0.7, 3, -11, 3.6, -17); }, cache: 1 },
    visiere: { d: (c, k) => { forme(c, k, 'M-8.6-6.4Q0-9.4 8.6-6.4L8.6-4.4Q0-7.4-8.6-4.4Z'); c.globalAlpha *= 0.8; forme(c, clair(k, 0.18), 'M-8.4-4.6Q0-7.6 8.4-4.6 10.4-1.4 9.4-1 0-4.6-9.4-1-10.4-1.4-8.4-4.6Z'); c.globalAlpha /= 0.8; } },
    roi: { d: (c, k) => { forme(c, k, 'M-8.6-6.4-10-16.4-5.4-12 0-18 5.4-12 10-16.4 8.6-6.4Q0-4-8.6-6.4Z'); forme(c, fonce(k, 0.18), 'M-8.8-8.6Q0-6.2 8.8-8.6L8.6-5.8Q0-3.4-8.6-5.8Z'); [[-9.9, -16.6, '#d9455f'], [0, -18.2, '#5fb0e8'], [9.9, -16.6, '#d9455f']].forEach(([x, y, q]) => rond(c, q, x, y, 1.3)); rond(c, '#d9455f', 0, -7.4, 1.2); }, cache: 0 },
  };
  function cheveux(c, L, couche) {
    const f = COIFFURES[L.coiffure] || COIFFURES.court, k = L.cheveux;
    if (couche === 'dos') { if (f.dos) forme(c, fonce(k, 0.25), f.dos); return; }
    if (f.cotes) { c.globalAlpha *= f.cotes; forme(c, k, COIFFURES.ras.d); c.globalAlpha /= f.cotes; }
    if (f.boules) { f.boules.forEach(([x, y, r]) => rond(c, k, x, y, r)); forme(c, k, 'M-7.8-3.4Q-8-10.6 0-11.4 8-10.6 7.8-3.4 5.4-7.4 0-7.4-5.4-7.4-7.8-3.4Z'); }
    if (f.d) { if (f.a) c.globalAlpha *= f.a; forme(c, k, f.d); if (f.a) c.globalAlpha /= f.a; }
    if (f.reflets) { trait(c, clair(k, 0.3), 0.7, -3, -10.8, -4.6, -8); trait(c, clair(k, 0.3), 0.7, 2.6, -11, 4, -8.2); }
    if (f.raies) [-5, -2, 2, 5].forEach((x) => trait(c, clair(k, 0.28), 0.6, x * 0.7, -11.4, x, -7.6));
  }
  function tete(c, L, p, o) {
    const t = p.tour, peau = L.peau, H = HUMEURS[o.humeur] || HUMEURS.calme, ch = L.tete && CHAPEAUX[L.tete[0]], kc = L.tete && L.tete[1], ombre = fonce(peau, 0.24), trts = fonce(L.cheveux === '#ece8df' ? '#8d8a84' : L.cheveux, 0.2);
    if (ch && ch.dos) ch.dos(c, kc); if (!ch || !ch.cache || L.coiffure === 'long' || L.coiffure === 'ondule' || L.coiffure === 'carre' || L.coiffure === 'queue' || L.coiffure === 'tresses') cheveux(c, L, 'dos');
    if (!(ch && L.tete[0] === 'capuche')) { [-1, 1].forEach((s) => { const x = s * 7.9 - t * 1.3; rond(c, s < 0 ? ombre : peau, x, 0.8, 1.9, 2.5); if (L.boucles) rond(c, L.boucles, x + s * 0.5, 4, 0.9, 1.3); }); }
    const V0 = L.visage === 'large' ? LARGE : L.visage === 'fin' ? FIN : VISAGE; forme(c, peau, V0);
    // Joue à l'ombre, du côté opposé à la lumière.
    c.save(); c.clip(trace(V0)); c.globalAlpha *= 0.3; forme(c, ombre, `M${-9 + t * 2}-12 ${-4.4 + t * 2}-12Q${-6.4 + t * 2} 0 ${-2.4 + t * 2} 12L-9 12Z`); c.restore();
    c.save(); c.translate(t * 2.1, -p.haut * 0.9);
    const ferme = Math.max(o.clin || 0, H.p || 0);
    if (L.barbe) barbe(c, L, V0, t, p);
    // yeux
    if (!L.masque) [-1, 1].forEach((s) => {
      const x = s * 3.3 * (1 - 0.1 * Math.abs(t)), y = -0.6;
      if (ferme > 0.85) trait(c, '#1b1512', 0.8, x - 1.3, y + 0.3, x + 1.3, y + 0.3);
      else { if (L.yeux === 'grands') rond(c, '#fbf7ee', x, y, 1.75, 1.95 * (1 - ferme * 0.6)); rond(c, '#1b1512', x + (o.rx || 0) * 0.55, y + (o.ry || 0) * 0.45, 1.1, 1.6 * (1 - ferme)); if (L.cils) trait(c, '#1b1512', 0.7, x + s * 0.8, y - 1, x + s * 2.1, y - 1.8); }
      const h = -4.1 + (L.cils ? -0.3 : 0); c.lineCap = 'round'; trait(c, trts, L.cils ? 0.75 : L.sourcils || 1.15, x - s * 1.7, h + H.s[0], x + s * 1.9, h + H.s[1] + 0.2); c.lineCap = 'butt';
    });
    if (o.sueur) forme(c, '#a9dcf0', 'M5.4-6.6Q7-3.8 5.4-3.2 3.8-3.8 5.4-6.6Z');
    // nez
    c.lineCap = 'round'; c.lineJoin = 'round'; trait(c, ombre, 1.05, 0.2 + t * 0.7, -0.2, 0.9 + t * 1.1, 2.9, -0.7 + t * 0.7, 3.2);
    bouche(c, L, H.b, o.parle || 0, t); c.lineCap = 'butt';
    if (L.cicatrice) trait(c, clair(peau, 0.35), 0.6, 3.8, 0.8, 5.2, 5);
    if (L.taches) [[-3, 2.4], [-4.4, 3.2], [3, 2.4], [4.2, 3.4]].forEach(([x, y]) => rond(c, ombre, x, y, 0.35));
    if (L.rides) { trait(c, ombre, 0.5, -5.4, 1.6, -4, 2.4); trait(c, ombre, 0.5, 5.4, 1.6, 4, 2.4); trait(c, ombre, 0.5, -3, -7, 3, -7.2); }
    lunettes(c, L);
    c.restore();
    if (ch && ch.ombre) { c.save(); c.clip(trace(V0)); c.globalAlpha *= 0.34 * ch.ombre; forme(c, '#0a0a14', 'M-10-12 10-12 10-2.6Q0-.4-10-2.6Z'); c.restore(); }
    if (!ch || !ch.cache) { if (!(ch && L.tete[0] === 'capuche')) cheveux(c, L, 'devant'); } else if (L.coiffure !== 'chauve') { c.save(); c.beginPath(); c.rect(-14, -4.6, 28, 30); c.clip(); cheveux(c, L, 'devant'); c.restore(); }
    if (ch) ch.d(c, kc, L.tete[2], t);
    if (L.masque) { forme(c, '#16181f', 'M-8.2-5Q0-7.6 8.2-5L7.8 4Q4 8.6 0 9-4 8.6-7.8 4Z'); for (let i = 0; i < 6; i++) { c.fillStyle = L.masque; c.globalAlpha *= 0.5 + 0.5 * ((i * 7 + (o.t ? Math.floor(o.t / 220) : 0)) % 3) / 2; c.fillRect(-5.4 + i * 1.9, -1.6 + (i % 2) * 1.6, 1.3, 1.3); c.globalAlpha = o.alpha ?? 1; } }
  }
  function bouche(c, L, type, parle, t) {
    const y = 6.2, rouge = L.levres || fonce(L.peau, 0.42), l = L.levres ? 1.5 : 1.05;
    if (parle > 0.35) { rond(c, '#3a1518', 0.3, y + 0.2, 1.7, 0.7 + parle * 1.1); if (L.levres) { c.strokeStyle = rouge; c.lineWidth = 0.8; c.stroke(); } return; }
    c.strokeStyle = rouge; c.lineWidth = l; c.beginPath();
    if (type === 'sourire') { c.moveTo(-2.6, y - 0.5); c.quadraticCurveTo(0, y + 1.7, 2.7, y - 0.6); }
    else if (type === 'coin') { c.moveTo(-2, y + 0.3); c.quadraticCurveTo(0.8, y + 0.8, 2.9, y - 1); }
    else if (type === 'pince') { c.moveTo(-2, y + 0.4); c.quadraticCurveTo(-0.8, y - 0.6, 0.2, y + 0.3); c.quadraticCurveTo(1, y + 0.9, 2, y); }
    else if (type === 'moue') { c.moveTo(-2.3, y + 0.8); c.quadraticCurveTo(0, y - 1, 2.3, y + 0.8); }
    else if (type === 'o') { rond(c, '#3a1518', 0, y + 0.3, 1.2, 1.5); return; }
    else if (type === 'rire') { forme(c, '#3a1518', 'M-3 5Q0 5.8 3 5 2.6 9 0 9-2.6 9-3 5Z'); forme(c, '#fbf7ee', 'M-2.6 5.2Q0 5.9 2.6 5.2L2.4 6.3Q0 6.8-2.4 6.3Z'); return; }
    else { c.moveTo(-2.1, y); c.lineTo(2.1, y - 0.1); }
    c.stroke();
  }
  function barbe(c, L, V0, t) {
    const k = L.cheveux, b = L.barbe;
    if (b === 'rase' || b === 'courte' || b === 'longue') { c.save(); c.translate(-t * 2.1, 0); if (b === 'longue') forme(c, k, 'M-7.6 0Q-8 12-3 16.4 0 18.4 3 16.4 8 12 7.6 0L5.6 3Q3 4.6 0 4.4-3 4.6-5.6 3Z'); else { c.clip(trace(V0)); if (b === 'rase') c.globalAlpha *= 0.32; forme(c, k, 'M-9-.4-6.2 1.8Q-4 4.4 0 4 4 4.4 6.2 1.8L9-.4 9 12-9 12Z'); } c.restore(); if (b !== 'rase') rond(c, L.peau, 0, 6.3, 2.9, 1.5); }
    if (b === 'moustache' || b === 'fine' || b === 'bacchantes') { if (b === 'fine') trait(c, k, 0.9, -3, 4.9, 0, 4.4, 3, 4.9); else forme(c, k, b === 'bacchantes' ? 'M0 3.6Q3 3.2 5.4 5.4 7 6 7.4 4.6 7.6 7.6 4.6 7 2 6.4 0 5.2-2 6.4-4.6 7-7.6 7.6-7.4 4.6-7 6-5.4 5.4-3 3.2 0 3.6Z' : 'M0 3.6Q3 3 4.2 5.6 2 5.9 0 5-2 5.9-4.2 5.6-3 3 0 3.6Z'); }
    if (b === 'bouc') { forme(c, k, 'M-2.6 7.6Q0 7 2.6 7.6 2.6 11.4 0 12-2.6 11.4-2.6 7.6Z'); trait(c, k, 0.9, -2.8, 4.8, 0, 4.4, 2.8, 4.8); }
  }
  function lunettes(c, L) {
    const g = L.lunettes; if (!g) return;
    if (g === 'soleil') { forme(c, '#14161c', 'M-6.6-2.2-.7-2.2-1.2 1.2Q-3.6 2.6-5.8 1.2ZM.7-2.2 6.6-2.2 5.8 1.2Q3.6 2.6 1.2 1.2Z'); trait(c, '#14161c', 1, -8, -1.8, 8, -1.8); trait(c, '#8fa3ad', 0.7, -5.4, -0.2, -4, -1.4); trait(c, '#8fa3ad', 0.7, 2, -0.2, 3.4, -1.4); return; }
    if (g === 'cyber') { forme(c, L.cyber || '#5ce0d2', 'M-7.6-2.8 7.6-2.8 6.8 1.4-6.8 1.4Z'); trait(c, '#ffffff', 0.7, -5.6, -1.6, 2, -1.6); return; }
    const k = g === 'dorees' ? '#d9b45a' : '#2a2a30'; c.strokeStyle = k; c.lineWidth = 0.85;
    [-3.3, 3.3].forEach((x) => { c.beginPath(); if (g === 'carrees') c.rect(x - 2.5, -2.7, 5, 4.2); else c.ellipse(x, -0.5, 2.6, 2.6, 0, 0, TAU); c.globalAlpha *= 0.16; c.fillStyle = '#dff3ff'; c.fill(); c.globalAlpha /= 0.16; c.stroke(); });
    trait(c, k, 0.85, -0.8, -0.8, 0.8, -0.8);
  }

  // ---- Le corps entier ---------------------------------------------------
  const DEFAUT = { peau: '#c98d62', cheveux: '#17110f', coiffure: 'court', barbe: '', carrure: 1, taille: 1, haut: ['sweat', '#3f5f6b', '#e6dcc4'], bas: ['jogging', '#2b3942'], pieds: ['baskets', '#c94f3d'], tete: null, lunettes: '' };
  const completer = (l) => ({ ...DEFAUT, ...l });
  /* Dessine quelqu'un debout en (0, 0). o : humeur, clin (0 à 1), parle (0 à 1), rx et ry (regard), tientD, tientG, marche (sens du pas).
     Rend les points utiles : mains et bouche, dans le même repère. */
  function dessiner(c, look, p, o = {}) {
    const L = look.fini ? look : completer(look), H = HAUTS[L.haut[0]] || HAUTS.sweat, k = 0.9 + 0.1 * L.carrure;
    c.save(); c.scale(L.taille, L.taille); c.lineJoin = 'round';
    const ass = p.assis || 0, jg = ass ? [p.jg[0] * (1 - ass) - 74 * ass, p.jg[1] * (1 - ass) + 76 * ass] : p.jg, jd = ass ? [p.jd[0] * (1 - ass) + 62 * ass, p.jd[1] * (1 - ass) - 66 * ass] : p.jd;
    const bas = ([a, b]) => Math.cos(rad(a)) * CUISSE + Math.cos(rad(a + b)) * TIBIA + SEMELLE;
    const hy = -Math.max(bas(jg), bas(jd)) - Math.max(0, p.saut), hx = p.hx;
    const e = H.f[0] * k, r = (o.resp || 0);
    // jambes, puis buste par-dessus
    const long = H.long, lg = 4.4 * k;
    jambe(c, L, hx - lg, hy, jg, -1, true, o.marche); jambe(c, L, hx + lg, hy, jd, 1, false, o.marche);
    c.fillStyle = L.bas[1]; if (!long) { c.beginPath(); c.ellipse(hx, hy - 1, 9.6 * k, 5, 0, 0, TAU); c.fill(); }
    c.save(); c.translate(hx, hy); c.rotate(rad(p.torse));
    const ys = -26.6 - r * 0.5 - p.ep * 0.5, xs = e - 2.6;
    const mains = {};
    const derriere = p.bg[1] === 26 && p.bd[1] === -26 && p.ep < 0;
    if (derriere) { bras(c, L, H, -xs, ys, p.bg, -1, null, o); bras(c, L, H, xs, ys, p.bd, 1, null, o); }
    // cou
    c.fillStyle = fonce(L.peau, 0.26); c.beginPath(); c.moveTo(-3.7, -36); c.lineTo(3.7, -36); c.lineTo(4.6, -29); c.lineTo(-4.6, -29); c.fill();
    c.save(); c.scale(k, 1 + r * 0.008);
    const s = silhouette(...H.f); forme(c, L.haut[1], s); c.save(); c.clip(trace(s)); H.d(c, L.haut[1], L.haut[2], L);
    c.globalAlpha *= 0.17; c.fillStyle = '#0a0a14'; c.beginPath(); c.moveTo(-20, -36); c.lineTo(-6, -36); c.quadraticCurveTo(-8, -12, -5.4, 40); c.lineTo(-20, 40); c.fill(); c.restore();
    if (L.chaine) { c.strokeStyle = L.chaine; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-4.6, -31); c.quadraticCurveTo(0, -17, 4.6, -31); c.stroke(); rond(c, L.chaine, 0, -23, 1.9); }
    c.restore();
    // tête
    c.save(); c.translate(p.torse * 0.04, -40.6 - r * 0.6 - p.ep * 0.12); c.rotate(rad(p.tete - p.torse * 0.55)); tete(c, L, p, o);
    if (o.bouche) { c.save(); c.translate(3.6 + p.tour * 2, 6.4); objet(c, o.bouche, 0, L, o); c.restore(); }
    c.restore();
    if (!derriere) { mains.g = bras(c, L, H, -xs, ys, p.bg, -1, o.tientG, o); mains.d = bras(c, L, H, xs, ys, p.bd, 1, o.tientD, o); }
    c.restore(); c.restore();
    const tourne = ([x, y]) => { const a = rad(p.torse); return [(hx + x * Math.cos(a) - y * Math.sin(a)) * L.taille, (hy + x * Math.sin(a) + y * Math.cos(a)) * L.taille]; };
    return { d: mains.d && tourne(mains.d), g: mains.g && tourne(mains.g), bouche: tourne([3 + p.tour * 3, -34]), tete: tourne([0, -41]) };
  }

  // Le chien : debout, au trot ou assis.
  function chien(c, x, y, sens, { f = 0, marche = 0, assis = 0, joie = 0, collier = 0, t = 0, e = 1, saut = 0, fixe = false } = {}) {
    const k = '#b9814c', k2 = '#ecd7b0', k3 = '#7c4e2c', n = '#241812', q = fixe ? 0 : Math.sin(t / (joie ? 48 : 190)) * (joie ? 26 : 10);
    const g = c.globalAlpha; c.globalAlpha = g * 0.26; rond(c, '#05070f', x, y + 0.4, 15 * e, 2 * e); c.globalAlpha = g; c.save(); c.translate(x, y - saut); c.scale(sens * e, e); c.lineCap = 'round'; c.lineJoin = 'round';
    const patte = (px, py, ph, coul) => { const s = marche ? Math.sin((f + ph) * TAU) : 0, l = marche ? Math.max(0, Math.cos((f + ph) * TAU)) * 2.4 : 0; trait(c, coul, 3.2, px, py, px + s * 3.4, -5 - l, px + s * 5.6, -1.2 - l); rond(c, k2, px + s * 5.6 + 0.8, -1.2 - l, 2.3, 1.4); };
    if (assis) {
      c.save(); c.translate(-9, -5); c.rotate(-0.5 + q * 0.012); trait(c, k3, 2.8, 0, 0, -6, -3, -9, -8 - q * 0.08); c.restore();
      rond(c, k, -4.4, -8.4, 8.4, 8.2); forme(c, k, 'M-10-12Q-6-26 4-27.6 10-26 9.4-15L8.4-4 0-3Z'); forme(c, k2, 'M4-24.6Q9.6-22 8.6-12L6-9Q3-16 4-24.6Z'); trait(c, k, 3.4, 5.6, -14, 6.6, -1.4); rond(c, k2, 7.6, -1.3, 2.6, 1.5); rond(c, k3, -5, -2.4, 6, 2.4); rond(c, k2, 0.4, -1.4, 2.4, 1.4); c.translate(7, -32);
    } else {
      patte(-8.6, -14, 0.5, k3); patte(8.6, -14, 0, k3); c.save(); c.translate(-13, -20); c.rotate((-34 + q) * Math.PI / 180); trait(c, k, 2.8, 0, 0, -8, -1.6, -11, -6); c.restore();
      forme(c, k, 'M-14-20Q-15-25-8-25L7-26Q14-27 14.6-20 14-12 8-12.4 0-14-7-12Q-14-12-14-20Z'); forme(c, k2, 'M9-25Q15-24 14.4-18.6 13-12.6 8.6-12.4 11-18 9-25Z'); patte(-10.6, -14, 0, k); patte(10.6, -14, 0.5, k); c.translate(17, -31);
    }
    if (collier) { trait(c, '#d23a34', 2, -5.4, 4.6, -0.6, 7.4); rond(c, '#e8bd4f', -2, 8.6, 1.5); }
    rond(c, k, 0, 0, 7.4, 6.8); forme(c, k, 'M3-3.6Q11-3.4 12.4 0 12 4 4 5Z'); forme(c, k2, 'M4.6.6Q10-.4 12.2 1.4 11 4.6 4 5 2.6 3 4.6.6Z'); rond(c, n, 12, -0.8, 1.7, 1.3); rond(c, n, 3.4, -1.4, 1.05, 1.35); rond(c, '#fff', 3.7, -1.9, 0.35);
    forme(c, k3, 'M-4.4-6Q-9.4-6.6-9.6 1-9 5.4-6.4 4.6-3.6 2-1.6-4.6Z'); if (joie) { forme(c, '#e8708a', 'M7 4.4Q10.4 4 9.8 7.6 8.4 9.4 7.2 7.4Z'); } else { c.strokeStyle = n; c.lineWidth = 0.75; c.beginPath(); c.moveTo(4.6, 2.2); c.quadraticCurveTo(7, 5.4, 10.4, 3); c.stroke(); } c.restore();
  }

  // Portrait en buste, cadré sur le visage. Rend un canevas prêt à poser dans la page.
  function portrait(look, taille, humeur, options = {}) {
    const d = Math.min(3, racine.devicePixelRatio || 1), cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = cv.height = Math.round(taille * d); cv.style.width = cv.style.height = taille + 'px'; cv.className = 'portrait'; cv.setAttribute('aria-hidden', 'true');
    const u = taille * d / (options.cadre || 40), p = pose('repos'); p.tour = options.tour ?? 0.3; c.scale(u, u);
    const L = { ...completer(look), taille: 1 }; c.translate((options.cadre || 40) / 2, 108.5 + (options.bas || 0)); dessiner(c, L, p, { humeur: humeur || L.humeur || 'calme', bouche: L.bouche });
    return cv;
  }

  const X = { POSES, HUMEURS, COIFFURES, CHAPEAUX, HAUTS, REPOS, pose, copie, vers, marcher, dessiner, chien, portrait, completer, mele, fonce, clair, rond, forme, trait, trace, capsule };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Personnages = X;
})(typeof window !== 'undefined' ? window : globalThis);
