/* L'affiche : la ville se construit avec l'empire. Un milieu ouvert = une rangée d'immeubles,
   chaque niveau acheté allume des fenêtres. */
(function (racine) {
  'use strict';
  const M = racine.Moteur;
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  let cv, ctx, fond, cleFond = '', W = 0, HT = 0;

  function hasard(g) { let s = g % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const melange = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join()})`; };

  function init(canvas) {
    cv = canvas; ctx = cv.getContext('2d'); fond = document.createElement('canvas');
    const tailler = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      W = r.width; HT = r.height; cv.width = fond.width = W * d; cv.height = fond.height = HT * d;
      ctx.setTransform(d, 0, 0, d, 0, 0); fond.getContext('2d').setTransform(d, 0, 0, d, 0, 0); cleFond = '';
    };
    new ResizeObserver(tailler).observe(cv); tailler();
    document.fonts.ready.then(() => { cleFond = ''; });
  }

  function dessinerFond(S) {
    const c = fond.getContext('2d'), st = getComputedStyle(document.documentElement);
    const v = (n) => st.getPropertyValue('--' + n).trim();
    const ciel = v('ciel'), horizon = v('horizon'), soleil = v('soleil'), ombre = v('ombre');
    const g = c.createLinearGradient(0, 0, 0, HT * 0.8);
    g.addColorStop(0, ciel); g.addColorStop(0.45, ciel); g.addColorStop(1, horizon);
    c.fillStyle = g; c.fillRect(0, 0, W, HT);
    c.fillStyle = soleil; c.beginPath(); c.arc(W * 0.7, HT * 0.52, Math.min(W, HT) * 0.17, 0, 7); c.fill();
    const base = HT * 0.8;
    for (let m = 7; m >= 0; m--) {
      if (m > S.rang) continue;
      const mil = M.D.MILIEUX[m], r = hasard(971 * (m + 1) + S.ville.length * 131), prof = m / 7;
      const teinte = melange(ombre, horizon, 0.12 + prof * 0.5), lum = Math.min(1, M.niveauMilieu(S, mil.id) / 200);
      const large = 34 + (1 - prof) * 34, sol = base - m * HT * 0.012, plafond = HT * (0.085 + 0.045 * m);
      let x = -r() * large;
      while (x < W) {
        const l = large * (0.7 + r() * 0.7), h = plafond * (0.5 + r() * 0.7);
        c.fillStyle = teinte; c.fillRect(x, sol - h, l + 1, h + HT);
        const toit = r();
        if (toit > 0.75) c.fillRect(x + l * 0.45, sol - h - 14, 2.5, 14);
        else if (toit > 0.5) c.fillRect(x + l * 0.2, sol - h - 6, l * 0.4, 6);
        for (let wy = sol - h + 7; wy < sol - 4; wy += 11) for (let wx = x + 6; wx < x + l - 7; wx += 10) {
          if (r() < 0.04 + lum * 0.75) { c.fillStyle = soleil; c.globalAlpha = 0.55 + 0.4 * (1 - prof); c.fillRect(wx, wy, 4.5, 5.5); c.globalAlpha = 1; }
        }
        x += l + (r() > 0.8 ? 5 : 0);
      }
    }
    // la rue
    c.fillStyle = ombre; c.fillRect(0, base, W, HT - base);
    lampadaire(c, W * 0.16, base + HT * 0.03, HT * 0.17, soleil, ombre);
    personnage(c, W * 0.34, base + HT * 0.035, HT * 0.2, S.rang, melange(ombre, '#000000', 0.45), soleil);
    if (S.justice === 'cellule') {
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, HT);
      c.fillStyle = ombre; for (let x = W / 14; x < W; x += W / 7) c.fillRect(x - 7, 0, 14, HT);
      c.fillRect(0, HT * 0.5, W, 16);
    }
  }
  function lampadaire(c, x, y, h, lum, ombre) {
    const g = c.createRadialGradient(x + 18, y - h, 2, x + 18, y - h, h * 0.8);
    g.addColorStop(0, lum); g.addColorStop(1, 'transparent');
    c.globalAlpha = 0.4; c.fillStyle = g; c.fillRect(x - h, y - h * 2, h * 2.4, h * 2); c.globalAlpha = 1;
    c.strokeStyle = ombre; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.quadraticCurveTo(x, y - h - 10, x + 18, y - h - 6); c.stroke();
    c.fillStyle = lum; c.fillRect(x + 12, y - h - 5, 14, 5);
  }
  // La silhouette s'habille avec le grade : capuche, chapeau, manteau, canne, cigare.
  function personnage(c, x, y, h, rang, noir, braise) {
    const u = h / 100; c.save(); c.translate(x, y); c.scale(u, u); c.fillStyle = noir; c.strokeStyle = noir; c.lineCap = 'round';
    c.fillRect(-12, -46, 10, 46); c.fillRect(2, -46, 10, 46); c.fillRect(-15, -4, 13, 4); c.fillRect(2, -4, 13, 4);
    c.beginPath(); c.moveTo(-17, -76); c.quadraticCurveTo(0, -84, 17, -76); const bas = rang >= 5 ? -14 : -40, ev = rang >= 5 ? 21 : 15;
    c.lineTo(ev, bas); c.lineTo(-ev, bas); c.fill();
    c.lineWidth = 8; c.beginPath(); c.moveTo(-16, -72); c.lineTo(-21, -44); c.moveTo(16, -72); c.lineTo(rang >= 7 ? 25 : 20, -45); c.stroke();
    c.beginPath(); c.arc(0, -89, 9, 0, 7); c.fill();
    if (rang < 3) { c.beginPath(); c.moveTo(-12, -78); c.quadraticCurveTo(-14, -102, 0, -103); c.quadraticCurveTo(14, -102, 12, -78); c.fill(); }
    else { c.beginPath(); c.ellipse(0, -94, 18, 3.5, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-10, -94); c.lineTo(-8, -107); c.quadraticCurveTo(0, -103, 8, -107); c.lineTo(10, -94); c.fill(); }
    if (rang >= 7) { c.lineWidth = 2.5; c.beginPath(); c.moveTo(26, -44); c.lineTo(30, 0); c.stroke(); }
    if (rang >= 4) { c.lineWidth = 2; c.beginPath(); c.moveTo(7, -86); c.lineTo(16, -85); c.stroke(); c.fillStyle = braise; c.beginPath(); c.arc(17, -85, 1.8, 0, 7); c.fill(); }
    c.restore();
  }

  function dessiner(S, temps) {
    if (!W) return;
    const cle = [S.ville, S.rang, S.justice, W, HT, ...M.D.MILIEUX.map((m) => Math.floor(M.niveauMilieu(S, m.id) / 5))].join();
    if (cle !== cleFond) { dessinerFond(S); cleFond = cle; }
    ctx.drawImage(fond, 0, 0, W, HT);
    if (S.justice || S.chaleur < 60) return;
    // La police approche : lueurs bleues et rouges au ras de la rue.
    const force = (S.chaleur - 60) / 40 * 0.5, alt = !calme.matches && Math.floor(temps / 700) % 2;
    [[alt ? W * 0.95 : W * 0.05, '80,130,255'], [alt ? W * 0.05 : W * 0.95, '255,70,60']].forEach(([x, rgb]) => {
      const g = ctx.createRadialGradient(x, HT * 0.8, 0, x, HT * 0.8, W * 0.6);
      g.addColorStop(0, `rgba(${rgb},${force})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, HT);
    });
  }
  racine.Scene = { init, dessiner };
})(window);
