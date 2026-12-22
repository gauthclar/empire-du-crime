const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js'), G = require('../js/guide.js');
const id = (S) => (G.conseil(S) || {}).id;
const TOUS = ['affaires', 'carte', 'produits', 'facades', 'decisions', 'equipe', 'arsenal', 'projets', 'police', 'dynastie', 'toi', 'carnet'];
const onglets = (S) => TOUS.filter((o) => G.ongletVisible(S, o));
const grade = (S, r) => { S.rang = S.rangMax = r; S.jours = S.jourRang + 1; M.decisionsEnAttente(S).forEach((d) => { S.choix[d.cle] = { i: 0, ok: true }; }); };

test('le premier grade : tout apparaît un élément à la fois, expliqué au bon moment', () => {
  const S = M.nouveau(), vus = () => ['affaires', 'debit', 'chaleur', 'quantites', 'propre', 'grade', 'dossier'].filter((x) => G.visible(S, x));
  assert.equal(id(S), 'deal'); assert.deepEqual([vus(), onglets(S)], [[], []]);
  for (let i = 0; i < 10; i++) M.dealer(S);
  assert.equal(id(S), 'guetteur'); assert.deepEqual([vus(), onglets(S)], [['affaires'], ['affaires']]); M.acheterAffaire(S, 'rue0', 1);
  assert.deepEqual(vus(), ['affaires', 'debit']);
  assert.equal(id(S), 'palier'); S.affaires.rue0 = 5; assert.equal(id(S), 'lecon-chaleur'); assert.ok(G.visible(S, 'chaleur')); G.passer(S, 'lecon-chaleur');
  assert.equal(id(S), 'toi'); assert.ok(!G.ongletVisible(S, 'toi')); assert.ok(M.vie.faire(S, 'saluer', () => 0)); // toucher son personnage suffit à finir la leçon
  assert.equal(id(S), 'palier'); assert.ok(!G.ongletVisible(S, 'facades')); S.affaires.rue0 = 10;
  assert.equal(id(S), 'lecon-propre'); assert.ok(G.ongletVisible(S, 'facades')); assert.ok(!G.visible(S, 'propre')); G.passer(S, 'lecon-propre');
  assert.equal(id(S), 'laverie'); S.facades.laverie = 1; assert.ok(G.visible(S, 'propre')); assert.ok(!G.ongletVisible(S, 'produits'));
  assert.equal(id(S), 'amelio'); S.propre = 1e6; assert.ok(M.chantiers.ameliorer(S, 'rue0')); // lancer les travaux suffit à finir la leçon
  assert.notEqual(id(S), 'amelio'); S.chantiers = []; S.amelio.rue0 = 1;
  assert.equal(id(S), 'produit'); assert.ok(G.ongletVisible(S, 'produits')); assert.ok(!G.visible(S, 'grade')); S.propre = 1500; assert.ok(M.debloquerProduit(S, 'shit'));
  assert.equal(id(S), 'grade'); assert.ok(G.visible(S, 'grade')); assert.ok(!G.visible(S, 'dossier'));
});

test('ensuite, chaque grade n\'enseigne que ce qu\'il ouvre', () => {
  const S = M.nouveau(); S.sale = 1e30; S.affaires.rue0 = 30; S.facades.laverie = 1; S.amelio.rue0 = 1; S.produits.shit = 1; S.ventes.campus = S.ventes.boites = S.ventes.friche = 'shit'; S.croises = 1;
  const suite = (r, l) => { grade(S, r); for (const [nom, faire] of l) { assert.equal(id(S), nom); if (faire) faire(); else G.passer(S, nom); } assert.equal(id(S), undefined, 'rien de plus au grade ' + r); };
  suite(1, [['lecon-dossier'], ['carte', () => M.Z.donner(S, 2)]]);
  M.temps.journee(S, '2026-01-01', () => 0); suite(1, [['journee']]); // les choses du jour, dès qu'il y en a
  suite(2, [['homme', () => { S.hommes.momo = { loyaute: 60 }; }], ['coup', () => M.lancerCoup(S, 'recette')], ['placement', () => M.placer(S, 'musique', 0.5)], ['fichier', () => { S.fichier = 1; }]]);
  S.air = { id: 'greve', fin: 1e9 }; suite(2, [['air']]); // l'air du temps, la première fois qu'il change
  suite(3, [['lecon-clans'], ['armes', () => { S.arsenal.battes = 1; }]]);
  suite(4, [['amenager', () => { S.amenages[0] = { t: 'boxe', n: 1 }; }], ['responsable', () => M.gestion.nommer(S, 'momo', 0)], ['contrat', () => { S.contratsFaits = 1; }]]);
  suite(5, [['dynastie'], ['lecon-fournisseurs']]);
  suite(6, [['projet', () => { S.projets.stade = 1; }]]);
});

test('onglets : un ou deux de plus par grade, et rien ne disparaît pour qui est déjà avancé', () => {
  const S = M.nouveau(); S.rang = 1; assert.deepEqual(onglets(S), ['affaires', 'carte', 'produits', 'facades', 'decisions', 'carnet']);
  S.rang = S.rangMax = 2; assert.ok(G.ongletVisible(S, 'equipe')); assert.ok(G.ongletVisible(S, 'toi')); assert.ok(!G.ongletVisible(S, 'arsenal')); S.rangMax = 5; S.rang = 0; assert.deepEqual(onglets(S), TOUS.filter((o) => o !== 'projets')); S.rangMax = 6; assert.deepEqual(onglets(S), TOUS);
  const V = M.charger(JSON.stringify({ v: 1, rang: 6, rangMax: 6 })); assert.deepEqual(onglets(V), TOUS); G.conseil(V); assert.equal(V.aides['lecon-chaleur'], 2);
});

test('passer un conseil n\'en appelle jamais un autre sur ce qu\'on ne voit pas encore', () => {
  const S = M.nouveau(); S.sale = S.gagne = 100; for (let c, k = 0; (c = G.conseil(S)) && k < 30; k++) { if (c.onglet) assert.ok(G.ongletVisible(S, c.onglet), c.id); assert.ok(['guetteur', 'deal'].includes(c.id), c.id + ' parle de quelque chose qui n\'est pas à l\'écran'); G.passer(S, c.id); }
  S.affaires.rue0 = 3; assert.equal(id(S), 'palier'); G.passer(S, 'palier'); assert.equal(id(S), undefined);
  S.dossier = 6; assert.equal(id(S), 'lecon-dossier', 'la jauge du dossier s\'explique le jour où elle paraît');
});

test('les dix secondes qui suivent une promotion restent à toi', () => {
  const S = M.nouveau(); S.affaires.rue0 = 30; S.facades.laverie = 1; S.amelio.rue0 = 1; S.produits.shit = 1; S.croises = 1; S.jours = 40; S.rang = S.rangMax = 1; S.jourRang = 40;
  assert.equal(id(S), undefined); S.descente = { m: 'rue', fin: 60 }; assert.equal(id(S), 'descente', 'sauf pour une alerte'); S.descente = null; S.jours += 0.2; assert.equal(id(S), 'lecon-dossier'); G.passer(S, 'lecon-dossier'); assert.equal(id(S), 'decisions');
});

test('devenir parrain laisse trente secondes sans conseil : le temps de lire le journal', () => {
  const S = M.nouveau(); S.jours = S.jourRang = 40; S.rang = S.rangMax = 8; S.aides.dynastie = 2; M.decisionsEnAttente(S).forEach((d) => { S.choix[d.cle] = { i: 0, ok: true }; });
  S.jours = 40.45; assert.equal(id(S), undefined); S.jours = 40.55; assert.ok(id(S));
});

test('une alerte passe devant une seule fois, puis rend la main', () => {
  const S = M.nouveau(); id(S); S.chaleur = 60;
  assert.equal(id(S), 'chaleur'); assert.ok(G.ongletVisible(S, 'police')); S.chaleur = 10; assert.equal(id(S), 'deal');
  S.chaleur = 60; assert.equal(id(S), 'deal');
});

test('une descente prévient avant tout le reste, et montre la police à qui ne la connaissait pas', () => {
  const S = M.nouveau(); S.affaires.rue0 = 20; S.evenement = { id: 'scooter' }; assert.equal(id(S), 'appel'); assert.ok(!G.ongletVisible(S, 'police'));
  M.police.annoncer(S, () => 0); assert.equal(id(S), 'descente'); assert.equal(G.ALERTES.find((x) => x.id === 'descente').cible, 'appel');
  assert.ok(M.police.parer(S, 'vider', () => 0)); assert.notEqual(id(S), 'descente'); assert.ok(G.ongletVisible(S, 'police'));
  const T = M.nouveau(); T.affaires.rue0 = 20; M.police.annoncer(T, () => 0); assert.ok(M.police.parer(T, 'nier', () => 0)); assert.equal(T.dossier, 0); assert.equal(T.chaleur, 0); assert.ok(G.ongletVisible(T, 'police'), 'même parée sans trace');
});

test('passer, couper, et se souvenir après la sauvegarde ou la prison', () => {
  const S = M.nouveau(); G.passer(S, id(S)); assert.equal(id(S), 'guetteur');
  assert.equal(id(M.charger(JSON.stringify(S))), 'guetteur');
  S.justice = 'cellule'; assert.equal(id(S), undefined);
  assert.equal(M.purger(S, 'droit', () => 1).aides.deal, 2);
  const T = M.nouveau(); T.aideCoupee = 1; assert.equal(id(T), undefined);
});

test('le personnage : présenté une fois aux anciennes parties, et son onglet s\'ouvre dès qu\'on se change', () => {
  const V = M.charger(JSON.stringify({ v: 1, eco: 2, t: 5000, rang: 1, rangMax: 1, affaires: { rue0: 30 }, facades: { laverie: 1 }, amelio: { rue0: 1 }, produits: { shit: 1 }, aides: { 'lecon-chaleur': 2 } }));
  assert.equal(id(V), 'toi'); G.passer(V, 'toi'); assert.notEqual(id(V), 'toi'); assert.notEqual(id(M.charger(JSON.stringify(V))), 'toi');
  const S = M.nouveau(); S.affaires.rue0 = 1; assert.ok(!G.ongletVisible(S, 'toi')); S.look.vu = 1; assert.ok(G.ongletVisible(S, 'toi')); assert.ok(G.ongletVisible(M.charger(JSON.stringify(S)), 'toi'));
});

test('un conseil vise toujours un onglet déjà ouvert', () => {
  const S = M.nouveau(); S.gagne = 100; S.affaires.rue0 = 10; S.facades.laverie = 1; S.amelio.rue0 = 1; S.jours = 1;
  for (let r = 0; r <= 8; r++) { S.rang = S.rangMax = r; for (let k = 0; k < 20; k++) { const c = G.conseil(S); if (!c) break; if (c.onglet) assert.ok(G.ongletVisible(S, c.onglet), r + ' ' + c.id); G.passer(S, c.id); } }
});
