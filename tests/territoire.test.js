const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js'), { G, Z } = M;
const oui = () => 0, non = () => 0.999;
const base = (rang = 3) => { const S = M.nouveau(); S.rang = rang; S.sale = 1e15; S.affaires.rue0 = 10; S.t = 1000; return S; };

test('chaque ville a une carte jouable : zones non vides, voisinage réciproque, tout est accessible', () => {
  M.D.VILLES.forEach((v) => {
    const c = G.carte(v.id); assert.equal(c.length, 12); assert.equal(new Set(c.map((z) => z.nom)).size, 12);
    c.forEach((z, i) => { assert.ok(z.poly.length >= 3, v.id + i); z.voisins.forEach((j) => assert.ok(c[j].voisins.includes(i), v.id + i + '-' + j)); });
    const vus = new Set([0]), file = [0]; while (file.length) c[file.pop()].voisins.forEach((j) => { if (!vus.has(j)) { vus.add(j); file.push(j); } });
    assert.equal(vus.size, 12, v.id);
    assert.ok(c[0].voisins.some((j) => !G.DEPART[j][1]), 'une zone libre à côté du départ');
  });
});

test('acheter une zone libre voisine, jamais une zone lointaine ou tenue', () => {
  const S = base(), proche = [...S.zones.keys()].find((i) => !S.zones[i].o && Z.aPortee(S, i)); const rev = M.revenuBase(S);
  assert.ok(Z.racheter(S, proche).reussi); assert.equal(Z.miennes(S), 2); assert.ok(M.revenuBase(S) > rev);
  assert.equal(Z.racheter(S, 11), null); assert.equal(Z.racheter(S, proche), null);
});

test('attaquer : victoire prend la zone, défaite coûte des hommes, le clan se fâche', () => {
  const S = base(); Z.donner(S, 6); S.troupes = 60; const i = [...S.zones.keys()].find((k) => S.zones[k].o && !Z.empeche(S, k)), o = S.zones[i].o, rel = S.clans[o].rel;
  assert.ok(Z.attaquer(S, i, oui).reussi); assert.equal(S.zones[i].o, 'moi'); assert.ok(S.troupes < 60 && S.troupes >= 0); assert.ok(S.clans[o].rel < rel); assert.ok(S.chaleur > 0);
  assert.equal(Z.attaquer(S, i, oui), null); S.troupes = 10;
  const suivante = [...S.zones.keys()].find((k) => !Z.empeche(S, k)); assert.equal(Z.attaquer(S, suivante, oui), null, 'les hommes soufflent'); S.t += 120;
  const j = [...S.zones.keys()].find((k) => !Z.empeche(S, k)); assert.equal(Z.attaquer(S, j, non).reussi, false); assert.equal(S.troupes, 4);
});

test('trêve et alliance protègent, comptent, et se rompent à prix fort', () => {
  const S = base(); Z.donner(S, 8); const c = S.clans.dockers;
  assert.equal(Z.negocierClan(S, 'dockers', 'alliance'), null, 'relations trop basses');
  assert.ok(Z.negocierClan(S, 'dockers', 'treve')); assert.ok(Z.enTreve(S, 'dockers')); c.rel = 95;
  const n = Z.zonesDe(S, 'dockers'); assert.ok(n > 0); assert.ok(Z.negocierClan(S, 'dockers', 'alliance')); assert.equal(Z.controlees(S), 8 + n);
  const i = S.zones.findIndex((z) => z.o === 'dockers'); assert.ok(Z.empeche(S, i)); assert.ok(Z.negocierClan(S, 'dockers', 'absorber')); assert.equal(Z.miennes(S), 8 + n);
  S.clans.anciens.rel = 80; assert.ok(Z.negocierClan(S, 'anciens', 'alliance')); const r = S.clans.casta.rel;
  assert.equal(Z.negocierClan(S, 'anciens', 'rompre').reussi, false); assert.equal(S.clans.anciens.rel, 10); assert.ok(S.clans.casta.rel < r);
});

test('une attaque annoncée se subit ou se repousse, et la dernière zone ne tombe jamais', () => {
  const S = base(); Z.donner(S, 2); const i = S.zones.findIndex((z, k) => z.o === 'moi' && k);
  const siege = (rng, f) => { S.zones[i] = { o: 'moi', f }; S.attaque = { de: 'casta', zone: i, force: 20, fin: S.t }; Z.passer(S, 1, rng); };
  siege(oui, 30); assert.equal(S.zones[i].o, 'moi'); siege(non, 2); assert.equal(S.zones[i].o, 'casta'); assert.equal(Z.miennes(S), 1);
  S.attaque = { de: 'casta', zone: 0, force: 99, fin: S.t }; Z.passer(S, 1, non); assert.equal(S.zones[0].o, 'moi');
});

test('le trône demande toute la ville, l\'absence ne coûte aucune zone, la prison fait tout perdre', () => {
  const S = base(7); S.propre = 1e40; M.decisionsRestantes(S).forEach((d) => { S.choix[d.cle] = { i: 0, ok: true }; }); S.projets = { stade: 1, port: 1, tour: 1 }; [0, 1, 2].forEach((k) => { S.affaires['cyber' + k] = 25; });
  Z.donner(S, 11); assert.equal(M.monter(S), false); Z.donner(S, 12); assert.ok(M.monter(S)); assert.ok(S.conquises.includes('marseille'));
  M.absence(S, 9999, non); assert.equal(Z.miennes(S), 12); S.attaque = { de: 'casta', zone: 3, force: 999, fin: S.t + 5 }; M.absence(S, 9999, non); assert.equal(Z.miennes(S), 11, 'partir n\'arrête pas une attaque déjà lancée'); assert.equal(S.attaque, null);
  S.justice = 'cellule'; assert.equal(Z.miennes(M.purger(S, 'droit', non)), 1);
});

test('sauvegardes : ancienne partie dotée selon son grade, carte abîmée remplacée', () => {
  assert.equal(Z.miennes(M.charger(JSON.stringify({ v: 1, rang: 5 }))), 8);
  const X = M.charger(JSON.stringify({ v: 1, rang: 1, zones: [{ o: 'pirate', f: 'x' }], clans: { casta: 3 }, attaque: { de: 'zzz' } }));
  assert.equal(X.zones.length, 12); assert.equal(X.attaque, null); assert.equal(X.clans.casta.rel, -25);
});

test('armes : une par homme, les meilleures d\'abord, en attaque comme en défense', () => {
  const S = base(5); Z.donner(S, 6); S.troupes = 20; const A = M.arsenal, cible = [...S.zones.keys()].find((i) => !Z.empeche(S, i)), p = Z.chance(S, cible);
  assert.equal(A.puissance(S), 1); S.attaque = { de: 'casta', zone: 0, force: 10, fin: 1e9 }; const d = Z.chanceTenir(S);
  assert.ok(A.acheter(S, 'rafales', 10)); assert.ok(Z.chance(S, cible) > p); assert.ok(Z.chanceTenir(S) > d);
  const h = Math.round(Z.effectif(S)); S.arsenal = { battes: 1000, rafales: h }; assert.ok(Math.abs(A.puissance(S) - 2.8) < 1e-9);
  assert.equal(A.acheter(base(1), 'pistolets', 1), false, 'rang trop bas');
});

test('véhicules : effets, plafond, et saisie des seules armes pendant une descente', () => {
  const S = base(6); S.propre = 1e40; S.affaires.contrebande0 = 5; const A = M.arsenal, c = M.AFFAIRES.find((a) => a.id === 'contrebande0'), r = M.revenuAffaire(S, c), ch = M.chanceCoup(S, 'coffre');
  assert.equal(Z.aPortee(S, 11), false); assert.ok(A.acheter(S, 'helico', 1)); assert.ok(Z.aPortee(S, 11)); assert.equal(A.acheter(S, 'helico', 1), false);
  assert.ok(A.acheter(S, 'camion', 1)); assert.ok(M.revenuAffaire(S, c) > r); assert.ok(A.acheter(S, 'berline', 1)); assert.ok(M.chanceCoup(S, 'coffre') > ch);
  S.arsenal.fusils = 10; const T = JSON.parse(JSON.stringify(S)); T.arsenal.fusils = 0; M.police.rafle(S); M.police.rafle(T);
  assert.equal(S.arsenal.fusils, 8); assert.equal(S.arsenal.camion, 1); assert.ok(S.dossier > T.dossier);
  const X = M.charger(JSON.stringify({ v: 1, arsenal: { helico: 9, bombe: 3, battes: 'x' } })); assert.deepEqual(X.arsenal, { helico: 1 });
});
