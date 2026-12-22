const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js'), A = require('../js/allures.js');
const V = M.vie, oui = () => 0, non = () => 0.9999, proche = (x, y, quoi) => assert.ok(Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y)), `${quoi} : ${x} au lieu de ${y}`);
const etat = () => { const S = M.nouveau(); S.rang = S.rangMax = 3; S.sale = 1e5; S.chaleur = 50; S.dossier = 40; S.affaires = { rue0: 30, casse0: 10 }; S.hommes = { momo: { loyaute: 40 } }; return S; };

test('les gestes : effet immédiat, puis un temps de repos ; impossibles quand ils ne servent à rien', () => {
  const S = etat(); assert.equal(V.gestes(M.nouveau()).some((g) => g.id === 'equipe'), false);
  assert.ok(V.faire(S, 'discret', oui).reussi); assert.equal(S.chaleur, 46); assert.equal(V.faire(S, 'discret', oui), null); assert.ok(V.attente(S, 'discret') > 0);
  S.t += 300; assert.ok(V.faire(S, 'discret', oui)); S.t += 300; S.chaleur = 0; assert.equal(V.faire(S, 'discret', oui), null); assert.match(V.refus(S, 'discret'), /cherche/);
  const avant = S.sale, r = V.faire(S, 'caisse', oui); proche(S.sale - avant, 20 * M.revenuBase(S), 'caisse'); proche(r.argent, S.sale - avant, 'annonce');
  const n = S.clients; V.faire(S, 'saluer', oui); assert.equal(S.clients, n + 5, 'des clients de plus');
  V.faire(S, 'equipe', oui); assert.equal(S.hommes.momo.loyaute, 42);
  const m = V.geste('piece').mise(S), c = S.sale; V.faire(S, 'piece', oui); proche(S.sale, c + m, 'pile'); S.t += 20; V.faire(S, 'piece', non); assert.ok(S.sale < c + m);
  S.justice = 'cellule'; S.t += 500; assert.equal(V.faire(S, 'saluer', oui), null);
});

test('la première à s\'arrêter est toujours la vieille dame, dans la demi-minute, et l\'aider sert à quelque chose', () => {
  for (const hasard of [0, 0.5, 0.9999]) { const S = M.nouveau(); S.affaires.rue0 = 1; for (let t = 0; t < 30 && !S.rencontre; t++) { S.t++; V.passer(S, 1, () => hasard); } assert.ok(S.rencontre, 'personne'); assert.equal(S.rencontre.id, 'dame'); }
  const S = etat(), aide = V.def('dame').choix.find((c) => c.nom === 'Porter ses courses'); assert.equal(V.issue(S, aide, true).chaleur, -3); S.chaleur = 0; assert.ok(V.issue(S, aide, true).clients > 0, 'rien à refroidir : elle parle de toi');
});

test('les rencontres : elles passent, on peut les ignorer sans rien perdre', () => {
  const S = etat(); S.prochaineRencontre = 0; V.passer(S, 1, oui); assert.ok(S.rencontre); const { id } = S.rencontre, photo = JSON.stringify([S.sale, S.chaleur, S.dossier]);
  S.t = S.rencontre.fin; V.passer(S, 1, oui); assert.equal(S.rencontre, null); assert.equal(JSON.stringify([S.sale, S.chaleur, S.dossier]), photo); assert.ok(S.prochaineRencontre >= S.t + 50);
  S.t = S.prochaineRencontre; V.passer(S, 1, oui); assert.notEqual(S.rencontre.id, id, 'jamais deux fois la même de suite');
  const T = M.nouveau(); T.t = 500; V.passer(T, 1, oui); assert.equal(T.rencontre, null, 'personne avant la première affaire');
  const U = etat(); U.t = 500; U.evenement = { id: 'cousin', homme: null }; V.passer(U, 1, oui); assert.equal(U.rencontre, null, 'pas pendant un appel');
});

test('chaque réponse à une rencontre fait exactement ce qui est écrit dessus', () => {
  V.RENCONTRES.forEach((r) => r.choix.forEach((c, i) => [true, false].filter((ok) => ok || c.ko).forEach((ok) => {
    const S = etat(); S.rencontre = { id: r.id, fin: 99, cle: 1 }; const e = V.issue(S, c, ok), a = { sale: S.sale, chaleur: S.chaleur, dossier: S.dossier, chien: S.chien.n, clients: S.clients };
    const x = V.repondre(S, i, ok ? oui : non); assert.equal(x.reussi, ok); assert.equal(x.texte, e.r); assert.ok(e.r.length > 10);
    proche(S.sale - a.sale, e.argent || 0, r.id + ' argent'); proche(S.chaleur - a.chaleur, e.chaleur || 0, r.id + ' chaleur'); proche(S.dossier - a.dossier, e.dossier || 0, r.id + ' dossier'); assert.equal(S.chien.n - a.chien, e.chien || 0);
    assert.equal(S.clients - a.clients, e.clients || 0); assert.equal(S.rencontre, null); assert.equal(S.croises, 1);
    if (r.qui && r.qui !== 'passant') assert.ok(A.qui(r.qui), r.qui);
  })));
});

test('le chien : trois caresses, puis il reste, même après la prison', () => {
  let S = etat(); for (let i = 0; i < 3; i++) { assert.equal(V.aChien(S), false); S.rencontre = { id: 'chien', fin: S.t + 9, cle: 1 }; const r = V.repondre(S, 0, oui); assert.equal(r.adopte, i === 2); }
  assert.ok(V.aChien(S)); assert.ok(!V.RENCONTRES.find((r) => r.id === 'chien').quand(S)); const avant = S.sale; assert.ok(V.caresser(S, oui).argent > 0); assert.ok(S.sale > avant);
  assert.equal(V.caresser(S, oui).argent, 0, 'il se repose'); S.chien.nom = 'Saucisse'; S.look.nom = 'Nour'; S.justice = 'cellule'; S.peine = 0.5;
  S = M.purger(S, 'allies', oui); assert.ok(V.aChien(S)); assert.equal(S.chien.nom, 'Saucisse'); assert.equal(S.look.nom, 'Nour'); assert.equal(V.attente(S, 'chien'), 0);
});

test('la garde-robe : on paie une fois, l\'allure compte sur les deals', () => {
  const S = etat(), d = M.gainDeal(S), c = S.sale; assert.equal(V.porter(S, 'tete', 'casquette'), false);
  assert.ok(V.acheterObjet(S, 'casquette')); proche(c - S.sale, 150, 'prix'); assert.equal(V.acheterObjet(S, 'casquette'), false); proche(M.gainDeal(S), d * 1.02, 'allure');
  assert.ok(V.porter(S, 'tete', 'rien')); proche(M.gainDeal(S), d, 'enlevée'); assert.ok(V.porter(S, 'tete', 'casquette')); assert.equal(V.porter(S, 'yeux', 'casquette'), false); assert.ok(V.porter(S, 'tete', null)); assert.deepEqual(S.look.porte, {});
  S.sale = 1; assert.equal(V.acheterObjet(S, 'couronne'), false);
  // tout porter reste un petit plus
  const max = A.PLACES.reduce((s, [p]) => s + Math.max(...A.GARDEROBE.filter((x) => x.place === p).map((x) => x.allure)), 0); assert.ok(1 + V.PAR_POINT * max <= 1.6, String(max));
});

test('sauvegarde : le personnage revient tel quel, et rien d\'abîmé ne passe', () => {
  const S = etat(); V.acheterObjet(S, 'soleil'); S.look.nom = 'Le Chat'; S.look.peau = 4; S.chien = { n: 3, nom: 'Pastis' }; S.gestes.caisse = 40; S.rencontre = { id: 'dame', fin: 9, cle: 1 };
  const T = M.charger(JSON.stringify(S)); assert.deepEqual(T.look, S.look); assert.deepEqual(T.chien, S.chien); assert.equal(T.gestes.caisse, 40); assert.equal(T.rencontre, null);
  const X = M.charger(JSON.stringify({ v: 1, eco: 2, rang: 2, look: { nom: 42, peau: 99, coiffure: 'x', tenue: 8, achats: { faux: 1 }, porte: { tete: 'canne' } }, chien: { n: -4, nom: {} }, gestes: { caisse: 'a', faux: 1 }, elan: { val: 900, fin: 5 }, rencontre: { id: 'faux' } }));
  assert.deepEqual(X.look, A.depart()); assert.deepEqual(X.chien, { n: 0, nom: '' }); assert.deepEqual(X.gestes, {}); assert.equal('elan' in X, false); assert.equal(X.rencontre, null);
  const V1 = M.charger(JSON.stringify({ v: 1, eco: 2, rang: 5, rangMax: 5 })); assert.deepEqual(V1.look, A.depart(), 'les anciennes parties gagnent un personnage'); for (let i = 0; i < 900; i++) M.tick(V1, 1, Math.random);
  // chaque personne nommée du jeu a un visage
  [...M.D.HOMMES.map((h) => h.id), ...M.CONTACTS.map((c) => c.id), ...M.G.CLANS.map((c) => c.id), ...M.N.SURNOMS].forEach((id) => assert.ok(A.qui(id), id));
  M.D.EVENEMENTS.filter((e) => !e.homme && e.id !== 'fournisseur').forEach((e) => assert.ok(A.qui(A.APPELS[e.id]), e.id));
});
