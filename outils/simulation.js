/* Un joueur automatique qui achète ce qui se rembourse le plus vite : sert à régler l'équilibrage.
   Usage : node outils/simulation.js [heures max par génération] [générations] */
const M = require('../js/moteur.js');
const HMAX = Number(process.argv[2] || 60), GEN = Number(process.argv[3] || 3);
let graine = Number(process.env.GRAINE || 7); const rng = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const ORDRE = ['marseille', 'chicago', 'miami', 'tokyo', 'neoparis'];
function jouer(S) {
  for (let i = 0; i < 40; i++) {
    let best = null, bv = 0;
    for (const a of M.AFFAIRES) {
      if (a.rang > S.rang) break;
      const n = M.niv(S, a.id), avant = M.revenuAffaire(S, a);
      for (const q of [1, 'palier']) {
        const l = M.lotAffaire(S, a.id, q); S.affaires[a.id] = n + l.k;
        const v = (M.revenuAffaire(S, a) - avant) / l.cout; S.affaires[a.id] = n;
        if (v > bv && l.cout < Math.max(S.sale, M.revenu(S) * 120)) { bv = v; best = { a, q, l }; }
      }
    }
    if (M.capacite(S) < M.revenu(S) * S.part) {
      const f = M.FACADES.filter((x) => x.rang <= S.rang).sort((x, y) => y.cap * 2 / M.lotFacade(S, y.id, 1).cout - x.cap * 2 / M.lotFacade(S, x.id, 1).cout)[0];
      if (M.lotFacade(S, f.id, 1).cout < S.sale) { M.acheterFacade(S, f.id, 1); continue; }
    }
    if (!best || !M.acheterAffaire(S, best.a.id, best.q)) break;
  }
  for (const d of M.decisionsEnAttente(S)) M.decider(S, d.cle, Math.floor(rng() * d.choix.length), rng);
  if (!process.env.IMPRUDENT && S.dossier > 60) M.nettoyer(S);
  for (const p of M.D.PRODUITS) if (M.coutProduit(S, p.id) < M.coutRang(S) * 0.1) M.debloquerProduit(S, p.id);
  const connus = M.D.PRODUITS.filter((p) => M.connait(S, p.id)), chaud = M.cibleChaleur(S) > 95;
  for (const q of M.quartiers(S)) M.vendre(S, q.id, chaud ? 'herbe' : connus.slice().sort((x, y) => M.gainQuartier(q.id, y.id) - M.gainQuartier(q.id, x.id))[0].id);
  M.monter(S);
  for (const h of M.D.HOMMES) if (!S.hommes[h.id] && M.coutHomme(S, h.id) < M.coutRang(S) * 0.3) M.recruter(S, h.id);
  for (const a of M.AFFAIRES) if (M.coutAmelio(S, a.id) < Math.min(M.coutRang(S), 1e99) * 0.1) M.ameliorer(S, a.id);
  if (M.cibleChaleur(S) > 90) for (const c of M.CONTACTS) if (c.rang <= S.rang && M.coutContact(S, c.id) < S.propre * 0.3) M.corrompre(S, c.id);
  if (S.evenement) M.choisir(S, Math.floor(rng() * M.defEvt(S.evenement.id).choix.length), rng);
}
let S = M.nouveau(), debut = 0;
for (let g = 1; g <= GEN; g++) {
  console.log(`Generation ${g} ${S.ville}`); let r = S.rang;
  while (S.t < HMAX * 3600 && S.rang < 8) {
    if (S.t < debut + 600) for (let i = 0; i < 6; i++) M.dealer(S);
    M.tick(S, 2, rng); jouer(S);
    if (S.justice) { const l = M.plaider(S, 'avocat', rng).libre; console.log(`  proces a ${(S.t / 60).toFixed(0)} min : ${l ? 'relaxe' : 'prison'}`); if (!l) { const t = S.t; S = M.purger(S, 'allies', rng); S.t = debut = t; S.prochainEvt = t + 90; S.prochainJackpot = t + 60; r = S.rang; } }
    if (S.rang !== r) { r = S.rang; console.log(`  rang ${r} a ${(S.t / 60).toFixed(1)} min, revenu ${M.revenu(S).toExponential(1)}, rafles ${S.rafles}, chaleur ${S.chaleur.toFixed(0)}, heritage ${M.pointsHeritage(S)}`); }
  }
  const N = M.passerLaMain(S, ORDRE[g] || 'marseille'); if (!N) { console.log('  bloque au rang', S.rang); break; }
  S = N; debut = 0; for (const a of ['nom', 'poigne', 'comptable', 'silence']) M.acheterAtout(S, a);
}
