const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js'), E = M.ECO;

test('grille complète et cohérente : tout a un prix, et plus cher rapporte plus dans un même milieu', () => {
  assert.equal(E.AFFAIRES.length, 24); E.AFFAIRES.forEach(([c, r], i) => { assert.ok(c > 0 && r > 0); if (i % 3) assert.ok(c > E.AFFAIRES[i - 1][0] && r > E.AFFAIRES[i - 1][1]); const jours = c / r; assert.ok(jours >= 3 && jours <= 620, 'remboursé en ' + jours); });
  for (const [l, t] of [[M.D.FACADES, E.FACADES], [M.D.HOMMES, E.HOMMES], [M.D.CONTACTS, E.CONTACTS], [M.D.PRODUITS, E.PRODUITS]]) assert.deepEqual(l.map((x) => x.id).sort(), Object.keys(t).sort());
  assert.equal(E.RANGS.length, 9); assert.equal(E.TRAIN.length, 9); assert.deepEqual(Object.keys(E.TAUX), M.D.VILLES.map((v) => v.id));
});

test('des montants réalistes, même pour un empire entièrement développé', () => {
  const S = M.nouveau(); M.AFFAIRES.slice(0, 3).forEach((a) => { S.affaires[a.id] = 25; }); assert.ok(M.revenuBase(S) * E.JOUR < 15000, 'petit dealer : moins de 15 000 F par jour');
  S.rang = S.rangMax = 8; S.zones.forEach((z) => { z.o = 'moi'; }); M.AFFAIRES.forEach((a) => { S.affaires[a.id] = 100; S.amelio[a.id] = 4; }); M.D.HOMMES.forEach((h) => { S.hommes[h.id] = { loyaute: 100 }; });
  M.decisionsEnAttente(S).forEach((d) => M.decider(S, d.cle, 0, () => 0)); const jour = M.revenuBase(S) * E.JOUR; assert.ok(jour < 1e9, 'tout au maximum : ' + jour);
});

test('une partie d\'avant garde son grade et repart avec des montants à l\'échelle', () => {
  const S = M.charger(JSON.stringify({ v: 1, rang: 4, rangMax: 4, sale: 3e15, propre: 2e14, gagne: 1e18, affaires: { rue0: 312, casse1: 12 }, amelio: { rue0: 6 }, facades: { laverie: 140 }, hommes: { momo: { loyaute: 70 } } }));
  assert.equal(S.rang, 4); assert.deepEqual(S.affaires, { rue0: 50, casse1: 12 }); assert.equal(S.amelio.rue0, 4); assert.equal(S.hommes.momo.loyaute, 70); assert.ok(S.sale > 0 && S.sale < 2e6); assert.ok(S.propre < M.coutRang(S));
  const T = M.charger(JSON.stringify({ ...S, affaires: { rue0: 80 } })); assert.equal(T.affaires.rue0, 80, 'une seule conversion');
});
