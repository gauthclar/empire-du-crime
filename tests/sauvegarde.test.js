'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RACINE = process.env.JEU || path.join(__dirname, '..'), PARTIES = process.env.PARTIES || path.join(__dirname, 'parties'), M = require(path.join(RACINE, 'js/moteur.js'));
const lire = (n) => fs.readFileSync(path.join(PARTIES, n + '.json'), 'utf8'), partie = (n) => M.charger(lire(n)), non = () => 0.9999;

test('le temps joue se note par vrai jour, survit a la prison, et une ligne abimee disparait', () => {
  const S = M.nouveau(); M.pointer(S, '2026-12-22', 30); M.pointer(S, '2026-12-22', 45); S.rang = 2; M.pointer(S, '2026-12-23', 10); assert.deepEqual(S.seances, [{ j: '2026-12-22', s: 75, r: 0 }, { j: '2026-12-23', s: 10, r: 2 }]);
  S.justice = 'cellule'; assert.equal(M.purger(S, 'droit', () => 0.5).seances.length, 2); for (let i = 0; i < 200; i++) M.pointer(S, 'j' + i, 1); assert.equal(S.seances.length, 120);
  const T = M.charger(JSON.stringify({ ...M.nouveau(), sale: 5, seances: [{ j: 3, s: 1, r: 0 }, null, { j: '2026-12-22', s: 60, r: 1 }] })); assert.equal(T.seances.length, 1);
});
test('une partie d\'une version plus recente est refusee, pas abimee', () => {
  const o = JSON.parse(lire('grade8')); assert.ok(M.charger(JSON.stringify(o))); o.eco++; assert.equal(M.charger(JSON.stringify(o)), null); assert.ok(M.tropRecente(JSON.stringify(o))); assert.ok(!M.tropRecente(lire('grade8'))); assert.ok(!M.tropRecente('{')); assert.ok(!M.tropRecente(null));
});
test('les parties d\'avant passent par chaque pas, et ressortent au format du jour', () => {
  for (const eco of [undefined, 1, 2, 3]) { const o = JSON.parse(lire('grade5')); if (eco === undefined) delete o.eco; else o.eco = eco; const S = M.charger(JSON.stringify(o)); assert.equal(S.eco, M.nouveau().eco); assert.equal(S.rang, 5); assert.equal(Math.max(...Object.values(S.affaires)) > 50, eco >= 2, 'seules les parties d\'avant la grille de prix sont ramenees a 50 niveaux'); assert.equal(M.charger(JSON.stringify(S)).sale, S.sale, 'recharger ne convertit pas deux fois'); }
});
// Les choix sont ranges par position (« 3-1 ») : inserer ou deplacer une decision changerait le passe des joueurs. On ajoute a la fin, ou on ecrit un pas de conversion.
test('les decisions deja publiees gardent leur place et leurs reponses', () => {
  const fige = JSON.parse(fs.readFileSync(path.join(__dirname, 'decisions.figees.json'), 'utf8'));
  for (const [r, l] of Object.entries(fige)) l.forEach(([q, ...noms], i) => { const d = M.X.PALIERS[r][i]; assert.deepEqual([d.q, ...d.choix.slice(0, noms.length).map((c) => c.nom)], [q, ...noms], `${r}-${i} : si seul le texte change, corrige decisions.figees.json ; sinon ajoute a la fin`); });
});
test('partir trente secondes pendant une descente ne la fait pas tomber plus tot', () => {
  const S = partie('grade4'); S.attaque = null; S.descente = { m: 'rue', fin: S.t + 78 }; const n = S.rafles; M.absence(S, 31, non); assert.equal(S.rafles, n); assert.ok(S.descente && Math.round(S.descente.fin - S.t) === 47); M.absence(S, 60, non); assert.equal(S.rafles, n + 1);
});
test('une treve payee attend le retour du joueur', () => {
  const S = partie('grade4'); S.descente = S.attaque = null; S.clans.casta.treve = S.t + 2700; S.clans.dockers.treve = S.t - 10; M.absence(S, 3600, non); assert.equal(Math.round(S.clans.casta.treve - S.t), 2700); assert.ok(!M.Z.enTreve(S, 'dockers'));
});
test('aucune chose du jour impossible : une zone n\'est demandee que si une zone est prenable', () => {
  const t = M.J.TACHES.find((x) => x.id === 'zone'); for (const n of ['seance04-grade2', 'seance30-grade7']) { const S = partie(n); assert.ok(!S.zones.some((z, i) => !M.Z.empeche(S, i))); for (let k = 0; k < 200; k++) { S.taches = { cle: '', liste: [] }; M.temps.journee(S, 'j' + k, Math.random); assert.ok(!S.taches.liste.some((x) => x.id === t.id)); } }
});
test('une descente ne rechauffe pas un joueur deja froid, et la filature compte aussi quand il part', () => {
  const S = partie('grade4'); S.chaleur = 12; S.descente = { m: 'rue', fin: S.t }; M.police.rafle(S); assert.equal(S.chaleur, 12);
  const [a, b] = [0, 50].map((d) => { const T = partie('grade4'); T.chaleur = 90; T.dossier = d; Object.keys(T.modes).forEach((m) => { T.modes[m] = 0; }); M.police.absence(T, 8); return T.chaleur; }); assert.ok(b > a);
});
