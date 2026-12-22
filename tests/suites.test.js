'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), M = require('../js/moteur.js'), SUITES = require('../js/suites.js'), A = require('../js/allures.js');
const APPELS = [...M.D.EVENEMENTS, M.D.TRAHISON], non = () => 0.9999, oui = () => 0, sansTexte = (e) => JSON.stringify(e, (k, v) => (k === 'r' || k === 'texte' ? undefined : v));

test('chaque appel a une suite : mêmes réponses, mêmes effets, d\'autres mots', () => {
  assert.deepEqual(Object.keys(SUITES).sort(), APPELS.map((e) => e.id).sort());
  for (const e of APPELS) {
    const s = M.defEvt(e.id, true), [texte, ...l] = SUITES[e.id]; assert.equal(l.length, e.choix.length, e.id); assert.equal(sansTexte(s), sansTexte(e), e.id); assert.notEqual(s.texte, e.texte); assert.ok(texte.length > 20 && texte.length <= 135, `${e.id} : ${texte.length} signes`);
    e.choix.forEach((c, i) => { assert.equal(l[i].length, c.ko ? 2 : 1, `${e.id}, réponse ${i}`); for (const [a, b] of [[c.ok, s.choix[i].ok], [c.ko, s.choix[i].ko]]) if (a) { assert.ok(typeof b.r === 'string' && b.r !== a.r && b.r.length > 10 && b.r.length <= 105, `${e.id}, réponse ${i} : ${b.r}`); } });
    for (const t of [texte, ...l.flat()]) { assert.doesNotMatch(t, /undefined|  |\{(?!h\}|dore\}|dame\})/, t); if (!e.homme) assert.doesNotMatch(t, /\{h\}/); assert.match(t, /[.»?!]$/, t); }
  }
});
test('la même personne rappelle : une fois l\'histoire, une fois la suite, y compris après la prison', () => {
  let S = M.nouveau(); Object.assign(S, { rang: 0, sale: 1e6, propre: 1e6 }); const dits = [];
  const entendre = () => { S.vus = M.D.EVENEMENTS.filter((e) => e.id !== 'tisane').map((e) => e.id); S.entendus = { ...Object.fromEntries(S.vus.map((id) => [id, 9])), tisane: S.entendus.tisane || 0 }; M.tirerEvenement(S, oui); assert.equal(S.evenement.id, 'tisane'); dits.push(M.defEvt('tisane', S.evenement.bis).texte); S = M.charger(JSON.stringify(S)); assert.equal(M.defEvt('tisane', S.evenement.bis).texte, dits[dits.length - 1], 'recharger ne change pas la conversation'); const r = M.choisir(S, 0, non); assert.equal(r.texte, M.defEvt('tisane', dits.length % 2 === 0).choix[0].ok.r); };
  entendre(); entendre(); S.justice = 'cellule'; S = M.purger(S, 'droit', non); S.sale = 1e6; entendre(); entendre();
  assert.equal(dits[0], dits[2]); assert.equal(dits[1], dits[3]); assert.notEqual(dits[0], dits[1]); assert.match(dits[1], /verveine de la dernière fois/);
});
test('tant que quelqu\'un a du neuf à dire, personne ne se répète ; une suite attend douze appels', () => {
  const S = M.nouveau(); Object.assign(S, { rang: 8, rangMax: 8, sale: 1e9, propre: 1e9, hommes: { momo: { loyaute: 90 } } }); let a = 11; const rng = () => (a = (a * 16807) % 2147483647) / 2147483647, ordre = [];
  for (let i = 0; i < 160; i++) { M.tirerEvenement(S, rng); ordre.push(S.evenement.id); S.evenement = null; }
  const n = new Set(ordre).size; assert.ok(n > 60); ordre.slice(0, 2 * n - 24).forEach((id, i) => { const avant = ordre.slice(0, i).filter((x) => x === id).length; assert.ok(avant < 2, `${id} se répète au ${i + 1}e appel`); if (avant) assert.ok(i - ordre.lastIndexOf(id, i - 1) > 12, `${id} rappelle trop vite`); });
});
test('une partie d\'avant les suites : ceux qui ont déjà appelé continuent leur histoire', () => {
  const S = M.charger(JSON.stringify({ v: 1, eco: 3, vus: ['cousin', 'inconnu-au-bataillon'] })); assert.deepEqual(S.entendus, { cousin: 1 });
  assert.deepEqual(M.charger(JSON.stringify({ v: 1, eco: 3, vus: ['cousin'], entendus: { cousin: 4, sac: 'x', rien: 2 } })).entendus, { cousin: 4 });
});
test('les mots de la ville sont remplacés, et chaque ville a les siens', () => {
  for (const v of M.D.VILLES) { const S = M.nouveau(); S.ville = v.id; S.hommes = { momo: { loyaute: 50 } }; assert.ok(v.dame && v.dore); assert.equal(M.vie.titre(S, M.vie.def('dame')), `${v.dame} et ses courses`);
    for (const e of APPELS) for (const bis of [false, true]) { S.evenement = { id: e.id, homme: e.homme ? 'momo' : null, bis }; const d = M.defEvt(e.id, bis); for (const t of [d.qui, d.texte, ...d.choix.flatMap((c) => [c.nom, c.ok.r, c.ko ? c.ko.r : ''])]) assert.doesNotMatch(M.texteEvt(S, t), /[{}]/, t); } }
});
test('les passants vieillissent avec toi, et personne ne parle de travers', () => {
  const S = M.nouveau(), dame = M.vie.def('dame'), dits = []; for (S.rang = 0; S.rang <= 8; S.rang++) dits.push(M.vie.dire(S, dame)); assert.equal(new Set(dits).size, 4); assert.match(dits[0], /mort avant mon mari/); assert.match(dits[8], /ascenseur est neuf/);
  for (const d of M.vie.RENCONTRES) { assert.ok(d.objet || d.qui === 'passant' || A.qui(d.qui), d.id); if (d.ages) assert.deepEqual(d.ages.map(([r]) => r), d.ages.map(([r]) => r).sort((a, b) => a - b), d.id); S.rang = 8; assert.ok(d.objet || M.vie.dire(S, d).length > 15, d.id); }
});
