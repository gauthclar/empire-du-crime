const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js'), { chantiers: L, gestion: E } = M;
const oui = () => 0, non = () => 0.9999;
const base = (rang = 0) => { const S = M.nouveau(); S.rang = S.rangMax = rang; S.jours = 1000; S.propre = 1e15; M.Z.donner(S, 5); M.AFFAIRES.filter((a) => a.rang <= rang).forEach((a) => { S.affaires[a.id] = 100; }); return S; };
const fini = (S) => { S.t = Math.max(S.t, ...S.chantiers.map((c) => c.fin)); return L.passer(S); };

test('améliorer demande un niveau, une équipe et du temps', () => {
  const S = base(); S.affaires.rue0 = 9; assert.equal(L.ameliorer(S, 'rue0'), false); S.affaires.rue0 = 10; const p = S.propre, c = M.coutAmelio(S, 'rue0'), r = M.revenuBase(S);
  assert.ok(L.ameliorer(S, 'rue0')); assert.ok(Math.abs(p - S.propre - c) < 1); assert.equal(S.amelio.rue0, undefined, 'rien avant la fin'); assert.equal(M.revenuBase(S), r); assert.equal(L.attente(S), L.minutesAmelio(S, 'rue0') * 60);
  assert.equal(L.ameliorer(S, 'rue0'), false, 'déjà en travaux'); assert.equal(L.ameliorer(S, 'rue1'), false, 'une seule équipe'); assert.deepEqual(L.passer(S), []); assert.equal(fini(S).length, 1); assert.equal(S.amelio.rue0, 1); assert.equal(S.faits.chantiers, 1); assert.ok(M.revenuBase(S) > r);
  assert.equal(L.ameliorer(S, 'rue0'), false, 'la deuxième attend le niveau 25'); S.affaires.rue0 = 25; const avant = L.minutesAmelio(base(), 'rue0'); assert.ok(L.minutesAmelio(S, 'rue0') > avant); assert.ok(L.ameliorer(S, 'rue0'));
  S.amelio.rue1 = M.AMELIO_MAX; fini(S); assert.equal(L.ameliorer(S, 'rue1'), false, 'au maximum');
});

test('les équipes se partagent entre affaires et zones, et leur nombre suit le grade', () => {
  assert.deepEqual([0, 2, 3, 5, 6, 8].map((r) => L.equipes(base(r))), [1, 1, 2, 2, 3, 3]);
  const S = base(4); assert.ok(L.ameliorer(S, 'rue0')); assert.ok(E.amenager(S, 0, 'boxe')); assert.equal(E.amenager(S, 1, 'vente'), false); assert.equal(L.ameliorer(S, 'casse0'), false); assert.ok(L.attente(S) > 0);
  S.t = Math.min(...S.chantiers.map((c) => c.fin)); L.passer(S); assert.equal(L.attente(S), 0); assert.ok(L.ameliorer(S, 'casse0'));
});

test('un chantier avance en ton absence, en temps réel', () => {
  const S = base(1); S.amelio.rue0 = 3; assert.ok(L.ameliorer(S, 'rue0')); const m = L.minutesAmelio({ ...S }, 'rue0'); assert.ok(m >= 240, 'la dernière prend des heures'); const r = M.absence(S, m * 60, non); assert.deepEqual(r.finis.length, 1); assert.equal(S.amelio.rue0, 4);
});

test('grands projets : au bon grade, un seul à la fois, sans prendre d\'équipe, et leur effet est réel', () => {
  assert.equal(L.batir(base(5), 'stade'), false);
  for (const p of M.L.PROJETS) {
    const S = base(6), avant = { cap: M.capacite({ ...S, facades: { laverie: 10 } }), rev: M.revenuBase(S), expo: M.police.pression(S) }; assert.ok(L.batir(S, p.id)); assert.equal(L.attente(S), 0); assert.ok(S.chantiers[0].duree >= 16 * 3600); assert.equal(L.batir(S, M.L.PROJETS.find((x) => x !== p).id), false);
    assert.equal(M.revenuBase(S), avant.rev); fini(S); assert.equal(S.projets[p.id], 1); assert.equal(L.batir(S, p.id), false, 'déjà bâti'); const { cap = 1, expo = 1, tout = 1, m } = p.effet; assert.ok(cap !== 1 || expo !== 1 || tout !== 1 || m);
    S.facades = { laverie: 10 }; assert.ok(Math.abs(M.capacite(S) / avant.cap - cap * tout) < 1e-9 || tout !== 1 || cap === 1, p.id); if (expo !== 1) assert.ok(Math.abs(M.police.pression(S) / avant.expo - expo) < 1e-9); if (tout !== 1 || m) assert.ok(M.revenuBase(S) > avant.rev * 1.02, p.id);
  }
  const S = base(6); L.batir(S, 'tour'); fini(S); S.justice = 'cellule'; assert.deepEqual(M.purger(S, 'droit', non).projets, {}, 'la prison prend aussi la tour');
});

test('sauvegarde : les chantiers reviennent, les faux disparaissent', () => {
  const S = base(6); L.ameliorer(S, 'rue0'); E.amenager(S, 0, 'boxe'); L.batir(S, 'stade'); S.projets.port = 1; const T = M.charger(JSON.stringify(S)); assert.deepEqual(T.chantiers, S.chantiers); assert.deepEqual(T.projets, { port: 1 });
  const X = M.charger(JSON.stringify({ ...S, chantiers: [{ quoi: 'amelio', id: 'zoo', fin: 5, duree: 5 }, { quoi: 'zone', id: '0', fin: 5, duree: 5, t: 'zoo' }, { quoi: 'fusee', id: 'rue0', fin: 5, duree: 5 }, { quoi: 'projet', id: 'stade', fin: 'x', duree: 5 }, null], projets: { zoo: 1 } })); assert.deepEqual([X.chantiers, X.projets], [[], {}]); M.tick(X, 1, oui);
});
