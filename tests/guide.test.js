const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js'), G = require('../js/guide.js');
const id = (S) => (G.conseil(S) || {}).id;

test('les premiers conseils se suivent quand le joueur fait ce qui est demandé', () => {
  const S = M.nouveau(); assert.equal(id(S), 'deal');
  for (let i = 0; i < 10; i++) M.dealer(S);
  assert.equal(id(S), 'guetteur'); M.acheterAffaire(S, 'rue0', 1);
  assert.equal(id(S), 'bulles'); G.passer(S, 'bulles');
  assert.equal(id(S), 'palier'); S.affaires.rue0 = 10;
  assert.equal(id(S), 'laverie'); assert.ok(G.ongletVisible(S, 'facades')); S.facades.laverie = 1;
  assert.equal(id(S), 'amelio'); S.amelio.rue0 = 1;
  assert.equal(id(S), 'produit'); assert.ok(G.ongletVisible(S, 'produits')); S.propre = 100; assert.ok(M.debloquerProduit(S, 'shit'));
  assert.equal(id(S), 'grade'); S.rang = 1;
  assert.equal(id(S), 'decisions'); M.decisionsEnAttente(S).forEach((d) => M.decider(S, d.cle, 0, () => 0));
  assert.equal(id(S), 'carte'); assert.ok(G.ongletVisible(S, 'carte')); M.Z.donner(S, 2);
  assert.equal(id(S), 'quartier'); assert.ok(M.vendre(S, 'campus', 'shit'));
  assert.equal(id(S), 'armes'); S.arsenal.battes = 1;
  assert.equal(id(S), 'coup'); M.lancerCoup(S, 'recette');
  assert.equal(id(S), 'homme'); S.hommes.momo = { loyaute: 50 };
  assert.equal(id(S), 'placement'); S.sale = 100; M.placer(S, 'musique', 0.5);
  assert.equal(id(S), undefined);
});

test('une alerte passe devant une seule fois, puis rend la main', () => {
  const S = M.nouveau(); id(S); S.chaleur = 60;
  assert.equal(id(S), 'chaleur'); S.chaleur = 10; assert.equal(id(S), 'deal');
  S.chaleur = 60; assert.equal(id(S), 'deal');
});

test('passer, couper, et se souvenir après la sauvegarde ou la prison', () => {
  const S = M.nouveau(); G.passer(S, id(S)); assert.equal(id(S), 'guetteur');
  assert.equal(id(M.charger(JSON.stringify(S))), 'guetteur');
  S.justice = 'cellule'; assert.equal(id(S), undefined);
  assert.equal(M.purger(S, 'droit', () => 1).aides.deal, 2);
  const T = M.nouveau(); T.aideCoupee = 1; assert.equal(id(T), undefined);
});

test('chaque conseil vise un onglet déjà visible au moment où il s\'affiche', () => {
  const S = M.nouveau(); assert.deepEqual(['affaires', 'carte', 'produits', 'facades', 'decisions', 'equipe', 'arsenal', 'police', 'dynastie', 'carnet'].filter((o) => G.ongletVisible(S, o)), ['affaires', 'carnet']);
  S.chaleur = 55; assert.ok(G.ongletVisible(S, 'police')); S.chaleur = 0;
  S.rang = 1; assert.ok(G.ongletVisible(S, 'equipe')); assert.ok(!G.ongletVisible(S, 'dynastie'));
  S.rang = 5; assert.ok(G.ongletVisible(S, 'dynastie'));
});
