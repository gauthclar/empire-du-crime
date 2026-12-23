'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const M = require('../js/moteur.js'), { ouvrir } = require('./navigateur.js');
const lire = (n) => fs.readFileSync(path.join(__dirname, 'parties', n + '.json'), 'utf8'), partie = (n, plus = {}) => ({ ...M.charger(lire(n)), une: '', contacts: {}, ...plus });
const page = (S) => { const heure = { t: Date.UTC(2026, 11, 22, 12) }, stock = { l: new Map([['empire-du-crime', JSON.stringify({ ...S, quand: heure.t })]]), pages: [] }; return ouvrir({ stock, heure }); };
const bouton = (p, texte) => p.boutons().find((b) => b.textContent.startsWith(texte));

test('devenir parrain fait la une, une seule fois', () => {
  const p = page(partie('grade8', { une: 'sacre' })); p.avancer(1); assert.match(p.texte('contenu'), /«\sJe tiens une laverie\s»/); assert.ok(bouton(p, 'Garder la une')); bouton(p, 'Régner').click(); p.avancer(1);
  assert.doesNotMatch(p.texte('contenu'), /laverie\s»/); p.fermer(); assert.equal(p.lire().une, '');
});
test('« Passer la main » mene a la Dynastie, et le journal est lu', () => {
  const p = page(partie('grade8', { une: 'sacre' })); p.avancer(1); bouton(p, 'Passer la main').click(); p.avancer(1); assert.equal(p.$('o-dynastie').getAttribute('aria-selected'), 'true'); p.fermer(); assert.equal(p.lire().une, '');
});
test('une condamnation : la coupure en cellule, puis une vie de plus dans l\'album', () => {
  const S = partie('grade4', { justice: 'proces', dossier: 100, parees: 5, rafles: 3 }); M.plaider(S, 'coupable', () => 0.5); assert.equal(S.une, 'chute');
  const p = page(S); p.avancer(1); assert.match(p.texte('contenu'), /«\sJe tenais une laverie\s».*Neuf mètres carrés/s); p.fermer();
  const N = M.purger(S, 'droit', () => 0.5); assert.equal(N.une, ''); assert.deepEqual(N.vies.map((v) => [v.ville, v.rang, v.descentes, v.parees, v.fin]), [['marseille', 4, 8, 5, 'prison']]);
  // la vie suivante repart de zero : seules ses descentes a elle comptent
  assert.equal(M.vecu(N, '').descentes, 0); N.parees += 2; N.rafles += 1; assert.deepEqual([M.vecu(N, '').descentes, M.vecu(N, '').parees], [3, 2]); assert.ok(M.vecu(N, '').de > 1993);
});
test('une evasion reussie fait la une, une evasion ratee non', () => {
  const S = partie('grade4', { justice: 'cellule' }), dehors = M.purger(S, 'evasion', () => 0), dedans = M.purger(S, 'evasion', () => 0.999); assert.equal(dehors.une, 'evasion'); assert.equal(dedans.une, '');
  const p = page(dehors); p.avancer(1); assert.match(p.texte('contenu'), /La prison cherche une pelle/); p.fermer();
});
test('passer la main : la ville d\'avant salue, l\'album garde les deux', () => {
  const N = M.passerLaMain(partie('grade8', { parees: 14, rafles: 2 }), 'chicago'); assert.equal(N.une, 'main'); const p = page(N); p.avancer(1); assert.match(p.texte('contenu'), /La Rumeur de Marseille.*Je prends ma retraite.*Seize descentes, quatorze pour rien/s);
  bouton(p, 'Poser la valise').click(); p.$('o-dynastie').click(); p.avancer(1); assert.match(p.texte('contenu'), /L'album de famille.*Marseille, 1993 à \d{4}.*A passé la main\..*Chicago, depuis 1929/s); p.fermer();
});
test('chaque une se tient dans les cinq villes, avec ou sans redacteur en chef', () => {
  const w = ouvrir().w; for (const v of M.D.VILLES) for (const une of ['sacre', 'cinq', 'chute', 'evasion', 'main']) for (const contacts of [{}, { journaliste: 1 }]) {
    const vie = { ville: v.id, de: v.annee, a: v.annee + 1, rang: 3, descentes: 1, parees: 1, fin: 'prison' }, S = partie('grade8', { ville: v.id, une, contacts, vies: [vie] }), d = w.Une.sujet(w.Moteur.charger(JSON.stringify(S)));
    const t = [d.journal, d.date, d.prix, d.titre, d.chapo, d.legende, ...d.colonnes.flat()]; assert.equal(d.colonnes.length, 3); for (const x of t) assert.ok(x && !/undefined|NaN|null|\[object|  /.test(x), `${v.id} ${une} : ${x}`); assert.ok(d.look, une);
    assert.equal(/pas la bonne personne/.test(d.legende), !!contacts.journaliste && une !== 'evasion', `${une} : le redacteur en chef tient parole, sauf pour un avis de recherche`);
  }
});
test('un titre par matin : jamais le premier jour, une fois par jour, et le plus grave d\'abord', () => {
  const w = ouvrir().w, S = w.Moteur.charger(lire('grade4')); Object.assign(S, { matin: {}, dossier: 0, chaleur: 0 }); const titre = (cle) => w.Une.manchette(S, cle), T = w.Une.TITRES, dans = (t, k) => T[k].some((x) => new RegExp('^' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{\w+\\\}/, '.+') + '$').test(t));
  assert.equal(titre('2026-12-20'), ''); assert.equal(titre('2026-12-20'), ''); assert.ok(dans(titre('2026-12-21'), 'rien'));
  S.dossier = 80; assert.ok(dans(titre('2026-12-22'), 'dossier')); S.dossier = 0; S.parees++; assert.ok(dans(titre('2026-12-23'), 'paree'));
  const i = S.zones.findIndex((z) => z.o === 'moi'); S.zones[i].o = 'casta'; const perdue = titre('2026-12-24'); assert.ok(dans(perdue, 'perdue'), perdue); assert.ok(perdue.includes(w.Moteur.G.carte('marseille')[i].nom)); S.parees++; S.rafles++; assert.ok(dans(titre('2026-12-25'), 'subie')); assert.equal(titre('2026-12-25'), '');
});
test('le titre du matin se lit dans le rapport d\'absence, le lendemain', () => {
  const S = partie('grade4', { descente: null, attaque: null, matin: { cle: '2026-12-20', p: 0, r: 0, z: [], n: 1 } }), heure = { t: Date.UTC(2026, 11, 22, 12) }, stock = { l: new Map([['empire-du-crime', JSON.stringify({ ...S, quand: heure.t - 9 * 3600e3 })]]), pages: [] }, p = ouvrir({ stock, heure }); p.avancer(1);
  assert.match(p.texte('contenu'), /La Rumeur de ce matin\s: «\s.+\.\s»/); p.fermer(); assert.equal(p.lire().matin.cle, '2026-12-22');
});
test('une sauvegarde abimee ne casse ni l\'album ni le journal', () => {
  const o = JSON.parse(lire('grade4')), S = M.charger(JSON.stringify({ ...o, vies: [null, { ville: 'atlantide' }, { ville: 'tokyo', de: 1999, a: 2001, rang: 8, descentes: 3, parees: 1, fin: 'main' }], debut: { an: 'x' }, matin: { cle: 4 }, une: 'pages roses' }));
  assert.equal(S.vies.length, 1); assert.deepEqual(S.debut, { an: 0, n: 0, p: 0 }); assert.deepEqual(S.matin, {}); assert.equal(S.une, ''); assert.equal(M.charger(JSON.stringify({ ...o, une: 'main', vies: [] })).une, '');
});
