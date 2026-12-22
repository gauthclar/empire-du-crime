const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js'), { G, Z, gestion: E } = M;
const oui = () => 0, non = () => 0.999;
const base = (rang = 3) => { const S = M.nouveau(); S.rang = rang; S.sale = S.propre = 1e15; S.affaires.rue0 = 50; S.t = 1000; S.prochainRaid = S.prochainesOffres = 1e9; Z.donner(S, 5); return S; };
// Commander les travaux, puis attendre la fin.
const batir = (S, i, id) => { if (!E.amenager(S, i, id)) return false; S.t = Math.max(...S.chantiers.map((c) => c.fin)); assert.equal(M.chantiers.passer(S).length, 1); return true; };

test('aménager : effets, quartier idéal, niveau maximal, rien sur la zone d\'un autre', () => {
  const S = base(), r = M.revenuBase(S);
  assert.ok(E.amenager(S, 1, 'vente')); assert.equal(M.revenuBase(S), r, 'rien avant la fin des travaux'); assert.equal(E.amenager(S, 1, 'vente'), false, 'déjà en travaux');
  S.t += 60 * M.E.MINUTES[0]; M.chantiers.passer(S); assert.ok(Math.abs(M.revenuBase(S) / r - 1.075) < 1e-9, 'campus : 5 % x 1,5');
  assert.ok(batir(S, 1, 'vente')); assert.ok(batir(S, 1, 'vente')); assert.equal(E.amenager(S, 1, 'vente'), false);
  assert.ok(batir(S, 1, 'bastion')); assert.deepEqual(S.amenages[1], { t: 'bastion', n: 1 });
  assert.equal(E.amenager(S, 11, 'vente'), false); S.propre = 0; assert.equal(E.amenager(S, 0, 'vente'), false);
});

test('boxe, change, planque et bastion font ce qu\'ils annoncent', () => {
  const S = base(), poser = (i, t) => { S.amenages[i] = { t, n: 1 }; }; S.troupes = 0; poser(0, 'boxe'); E.passer(S, 60 * 40, non); assert.equal(S.troupes, 3, 'cité : 0,05 x 1,5 homme par minute');
  S.troupes = E.recrueMax(S); E.passer(S, 600, non); assert.equal(S.troupes, E.recrueMax(S));
  S.facades.laverie = 5; let c = M.capacite(S); poser(4, 'caisse'); assert.ok(M.capacite(S) > c);
  c = M.police.cible(S); poser(1, 'planque'); assert.ok(M.police.cible(S) < c);
  S.attaque = { de: 'casta', zone: 1, force: 10, fin: 1e9 }; c = Z.chanceTenir(S); poser(1, 'bastion'); assert.ok(Z.chanceTenir(S) > c);
});

test('un lieutenant en poste défend, n\'attaque plus, et souffre si la zone tombe', () => {
  const S = base(); S.hommes = { momo: { loyaute: 60 }, vera: { loyaute: 60 } }; S.troupes = 20;
  const i = [...S.zones.keys()].find((k) => !Z.empeche(S, k)), f = Z.force(S, i), d = E.defense(S, 1);
  assert.ok(E.nommer(S, 'momo', 1)); assert.ok(Z.force(S, i) < f); assert.ok(E.defense(S, 1) > d);
  assert.ok(E.nommer(S, 'vera', 1)); assert.equal(E.poste(S, 'momo'), -1); assert.equal(E.nommer(S, 'momo', 11), false);
  S.attaque = { de: 'casta', zone: 1, force: 99, fin: S.t }; Z.passer(S, 1, non); assert.equal(S.zones[1].o, 'casta'); assert.equal(S.hommes.vera.loyaute, 45); assert.equal(E.poste(S, 'vera'), -1);
});

test('les commerces suivent le sort de leur zone', () => {
  const S = base(); assert.deepEqual(Object.keys(M.E.LIEUX).sort(), M.FACADES.map((f) => f.id).sort());
  assert.equal(E.lieu(S, 'kebab'), 1.25); S.zones[1].o = 'casta'; assert.equal(E.lieu(S, 'kebab'), 0.6); S.clans.casta.allie = 1; assert.equal(E.lieu(S, 'kebab'), 1); S.zones[1].o = ''; assert.equal(E.lieu(S, 'kebab'), 1);
});

test('contrats : chaque type se réussit ou se rate, et compte dans les relations', () => {
  const lance = (id, S = base()) => { S.offres = [{ id, de: 'dockers', cible: 'casta' }]; assert.ok(E.accepter(S, 0)); assert.equal(E.accepter(S, 0), false); E.passer(S, 1, non); assert.ok(S.contrat, id); return S; };
  const fini = (S, ok) => { E.passer(S, 1, non); assert.equal(S.contrat, null); assert.equal(S.contratsFaits, ok ? 1 : 0); assert.equal(S.clans.dockers.rel, ok ? 12 : -8); };
  let S = lance('prendre'); S.zones[2].o = 'moi'; fini(S, true); S = lance('coup'); S.coupsReussis++; fini(S, true);
  S = lance('chantier'); const n = S.troupes; E.amenager(S, 0, 'vente'); fini(S, true); assert.equal(S.troupes, n + 6);
  S = lance('discret'); S.dossier = 30; S.t += E.CONTRATS.discret.duree; fini(S, true); assert.equal(S.dossier, 22); S = lance('discret'); S.chaleur = 60; fini(S, false);
  S = lance('tenir'); S.zones[1].o = ''; fini(S, false); S = lance('coup'); S.t += E.CONTRATS.coup.duree; fini(S, false);
  S = lance('coup'); const reste = S.contrat.fin - S.t; M.absence(S, 5000, non); assert.equal(S.contrat.fin - S.t, reste);
  S = base(); [oui, non].forEach((g) => { E.offrir(S, g); assert.ok(S.offres.length >= 2); S.offres.forEach((c) => assert.notEqual(c.de, c.cible)); });
});

test('sauvegarde : tout revient, l\'invalide est écarté, l\'ancienne partie se charge', () => {
  const S = base(); S.hommes.momo = { loyaute: 60 }; E.amenager(S, 1, 'vente'); E.nommer(S, 'momo', 1); E.offrir(S, oui); E.accepter(S, 0);
  const T = M.charger(JSON.stringify(S)); ['amenages', 'chefs', 'offres', 'contrat'].forEach((k) => assert.deepEqual(T[k], S[k], k));
  const X = M.charger(JSON.stringify({ v: 1, rang: 2, amenages: { 1: { t: 'zoo', n: 1 }, 40: { t: 'vente', n: 1 }, 2: { t: 'vente', n: 99 } }, chefs: { momo: 1 }, offres: [{ id: 'constructor', de: 'casta' }, 4], contrat: { id: 'coup' } }));
  assert.deepEqual([X.amenages, X.chefs, X.offres, X.contrat], [{}, {}, [], null]); M.tick(X, 1, non);
  assert.ok(M.charger(JSON.stringify({ v: 1, rang: 4 })));
});
