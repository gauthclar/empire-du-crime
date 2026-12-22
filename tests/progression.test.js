const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js');
const oui = () => 0;

test('aucun grade n\'ouvre plus de deux nouveautés', () => {
  for (let r = 0; r <= 8; r++) assert.ok(M.OUVERTURES.filter((o) => o.rang === r).length <= 2);
  const S = M.nouveau(); assert.ok(M.OUVERTURES.every((o) => !M.ouvert(S, o.id)));
});

test('chaque épreuve du grade bloque la promotion tant qu\'elle n\'est pas faite', () => {
  const trois = (S, m) => [0, 1, 2].forEach((k) => { S.affaires[m + k] = 25; });
  const remplir = [(S) => { S.affaires.rue0 = 25; S.facades.laverie = 1; S.faits.chantiers = 1; }, (S) => { S.produits.shit = 1; trois(S, 'rue'); }, (S) => { S.hommes.momo = { loyaute: 60 }; S.coupsReussis = 3; S.facades.kebab = S.facades.barber = 1; }, (S) => { S.arsenal.battes = 10; trois(S, 'contrebande'); },
    (S) => { S.amenages = { 0: { t: 'boxe', n: 1 }, 1: { t: 'vente', n: 1 } }; S.chefs.momo = 0; S.hommes.momo.loyaute = 70; }, (S) => { S.contratsFaits = 3; trois(S, 'jeu'); }, (S) => { S.projets.stade = 1; trois(S, 'faux'); }, (S) => { S.projets.port = S.projets.tour = 1; trois(S, 'cyber'); }];
  const S = M.nouveau();
  remplir.forEach((f, r) => { assert.equal(S.rang, r); S.propre = 1e40; M.decisionsRestantes(S).forEach((d) => { S.choix[d.cle] = { i: 0, ok: true }; }); M.Z.donner(S, M.G.BESOIN[r + 1]);
    assert.equal(M.monter(S), false, 'grade ' + r); f(S); S.dossier = 60; if (r >= 2) assert.equal(M.monter(S), false, 'dossier trop épais au grade ' + r); S.dossier = 0;
    assert.ok(M.epreuves(S).every((e) => e.ok), 'grade ' + r); assert.ok(M.monter(S), 'grade ' + r); });
  assert.equal(S.rang, 8);
});

test('dans un milieu, chaque affaire attend que la précédente ait fait ses preuves', () => {
  const S = M.nouveau(); S.sale = 1e9; assert.deepEqual(M.verrou(S, 'rue1'), { id: 'rue0', niveau: 10 }); assert.equal(M.acheterAffaire(S, 'rue1', 1), false); assert.equal(M.verrou(S, 'rue0'), null);
  S.affaires.rue0 = 10; assert.ok(M.acheterAffaire(S, 'rue1', 1)); S.affaires.rue1 = 24; assert.deepEqual(M.verrou(S, 'rue2'), { id: 'rue1', niveau: 25 }); S.affaires.rue1 = 25; assert.ok(M.acheterAffaire(S, 'rue2', 1));
  S.affaires = { rue2: 3 }; assert.equal(M.verrou(S, 'rue2'), null, 'une affaire déjà ouverte le reste');
});

test('un contact se monte peu à peu : deux niveaux de plus par grade', () => {
  const S = M.nouveau(); S.propre = 1e30; S.rang = 1; const k = M.CONTACTS[0]; let n = 0; while (M.corrompre(S, k.id)) n++;
  assert.equal(n, M.plafondContact(S, k.id)); assert.ok(n >= 2 && n <= 4); S.rang = 8; while (M.corrompre(S, k.id)) n++; assert.equal(n, M.CONTACT_MAX);
});

test('les clans attendent le grade de caïd, et ce qui est appris reste acquis après la prison', () => {
  const S = M.nouveau(); S.rang = S.rangMax = 2; M.Z.donner(S, 6); S.troupes = 50; S.t = 1e4;
  const i = S.zones.findIndex((z, k) => z.o === 'casta' && M.Z.aPortee(S, k)); assert.ok(i >= 0); assert.match(M.Z.empeche(S, i), /trop fort/); assert.equal(M.Z.attaquer(S, i, oui), null);
  S.prochainRaid = 0; M.Z.passer(S, 1, oui); assert.equal(S.attaque, null); S.rang = S.rangMax = 3; assert.equal(M.Z.empeche(S, i), '');
  S.justice = 'cellule'; const N = M.purger(S, 'droit', oui); assert.equal(N.rang, 0); assert.ok(M.ouvert(N, 'arsenal')); assert.deepEqual(M.epreuves(N), []);
});
