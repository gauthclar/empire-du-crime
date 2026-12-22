'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const M = require('../js/moteur.js'), { ouvrir } = require('./navigateur.js'), P = path.join(__dirname, 'parties'), CLE = 'empire-du-crime';
const parties = fs.readdirSync(P).filter((x) => /^grade\d/.test(x)).map((x) => fs.readFileSync(path.join(P, x), 'utf8')), APPELS = [...M.D.EVENEMENTS, M.D.TRAHISON];

test('a toute bourse, un appel garde une reponse, et ce qui est annonce est ce qui est preleve', () => {
  let fermees = 0, donnees = 0;
  for (const brut of parties) for (const bourse of [1, 0.2, 0]) for (const e of APPELS) e.choix.forEach((c, i) => [0, 0.9999].forEach((de) => {
    const S = M.charger(brut); S.sale *= bourse; S.propre *= bourse; S.hommes.momo = S.hommes.momo || { loyaute: 40 }; S.evenement = { id: e.id, homme: e.homme ? 'momo' : null };
    const l = e.choix.map((_, k) => M.manqueAppel(S, k)), m = l[i], ok = c.p === undefined || de < c.p, v = M.bilan(S, ok ? c.ok : M.echec(c)), a = { sale: S.sale, propre: S.propre }; assert.ok(l.some((x) => !x || x.ouverte), e.id);
    const r = M.choisir(S, i, () => de); if (m && !m.ouverte) { fermees++; assert.equal(r, null); assert.deepEqual({ sale: S.sale, propre: S.propre }, a); assert.ok(S.evenement); return; }
    assert.ok(r); for (const k of ['sale', 'propre']) { const voulu = Math.max(-a[k], v[k]); assert.ok(Math.abs(S[k] - a[k] - voulu) <= 1e-6 * Math.max(1, Math.abs(voulu)), e.id + ' ' + i + ' ' + k); if (!m) assert.equal(voulu, v[k], e.id + ' : annonce ' + v[k]); } if (m) donnees++;
  }));
  assert.ok(fermees > 500 && donnees > 50, fermees + ' fermees, ' + donnees + ' ou l\'on donne ce qu\'on a');
});
test('chaque decision garde une reponse gratuite, et refuse celle qu\'on ne peut pas payer', () => {
  for (const [r, l] of Object.entries(M.X.PALIERS)) l.forEach((d, i) => { const S = M.charger(parties[0]); S.sale = S.propre = 0; assert.ok(d.choix.some((c) => !M.decouvert(S, c)), r + '-' + i); });
  const S = M.charger(parties[0]); S.choix = {}; S.rang = 1; S.sale = S.propre = 0; const d = M.decisionsEnAttente(S)[0]; if (d) d.choix.forEach((c, i) => { if (M.decouvert(S, c)) assert.equal(M.decider(S, d.cle, i, () => 0), null); });
});
test('la reponse trop chere est grisee, dit ce qui manque, et s\'ouvre quand on a la somme', () => {
  const o = { stock: { l: new Map(), pages: [] }, heure: { t: Date.UTC(2026, 11, 22, 12) } }, S = JSON.parse(fs.readFileSync(path.join(P, 'grade8.json'), 'utf8')); o.stock.l.set(CLE, JSON.stringify({ ...S, propre: 0, part: 0, evenement: { id: 'campagne', homme: null }, quand: o.heure.t }));
  const p = ouvrir(o); p.avancer(1); const b = () => p.boutons('appel')[0]; assert.equal(b().getAttribute('aria-disabled'), 'true'); assert.match(b().textContent, /Il manque/); b().click(); p.avancer(1); assert.ok(p.boutons('appel').length, 'l\'appel sonne encore');
  p.fermer(); o.stock.l.set(CLE, JSON.stringify({ ...p.lire(), propre: 1e9 })); const q = ouvrir(o); q.avancer(1); const c = q.boutons('appel')[0]; assert.notEqual(c.getAttribute('aria-disabled'), 'true'); assert.doesNotMatch(c.textContent, /Il manque/); c.click(); q.avancer(1); assert.equal(q.boutons('appel').length, 0); q.fermer();
});
