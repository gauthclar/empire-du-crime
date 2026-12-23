'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { ouvrir, Element } = require('./navigateur.js'), M = require('../js/moteur.js'), { Z, G } = M;
const PARTIES = process.env.PARTIES || path.join(__dirname, 'parties'), lire = (n) => JSON.parse(fs.readFileSync(path.join(PARTIES, `grade${n}.json`), 'utf8')), VILLES = M.D.VILLES.map((v) => v.id);
const carte = (n, plus = {}, o = {}) => { const heure = { t: Date.UTC(2026, 11, 22, 12) }, stock = { l: new Map(), pages: [] }, S = { ...lire(n), quand: heure.t, evenement: null, descente: null, attaque: null, ...plus }; stock.l.set('empire-du-crime', JSON.stringify(S)); const p = ouvrir({ stock, heure, ...o }); p.$('o-carte').click(); p.avancer(1); return Object.assign(p, { S, zones: () => p.$('contenu').querySelectorAll('.zone') }); };
const lisse = (t) => t.replace(/\s/g, ' ');

test('dans les cinq villes, sur ordinateur et au telephone : douze zones nommees, touchables et lisibles a voix haute', () => {
  for (const ville of VILLES) for (const telephone of [false, true]) {
    const p = carte(5, { ville }, { telephone }), noms = G.carte(ville).map((z) => z.nom); assert.equal(p.zones().length, 12);
    assert.deepEqual(p.$('contenu').querySelectorAll('.nom').map((e) => e.textContent), noms, ville);
    p.zones().forEach((z, i) => { const t = lisse(z.getAttribute('aria-label')); assert.ok(t.startsWith(noms[i] + ', '), t); assert.match(t, /, \d+ hommes?(, \d+ % de chances de la prendre)?$/); assert.doesNotMatch(z.querySelector('polygon').getAttribute('points'), /NaN|undefined/); });
    p.fermer();
  }
});
test('la chance ecrite sur la carte est celle du combat, et seulement la ou l\'on peut attaquer', () => {
  const p = carte(5, { troupes: 12 }), S = p.lire() || p.S; let vues = 0;
  p.zones().forEach((z, i) => { const m = lisse(z.getAttribute('aria-label')).match(/(\d+) % de chances/), peut = S.zones[i].o !== 'moi' && !Z.empeche(S, i); assert.equal(!!m, peut, String(i)); if (m) { vues++; assert.ok(Math.abs(+m[1] - 100 * Z.chance(S, i)) <= 1); z.click(); p.avancer(1); assert.ok(lisse(p.texte('contenu')).includes(`tu as ${m[1]} % de chances de la prendre`), String(i)); } });
  assert.ok(vues > 0); p.fermer(); const vide = carte(5, { troupes: 0 }); assert.ok(vide.zones().every((z) => !/chances/.test(z.getAttribute('aria-label')))); assert.match(lisse(vide.texte('contenu')), /mais personne en réserve pour y aller/); vide.fermer();
});
test('toucher une zone, a la souris ou au clavier, ouvre sa fiche ; au telephone la page descend juste assez', () => {
  const p = carte(4, {}, { telephone: true }), noms = G.carte('marseille').map((z) => z.nom), fiche = () => p.$('contenu').querySelector('.fiche').querySelector('h2').textContent;
  assert.equal(fiche(), noms[0]); p.zones()[5].click(); p.avancer(1); assert.equal(fiche(), noms[5]); assert.equal(p.zones().filter((z) => z.classList.contains('vue')).length, 1);
  p.zones()[7].dispatchEvent({ type: 'keydown', key: 'Enter' }); p.avancer(1); assert.equal(fiche(), noms[7]); assert.equal(p.document.activeElement, p.zones()[7]); p.zones()[2].dispatchEvent({ type: 'keydown', key: 'a' }); p.avancer(1); assert.equal(fiche(), noms[7]); p.fermer();
  // La fiche commence trop bas : on la remonte a six dixiemes de l'ecran. Assez haute, ou sur un grand ecran : rien ne bouge.
  const vrai = Element.prototype.getBoundingClientRect, descendre = (haut, telephone) => { Element.prototype.getBoundingClientRect = function () { return { ...vrai.call(this), ...(this.classList.contains('fiche') ? { top: haut } : {}) }; }; try { const q = carte(4, {}, { telephone }); q.zones()[5].click(); q.fermer(); return q.defile.map(Math.round); } finally { Element.prototype.getBoundingClientRect = vrai; } };
  assert.deepEqual(descendre(800, true), [260]); assert.deepEqual(descendre(400, true), []); assert.deepEqual(descendre(800, false), []);
});
test('une attaque se lit sur la carte : la zone visee, et d\'ou ils viennent', () => {
  const S = lire(5), zone = S.zones.findIndex((z, i) => z.o === 'moi' && i), p = carte(5, { attaque: { de: 'dockers', zone, force: 12, fin: S.t + 90 } }); assert.ok(p.zones()[zone].classList.contains('assiegee')); assert.equal(p.zones().filter((z) => z.classList.contains('assiegee')).length, 1);
  const f = p.$('contenu').querySelector('.fleche'); assert.ok(f && f.classList.contains('dockers')); assert.ok(f.children.every((e) => !/NaN|undefined/.test(e.getAttribute('d') + e.getAttribute('transform')))); p.fermer(); const q = carte(5); assert.equal(q.$('contenu').querySelector('.fleche'), null); q.fermer();
});
test('ton territoire est cerne d\'un trait, celui de ton allie aussi ; au telephone, la ville se tient debout', () => {
  const trait = (p, c) => p.$('contenu').querySelectorAll('.' + c).map((e) => e.getAttribute('d')), S = lire(5), clans = (ami) => ({ clans: Object.fromEntries(Object.entries(S.clans).map(([k, c]) => [k, { ...c, allie: k === ami ? 1 : 0 }])) }), seul = carte(5, clans('')), ami = carte(5, clans('dockers')), tel = carte(5, {}, { telephone: true });
  assert.equal(trait(seul, 'mien').length, 1); assert.ok(trait(seul, 'mien')[0].length > 100); assert.deepEqual(trait(seul, 'ami'), []); assert.equal(trait(ami, 'ami').length, 1); assert.ok(trait(ami, 'ami')[0].length > 50); assert.equal(trait(ami, 'mien')[0], trait(seul, 'mien')[0]);
  const forme = (p) => { const [, , l, h] = p.$('contenu').querySelector('.plan').querySelector('svg').getAttribute('viewBox').split(' ').map(Number); return h / l; }; assert.ok(forme(seul) < 0.9, 'couchee sur un grand ecran'); assert.ok(forme(tel) > 1.1, 'debout au telephone'); [seul, ami, tel].forEach((p) => p.fermer());
});
test('sur la carte, une tete par lieutenant en poste, une par clan encore debout, et la tienne chez toi', () => {
  const S = lire(6), chez = S.zones.findIndex((z) => z.o === 'moi'), postes = Object.entries(S.chefs).filter(([h, i]) => S.hommes[h] && S.zones[i].o === 'moi').map(([, i]) => i), clans = new Set(S.zones.map((z) => z.o).filter((o) => o && o !== 'moi')); assert.ok(postes.length && clans.size);
  const p = carte(6); assert.equal(p.$('contenu').querySelectorAll('.minois').length, postes.length + clans.size + (postes.includes(chez) ? 0 : 1)); p.fermer();
});
test('le contour d\'un territoire fait le tour des zones tenues, sans trait entre deux zones voisines', () => {
  const { Plan } = ouvrir().w; for (const ville of VILLES) {
    const { zones } = Plan.cadre(ville, false), seul = Plan.contour(zones, (i) => i === 0), tout = Plan.contour(zones, () => true), long = (l) => l.reduce((s, [a, b]) => s + Math.hypot(a[0] - b[0], a[1] - b[1]), 0);
    assert.equal(seul.length, zones[0].poly.length); assert.ok(long(tout) < zones.reduce((s, _, i) => s + long(Plan.contour(zones, (k) => k === i)), 0) * 0.75, ville);
    const bouts = {}; tout.flat().forEach((p) => { const k = p.map((v) => Math.round(v)).join(); bouts[k] = (bouts[k] || 0) + 1; }); assert.ok(Object.values(bouts).every((n) => n === 2), ville + ' : un tour ferme');
  }
});
