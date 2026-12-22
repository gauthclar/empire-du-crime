const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js');
const oui = () => 0;

test('aucun grade n\'ouvre plus de deux nouveautés', () => {
  for (let r = 0; r <= 8; r++) assert.ok(M.OUVERTURES.filter((o) => o.rang === r).length <= 2);
  const S = M.nouveau(); assert.ok(M.OUVERTURES.every((o) => !M.ouvert(S, o.id)));
});

test('chaque épreuve du grade bloque la promotion tant qu\'elle n\'est pas faite', () => {
  const remplir = [(S) => { S.affaires.rue0 = 25; S.facades.laverie = 1; }, (S) => { S.produits.shit = 1; S.affaires.rue1 = S.affaires.rue2 = 25; }, (S) => { S.hommes.momo = { loyaute: 60 }; S.coupsReussis = 1; }, (S) => { S.arsenal.battes = 10; },
    (S) => { S.amenages = { 0: { t: 'boxe', n: 1 }, 1: { t: 'vente', n: 1 } }; S.chefs.momo = 0; }, (S) => { S.contratsFaits = 1; }];
  const S = M.nouveau();
  remplir.forEach((f, r) => { assert.equal(S.rang, r); S.propre = 1e40; M.decisionsEnAttente(S).forEach((d) => { S.choix[d.cle] = { i: 0, ok: true }; }); M.Z.donner(S, M.G.BESOIN[r + 1]);
    assert.equal(M.monter(S), false, 'grade ' + r); f(S); assert.ok(M.epreuves(S).every((e) => e.ok), 'grade ' + r); assert.ok(M.monter(S), 'grade ' + r); });
});

test('les clans attendent le grade de caïd, et ce qui est appris reste acquis après la prison', () => {
  const S = M.nouveau(); S.rang = S.rangMax = 2; M.Z.donner(S, 6); S.troupes = 50; S.t = 1e4;
  const i = S.zones.findIndex((z, k) => z.o === 'casta' && M.Z.aPortee(S, k)); assert.ok(i >= 0); assert.match(M.Z.empeche(S, i), /trop fort/); assert.equal(M.Z.attaquer(S, i, oui), null);
  S.prochainRaid = 0; M.Z.passer(S, 1, oui); assert.equal(S.attaque, null); S.rang = S.rangMax = 3; assert.equal(M.Z.empeche(S, i), '');
  S.justice = 'cellule'; const N = M.purger(S, 'droit', oui); assert.equal(N.rang, 0); assert.ok(M.ouvert(N, 'arsenal')); assert.deepEqual(M.epreuves(N), []);
});
