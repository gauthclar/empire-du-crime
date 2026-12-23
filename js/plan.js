/* Le plan de la ville : l'eau, les rues, un monument par zone, tes commerces et tes grands projets.
   Rien ne s'y touche : carte.js pose par-dessus les zones, les noms et les visages. Unité : celle de territoire.js (600 x 400). */
(function (racine) {
  'use strict';
  const { mele, fonce, clair, rond, forme, trait } = racine.Personnages, D = racine.Decor, { boite, coins, voile, hasard } = D, G = racine.Territoire, TAU = Math.PI * 2;
  const MATIERES = {
    marseille: { mur: '#f4e8d2', cote: '#cbb591', toit: '#c2603f', vert: '#5f8a52', vitre: '#43586b', terre: '#7f8b5c', mer: '#1c7285' },
    chicago: { mur: '#d8c9ae', cote: '#a59376', toit: '#7f3f30', vert: '#7b8f5e', vitre: '#3b444c', terre: '#a3a981', mer: '#6f9796' },
    miami: { mur: '#fff0f3', cote: '#e3b4c9', toit: '#ff8fa3', vert: '#36a184', vitre: '#3f6d93', terre: '#3f8f74', mer: '#3a6fc4' },
    tokyo: { mur: '#fbf4ec', cote: '#d0c0b8', toit: '#475167', vert: '#8fae6c', vitre: '#4c586b', terre: '#b9bd8e', mer: '#7fb0b8' },
    neoparis: { mur: '#d6e8f7', cote: '#93b3d1', toit: '#5b4f9f', vert: '#3fb39d', vitre: '#2a4470', terre: '#2f6d86', mer: '#175a86' },
  };
  // Ce qui borde la ville quand ce n'est pas l'eau, et la rivière qui la coupe : les zones d'une de ses rives.
  const TERRES = { marseille: ['haut'], chicago: ['haut', 'gauche', 'bas'], miami: ['haut', 'gauche'], tokyo: ['haut', 'gauche', 'droite'], neoparis: [] };
  const RIVES = { chicago: [2, 3, 6, 7, 10, 11], miami: [8, 9, 10, 11], tokyo: [0, 4, 8], neoparis: [8, 9, 10, 11] };
  const TRAME = { marseille: [0.34, 21, 15], chicago: [0, 25, 19], miami: [0.06, 24, 16], tokyo: [0.16, 17, 13], neoparis: [0.5, 22, 17] }; // de combien les rues tournent, et la taille des îlots
  // Où se dresse chaque grand projet.
  const CHANTIERS = { stade: 3, port: 9, hopital: 6, tour: 2 };

  /* Couché sur un écran large ; debout sur un téléphone : la ville pivote pour que chaque zone reste large sous le doigt.
     pt : d'un point de territoire.js à un point du plan. */
  function cadre(ville, debout) {
    const pt = debout ? ([x, y]) => [y, x * 0.8] : (p) => p, [l, h, mx, my] = debout ? [400, 480, 20, 24] : [600, 400, 36, 30];
    return { debout, pt, x: -mx, y: -my, l: l + 2 * mx, h: h + 2 * my, contour: G.CONTOURS[ville].map(pt), zones: G.carte(ville).map((z) => ({ nom: z.nom, poly: z.poly.map(pt), centre: pt(z.centre) })) };
  }
  const chemin = (c, poly) => { c.beginPath(); poly.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  const dedans = (poly, x, y) => { let d = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [e, f] = poly[j]; if ((b > y) !== (f > y) && x < (e - a) * (y - b) / (f - b) + a) d = !d; } return d; };
  // Où la verticale x entre dans la zone et en sort.
  function hauteurs(poly, x) { const l = poly.flatMap(([a, b], i) => { const [e, f] = poly[(i + 1) % poly.length]; return (a > x) !== (e > x) ? [b + (f - b) * (x - a) / (e - a)] : []; }); return l.length ? [Math.min(...l), Math.max(...l)] : [0, 0]; }
  const largeur = (poly, y) => { const [a, b] = hauteurs(poly.map(([u, v]) => [v, u]), y); return b - a; };
  // Le tour d'un groupe de zones. Chaque côté d'une zone ne touche qu'une voisine : on garde ceux qui ne donnent pas sur le groupe. dehors : seulement ceux qui donnent sur une autre zone.
  function contour(zones, groupe, dehors) {
    const pres = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 0.5, l = [], voisine = (a, b, i) => zones.findIndex((w, j) => j !== i && w.poly.some((p, n) => { const q = w.poly[(n + 1) % w.poly.length]; return (pres(a, p) && pres(b, q)) || (pres(a, q) && pres(b, p)); }));
    zones.forEach((z, i) => { if (groupe(i)) z.poly.forEach((a, k) => { const b = z.poly[(k + 1) % z.poly.length], v = voisine(a, b, i); if (v < 0 ? !dehors && !pres(a, b) : !groupe(v)) l.push([a, b]); }); });
    return l;
  }
  const teinte = (o, L) => (o === 'moi' ? L.accent : o ? L[o] : mele(L.carte, L.doux, 0.42)); // les mêmes couleurs que la légende, lues dans style.css

  // ---- Autour de la ville ------------------------------------------------
  const COTES = { haut: [[-99, -99], [699, -99], [699, 16], [600, 44], [0, 44], [-99, 8]], bas: [[-99, 499], [699, 499], [699, 384], [600, 356], [0, 356], [-99, 392]], gauche: [[-99, -99], [-99, 499], [8, 499], [44, 400], [44, 0], [8, -99]], droite: [[699, -99], [699, 499], [592, 499], [556, 400], [556, 0], [592, -99]] };
  function voilier(c, x, y, k, t = 1) { c.save(); c.translate(x, y); c.scale(t, t); voile(c, 0.25, () => rond(c, '#04121a', 0, 1.6, 9, 1.8)); forme(c, k, 'M-7-1 7-1 4.6 2-4.6 2Z'); forme(c, '#fdf7e8', 'M.6-3 .6-17 8-3Z'); forme(c, '#e9dcc0', 'M-.6-3-.6-14-5.600-3Z'); c.restore(); }
  function arbre(c, x, y, k, t = 1, palme = 0) {
    if (palme) { c.save(); c.translate(x, y); c.scale(t * 0.2, t * 0.2); c.lineWidth = 3; D.palmier(c, k, 0, 62, palme > 1 ? -6 : 7); c.restore(); return; }
    voile(c, 0.22, () => rond(c, '#06140f', x + 1, y + 0.4, 4.4 * t, 1.4 * t)); boite(c, fonce(k, 0.45), x - 0.6 * t, y - 4 * t, 1.2 * t, 4.4 * t); rond(c, k, x, y - 6.4 * t, 4 * t, 4.6 * t); voile(c, 0.5, () => rond(c, clair(k, 0.28), x - 1.1 * t, y - 7.6 * t, 2 * t, 2.2 * t));
  }
  function alentours(c, K, ville, m, L) {
    const { x, y, l, h, pt } = K, r = hasard(ville.length * 53 + 7), eau = c.createLinearGradient(x, y, x + l * 0.3, y + h); eau.addColorStop(0, mele(m.mer, L.ombre, 0.24)); eau.addColorStop(1, m.mer); c.fillStyle = eau; c.fillRect(x, y, l, h);
    const terres = TERRES[ville].map((s) => COTES[s].map(pt)); terres.forEach((p) => { c.fillStyle = m.terre; chemin(c, p); c.fill(); c.strokeStyle = mele(m.terre, '#fff3d0', 0.45); c.lineWidth = 2.4; c.stroke(); }); terres.forEach((p) => { c.fillStyle = m.terre; chemin(c, p); c.fill(); });
    const sec = (a, b) => terres.some((p) => dedans(p, a, b)), loin = (a, b) => !dedans(K.contour, a, b) && [[14, 0], [-14, 0], [0, 14], [0, -14]].every(([i, j]) => !dedans(K.contour, a + i, b + j));
    for (let i = 0; i < 190; i++) { const a = x + r() * l, b = y + r() * h; if (sec(a, b) || !loin(a, b)) continue; voile(c, 0.16 + r() * 0.16, () => { c.strokeStyle = '#f4fbf6'; c.lineWidth = 0.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(a - 4, b); c.quadraticCurveTo(a - 2, b - 2, a, b); c.quadraticCurveTo(a + 2, b + 2, a + 4, b); c.stroke(); }); }
    const verdure = []; for (let i = 0; i < 260; i++) { const a = x + r() * l, b = y + r() * h; if (sec(a, b) && loin(a, b - 4)) verdure.push([a, b, r()]); }
    if (ville === 'marseille') [[70, -8, 1], [190, -12, 1.3], [330, -6, 0.9], [470, -10, 1.2], [585, 0, 1]].forEach(([a, b, t]) => { const [u, v] = pt([a, b]); c.save(); c.translate(u, v); c.scale(t, t); forme(c, '#d9cfb4', 'M-46 12Q-30-8-16-6-4-20 10-8 26-12 44 12Z'); forme(c, '#f3ead2', 'M-46 12Q-30-8-16-6-20 4-26 12ZM-6 12Q-4-10 0-14 4-14 10-8 2 0 4 12Z'); c.restore(); });
    if (ville === 'tokyo') { const [u, v] = pt([52, -2]); c.save(); c.translate(u, v); forme(c, '#7f8fa8', 'M-52 10Q-24-8-10-26L10-26Q24-8 52 10Z'); forme(c, '#fbf7f0', 'M-10-26 10-26Q15-18 20-13L12-16 7-10 0-16-6-10-12-16-20-13Q-15-18-10-26Z'); c.restore(); }
    if (ville === 'chicago') { for (let v = -30; v < 430; v += 7) trait(c, mele(m.terre, '#4a3524', 0.55), 1.6, ...pt([-25, v]), ...pt([-13, v])); [-22, -16].forEach((d) => trait(c, '#6b6f6a', 1.2, ...pt([d, -40]), ...pt([d, 440]))); }
    const feuillage = { marseille: '#54744a', chicago: '#6f7f52', miami: '#1b6b52', tokyo: '#7f9a62' }[ville]; verdure.sort((p, q) => p[1] - q[1]).forEach(([a, b, t]) => { if (t < 0.62) arbre(c, a, b, ville === 'tokyo' && t < 0.2 ? '#f0b7c2' : mele(feuillage, m.terre, t * 0.5), 0.8 + t * 0.5, ville === 'miami' ? 1 + (t > 0.3) : 0); });
    // Le château, au large.
    if (ville === 'marseille') { const [u, v] = pt([2, 398]); c.save(); c.translate(u, v); forme(c, '#e9dfc6', 'M-22 8Q-20-1-8-2L14-3Q24 0 25 8Z'); boite(c, m.mur, -9, -12, 20, 11); boite(c, m.cote, 5, -12, 6, 11); boite(c, m.mur, -11, -17, 6, 16); boite(c, m.cote, 9, -15, 5, 14); [-10.4, -8, 9.6, 12].forEach((d, i) => boite(c, i < 2 ? m.mur : m.cote, d, i < 2 ? -18.6 : -16.6, 1.5, 2)); c.restore(); }
  }

  // Ceux qui se promènent sans rien demander. Dessinés après la ville : ils passent devant les quais.
  const BATEAUX = { marseille: [[-20, 130], [-16, 250], [622, 210], [616, 330], [330, 421], [470, 423]], chicago: [[624, 90], [626, 210], [622, 330]], miami: [[624, 70], [624, 250], [430, 421], [180, 421]], tokyo: [[180, 421], [330, 423], [480, 420]], neoparis: [[-20, 170], [622, 210], [300, 421], [330, -13]] };
  function bateaux(c, K, ville) { BATEAUX[ville].forEach(([a, b], i) => { const [u, v] = K.pt([a, b]), t = K.debout ? 0.8 : 1; if (u - 8 * t > K.x && u + 8 * t < K.x + K.l && v + 3 < K.y + K.h) voilier(c, u, v, ['#b4473a', '#2f4468', '#e8b13f'][i % 3], t); }); }

  // ---- Les rues ----------------------------------------------------------
  // Des îlots alignés, un parc de temps en temps. Chaque toit garde la couleur de qui tient la zone.
  function ilots(c, z, i, ville, k, m, L) {
    const r = hasard(1 + i * 977 + ville.length * 131), [tourne, l0, h0] = TRAME[ville], a = (r() - 0.5) * 2 * tourne, ca = Math.cos(a), sa = Math.sin(a), [cx, cy] = z.centre, R = 112, q = (x, y) => [cx + x * ca - y * sa, cy + x * sa + y * ca], sol = mele(fonce(k, 0.34), L.ombre, 0.2), mur = mele(fonce(k, 0.42), L.ombre, 0.12);
    c.save(); chemin(c, z.poly); c.clip(); c.fillStyle = sol; c.fillRect(cx - R * 1.4, cy - R * 1.4, R * 2.8, R * 2.8);
    for (let y = -R; y < R; y += h0 + 3) for (let x = -R - r() * 9; x < R;) {
      const l = l0 * (0.7 + r() * 0.7), t = r(), d = r(); x += l + 3; const [px, py] = q(x - l / 2, y); if (Math.abs(px - cx) > 96 || Math.abs(py - cy) > 92) continue;
      const bloc = (x0, y0, w, h, e, coul) => { const p = [q(x0, y0), q(x0 + w, y0), q(x0 + w, y0 + h), q(x0, y0 + h)]; if (e) { c.fillStyle = mur; chemin(c, [p[0], p[1], [p[1][0], p[1][1] + e], [p[2][0], p[2][1] + e], [p[3][0], p[3][1] + e], [p[0][0], p[0][1] + e]]); c.fill(); chemin(c, p.map(([u, v]) => [u, v + e])); c.fill(); } c.fillStyle = coul; chemin(c, p); c.fill(); };
      const x0 = x - l - 3;
      if (t < 0.09) { bloc(x0, y, l, h0, 0, mele(m.vert, k, 0.34)); for (let n = 0; n < 4; n++) { const [u, v] = q(x0 + 3 + r() * (l - 6), y + 3 + r() * (h0 - 6)); rond(c, mele(m.vert, k, 0.12), u, v, 2.2); rond(c, clair(mele(m.vert, k, 0.12), 0.16), u - 0.6, v - 0.7, 1.1); } }
      else if (t < 0.14) bloc(x0, y, l, h0, 0, mele(sol, k, 0.34));
      else { const ton = (n) => (n < 0.33 ? k : n < 0.66 ? clair(k, 0.09) : fonce(k, 0.09)); if (d > 0.55) { bloc(x0, y, l * 0.55 - 0.8, h0, 2.4 + d * 1.6, ton(t * 3 % 1)); bloc(x0 + l * 0.55 + 0.8, y, l * 0.45 - 0.8, h0, 2 + r() * 1.4, ton(d * 7 % 1)); } else { bloc(x0, y, l, h0, 2.2 + d * 2, ton(d * 5 % 1)); if (d < 0.22) bloc(x0 + l * 0.3, y + h0 * 0.32, l * 0.4, h0 * 0.36, 0, mur); } }
    }
    c.restore();
  }

  // ---- Les monuments : un par zone, dans l'ordre de territoire.js. Sol en 0, 46 de large au plus, 40 de haut.
  const nuit = '#ffcf70';
  const MONUMENTS = [
    (c, m, r) => [[-22, 12, 28], [-7, 13, 39], [9, 12, 33]].forEach(([x, l, h]) => { boite(c, m.mur, x, -h, l, h); boite(c, m.cote, x + l * 0.74, -h, l * 0.26, h); boite(c, m.toit, x - 0.5, -h - 1.4, l + 1, 1.8); for (let y = -h + 4; y < -5; y += 5) [1.6, 5.2].forEach((d) => boite(c, r() > 0.45 ? nuit : m.vitre, x + d, y, 2.1, 2.7)); }),
    (c, m) => { arbre(c, -25, 0, m.vert, 1.25); arbre(c, 25, 0, m.vert, 1.25); boite(c, m.mur, -18, -19, 36, 19); boite(c, m.vitre, -15, -17.6, 30, 15); forme(c, m.toit, 'M-21.500-19 0-32 21.500-19Z'); forme(c, m.mur, 'M-14.500-20.400 0-29 14.500-20.400Z'); rond(c, m.vitre, 0, -23.400, 2.1); [-17, -9.6, -2, 5.6, 13].forEach((x) => boite(c, m.mur, x, -18.6, 4, 16)); boite(c, m.cote, -20, -3, 40, 3); boite(c, m.mur, -22, -1.400, 44, 1.800); },
    (c, m) => { boite(c, m.mur, -23, -17, 46, 17); boite(c, m.cote, -23, -4, 46, 1.200); c.fillStyle = m.toit; c.beginPath(); c.arc(4, -17, 15, Math.PI, TAU); c.fill(); c.fillStyle = m.vitre; c.beginPath(); c.arc(4, -17, 12, Math.PI, TAU); c.fill(); [-8, 4, 16].forEach((x) => trait(c, m.mur, 1.1, 4, -17, 4 + (x - 4) * 0.8, -17 - Math.sqrt(Math.max(0, 144 - ((x - 4) * 0.8) ** 2)))); boite(c, m.mur, -21, -34, 9, 34); forme(c, m.toit, 'M-22.500-34-16.500-41-10.500-34Z'); rond(c, '#fffdf4', -16.5, -28, 3); trait(c, '#2a2f38', 0.8, -16.5, -30, -16.5, -28, -14.900, -27.200); [-6, 1, 8, 15].forEach((x) => boite(c, nuit, x, -13, 4, 9)); [[-23, 1.400], [-25, 3]].forEach(([x, y]) => boite(c, m.cote, x, y - 1.400, -2 * x, 1.200)); },
    (c, m) => { boite(c, m.mur, -20, -24, 40, 24); boite(c, m.cote, 14, -24, 6, 24); forme(c, m.toit, 'M-21-24-17-32 17-32 21-24Z'); [-14, -4.500, 5].forEach((x) => { boite(c, m.mur, x, -30, 5, 5.400); boite(c, nuit, x + 1.2, -28.800, 2.6, 3.800); }); for (let y = -21; y < -9; y += 6.500) [-16, -8.500, -1, 6.500].forEach((x, i) => boite(c, (i + y) % 3 ? m.vitre : nuit, x, y, 3.400, 4.200)); forme(c, m.toit, 'M-8-8 6-8 8-4.600-10-4.600Z'); boite(c, m.vitre, -3.500, -4.600, 5, 4.600); trait(c, m.cote, 0.9, 0, -32, 0, -41); forme(c, m.toit, 'M0-41 7.500-39 0-36.600Z'); },
    (c, m) => { boite(c, '#2c2440', -19, -21, 38, 21); boite(c, '#40345c', 12, -21, 7, 21); [-15, -5, 5].forEach((x, i) => boite(c, ['#ff6fae', '#ffd35c', '#6fe3d6'][i], x, -11, 6, 11)); trait(c, '#ff6fae', 1.300, -19, -21, 19, -21); trait(c, '#ff9ec4', 1.700, -8, -40, 8, -40, 0, -30.500, -8, -40); trait(c, '#ff9ec4', 1.700, 0, -30.500, 0, -23, -4.500, -23, 4.500, -23); rond(c, '#ffd35c', 5, -40.500, 1.800); D.halo(c, '#ff6fae', 0, -32, 18, 0.4); },
    (c, m) => { boite(c, m.mur, -10, -34, 20, 34); boite(c, m.cote, 5, -34, 5, 34); forme(c, m.toit, 'M-12-34 0-41 12-34Z'); [-29, -21].forEach((y) => [-7, -0.500].forEach((x) => boite(c, y < -25 ? nuit : m.vitre, x, y, 3.600, 5))); [[-24, '#d8432b'], [-8, '#e8b13f'], [8, '#3a8fb0']].forEach(([x, k]) => { boite(c, fonce(m.cote, 0.25), x + 1.500, -8, 13, 8); for (let i = 0; i < 4; i++) forme(c, i % 2 ? '#fff6e2' : k, `M${x + i * 4}-13 ${x + i * 4 + 4}-13 ${x + i * 4 + 4}-7.500 ${x + i * 4}-7.500Z`); [3, 6.500, 10, 13].forEach((d, i) => rond(c, ['#6fae5a', '#e07a4a', '#f4d35c', '#c9405a'][i], x + d, -3.200, 1.500)); }); },
    (c, m) => { trait(c, m.cote, 1.800, -10, 0, 0, -21, 10, 0); c.strokeStyle = m.mur; c.lineWidth = 1.500; c.beginPath(); c.arc(0, -22, 17, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, -22, 12.500, 0, TAU); c.lineWidth = 0.7; c.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2, x = Math.cos(a) * 17, y = -22 + Math.sin(a) * 17; trait(c, m.mur, 0.7, 0, -22, x, y); coins(c, ['#ff6f5e', '#ffd35c', '#6fd0c4', '#f7f3ea'][i % 4], x - 2.600, y - 1, 5.200, 4.200, 1.200); } rond(c, nuit, 0, -22, 2.400); boite(c, m.toit, -15, -2.400, 30, 2.400); },
    (c, m, r, palme) => { forme(c, mele(m.vert, m.mur, 0.18), 'M-25 0Q-14-11 0-10 16-11 25 0Z'); boite(c, m.mur, -14, -21, 17, 13); boite(c, m.cote, -1, -21, 4, 13); forme(c, m.toit, 'M-16-21-6-27.500 5-21Z'); [-11.500, -5].forEach((x) => boite(c, nuit, x, -17.500, 3.600, 4)); boite(c, m.mur, 3, -15, 11, 8); forme(c, m.toit, 'M2-15 8.500-19.500 15-15Z'); rond(c, '#5fc4d8', 8, -3.400, 7, 2.200); arbre(c, -20, -3, m.vert, 1.3, palme); arbre(c, 20, -4, m.vert, 1.45, palme && 2); },
    (c, m) => { boite(c, m.toit, -22, -13, 36, 13); [-22, -13, -4, 5].forEach((x) => { forme(c, m.cote, `M${x}-13 ${x + 9}-21 ${x + 9}-13Z`); forme(c, m.vitre, `M${x + 6.400}-13 ${x + 6.400}-18.600 ${x + 9}-21 ${x + 9}-13Z`); }); [-19, -11, -3, 5].forEach((x, i) => boite(c, i === 1 ? nuit : m.vitre, x, -8.500, 5, 4)); boite(c, m.mur, 15, -34, 6, 34); boite(c, m.toit, 15, -33, 6, 2.400); boite(c, m.toit, 15, -27, 6, 2.400); voile(c, 0.45, () => { rond(c, '#f3efe6', 20, -38, 3.600); rond(c, '#f3efe6', 24.500, -42, 2.800); }); },
    (c, m) => { trait(c, '#e0a13c', 2.200, 3, 0, 3, -33); trait(c, '#e0a13c', 1.800, -20, -31, 18, -34.500); trait(c, '#e0a13c', 0.8, 3, -40, -18, -31); trait(c, '#e0a13c', 0.8, 3, -40, 16, -34); trait(c, '#e0a13c', 1.400, 3, -33, 3, -40); trait(c, '#2a2f38', 0.6, -14, -31.500, -14, -21); boite(c, '#d9573f', -19, -21, 10.500, 5.400); [[-22, '#3f7fa8'], [-10.500, '#d9573f'], [9, '#e8b13f']].forEach(([x, k]) => { boite(c, k, x, -6, 11, 6); [3, 6, 9].forEach((d) => boite(c, fonce(k, 0.2), x + d - 0.300, -5.200, 0.700, 4.400)); }); boite(c, '#4f9a6a', -16, -12, 11, 6); boite(c, fonce('#4f9a6a', 0.2), -11, -11.200, 0.7, 4.400); },
    (c, m) => { [[-24, 11, 10], [-12, 10, 13], [12, 12, 11]].forEach(([x, l, h], i) => { boite(c, i % 2 ? m.cote : m.mur, x, -h, l, h); forme(c, m.toit, `M${x - 1.200}-${h} ${x + l / 2}-${h + 6} ${x + l + 1.200}-${h}Z`); boite(c, i ? nuit : m.vitre, x + l / 2 - 1.600, -h + 3, 3.200, 3.800); }); boite(c, m.mur, 0, -27, 9, 27); boite(c, m.cote, 6.400, -27, 2.600, 27); forme(c, m.toit, 'M-1.400-27 4.500-39 10.400-27Z'); trait(c, m.mur, 0.9, 4.500, -39, 4.500, -43); trait(c, m.mur, 0.8, 3, -41.600, 6, -41.600); rond(c, m.vitre, 4, -21, 1.900); boite(c, m.vitre, 2.500, -6, 3.600, 6); },
    (c, m, r, palme) => { boite(c, m.mur, -20, -17, 28, 17); boite(c, m.cote, 3, -17, 5, 17); forme(c, m.toit, 'M-22-17-17-23 5-23 10-17Z'); [-17, -11, -5].forEach((x) => { boite(c, nuit, x, -13.500, 3, 5); boite(c, m.cote, x - 0.4, -7, 3.800, 7); }); boite(c, m.mur, 13, -31, 6.400, 31); boite(c, m.toit, 13, -24, 6.400, 4.600); boite(c, m.toit, 13, -13, 6.400, 4.600); boite(c, m.vitre, 12.400, -35.500, 7.600, 4.500); rond(c, nuit, 16.200, -33.300, 1.900); forme(c, m.toit, 'M12-35.500 16.200-40 20.400-35.500Z'); arbre(c, 24, 0, m.vert, 1.1, palme); },
  ];
  // Dans chaque ville, une zone porte ce qu'on reconnaît de loin.
  const SIGNES = {
    marseille: [11, (c, m) => { forme(c, '#cfc3a4', 'M-27 0Q-16-13-3-14 12-15 27 0Z'); c.save(); c.translate(-43, 73); c.scale(0.84, 0.84); [[m.mur, 'M46-97 46-112 72-112 72-97ZM33-97 33-128 45-128 45-97Z'], [m.cote, 'M55-112Q55-122 63.500-122 72-122 72-112ZM32-128 46-128 45-131.400 33-131.400ZM35-139 43-139 41-141.600 37-141.600Z'], [m.mur, 'M35.600-131.400 35.600-139 42.400-139 42.400-131.400Z']].forEach(([k, d]) => forme(c, k, d)); [-102, -108, -114, -120].forEach((y) => trait(c, m.toit, 1, 33, y, 45, y)); [50, 57, 64].forEach((x) => boite(c, m.vitre, x, -108, 3, 6)); forme(c, '#ffd35c', 'M37.600-141.400 36.600-148Q39-153 41.400-148L40.400-141.400Z'); c.restore(); }],
    chicago: [6, (c, m) => { [[-17, 13, 27], [5, 13, 31]].forEach(([x, l, h]) => { boite(c, m.cote, x, -h, l, h); for (let y = -h + 3; y < -3; y += 4.500) [2, 5.500, 9].forEach((d, i) => boite(c, (y * 3 + i) % 4 > 1 ? nuit : m.vitre, x + d, y, 1.700, 2.300)); }); boite(c, m.mur, -8, -31, 16, 31); boite(c, m.mur, -5.500, -37, 11, 37); boite(c, m.mur, -3, -41, 6, 41); trait(c, m.mur, 1, 0, -41, 0, -47); for (let y = -34; y < -3; y += 4.500) [-5.500, -1, 3.500].forEach((x, i) => boite(c, (y + i) % 3 ? m.vitre : nuit, x, y, 1.900, 2.700)); }],
    miami: [11, (c, m) => { forme(c, '#f7dfa4', 'M-26 1Q-10-7 8-6 20-6 26 1Z'); boite(c, '#ffffff', -4, -34, 8, 30); [-30, -20, -10].forEach((y) => boite(c, '#ff6f7f', -4, y, 8, 4.600)); boite(c, m.vitre, -5, -39, 10, 5); rond(c, '#ffe9a0', 0, -36.500, 2.200); forme(c, '#ff6f7f', 'M-6-39 0-44 6-39Z'); arbre(c, -17, -1, m.vert, 1.900, 1); arbre(c, 17, -1, m.vert, 1.700, 2); }],
    tokyo: [6, (c, m) => { c.save(); c.translate(-44, 30); c.scale(0.6, 0.6); [['#d23a3f', 'M57-50 68-104 71.600-128 72.400-152 73.600-152 74.400-128 78-104 89-50 83-50 73-98 63-50Z'], ['#fffaf2', 'M67.300-101 78.700-101 77.700-95.600 68.300-95.600ZM70.400-120 75.600-120 75.200-116 70.800-116ZM64.600-86 81.400-86 80.200-81 65.800-81Z']].forEach(([k, d]) => forme(c, k, d)); for (let y = -54; y > -100; y -= 8) { const d = 14.6 + (y + 54) * 0.2; trait(c, '#d23a3f', 0.9, 73 - d, y, 73 + d - 1.600, y - 8); trait(c, '#d23a3f', 0.9, 73 + d, y, 73 - d + 1.600, y - 8); } c.restore(); arbre(c, -17, 0, '#f0b7c2', 1.2); arbre(c, 17, 0, '#f0b7c2', 1.1); }],
    neoparis: [6, (c, m) => { c.save(); c.translate(-19.3, 12.900); c.scale(0.35, 0.35); forme(c, m.mur, 'M28-37Q46-78 51.400-118L53.600-160 56.400-160 58.600-118Q64-78 82-37L72-37Q66-60 55-60 44-60 38-37Z'); [[43, 24, -78], [48.400, 13.200, -104], [51.600, 6.800, -134]].forEach(([x, l, y]) => boite(c, '#ff8ad1', x, y, l, 3)); c.restore(); [[-9, 15, 3], [-22, 10, 2.200], [-33, 6, 1.500]].forEach(([y, rx, ry], i) => { c.strokeStyle = i % 2 ? '#ff8ad1' : '#8ff0ff'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, y, rx, ry, -0.12, 0, TAU); c.stroke(); }); }],
  };
  // Le port : un bassin relié à la mer, des mâts serrés.
  function bassin(c, K, z, m, L) {
    const [cx, cy] = z.centre, bord = K.debout ? [[cx - 23, K.y], [cx + 1, K.y], [cx + 1, cy - 44], [cx + 27, cy - 44], [cx + 27, cy - 24], [cx - 27, cy - 24], [cx - 27, cy - 44], [cx - 23, cy - 44]] : [[K.x, cy - 47], [cx + 30, cy - 47], [cx + 30, cy - 25], [K.x, cy - 25]];
    c.lineJoin = 'round'; c.strokeStyle = m.mur; c.lineWidth = 5; chemin(c, bord); c.stroke(); c.fillStyle = m.mer; chemin(c, bord); c.fill(); boite(c, m.mer, K.debout ? cx - 23 : K.x - 1, K.debout ? K.y - 1 : cy - 47, K.debout ? 24 : 26, K.debout ? 26 : 22);
    for (let i = 0; i < 6; i++) { const x = cx - 20 + i * 8.600, y = cy - 28 - (i % 2) * 7; forme(c, ['#b4473a', '#f7f3ea', '#2f4468'][i % 3], `M${x - 3.400} ${y - 1} ${x + 3.400} ${y - 1} ${x + 2.200} ${y + 1.200} ${x - 2.200} ${y + 1.200}Z`); trait(c, m.mur, 0.8, x, y - 1, x, y - 16); trait(c, m.mur, 0.400, x, y - 16, x + 3.200, y - 1.500); }
  }

  // ---- Le tout -----------------------------------------------------------
  // zones : à qui est chacune ; commerces : { zone: [id, 'ouvert' ou 'ferme'] } ; projets : les grands projets finis.
  function dessiner(c, K, ville, L, { zones, commerces = {}, projets = [] }) {
    const m = MATIERES[ville], route = mele(L.ombre, L.fond || L.ombre, 0.35), palme = ville === 'miami' ? 1 : 0; c.lineJoin = 'round';
    alentours(c, K, ville, m, L);
    chemin(c, K.contour); c.strokeStyle = mele(m.mur, m.terre, 0.25); c.lineWidth = 17; c.stroke(); c.strokeStyle = route; c.lineWidth = 9; c.stroke(); c.fillStyle = route; c.fill();
    K.zones.forEach((z, i) => ilots(c, z, i, ville, teinte(zones[i], L), m, L));
    K.zones.forEach((z) => { chemin(c, z.poly); c.strokeStyle = route; c.lineWidth = 6; c.stroke(); });
    voile(c, 0.4, () => K.zones.forEach((z) => { chemin(c, z.poly); c.strokeStyle = m.mur; c.lineWidth = 0.7; c.setLineDash([4, 4]); c.stroke(); })); c.setLineDash([]);
    if (RIVES[ville]) { const bords = contour(K.zones, (i) => RIVES[ville].includes(i), true), large = ville === 'neoparis' ? 15 : 11; c.lineCap = 'round'; [[mele(m.mur, m.terre, 0.25), large + 4], [m.mer, large]].forEach(([k, l]) => bords.forEach(([a, b]) => trait(c, k, l, ...a, ...b))); c.lineCap = 'butt';
      bords.filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 44).forEach(([a, b]) => { const n = Math.hypot(a[0] - b[0], a[1] - b[1]), u = [(b[1] - a[1]) / n, (a[0] - b[0]) / n], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, d = large / 2 + 5; trait(c, route, 9, x - u[0] * d, y - u[1] * d, x + u[0] * d, y + u[1] * d); trait(c, m.mur, 6, x - u[0] * d, y - u[1] * d, x + u[0] * d, y + u[1] * d); trait(c, m.cote, 1, x - u[0] * d, y - u[1] * d, x + u[0] * d, y + u[1] * d); }); }
    bateaux(c, K, ville);
    const port = ville === 'marseille' ? 4 : -1; if (port >= 0) bassin(c, K, K.zones[port], m, L);
    K.zones.forEach((z, i) => {
      const [cx, cy] = z.centre, [haut, bas] = hauteurs(z.poly, cx), sol = cy - 17, place = sol - haut - 5;
      if (i !== port) { const e = Math.min(1.12, Math.max(0.6, place / 42)); c.save(); c.translate(cx, sol); c.scale(e, e); voile(c, 0.3, () => rond(c, L.ombre, 0, 0.6, 27, 3.600)); (SIGNES[ville][0] === i ? SIGNES[ville][1] : MONUMENTS[i])(c, m, hasard(i * 71 + 3), palme); c.restore(); }
      const pied = Math.min(cy + 61, bas - 5), [f, ouvert] = commerces[i] || []; if (f) { c.save(); c.translate(cx - 12, pied); c.scale(0.44, 0.44); voile(c, 0.35, () => rond(c, L.ombre, 27, 1, 34, 5)); D.boutique(c, f, ouvert, '', L, 0); c.restore(); }
      projets.filter((id) => CHANTIERS[id] === i).forEach((id) => { c.save(); c.translate(cx + (cx > K.x + K.l / 2 ? -1 : 1) * 47, sol + 5); c.scale(0.42, 0.42); voile(c, 0.35, () => rond(c, L.ombre, 0, 1, 27, 5)); D.projet(c, id, 0, { ...L, horizon: m.mur, ombre: mele(m.cote, m.vitre, 0.18), lampe: id === 'stade' ? nuit : m.vitre }, 10); c.restore(); });
    });
  }
  // Le canevas du plan, gardé tant que rien n'y change : on le repose tel quel quand l'onglet se reconstruit.
  let garde = null, cleGarde = '';
  function toile(K, ville, L, etat) {
    const d = Math.min(3, racine.devicePixelRatio || 1), cle = JSON.stringify([ville, K.debout, d, etat]); if (cle === cleGarde) return garde;
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), e = d * 1.12; cv.width = Math.round(K.l * e); cv.height = Math.round(K.h * e); cv.className = 'fond-plan'; cv.setAttribute('aria-hidden', 'true');
    c.scale(e, e); c.translate(-K.x, -K.y); dessiner(c, K, ville, L, etat); cleGarde = cle; return (garde = cv);
  }
  // Le monument d'une zone, seul, sur la couleur de qui la tient.
  const vignette = (ville, i, L, o, l = 92, h = 76) => racine.Images.toile(l, h, (c) => { const m = MATIERES[ville], k = teinte(o, L), e = l / 62; c.scale(e, e); boite(c, mele(k, L.ombre, 0.1), 0, 0, 62, h / e); voile(c, 0.35, () => rond(c, L.soleil, 47, 11, 6)); boite(c, mele(fonce(k, 0.34), L.ombre, 0.2), 0, h / e - 6, 62, 6); c.translate(31, h / e - 4.500); voile(c, 0.3, () => rond(c, L.ombre, 0, 0.6, 27, 2)); (SIGNES[ville][0] === i ? SIGNES[ville][1] : MONUMENTS[i])(c, m, hasard(i * 71 + 3), ville === 'miami' ? 1 : 0); }, 'vignette lieu');
  racine.Plan = { cadre, toile, dessiner, contour, largeur, vignette, CHANTIERS };
})(window);
