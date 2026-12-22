/* Le décor : ciels, paysages, immeubles, boutiques, véhicules, mobilier. Rien que des aplats, aucune image.
   Même unité que les personnages (100 = la taille d'un adulte au premier plan), y vers le bas, sol en 0. */
(function (racine) {
  'use strict';
  const { mele, fonce, clair, rond, forme, trait } = racine.Personnages, TAU = Math.PI * 2;
  function hasard(g) { let s = g % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  const boite = (c, k, x, y, l, h) => { c.fillStyle = k; c.fillRect(x, y, l, h); };
  function coins(c, k, x, y, l, h, r) { c.fillStyle = k; c.beginPath(); if (c.roundRect) c.roundRect(x, y, l, h, r); else c.rect(x, y, l, h); c.fill(); }
  const voile = (c, a, f) => { const g = c.globalAlpha; c.globalAlpha = g * a; f(); c.globalAlpha = g; };
  function halo(c, k, x, y, r, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, k); g.addColorStop(1, k + '00'); voile(c, a, () => { c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }); }

  // La lumière du moment : n va de 0 (le soleil se couche) à 1 (nuit noire).
  function lumiere(P, n) {
    const ciel = mele(P.ciel, '#070b1a', 0.08 + 0.5 * n), horizon = mele(mele(P.horizon, P.ciel, 0.6 * n), '#0a1024', 0.2 * n);
    return { ...P, n, ciel, horizon, ombre: mele(P.ombre, '#05070f', 0.25 * n), lampe: P.soleil };
  }

  // ---- Ciel --------------------------------------------------------------
  function ciel(c, w, h, y0, u, L, ville) {
    const g = c.createLinearGradient(0, 0, 0, y0 - 40 * u), n = L.n;
    g.addColorStop(0, L.ciel); g.addColorStop(0.4, mele(L.ciel, L.horizon, 0.06)); g.addColorStop(0.75, mele(L.ciel, L.horizon, 0.55)); g.addColorStop(1, L.horizon);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = hasard(77);
    if (n > 0.15) for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * y0 * 0.55, t = 0.5 + r() * 0.9; voile(c, (n - 0.15) * (0.3 + r() * 0.7), () => rond(c, L.soleil, x, y, t * u / 3)); }
    // Le soleil descend derrière la ville pendant que la lune monte.
    const sx = w * 0.68, ray = (ville === 'tokyo' ? 40 : ville === 'miami' ? 38 : 27) * u, sy = y0 - (92 - 90 * n) * u;
    if (n < 0.95) {
      halo(c, L.soleil, sx, sy, ray * 2.4, 0.42 * (1 - n));
      c.save(); c.beginPath(); c.arc(sx, sy, ray, 0, TAU); c.clip();
      const s = c.createLinearGradient(0, sy - ray, 0, sy + ray); s.addColorStop(0, L.soleil); s.addColorStop(1, ville === 'miami' ? '#ff5f8f' : mele(L.soleil, L.horizon, 0.45)); c.fillStyle = s; c.fillRect(sx - ray, sy - ray, ray * 2, ray * 2);
      if (ville === 'miami') for (let i = 0; i < 6; i++) boite(c, mele(L.ciel, L.horizon, 0.62), sx - ray, sy + ray * (-0.02 + i * 0.17), ray * 2, ray * (0.03 + i * 0.014));
      c.restore();
    }
    if (n > 0.35) voile(c, Math.min(1, (n - 0.35) * 2.2), () => { const mx = w * 0.84, my = y0 - (112 + 34 * n) * u, m = 9 * u; halo(c, L.soleil, mx, my, m * 4, 0.25); rond(c, clair(L.soleil, 0.35), mx, my, m); [[-0.3, -0.2, 0.2], [0.25, 0.3, 0.16], [0.3, -0.35, 0.11]].forEach(([x, y, t]) => rond(c, mele(L.soleil, L.ciel, 0.2), mx + x * m, my + y * m, t * m)); });
    nuages(c, w, y0, u, L, r);
  }
  function nuages(c, w, y0, u, L, r) {
    for (let i = 0; i < 6; i++) {
      const x = r() * w, y = y0 - (96 + r() * 74) * u, l = (26 + r() * 46) * u;
      voile(c, 0.16 + 0.12 * r(), () => { c.fillStyle = mele(L.horizon, L.soleil, 0.4); [[0, 0, 1], [-0.3, 1.8, 0.7], [0.36, 2.6, 0.6]].forEach(([dx, dy, k]) => { c.beginPath(); c.ellipse(x + dx * l, y + dy * u, l * k / 2, 1.5 * u, 0, 0, TAU); c.fill(); }); });
    }
  }

  // ---- Paysages : ce qui reconnaît la ville au premier coup d'œil --------
  const PAYSAGES = {
    marseille(c, L) {
      const k1 = mele(L.horizon, L.ombre, 0.36), k2 = mele(L.horizon, L.ombre, 0.5), k3 = mele(L.horizon, L.soleil, 0.35);
      forme(c, k1, 'M-170 0-170-58Q-120-62-84-68-40-74-6-86 14-96 30-98L52-98Q70-96 92-82 122-64 170-60L170 0Z');
      // Notre-Dame de la Garde
      forme(c, k2, 'M46-97 46-112 72-112 72-97ZM55-112Q55-122 63.5-122 72-122 72-112ZM62.4-122 62.4-126 64.6-126 64.6-122Z');
      forme(c, k2, 'M33-97 33-128 45-128 45-97ZM32-128 46-128 45-131.4 33-131.4ZM35.6-131.4 35.6-139 42.4-139 42.4-131.4ZM35-139 43-139 41-141.6 37-141.6Z');
      forme(c, L.soleil, 'M38-141.4 37.4-147Q39-150.6 40.6-147L40-141.4Z');
      [-102, -108, -114, -120].forEach((y) => trait(c, k1, 0.9, 33, y, 45, y)); [36.4, 41.6].forEach((x) => boite(c, k3, x - 0.9, -126, 1.8, 5));
      const r = hasard(5); for (let i = 0; i < 26; i++) { const x = -110 + i * 9.4 + r() * 5, y = -58 - Math.max(0, 26 - Math.abs(x - 36) * 0.3) * r(); boite(c, r() > 0.5 ? k2 : mele(k1, L.soleil, 0.22), x, y - 6, 4 + r() * 4, 9); if (r() > 0.5) boite(c, L.soleil, x + 1.4, y - 4, 1, 1.4); }
      [[-88, 98], [-76, 108], [-62, 92], [-53, 101]].forEach(([x, h]) => { trait(c, k2, 0.8, x, -56, x, -h); trait(c, k2, 0.35, x, -h, x - 7, -56); trait(c, k2, 0.35, x, -h, x + 7, -56); trait(c, k2, 0.7, x, -66, x + 7, -65); });
    },
    chicago(c, L) {
      const k1 = mele(L.horizon, L.ombre, 0.24), k2 = mele(L.horizon, L.ombre, 0.4), tour = (k, x, l, h) => { boite(c, k, x, -h * 0.68, l, h); boite(c, k, x + l * 0.14, -h * 0.84, l * 0.72, h); boite(c, k, x + l * 0.3, -h * 0.95, l * 0.4, h); forme(c, k, `M${x + l * 0.36}-${h * 0.94} ${x + l * 0.5}-${h * 1.1} ${x + l * 0.64}-${h * 0.94}Z`); for (let i = 1; i < 6; i++) trait(c, mele(k, L.soleil, 0.18), 0.4, x + l * i / 6, -h * 0.66, x + l * i / 6, 0); };
      [[-120, 22, 104], [-92, 18, 126], [-66, 24, 96], [-34, 18, 118], [4, 20, 104], [92, 24, 118], [122, 20, 98]].forEach((a) => tour(k1, ...a));
      [[30, 26, 146], [66, 20, 122], [-108, 20, 88], [-14, 16, 92]].forEach((a) => tour(k2, ...a));
      [[-50, 84], [84, 90]].forEach(([x, h]) => { forme(c, k2, `M${x}-54 ${x + 1}-${h} ${x + 5}-${h} ${x + 6}-54Z`); boite(c, k2, x + 0.2, -h - 2, 5.6, 2); });
    },
    miami(c, L) {
      const k1 = mele(L.horizon, L.ombre, 0.3), k2 = mele(L.horizon, L.ombre, 0.46), neon = '#7df3e6';
      const hotel = (x, l, h, k) => { coins(c, k, x, -h, l, h, [5, 5, 0, 0]); boite(c, k, x + l * 0.4, -h - 14, l * 0.2, 16); boite(c, neon, x + l * 0.485, -h - 13, l * 0.03, h * 0.75); for (let y = -h + 9; y < -52; y += 7) { boite(c, mele(k, L.soleil, 0.35), x + 2.4, y, l * 0.3, 2.4); boite(c, mele(k, L.soleil, 0.35), x + l - 2.4 - l * 0.3, y, l * 0.3, 2.4); } trait(c, '#ff9ec4', 0.6, x + 1, -h + 5.4, x + l - 1, -h + 5.4); };
      hotel(-124, 34, 86, k1); hotel(-82, 26, 100, k2); hotel(-50, 32, 80, k1); hotel(2, 30, 92, k2); hotel(94, 34, 96, k1); hotel(132, 30, 82, k2);
      [[-34, 124, -5], [70, 134, 6], [86, 112, 9], [-98, 118, 5]].forEach(([x, h, p]) => palmier(c, mele(L.horizon, L.ombre, 0.72), x, h, p));
    },
    tokyo(c, L) {
      const k1 = mele(L.horizon, L.ombre, 0.2), k2 = mele(L.horizon, L.ombre, 0.44);
      forme(c, k1, 'M-150-50Q-90-62-62-96-52-108-46-111L-30-111Q-24-108-14-96 14-62 74-50Z'); forme(c, clair(L.soleil, 0.4), 'M-60-98Q-52-108-46-111L-30-111Q-24-108-16-98L-22-101-27-95-33-102-39-94-45-102-51-96Z');
      const r = hasard(12); for (let i = 0; i < 20; i++) { const x = -140 + i * 15, h = 56 + r() * 22; boite(c, mele(k1, L.ombre, 0.14), x, -h, 12 + r() * 5, h); if (r() > 0.6) trait(c, k1, 0.6, x + 5, -h, x + 5, -h - 9); }
      // la tour, rouge et blanche
      const rouge = mele('#c8323a', L.horizon, 0.14 + 0.1 * L.n); [[rouge, 'M57-50 68-104 71.6-128 72.4-152 73.6-152 74.4-128 78-104 89-50 83-50 73-98 63-50Z'], [clair(L.soleil, 0.3), 'M67.3-101 78.7-101 77.7-95.6 68.3-95.6ZM70.4-120 75.6-120 75.2-116 70.8-116ZM64.6-86 81.4-86 80.2-81 65.8-81Z']].forEach(([k, d]) => forme(c, k, d));
      for (let y = -54; y > -100; y -= 8) { const d = 14.6 + (y + 54) * 0.2; trait(c, rouge, 0.55, 73 - d, y, 73 + d - 1.6, y - 8); trait(c, rouge, 0.55, 73 + d, y, 73 - d + 1.6, y - 8); }
      [[-96, 20, 84], [-116, 14, 72], [20, 18, 88], [44, 12, 74], [100, 18, 92], [122, 16, 78]].forEach(([x, l, h], i) => { boite(c, k2, x, -h, l, h); boite(c, mele(['#ff6a5c', '#ffc65c', '#6ad0c8'][i % 3], k2, 0.35), x + (i % 2 ? l - 3.4 : 0.6), -h + 5, 2.8, 24); });
    },
    neoparis(c, L) {
      const k1 = mele(L.horizon, L.ombre, 0.3), k2 = mele(L.horizon, L.ombre, 0.5), rose = '#ff8ad1';
      [[-110, 40, 78], [-40, 30, 66], [116, 36, 74]].forEach(([x, r, h]) => { voile(c, 0.5, () => { c.fillStyle = k1; c.beginPath(); c.ellipse(x, -48, r, h - 48, 0, Math.PI, TAU); c.fill(); }); c.strokeStyle = mele(k1, L.soleil, 0.5); c.lineWidth = 0.5; [1, 0.62, 0.25].forEach((t) => { c.beginPath(); c.ellipse(x, -48, r * t, h - 48, 0, Math.PI, TAU); c.stroke(); }); [0.4, 0.75].forEach((t) => { c.beginPath(); c.ellipse(x, -48, r * Math.sqrt(1 - t * t), 2, 0, Math.PI, TAU); c.moveTo(x, -48); c.stroke(); }); });
      [[-138, 14, 128], [-76, 12, 144], [-62, 9, 112], [8, 11, 120], [96, 13, 136], [138, 12, 116]].forEach(([x, l, h], i) => { forme(c, i % 2 ? k1 : k2, `M${x} 0 ${x}-${h - 14} ${x + l}-${h} ${x + l} 0Z`); trait(c, i % 2 ? rose : '#8ff0ff', 0.7, x + l * 0.5, -h + 12, x + l * 0.5, -52); });
      const t = mele(L.horizon, L.ombre, 0.62); forme(c, t, 'M28-46Q46-78 51.4-118L53.6-160 56.4-160 58.6-118Q64-78 82-46L72-46Q66-60 55-60 44-60 38-46Z'); [[43, 24, -78], [48.4, 13.2, -104], [51.6, 6.8, -134]].forEach(([x, l, y]) => boite(c, mele(t, L.soleil, 0.4), x, y, l, 1.8));
      [[-92, 30, 6], [-122, 21, 4.4], [-146, 12, 2.6]].forEach(([y, rx, ry], i) => { c.strokeStyle = i % 2 ? rose : '#8ff0ff'; c.lineWidth = 1; c.beginPath(); c.ellipse(55, y, rx, ry, -0.12, 0, TAU); c.stroke(); });
    },
  };
  function palmier(c, k, x, h, p) {
    c.strokeStyle = k; c.lineWidth = 2.3; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + p * 0.2, -h * 0.6, x + p, -h); c.stroke();
    [[-20, 6, -9], [-17, -7, -13], [-8, -14, -12], [8, -14, -12], [17, -7, -13], [20, 6, -9], [2, 12, 2]].forEach(([dx, dy, cy]) => { c.fillStyle = k; c.beginPath(); c.moveTo(x + p, -h); c.quadraticCurveTo(x + p + dx * 0.55, -h + cy, x + p + dx, -h + dy); c.quadraticCurveTo(x + p + dx * 0.4, -h + cy * 0.35 + dy * 0.2, x + p, -h + 1.6); c.fill(); });
  }

  // ---- Immeubles : un milieu ouvert = une rangée, chaque niveau allume des fenêtres
  /* Les grands projets, plantés dans la ville. etape : de 1 à 9, une grue et une carcasse qui monte ; 10, le bâtiment éclairé. */
  function projet(c, id, x, L, etape) {
    const k = mele(L.ombre, L.horizon, 0.44), k2 = mele(k, L.horizon, 0.3), lum = L.lampe, rouge = '#ff5c4d', feu = (a, y) => { rond(c, rouge, a, y, 1.2); voile(c, 0.35, () => rond(c, rouge, a, y, 4)); };
    const fenetres = (x0, y0, y1, pas, cols, l, h, sauf) => { for (let y = y0; y < y1; y += pas) cols.forEach((d, i) => { if ((Math.round(y) * 7 + i * 3) % sauf) voile(c, 0.88, () => boite(c, lum, x0 + d, y, l, h)); }); };
    if (etape < 10) {
      const haut = 56 + 44 * etape / 9; // la carcasse dépasse des toits, et grimpe d'un cran à chaque étape
      trait(c, k2, 1.6, x - 10, 0, x - 10, -126); trait(c, k2, 1.3, x - 20, -120, x + 17, -120); trait(c, k2, 0.5, x - 10, -126, x + 17, -120); trait(c, k2, 0.5, x - 10, -126, x - 20, -120); boite(c, k2, x - 21, -120, 4, 4); trait(c, k2, 0.4, x + 12, -120, x + 12, -haut - 10); boite(c, k2, x + 9.6, -haut - 10, 4.8, 3.4); feu(x - 10, -127.4);
      for (let y = 0; y > -haut; y -= 7) trait(c, k2, 0.7, x - 6, y, x + 14, y); [-6, 0.6, 7.2, 14].forEach((d) => trait(c, k2, 0.8, x + d, 0, x + d, -haut)); return;
    }
    if (id === 'tour') { forme(c, k, `M${x - 10} 0V-117L${x}-125 ${x + 10}-117V0Z`); boite(c, k2, x + 4, -118, 6, 118); fenetres(x, -112, -52, 4.4, [-7.4, -3.6, 0.2], 2, 2.4, 5); trait(c, k2, 0.8, x, -125, x, -130); feu(x, -131); boite(c, L.accent, x - 9, -117.4, 18, 2.2); }
    else if (id === 'stade') {
      [-19, 19].forEach((d) => { trait(c, k2, 1.1, x + d, -60, x + d, -116); boite(c, lum, x + d - 3.4, -120, 6.8, 4); voile(c, 0.16 + 0.2 * L.n, () => forme(c, lum, `M${x + d - 3}-117 ${x + d + 3}-117 ${x - d * 0.4 + 9}-84 ${x - d * 0.4 - 9}-84Z`)); });
      forme(c, k, `M${x - 25} 0V-80Q${x}-98 ${x + 25}-80V0Z`); forme(c, k2, `M${x - 25}-80Q${x}-98 ${x + 25}-80Q${x}-88 ${x - 25}-80Z`); for (let d = -21; d <= 21; d += 6) voile(c, 0.85, () => boite(c, lum, x + d, -76 - (21 - Math.abs(d)) * 0.24, 2.4, 5));
    } else if (id === 'hopital') { boite(c, k, x - 12, -106, 24, 106); boite(c, k2, x + 6, -106, 6, 106); boite(c, '#f3f6f2', x - 5, -103, 9, 9); boite(c, '#d8453a', x - 1.6, -101.8, 2.2, 6.6); boite(c, '#d8453a', x - 3.8, -99.6, 6.6, 2.2); fenetres(x, -90, -52, 4.6, [-9.6, -5.6, -1.6, 2.4], 2, 2.3, 4); }
    else [-9, 8].forEach((d, i) => { const h = 108 - i * 8; trait(c, k2, 1.7, x + d, 0, x + d + 3, -h); trait(c, k2, 1.3, x + d - 9, 2 - h, x + d + 15, -h - 4); trait(c, k2, 0.5, x + d + 12, -h - 3, x + d + 12, -90); feu(x + d + 3, -h - 2); boite(c, ['#c9573f', '#3f7fa8'][i], x + d + 8.6, -90, 7, 4); });
  }
  function rangee(c, m, ville, L, x0, x1, part) {
    const prof = m / 7, r = hasard(971 * (m + 1) + ville.length * 131), k = mele(L.ombre, L.horizon, 0.1 + prof * 0.5), cote = mele(k, L.horizon, 0.13), large = 24 - prof * 9;
    let x = x0 - r() * large;
    while (x < x1) {
      const l = large * (0.75 + r() * 0.6), h = 58 + m * 6 + r() * (20 + m * 1.6), type = r(), sg = r();
      c.fillStyle = k; let haut = h;
      if (ville === 'chicago' && type > 0.45) { boite(c, k, x, -h * 0.84, l, h); boite(c, k, x + l * 0.16, -h, l * 0.68, h); haut = h * 0.84; }
      else if (ville === 'miami' && type > 0.3) coins(c, k, x, -h, l, h, [l * 0.22, l * 0.22, 0, 0]);
      else if (ville === 'neoparis' && type > 0.35) { forme(c, k, `M${x} 0 ${x}-${(h - l * 0.5).toFixed(1)} ${(x + l).toFixed(1)}-${h.toFixed(1)} ${(x + l).toFixed(1)} 0Z`); haut = h - l * 0.5; }
      else if (ville === 'marseille' && type > 0.62) { boite(c, k, x, -h, l, h); forme(c, k, `M${x - 0.8}-${h} ${(x + l * 0.5).toFixed(1)}-${(h + 4.6).toFixed(1)} ${(x + l + 0.8).toFixed(1)}-${h}Z`); }
      else boite(c, k, x, -h, l + 0.3, h);
      boite(c, cote, x + l * 0.76, -haut, l * 0.24, haut);
      if (type < 0.4) { if (ville === 'chicago') { boite(c, k, x + l * 0.3, -h - 7, 6, 5); forme(c, k, `M${x + l * 0.3 - 0.6}-${h + 7} ${x + l * 0.3 + 3}-${h + 10} ${x + l * 0.3 + 6.6}-${h + 7}Z`); trait(c, k, 0.6, x + l * 0.3 + 0.8, -h, x + l * 0.3 + 0.8, -h - 3); trait(c, k, 0.6, x + l * 0.3 + 5.2, -h, x + l * 0.3 + 5.2, -h - 3); }
        else { trait(c, k, 0.7, x + l * 0.4, -h, x + l * 0.4, -h - 6 - sg * 5); trait(c, k, 0.5, x + l * 0.4 - 1.6, -h - 4, x + l * 0.4 + 1.6, -h - 4); } }
      for (let y = -haut + 4; y < -46; y += 4.3) for (let wx = x + 2; wx < x + l - 2.4; wx += 3.5) if (r() < 0.05 + part * 0.62) voile(c, (0.42 + 0.5 * (1 - prof)) * (0.7 + 0.3 * L.n), () => boite(c, r() > 0.86 ? mele(L.lampe, L.accent, 0.5) : L.lampe, wx, y, 1.6, 2.2)); else r();
      if ((ville === 'tokyo' || ville === 'neoparis') && sg > 0.55 && m < 5) voile(c, 0.85, () => { const e = ville === 'tokyo' ? ['#ff5c4d', '#ffc65c', '#6ad0c8'][Math.floor(r() * 3)] : ['#ff8ad1', '#8ff0ff'][Math.floor(r() * 2)]; boite(c, e, x + l * 0.76, -haut + 3, 2.6, 17); for (let i = 0; i < 4; i++) boite(c, k, x + l * 0.76 + 0.7, -haut + 5 + i * 3.8, 1.2, 1.8); });
      if (ville === 'miami' && sg > 0.5 && m < 5) voile(c, 0.8, () => trait(c, sg > 0.75 ? '#ff9ec4' : '#7df3e6', 0.6, x + 1, -haut + 2.4, x + l - 1, -haut + 2.4));
      x += l + (r() > 0.82 ? 1.6 : 0);
    }
    const g = c.createLinearGradient(0, -92 - m * 6, 0, -40); g.addColorStop(0, L.horizon + '00'); g.addColorStop(1, L.horizon); voile(c, 0.1 + 0.05 * prof, () => { c.fillStyle = g; c.fillRect(x0, -92 - m * 6, x1 - x0, 60 + m * 6); });
  }

  // ---- Boutiques : 54 de large, 50 de haut -------------------------------
  const VX = 4, VL = 30, VY = -29.6, VH = 24;
  const ETALS = {
    laverie: { mur: '#4f7f93', enseigne: '#e9f4f1', lettres: '#1d5a74', store: ['#3a8fb0', '#eef6f4'], fond: '#cfe6e6', dedans(c) { [9, 19, 29].forEach((x) => { coins(c, '#f4f6f2', x - 4.2, -19, 8.4, 13, 0.8); boite(c, '#9db9c0', x - 4.2, -19, 8.4, 2.4); rond(c, '#5d8696', x, -11.6, 3.3); rond(c, '#a8d4e0', x, -11.6, 2.5); }); [7, 11, 16, 21, 26, 30].forEach((x, i) => boite(c, ['#e07a4a', '#3a8fb0', '#e8b13f'][i % 3], x, -26.4, 2.4, 3.6)); boite(c, '#7ba0a8', VX, -22.8, VL, 0.9); },
      anime(c, t) { [9, 19, 29].forEach((x, i) => { const a = t / 260 + i * 2; c.fillStyle = ['#f1ece0', '#e07a4a', '#4a6a9a'][i]; c.beginPath(); c.arc(x, -11.6, 2.4, a, a + 2.4); c.fill(); }); } },
    kebab: { mur: '#a4492c', enseigne: '#ffd35c', lettres: '#7a2412', store: ['#d8432b', '#ffe9b8'], fond: '#ffdf9e', dedans(c) { boite(c, '#8d8f8a', 8, -28, 10, 22); boite(c, '#ff9a45', 9, -26, 8, 16); boite(c, '#c9ccc4', VX, -11, VL, 5); boite(c, '#e8ebe2', VX, -12, VL, 1.4); [22, 25.4, 28.8].forEach((x, i) => coins(c, ['#6fae5a', '#d9452f', '#f1ece0'][i], x, -15, 2.8, 3, 0.5)); boite(c, '#7a2412', 21, -27, 11, 7); [-25.4, -23.4, -21.4].forEach((y) => trait(c, '#ffe9b8', 0.5, 22, y, 30, y)); },
      anime(c, t) { trait(c, '#c9ccc4', 0.7, 13, -27.6, 13, -11); forme(c, '#8a4a24', 'M10-25.6 16-25.6 15-12.6 11-12.6Z'); for (let i = 0; i < 3; i++) { const p = ((t / 900 + i / 3) % 1); trait(c, p > 0.5 ? '#b56a38' : '#6f3818', 0.8, 10.6 + p * 4.8, -25, 11.2 + p * 3.6, -13); } } },
    snack: { mur: '#c25a3c', enseigne: '#fff1d0', lettres: '#b8322a', store: ['#e8b13f', '#fff6de'], fond: '#ffe7b0', dedans(c) { boite(c, '#b8322a', VX, -13, VL, 7); boite(c, '#f4e6c8', VX, -14.2, VL, 1.6); [10, 17, 24].forEach((x) => { rond(c, '#33313c', x, -8.4, 2, 0.8); trait(c, '#33313c', 0.7, x, -8, x, -5.6); }); boite(c, '#33313c', 7, -27.6, 15, 8); trait(c, '#ffe7b0', 0.5, 8.4, -25.6, 16, -25.6); trait(c, '#ffe7b0', 0.5, 8.4, -23.6, 19, -23.6); trait(c, '#ffe7b0', 0.5, 8.4, -21.6, 14, -21.6); forme(c, '#d9452f', 'M26-18.6 31-18.6 30.2-14.2 26.8-14.2Z'); [26.6, 27.8, 29, 30].forEach((x, i) => trait(c, '#ffd35c', 0.8, x, -18.4, x + (i - 1.5) * 0.5, -21.6 - (i % 2))); },
      anime(c, t) { [15, 20].forEach((x, i) => voile(c, 0.5, () => { const y = (t / 900 + i / 2) % 1; c.strokeStyle = '#fffaf0'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x, -15 - y * 4); c.quadraticCurveTo(x + 1.4, -16.4 - y * 4, x, -18 - y * 4); c.stroke(); })); } },
    barber: { mur: '#27405e', enseigne: '#f1ece0', lettres: '#27405e', store: null, fond: '#f7dfae', dedans(c) { [[10, '#a8302c'], [23, '#a8302c']].forEach(([x, k]) => { coins(c, '#cfe6ea', x - 3.6, -27.6, 7.2, 10, 3); boite(c, k, x - 2.8, -16, 5.6, 6); boite(c, k, x - 3.6, -11.6, 7.2, 2.4); trait(c, '#8d9298', 1, x, -9.4, x, -6.6); boite(c, '#8d9298', x - 2.6, -6.8, 5.2, 0.9); }); [30.4, 32.4].forEach((x, i) => boite(c, ['#6fae9a', '#c98a3f'][i], x, -14, 1.4, 4)); boite(c, '#7a5a3a', 28.6, -10, 5.4, 1); },
      anime(c, t) { c.save(); c.beginPath(); c.rect(34.8, -24, 2.6, 13); c.clip(); boite(c, '#f7f3ea', 34.8, -24, 2.6, 13); const d = (t / 160) % 6; for (let i = -1; i < 4; i++) { [['#c9302c', 0], ['#2f5fa8', 3]].forEach(([k, o]) => forme2(c, k, 34.8, -24 + i * 6 + d + o)); } c.restore(); boite(c, '#d9b45a', 34.4, -25.2, 3.4, 1.4); boite(c, '#d9b45a', 34.4, -11.2, 3.4, 1.4); } },
    lavage: { mur: '#3a7a9c', enseigne: '#eafbff', lettres: '#1a5a86', store: null, fond: '#8fd0e6', large: 1, dedans(c) { boite(c, '#2f5f7a', VX, VY, 45, VH + 6); boite(c, '#8fd0e6', VX, VY, 45, 3); trait(c, '#ffd35c', 0.8, VX, -1, 49, -1); },
      anime(c, t, v) { c.save(); c.translate(26.5, 0); c.scale(0.3, 0.3); voiture(c, v, '#d9b45a', t); c.restore(); [[11, '#2f6fd0'], [42, '#d9452f']].forEach(([x, k], i) => { const l = 3 + 0.9 * Math.sin(t / 60 + i); c.fillStyle = k; c.fillRect(x - l, -26, l * 2, 25); for (let y = -25; y < -2; y += 3) boite(c, clair(k, 0.35), x - l, y + ((t / 80) % 3), l * 2, 0.9); }); for (let i = 0; i < 7; i++) { const p = (t / 1700 + i * 0.37) % 1; voile(c, 0.8 * (1 - p), () => rond(c, '#eafbff', 13 + ((i * 11) % 27), -4 - p * 20, 0.8 + (i % 3) * 0.5)); } } },
    salon: { mur: '#b8607f', enseigne: '#ffe3ec', lettres: '#8a2f52', store: null, fond: '#ffdfe6', dedans(c) { [10, 20, 30].forEach((x) => { coins(c, '#e6f3f4', x - 3.4, -27, 6.8, 9.4, 3.4); }); [10, 25].forEach((x) => { boite(c, '#8a2f52', x - 3, -14, 6, 5); boite(c, '#8a2f52', x - 3.6, -10, 7.2, 2); trait(c, '#a8a4a8', 1, x, -8, x, -6); }); c.fillStyle = '#c9ccd2'; c.beginPath(); c.arc(18.5, -16, 3.4, Math.PI, TAU); c.fill(); trait(c, '#a8a4a8', 0.8, 21.9, -16, 22.6, -6); },
      anime(c, t) { [10, 20, 30].forEach((x, j) => { for (let i = 0; i < 6; i++) { const a = Math.PI * (1 + i / 5); voile(c, (Math.floor(t / 420) + i + j) % 3 ? 1 : 0.35, () => rond(c, '#fff3c4', x + Math.cos(a) * 4, -23.4 + Math.sin(a) * 4, 0.55)); } }); } },
    restaurant: { mur: '#5a2430', enseigne: '#1f1a22', lettres: '#e8c26a', store: ['#7a1f2e', '#7a1f2e'], fond: '#ffce82', etoiles: 3, dedans(c) { forme(c, '#8a2434', 'M4-29.6 12-29.6Q10-18 4.6-13L4-13ZM34-29.6 26-29.6Q28-18 33.4-13L34-13Z'); [[12, 0], [26, 0]].forEach(([x]) => { forme(c, '#f7f1e4', `M${x - 5}-13 ${x + 5}-13 ${x + 4.2}-6 ${x - 4.2}-6Z`); trait(c, '#f1ece0', 0.9, x, -13, x, -16); trait(c, '#c9ccd2', 0.4, x + 3, -13, x + 3, -15.4); }); trait(c, '#d9b45a', 0.6, 19, -29.6, 19, -26); [16.6, 19, 21.4].forEach((x) => rond(c, '#fff0b8', x, -24.8, 1)); },
      anime(c, t) { [12, 26].forEach((x, i) => { const v = 0.8 + 0.25 * Math.sin(t / 70 + i * 3); halo(c, '#ffb84d', x, -17, 5, 0.5 * v); forme(c, '#ffe08a', `M${x}-${17.4 + v} ${x + 0.8}-16.4 ${x}-15.8 ${x - 0.8}-16.4Z`); }); } },
    galerie: { mur: '#d9d4c8', enseigne: '#26272d', lettres: '#f7f3ea', store: null, fond: '#fbf8f0', dedans(c) { boite(c, '#d9d2c2', VX, -9, VL, 3); boite(c, '#26272d', 7, -25, 11, 12); boite(c, '#e8dfc8', 7.8, -24.2, 9.4, 10.4); rond(c, '#d9452f', 11, -20, 2.4); boite(c, '#2f5fa8', 12.6, -19.4, 3.6, 4.6); trait(c, '#26272d', 0.7, 8.6, -15, 16.4, -22.6); boite(c, '#26272d', 22, -25, 9, 12); boite(c, '#f4c542', 22.8, -24.2, 7.4, 10.4); trait(c, '#26272d', 0.9, 22.8, -19, 30.2, -19); trait(c, '#26272d', 0.9, 26.4, -24.2, 26.4, -13.8); rond(c, '#d9302c', 19.6, -13.8, 0.7); },
      anime(c, t) { [12.5, 26.5].forEach((x, i) => voile(c, 0.2 + 0.05 * Math.sin(t / 900 + i), () => forme(c, '#ffe9a8', `M${x}-29.4 ${x + 6}-12 ${x - 6}-12Z`))); } },
    club: { mur: '#2a6a48', enseigne: '#f7f3ea', lettres: '#1f5236', store: ['#2f8a5a', '#f7f3ea'], fond: '#d6f0cf', dedans(c) { boite(c, '#7a5a3a', VX, -12, VL, 1.2); forme(c, '#e8b93f', 'M9-22 15-22Q15-16 12.8-15.4L12.8-13.4 14.2-13.4 14.2-12 9.8-12 9.8-13.4 11.2-13.4 11.2-15.4Q9-16 9-22Z'); trait(c, '#e8b93f', 0.8, 8.8, -21, 7.4, -20, 8.6, -17.6); trait(c, '#e8b93f', 0.8, 15.2, -21, 16.6, -20, 15.4, -17.6); forme(c, '#1f5236', 'M22-26 32-26 32-18Q31-14 27-12.6 23-14 22-18Z'); rond(c, '#f7f3ea', 27, -20, 3.4); [[27, -20, 1.2], [25, -22, 0.7], [29, -22, 0.7], [25.4, -17.8, 0.7], [28.8, -17.8, 0.7]].forEach(([x, y, r]) => rond(c, '#1f1a22', x, y, r)); for (let i = 0; i < 6; i++) boite(c, i % 2 ? '#f7f3ea' : '#2f8a5a', VX + i * 5, -9.6, 5, 2.6); },
      anime(c, t) { const p = (t / 2600) % 1; if (p < 0.25) voile(c, Math.sin(p * 4 * Math.PI) ** 2, () => { trait(c, '#ffffff', 0.5, 10, -20.4, 13, -20.4); trait(c, '#ffffff', 0.5, 11.5, -22, 11.5, -18.8); }); } },
    fondation: { mur: '#e6ddc8', enseigne: '#e6ddc8', lettres: '#7a2e3a', store: null, fond: '#ffe7c2', temple: 1, dedans(c) { boite(c, '#fbf6e8', 9, -22, 20, 10); boite(c, '#7a2e3a', 10, -21, 18, 1.4); trait(c, '#8d8778', 0.6, 11, -17.6, 24, -17.6); trait(c, '#8d8778', 0.6, 11, -15.4, 20, -15.4); trait(c, '#2f4468', 0.8, 21.6, -14, 23.4, -15.6, 24.6, -14, 27, -15.4); },
      anime(c, t) { const b = 1 + 0.12 * Math.max(0, Math.sin(t / 380)); c.save(); c.translate(27, -53.4); c.scale(b, b); forme(c, '#d9455f', 'M0 3.2C-6-1-3.4-4.6 0-1.8 3.4-4.6 6-1 0 3.2Z'); c.restore(); } },
  };
  function forme2(c, k, x, y) { c.fillStyle = k; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2.6, y - 1.6); c.lineTo(x + 2.6, y); c.lineTo(x, y + 1.6); c.fill(); }
  function texte(c, t, x, y, max, taille, k, police) { c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = taille; c.font = `${s}px ${police || 'Shrikhand, Georgia, serif'}`; const l = c.measureText(t).width; if (l > max) { s *= max / l; c.font = `${s}px ${police || 'Shrikhand, Georgia, serif'}`; } c.fillText(t, x, y); }

  // etat : 'ouvert' (à toi), 'vise' (le patron attend une offre) ou 'ferme'.
  function boutique(c, id, etat, nom, L, paliers) {
    const B = ETALS[id], allume = etat !== 'ferme', nuit = 0.12 + 0.2 * L.n, terni = etat === 'ouvert' ? 0 : etat === 'vise' ? 0.16 : 0.46, k = (x, plus = 0) => mele(x, L.ombre, Math.min(0.9, nuit + terni + plus));
    boite(c, k(B.mur), 0, -50, 54, 50); boite(c, k(B.mur, 0.18), 0, -4, 54, 4); boite(c, k(clair(B.mur, 0.15)), -0.6, -51.6, 55.2, 2.4); boite(c, k(B.mur, 0.12), 0, -49.2, 54, 0.8);
    if (B.temple) { forme(c, k('#f1ead8'), 'M-1-50 27-60.5 55-50Z'); forme(c, k('#d9cfb6'), 'M5-51 27-58.6 49-51Z'); }
    // vitrine et porte
    const vl = B.large ? 45 : VL; boite(c, k('#2a2f38'), VX - 1, VY - 1, vl + 2, VH + 2 + (B.large ? 6 : 0));
    if (allume) { c.save(); c.beginPath(); c.rect(VX, VY, vl, VH + (B.large ? 6 : 0)); c.clip(); boite(c, B.fond, VX, VY, vl, VH + 6); B.dedans(c); voile(c, etat === 'vise' ? 0.36 : 0.06, () => boite(c, L.ombre, VX, VY, vl, VH + 6)); voile(c, 0.16, () => forme(c, '#ffffff', 'M8-30 14-30 5-6-1-6ZM17-30 19-30 10-6 8-6Z')); c.restore(); }
    else rideau(c, k('#7d868c'), VX, VY, vl, VH + (B.large ? 6 : 0));
    if (!B.large) { boite(c, k('#2a2f38'), 38, -29, 12, 29); if (allume) { boite(c, mele(B.fond, L.ombre, etat === 'vise' ? 0.42 : 0.16), 39.4, -27.6, 9.2, 25); boite(c, k('#2a2f38'), 39.4, -13, 9.2, 1); rond(c, '#d9b45a', 47.2, -14.6, 0.6); } else rideau(c, k('#7d868c'), 39.2, -28, 9.6, 27); }
    if (B.temple) [1.4, 35, 50].forEach((x) => { boite(c, k('#f1ead8'), x, -47, 3, 47); boite(c, k('#f1ead8'), x - 0.7, -3, 4.4, 3); boite(c, k('#f1ead8'), x - 0.7, -48.4, 4.4, 2); });
    // store rayé
    if (B.store) { const n = 9, l = 54 / n; for (let i = 0; i < n; i++) { c.fillStyle = k(B.store[i % 2], i % 2 ? 0.04 : 0); c.beginPath(); c.moveTo(i * l, -36.6); c.lineTo((i + 1) * l, -36.6); c.lineTo((i + 1) * l, -30.6); c.arc((i + 0.5) * l, -30.6, l / 2, 0, Math.PI); c.fill(); } voile(c, 0.25, () => boite(c, L.ombre, 0, -36.6, 54, 1.2)); }
    // enseigne
    if (!B.temple) boite(c, k(B.enseigne, etat === 'ouvert' ? -0.1 : 0.1), 2, -47.4, 50, 9.6);
    texte(c, nom, 27, B.temple ? -44.6 : -42.3, 46, 7, etat === 'ouvert' && paliers >= 4 ? '#e8b93f' : k(B.lettres, etat === 'ferme' ? 0.1 : -0.12));
    if (B.etoiles && allume) for (let i = 0; i < 3; i++) etoile(c, '#e8c26a', 20 + i * 7, -54.4, 2.2);
    if (etat === 'ferme') { c.strokeStyle = mele(L.accent, L.ombre, 0.35); c.lineWidth = 0.9; c.lineJoin = 'round'; c.beginPath(); c.moveTo(9, -12); c.bezierCurveTo(10, -22, 15, -22, 14, -13); c.bezierCurveTo(16, -20, 21, -20, 19, -12); c.lineTo(24, -17); c.lineTo(26, -11); c.stroke(); }
    if (etat === 'ouvert') { const n = paliers * 4; for (let i = 0; i < n; i++) { const p = (i + 0.5) / n; rond(c, '#fff0b8', 2 + p * 50, -48.2, 0.75); } }
    // la lumière déborde sur le trottoir
    if (allume) voile(c, etat === 'vise' ? 0.14 : 0.34, () => { const g = c.createLinearGradient(0, 0, 0, 6); g.addColorStop(0, B.fond); g.addColorStop(1, B.fond + '00'); c.fillStyle = g; c.beginPath(); c.moveTo(VX, 0); c.lineTo(50, 0); c.lineTo(56, 6); c.lineTo(-2, 6); c.fill(); });
  }
  function rideau(c, k, x, y, l, h) { boite(c, k, x, y, l, h); for (let i = 1.6; i < h; i += 2) boite(c, fonce(k, 0.2), x, y + i, l, 0.55); boite(c, fonce(k, 0.35), x, y + h - 1.2, l, 1.2); }
  function etoile(c, k, x, y, r) { c.fillStyle = k; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.fill(); }
  const animer = (c, id, t, ville) => ETALS[id].anime(c, t, ville);

  // Le garage : on y voit les véhicules achetés, et l'hélicoptère sur le toit.
  const GARAGE = 104;
  function garage(c, S, L, vehicules) {
    const k = (x, plus = 0) => mele(x, L.ombre, 0.14 + 0.2 * L.n + plus), eus = ['scooter', 'berline', 'camion', 'blinde'].filter((id) => vehicules[id]), plein = eus.length || vehicules.helico;
    boite(c, k('#6a6f78'), 0, -54, GARAGE, 54); boite(c, k('#7f858f'), -0.8, -55.6, GARAGE + 1.6, 2.6); boite(c, k('#6a6f78', 0.2), 0, -4, GARAGE, 4);
    boite(c, k(plein ? L.accent : '#565b64', plein ? 0 : 0.2), 30, -51, 44, 9); texte(c, 'Garage', 52, -46.2, 40, 7, plein ? k('#1b1518') : k('#8d9298', 0.2));
    boite(c, '#1d2129', 5, -38, GARAGE - 10, 38);
    if (!plein) { rideau(c, k('#7d868c'), 5, -38, GARAGE - 10, 37); return; }
    const g = c.createLinearGradient(0, -38, 0, 0); g.addColorStop(0, '#ffe2a0'); g.addColorStop(1, '#8a6a3f'); voile(c, 0.75, () => { c.fillStyle = g; c.fillRect(5, -38, GARAGE - 10, 38); }); [22, 52, 82].forEach((x) => { boite(c, '#fff3cf', x - 7, -37.4, 14, 1.3); }); boite(c, '#5a4630', 5, -5, GARAGE - 10, 5);
    const places = { camion: [30, 0.36, -2.2], blinde: [76, 0.31, -2.2], berline: [42, 0.32, -0.4], scooter: [84, 0.36, -0.2] };
    ['camion', 'blinde', 'berline', 'scooter'].filter((id) => vehicules[id]).forEach((id) => { const [x, e, y] = places[id], n = Math.min(id === 'scooter' ? 3 : 2, vehicules[id]); for (let i = n - 1; i >= 0; i--) { c.save(); c.translate(x + i * (id === 'scooter' ? 6 : 5), y - i * 1.6); c.scale(e, e); if (i) c.globalAlpha *= 0.75; vehicule(c, id, S.ville, 0); c.restore(); } });
  }

  // ---- Véhicules : 100 de long, l'avant à droite -------------------------
  function roue(c, x, r, ville, t, jante = '#c9ccd2') { rond(c, '#16171c', x, -r, r); if (ville === 'chicago') { rond(c, '#e8dcbc', x, -r, r * 0.68); for (let i = 0; i < 4; i++) { const a = t / 90 + i * Math.PI / 4; trait(c, '#5b3a24', 0.8, x - Math.cos(a) * r * 0.62, -r - Math.sin(a) * r * 0.62, x + Math.cos(a) * r * 0.62, -r + Math.sin(a) * r * 0.62); } } else { rond(c, jante, x, -r, r * 0.52); rond(c, '#4a4e57', x, -r, r * 0.2); const a = t / 90; trait(c, '#4a4e57', 0.8, x - Math.cos(a) * r * 0.5, -r - Math.sin(a) * r * 0.5, x + Math.cos(a) * r * 0.5, -r + Math.sin(a) * r * 0.5); } }
  const lueur = (c, l, t) => { voile(c, 0.55 + 0.15 * Math.sin(t / 120), () => { rond(c, '#8ff0ff', 0, -3, l, 2.4); }); halo(c, '#8ff0ff', 0, -2, l * 0.7, 0.35); };
  const phares = (c, x, y, k = '#fff3cf') => { rond(c, k, x, y, 1.6, 2); halo(c, k, x + 3, y, 12, 0.45); voile(c, 0.16, () => forme(c, k, `M${x} ${y - 1.6} ${x + 60} ${y - 6} ${x + 60} ${y + 17} ${x} ${y + 1.6}Z`)); };
  function voiture(c, ville, k, t = 0, o = {}) {
    const vitre = o.nuit ? '#33404c' : '#9fc3cf', s = fonce(k, 0.24);
    if (ville === 'chicago') {
      forme(c, k, 'M-45-12-45-26-42-46Q-41-49.4-37-49.4L9-49.4Q12.6-49.4 13.6-46L17-29 43-28.4Q46-28 46-24L46-12Z'); forme(c, vitre, 'M-39-45-22-45-22-30-41-30ZM-18-45-3-45-3-30-18-30ZM1-45 9.6-45 12.6-30 1-30Z'); boite(c, s, -45, -15, 91, 3); forme(c, s, 'M-45-10Q-43-23-30-23-17-23-15-10ZM17-10Q19-23 32-23 45-23 47-10Z'); boite(c, '#d9b45a', 44, -30, 1.4, 4); [-30, 32].forEach((x) => roue(c, x, 9.4, ville, t)); if (!o.eteint) phares(c, 47, -25);
    } else if (ville === 'miami') {
      forme(c, k, 'M-49-9-49-19Q-48-25-41-26L-18-27-13-23.6 14-23.6 20-26.4 44-22.4Q50-21 50-15L50-9Z'); forme(c, '#5b2f3a', 'M-13-23.6-11-30-5-30-4-23.6ZM2-23.6 4-30 9-30 10-23.6Z'); trait(c, '#e6f6f8', 1.2, 19, -26.4, 9, -37); boite(c, s, -49, -13, 99, 2); boite(c, clair(k, 0.35), -47, -19, 92, 1.1); [-30, 31].forEach((x) => roue(c, x, 8.6, ville, t, '#f7f3ea')); if (!o.eteint) phares(c, 49, -18);
      if (o.conducteur) { rond(c, '#c98d62', -1, -36, 4, 5); forme(c, '#33313c', 'M-6-24-5-31 3-31 4-24Z'); }
    } else if (ville === 'neoparis') {
      lueur(c, 40, t); c.save(); c.translate(0, -7 + Math.sin(t / 300) * 0.8); forme(c, k, 'M-47-8Q-52-15-45-21-32-24-24-26-12-39 4-39 22-39 31-25 45-22 50-14 50-8 44-6L-40-6Q-45-6-47-8Z'); forme(c, '#a8f0ff', 'M-18-26Q-10-35.6 3-35.6 18-35.6 25-25Z'); trait(c, '#ff8ad1', 1.2, -44, -13, 46, -13); if (!o.eteint) phares(c, 48, -13, '#dffcff'); c.restore();
    } else if (ville === 'tokyo') {
      forme(c, k, 'M-49-9-49-21Q-48-26-42-27L-31-28-21-40Q-19-42-15-42L9-42Q13-42 15-40L26-28 45-26Q50-25 50-20L50-9Z'); forme(c, vitre, 'M-26-28.4-18-38.6-4-38.6-4-28.4ZM-1-28.4-1-38.6 9-38.6Q12-38.6 13.6-37L20.6-28.4Z'); boite(c, s, -49, -13, 99, 2.2); if (o.taxi) { boite(c, '#ffd35c', -8, -46.4, 10, 4.6); boite(c, '#f7f3ea', -49, -21, 99, 3.4); } [-30, 31].forEach((x) => roue(c, x, 8.4, ville, t)); if (!o.eteint) phares(c, 49, -20);
    } else {
      forme(c, k, 'M-48-9-48-22Q-47-27-43-28L-37-40Q-36-43-31-43L6-43Q11-43 14-40L25-28 43-25.6Q49-24 49-19L49-9Z'); forme(c, vitre, 'M-39-28.6-34-39.4-15-39.4-15-28.6ZM-12-28.6-12-39.4 5-39.4Q9-39.4 11-37.4L19-28.6Z'); boite(c, s, -48, -14, 97, 2.6); boite(c, fonce(k, 0.5), 46, -16, 4, 4); trait(c, s, 0.7, -13.5, -28, -13.5, -10); [-29, 30].forEach((x) => roue(c, x, 8.8, ville, t)); if (!o.eteint) phares(c, 48, -20.6);
    }
    if (!o.eteint) { rond(c, '#ff4a3c', -48, -20, 1.2, 1.8); }
    if (o.police) { boite(c, '#2f5fd0', -6, ville === 'chicago' ? -52 : ville === 'miami' ? -40 : -46, 6, 3.4); boite(c, '#e0452c', 0, ville === 'chicago' ? -52 : ville === 'miami' ? -40 : -46, 6, 3.4); if (ville === 'miami') { trait(c, '#22242c', 1, -4, -26, -4, -38); trait(c, '#22242c', 1, 4, -26, 4, -38); } const clairs = ville === 'marseille'; if (clairs) boite(c, '#2f5fa8', -47, -21.6, 95, 6.6); texte(c, 'Police', -6, -18, 26, 6, '#f7f3ea', 'Archivo, sans-serif'); }
  }
  const POLICE = { marseille: '#e9ecef', chicago: '#23262e', miami: '#2f5f8a', tokyo: '#26282f', neoparis: '#3a5fb0' };
  function vehicule(c, id, ville, t = 0, o = {}) {
    const vole = ville === 'neoparis';
    if (id === 'berline') { voiture(c, ville, ville === 'miami' ? '#f3ead9' : ville === 'neoparis' ? '#2b2f52' : '#22242c', t, { eteint: 1, ...o }); return; }
    if (id === 'scooter') {
      c.save(); if (vole) { lueur(c, 14, t); c.translate(0, -5 + Math.sin(t / 260)); } const k = o.dore ? '#e8b93f' : ville === 'chicago' ? '#7a2e2b' : ville === 'miami' ? '#5ce0d2' : ville === 'tokyo' ? '#f1ece0' : ville === 'neoparis' ? '#ff8ad1' : '#c94f3d';
      if (!vole) { roue(c, -15, 6, ville === 'chicago' ? 'chicago' : 'x', t); roue(c, 16, 6, ville === 'chicago' ? 'chicago' : 'x', t); }
      if (ville === 'chicago') { trait(c, k, 3, -15, -6, -5, -17, 8, -17, 16, -6); forme(c, k, 'M-3-22 9-22 11-17-4-16Z'); forme(c, '#2a1a16', 'M-15-19-4-20-4-17-13-16Z'); trait(c, '#c9ccd2', 1.4, 16, -6, 10, -24, 6, -26); boite(c, '#5d6168', -5, -14, 9, 8); }
      else { forme(c, k, 'M-23-9Q-23-19-12-20L-2-20Q0-19 0-13L0-8 9-8 13-24Q14-26.6 16.6-26L18-25 19-12Q24-11 24-7L21-7Q19-11 14-9L12-4-6-4Q-8-12-15-12-21-12-22-6Z'); forme(c, '#22242c', 'M-17-22-3-22.6-2-20-16-19.6Z'); trait(c, '#22242c', 1.6, 15, -26, 13, -31, 9, -32); rond(c, '#fff3cf', 18, -24, 1.5, 1.9); }
      c.restore(); return;
    }
    if (id === 'camion') {
      if (ville === 'miami') { forme(c, '#f7f3ea', 'M-50-16 50-20Q38-6 26-5L-42-5Q-49-8-50-16Z'); forme(c, '#ff7f8d', 'M-50-13 45-15 40-10-49-9Z'); forme(c, '#9fc3cf', 'M4-19 10-28 14-28 14-19.4Z'); forme(c, '#33313c', 'M-46-16-40-24-34-24-33-17Z'); return; }
      const k = ville === 'chicago' ? '#6a4a2f' : ville === 'tokyo' ? '#e8ebe6' : ville === 'neoparis' ? '#3a4470' : '#d9d4c4'; if (vole) { lueur(c, 44, t); c.translate(0, -6); }
      boite(c, k, -52, -52, 68, 43); boite(c, fonce(k, 0.16), -52, -13, 68, 4); [-38, -24, -10, 4].forEach((x) => trait(c, fonce(k, 0.14), 0.8, x, -51, x, -13)); forme(c, ville === 'chicago' ? '#3a2a20' : '#a8472f', 'M18-9 18-44Q18-46 21-46L34-46Q37-46 39-42L45-27 50-25Q52-24 52-21L52-9Z'); forme(c, '#9fc3cf', 'M23-41 33-41 39-28 23-28Z'); if (!vole) [-36, 36].forEach((x) => roue(c, x, 9, ville, t)); return;
    }
    if (id === 'blinde') {
      const k = ville === 'neoparis' ? '#2b3a6a' : '#1f2229'; if (vole) { lueur(c, 38, t); c.translate(0, -6); }
      forme(c, k, ville === 'chicago' ? 'M-54-11-54-26-50-46Q-49-49-45-49L20-49Q24-49 25-46L28-29 52-28Q55-28 55-24L55-11Z' : 'M-50-11-50-30-46-50Q-45-53-41-53L12-53Q16-53 18-50L26-33 46-31Q51-30 51-25L51-11Z'); forme(c, '#51606b', ville === 'chicago' ? 'M-47-45-20-45-20-30-49-30ZM-16-45 2-45 2-30-16-30ZM6-45 20-45 23-30 6-30Z' : 'M-42-49-14-49-14-34-45-34ZM-10-49 11-49 18.6-34-10-34Z'); boite(c, '#3a3f49', -50, -18, 101, 4); boite(c, '#8d9298', 47, -17, 6, 5); if (!vole) [-31, 32].forEach((x) => roue(c, x, 10.4, ville, t)); return;
    }
    if (id === 'helico') {
      if (ville === 'chicago') { trait(c, '#3a2a20', 1.2, -8, -16, -8, -34); trait(c, '#3a2a20', 1.2, 18, -16, 18, -34); forme(c, '#c9a35a', 'M-48-20Q-20-26 26-24 34-22 34-16 30-9 16-9-20-11-48-17Z'); boite(c, '#a8302c', -18, -36, 46, 3); boite(c, '#a8302c', -18, -13, 46, 3); forme(c, '#a8302c', 'M-50-20-54-32-46-32-40-20Z'); rond(c, '#16171c', 10, -4, 4); voile(c, 0.4, () => rond(c, '#e8dcbc', 36, -16, 1.4, 12)); return; }
      if (vole) { lueur(c, 34, t); c.save(); c.translate(0, -7); forme(c, '#dfe8f4', 'M-44-10Q-40-26-10-28 28-28 48-10 20-4-44-10Z'); forme(c, '#8ff0ff', 'M10-25Q28-23 40-13L16-14Z'); forme(c, '#6a7ab0', 'M-44-10-50-32-38-30-26-24Z'); c.restore(); return; }
      forme(c, '#22242c', 'M-10-12Q-14-32 8-34 28-34 34-18 34-10 22-9L0-9Q-8-9-10-12Z'); forme(c, '#9fc3cf', 'M14-31Q28-30 31-18L14-18Z'); forme(c, '#22242c', 'M-8-26-50-26-52-34-47-34-44-29-8-31Z'); trait(c, '#22242c', 1.3, -8, -3, 30, -3); trait(c, '#22242c', 1.2, 2, -9, 0, -3); trait(c, '#22242c', 1.2, 22, -9, 24, -3); trait(c, '#22242c', 1.6, 10, -34, 10, -39);
      const l = o.vol ? 46 : 46 * Math.abs(Math.cos(t / 700)) + 4; voile(c, o.vol ? 0.5 : 1, () => trait(c, '#22242c', 1.6, 10 - l, -39, 10 + l, -39));
    }
  }

  // ---- Mobilier et sol ---------------------------------------------------
  function lampadaire(c, L, ville, t = 0) {
    const k = mele(L.ombre, '#000000', 0.25), h = 134;
    if (ville === 'chicago') { boite(c, k, -1.4, -h + 12, 2.8, h - 12); boite(c, k, -3.4, -5, 6.8, 5); [-10, 10].forEach((x) => { c.strokeStyle = k; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -h + 22); c.quadraticCurveTo(x, -h + 24, x, -h + 14); c.stroke(); }); [[-10, -h + 9], [10, -h + 9], [0, -h + 6]].forEach(([x, y]) => { halo(c, L.lampe, x, y, 26, 0.35); rond(c, clair(L.lampe, 0.3), x, y, 4.2); }); return [0, -h + 8]; }
    if (ville === 'neoparis') { boite(c, k, -1.2, -h, 2.4, h); trait(c, '#8ff0ff', 0.8, 0, -h + 4, 0, -12); c.strokeStyle = '#8ff0ff'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(0, -h, 9, 2.8, 0, 0, TAU); c.stroke(); halo(c, '#8ff0ff', 0, -h, 34, 0.45); return [0, -h]; }
    boite(c, k, -1.4, -h + 6, 2.8, h - 6); boite(c, k, -2.8, -8, 5.6, 8); c.strokeStyle = k; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -h + 7); c.quadraticCurveTo(0, -h - 4, 14, -h - 3); c.stroke(); coins(c, k, 12, -h - 5, 13, 3.6, 1.4); boite(c, clair(L.lampe, 0.35), 13.4, -h - 1.6, 10.2, 1.2); halo(c, L.lampe, 18.5, -h, 36, 0.5); return [18.5, -h];
  }
  // La flaque de lumière et le cône, dessinés par-dessus le décor mais sous les gens.
  function cone(c, L, x, h) { voile(c, 0.1 + 0.1 * L.n, () => { const g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, L.lampe); g.addColorStop(1, L.lampe + '22'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 5, -h); c.lineTo(x + 5, -h); c.lineTo(x + 40, 2); c.lineTo(x - 40, 2); c.fill(); }); voile(c, 0.2 + 0.14 * L.n, () => rond(c, L.lampe, x, 1, 41, 5.4)); }
  const MOBILIER = {
    marseille(c, L) { const k = (x) => mele(x, L.ombre, 0.2 + 0.2 * L.n); boite(c, k('#c9ccd0'), -13, -84, 26, 84); boite(c, k('#7fb0c0'), -10.6, -78, 21.2, 62); trait(c, k('#c9ccd0'), 1, 0, -78, 0, -16); boite(c, k('#33475a'), -14, -89, 28, 6.4); texte(c, 'Téléphone', 0, -85.6, 24, 5, k('#eef4f6'), 'Archivo, sans-serif'); boite(c, k('#33475a'), -9, -56, 8, 14); trait(c, k('#22242c'), 1.6, -8, -54, -8, -45); voile(c, 0.2, () => forme(c, '#ffffff', 'M2-78 8-78-2-16-8-16Z')); },
    chicago(c, L) { const k = (x) => mele(x, L.ombre, 0.12 + 0.2 * L.n); boite(c, k('#a8302c'), -6, -26, 12, 26); c.fillStyle = k('#a8302c'); c.beginPath(); c.arc(0, -26, 6, Math.PI, TAU); c.fill(); boite(c, k('#7a1f1c'), -8, -3.4, 16, 3.4); boite(c, k('#7a1f1c'), -7, -26.6, 14, 2.4); rond(c, k('#c9a35a'), -7.4, -17, 2.4); rond(c, k('#c9a35a'), 7.4, -17, 2.4); rond(c, k('#c9a35a'), 0, -16, 2.6); },
    miami(c, L) { const k = (x) => mele(x, L.ombre, 0.1 + 0.2 * L.n); [[0, '#ffe08a'], [7, '#5ce0d2']].forEach(([x, q]) => { c.save(); c.translate(x, 0); c.rotate(0.06); coins(c, k(q), -4.4, -66, 8.8, 66, 5); boite(c, k('#ff7f8d'), -0.8, -64, 1.6, 62); c.restore(); }); },
    tokyo(c, L) { const k = (x) => mele(x, L.ombre, 0.08 + 0.16 * L.n); boite(c, k('#c22a34'), -15, -76, 30, 76); boite(c, '#fdf3ea', -12, -71, 24, 36); for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) coins(c, ['#2f8f94', '#e8b13f', '#c22a34', '#5a8a4a', '#2f4468'][(i * 2 + j) % 5], -10.6 + j * 4.4, -69 + i * 11.4, 3.2, 7.6, 0.8); boite(c, k('#7a1822'), -12, -30, 24, 10); boite(c, k('#1b1518'), -10, -16, 20, 9); halo(c, '#fff5ee', 0, -52, 40, 0.3); },
    neoparis(c, L) { boite(c, mele('#6a7ab0', L.ombre, 0.4), -8, -10, 16, 10); voile(c, 0.5, () => forme(c, '#8ff0ff', 'M-6-10 6-10 14-66-14-66Z')); c.strokeStyle = '#dffcff'; c.lineWidth = 1; c.beginPath(); c.arc(0, -46, 9, 0, TAU); c.moveTo(-9, -46); c.lineTo(9, -46); c.moveTo(0, -55); c.ellipse(0, -46, 4, 9, 0, -Math.PI / 2, Math.PI * 1.5); c.stroke(); },
  };
  function banc(c, L) { const k = (x) => mele(x, L.ombre, 0.2 + 0.2 * L.n); [-20, 20].forEach((x) => boite(c, k('#33363f'), x - 1.2, -26, 2.4, 26)); [-19, -25, -31].forEach((y) => boite(c, k('#8a5a34'), -25, y - (y < -20 ? 6 : 0), 50, 3.4)); }
  function poubelle(c, L) { const k = (x) => mele(x, L.ombre, 0.2 + 0.2 * L.n); forme(c, k('#4a5f58'), 'M-8-26 8-26 6.6 0-6.6 0Z'); boite(c, k('#5f766e'), -9, -28.6, 18, 3.4); [-4, 0, 4].forEach((x) => trait(c, k('#3a4c46'), 0.8, x, -24, x * 0.86, -2)); }

  const X = { hasard, boite, coins, voile, halo, texte, etoile, lumiere, ciel, PAYSAGES, palmier, projet, rangee, ETALS, boutique, animer, rideau, garage, GARAGE, voiture, vehicule, POLICE, lampadaire, cone, MOBILIER, banc, poubelle };
  racine.Decor = X;
})(window);
