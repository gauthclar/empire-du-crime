'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { ouvrir } = require('./navigateur.js');
const PARTIES = process.env.PARTIES || path.join(__dirname, 'parties'), CLE = 'empire-du-crime';
const parties = fs.readdirSync(PARTIES).filter((x) => /^grade\d\.json$/.test(x)).sort();
const poser = (nom, plus = {}) => { const heure = { t: Date.UTC(2026, 11, 22, 12) }, stock = { l: new Map(), pages: [] }; stock.l.set(CLE, JSON.stringify({ ...JSON.parse(fs.readFileSync(path.join(PARTIES, nom), 'utf8')), quand: heure.t, ...plus })); return { stock, heure }; };

test('premier lancement : la page demarre, on deale, la partie est gardee', () => {
  const p = ouvrir(); assert.equal(p.texte('rang'), 'Petit dealer'); for (let i = 0; i < 5; i++) p.$('deal').click(); p.avancer(12); assert.ok(p.lire().sale > 0); p.fermer();
});
test('le premier ecran dit ou mene la partie, propose d\'ouvrir la sienne, et s\'efface a la premiere affaire', () => {
  const p = ouvrir(); assert.match(p.texte('contenu'), /Petit dealerPatron de clanParrainOu en prison/); assert.ok(p.boutons().some((b) => /J'ai déjà une partie/.test(b.textContent)));
  for (let i = 0; i < 40; i++) { p.$('deal').click(); p.avancer(5); if (p.lire() && p.lire().sale >= 100) break; } p.avancer(12); assert.doesNotMatch(p.texte('contenu'), /Ou en prison/); p.fermer();
});
const champ = (p) => p.document.body.children.find((e) => e.tagName === 'INPUT');
test('ouvrir un fichier rend la partie, et compte le temps passe depuis comme une absence', async () => {
  const S = JSON.parse(fs.readFileSync(path.join(PARTIES, 'grade5.json'), 'utf8')), p = ouvrir(), f = champ(p); assert.ok(f.hidden);
  const texte = JSON.stringify({ ...S, descente: null, attaque: null, quand: p.heure.t - 3 * 3600e3 }); f.files = [{ size: texte.length, text: async () => texte }]; f.ecoute.change[0](); await new Promise((r) => setImmediate(r)); p.avancer(1);
  assert.match(p.texte('contenu'), /Pendant ton absence/); p.fermer(); assert.equal(p.lire().rang, 5); assert.ok(Math.abs(p.lire().t - S.t - 3 * 3600) < 5);
});
test('la copie d\'un jour precedent prend le relais d\'une sauvegarde abimee, et d\'elle seule', () => {
  const o = poser('grade5.json'); let p = ouvrir(o); p.fermer(); assert.ok(!o.stock.l.has(CLE + '-hier'), 'rien a copier le jour meme'); o.heure.t += 26 * 3600e3; p = ouvrir(o); p.fermer(); const bonne = JSON.parse(o.stock.l.get(CLE + '-hier')); assert.equal(bonne.rang, 5);
  o.stock.l.set(CLE, '{"v":1,"sale":'); p = ouvrir(o); assert.match(p.texte('debit') + p.texte('nouvelle'), /dernière bonne copie/); p.fermer(); assert.equal(p.lire().rang, 5); assert.equal(o.stock.l.get('empire-du-crime-avant'), '{"v":1,"sale":');
  const n = poser('grade5.json'); n.stock.l.set(CLE, '{'); p = ouvrir(n); assert.match(p.texte('debit') + p.texte('nouvelle'), /nouvelle partie commence/); p.fermer(); assert.equal(p.lire().rang, 0);
});
test('le Carnet rappelle le fichier une fois par semaine, et l\'ouvrir suffit a eteindre la pastille', () => {
  const o = poser('grade4.json', { fichier: 0, rappel: 0 }), p = ouvrir(o), pastille = () => /1/.test(p.$('o-carnet').textContent); p.avancer(1); assert.ok(pastille()); p.$('o-carnet').click(); p.avancer(1); assert.ok(!pastille()); assert.match(p.texte('contenu'), /Aucun fichier pour l'instant/); p.fermer();
  o.heure.t += 6 * 864e5; let q = ouvrir(o); q.avancer(1); assert.ok(!/1/.test(q.$('o-carnet').textContent)); q.fermer(); o.heure.t += 2 * 864e5; q = ouvrir(o); q.avancer(1); assert.ok(/1/.test(q.$('o-carnet').textContent)); q.fermer();
});
test('la fiche de descente dit quand le style agressif a laisse des traces', () => {
  const texte = (agressif) => { const p = ouvrir(poser('grade4.json', { descente: { m: 'rue', fin: 1e9, agressif } })); p.avancer(1); const t = p.texte('appel'); p.fermer(); return t; }; assert.match(texte(true), /style agressif a laissé des traces/); assert.doesNotMatch(texte(false), /agressif/);
});
for (const nom of parties) test(`${nom} : chaque onglet s'ouvre, vit cinq secondes`, () => {
  const p = ouvrir(poser(nom)), vus = p.onglets().map((b) => b.id); assert.ok(vus.length >= 5, vus.join());
  for (const id of vus) { p.$(id).click(); assert.ok(p.texte('contenu').length > 40, id); p.avancer(5); assert.doesNotMatch(p.texte('contenu'), /NaN|undefined|Infinity|\[object/, id); }
  p.fermer();
});
test('le bouton suit le grade : on deale, on fait livrer, on recoit, on accorde des faveurs, et ca rapporte pareil', () => {
  for (const [nom, attendu] of [['grade3.json', /^Dealer d.+, \+.+client/], ['grade4.json', /^Faire livrer d.+, \+/], ['grade6.json', /^Recevoir quelqu'un, \+.+\d+ personnes? /], ['grade7.json', /^Recevoir quelqu'un, \+.+\d+ personnes? /], ['grade8.json', /^Accorder une faveur, \+.+\d+ personnes? /]]) {
    const p = ouvrir(poser(nom, { clients: 6, evenement: null, descente: null, attaque: null })); p.avancer(1); assert.match(p.texte('deal').replace(/\s/g, ' '), attendu); const avant = JSON.parse(fs.readFileSync(path.join(PARTIES, nom), 'utf8')).clics; p.$('deal').click(); p.fermer(); assert.equal(p.lire().clics, avant + 1);
  }
});
test('un long chantier donne son heure de fin, un court le temps qui reste', () => {
  const S = JSON.parse(fs.readFileSync(path.join(PARTIES, 'grade8.json'), 'utf8')), dire = (secondes) => { const o = poser('grade8.json', { projets: {}, evenement: null, descente: null, attaque: null, chantiers: [{ quoi: 'projet', id: 'stade', fin: S.t + secondes, duree: 60000 }] }), p = ouvrir(o); p.avancer(1); p.$('o-projets').click(); p.avancer(1); const t = p.texte('contenu').replace(/\s/g, ' '); p.fermer(); return t; };
  const heure = (secondes) => { const d = new Date(Date.UTC(2026, 11, 22, 12) + secondes * 1000); return [d.getDate() - new Date(Date.UTC(2026, 11, 22, 12)).getDate(), d.getHours()]; };
  const [j2, h2] = heure(2 * 3600), [j20, h20] = heure(20 * 3600); assert.match(dire(2 * 3600), new RegExp(`fini ${j2 ? 'demain ' : ''}vers ${h2} h`)); assert.match(dire(20 * 3600), new RegExp(`fini ${j20 ? 'demain ' : ''}vers ${h20} h`)); assert.match(dire(1800), /encore (29|30) min/);
});
test('une attaque se montre comme une descente, dit ce qu\'on perd, et se regle d\'un clic', () => {
  const S = JSON.parse(fs.readFileSync(path.join(PARTIES, 'grade5.json'), 'utf8')), zone = S.zones.findIndex((z, i) => z.o === 'moi' && i), attaque = { de: 'dockers', zone, force: 12, fin: S.t + 90 }, clans = { ...S.clans, dockers: { rel: 5, treve: 0, allie: 0, pret: 0 } }, o = poser('grade5.json', { attaque, clans, descente: null, evenement: { id: 'cousin', homme: null }, troupes: 7 });
  const p = ouvrir(o); p.avancer(1); const t = p.texte('appel').replace(/\s/g, ' '); assert.match(t, /attaque dans 1 min (30|2\d) s/); assert.match(t, /Les gars des Docks arrivent à 12, contre \d+\./); assert.match(t, /7 hommes de plus, \d+ % de chances de tenir/); assert.match(t, /Sinon : zone perdue, .* de caisse\. Combat : chaleur \+4\./); assert.doesNotMatch(t, /cousin|undefined|NaN/);
  const b = p.boutons('appel').find((x) => /Leur laisser/.test(x.textContent)); b.click(); p.avancer(1); assert.match(p.texte('nouvelle'), /cafetière/); assert.doesNotMatch(p.texte('appel'), /attaque dans/); assert.ok(p.boutons('appel').length, 'l\'appel qui attendait revient'); p.fermer(); assert.equal(p.lire().zones[zone].o, 'dockers');
});
test('une descente et un appel se montrent et se reglent d\'un clic', () => {
  for (const plus of [{ descente: { m: 'rue', fin: 1e9 } }, { evenement: { id: 'cousin', homme: null } }]) { const p = ouvrir(poser('grade4.json', plus)); p.avancer(1); assert.ok(p.boutons('appel').length >= 2); p.boutons('appel')[0].click(); p.avancer(1); assert.equal(p.boutons('appel').length, 0); p.fermer(); }
});
test('au proces, sur un telephone, l\'argent laisse voir le juge ; en cellule il n\'y en a plus', () => {
  const vus = (justice, telephone) => { const p = ouvrir({ ...poser('grade4.json', { justice, dossier: justice === 'proces' ? 100 : 0, descente: null, attaque: null }), telephone }); p.avancer(1); const l = ['sale', 'debit', 'propre'].filter((x) => p.$(x).visible); p.fermer(); return l.join(' '); };
  assert.equal(vus('proces', true), ''); assert.equal(vus('proces', false), 'sale debit propre'); assert.equal(vus('cellule', true), 'debit'); assert.equal(vus('cellule', false), 'debit'); assert.equal(vus(null, true), 'sale debit propre');
});
test('la carte du grade n\'annonce pas comme neuf ce qu\'une partie d\'avant a deja', () => {
  const neuf = (plus) => { const p = ouvrir(poser('grade4.json', { descente: null, attaque: null, evenement: null, ...plus })); p.avancer(1); const t = p.texte('contenu'); p.fermer(); return /la gestion des fournisseurs/.test(t.slice(0, t.indexOf('Monter en grade') + 1 || t.length)); };
  assert.ok(neuf({ fournisseurs: {} })); assert.ok(!neuf({}));
});
test('une fiche qui tombe sous le doigt n\'ecoute qu\'apres sept dixiemes de seconde sans toucher', () => {
  const p = ouvrir(poser('grade4.json', { evenement: { id: 'cousin', homme: null } })), fiche = p.$('appel'), attend = () => fiche.classList.contains('attend'); p.avancer(1); assert.ok(!attend(), 'deja la en arrivant : elle repond tout de suite');
  p.boutons('appel')[0].click(); p.avancer(1); const S = p.lire(); p.fermer();
  const q = ouvrir(poser('grade4.json', { prochainEvt: S.t + 2, chaleur: 0, prochainRaid: 1e9 })); q.avancer(0.4); let n = 0; while (!q.boutons('appel').length && n++ < 80) q.avancer(0.2); const f = q.$('appel'); assert.ok(f.classList.contains('attend'));
  q.avancer(0.4); f.dispatchEvent({ type: 'pointerdown' }); q.toucherFort(); q.avancer(0.4); assert.ok(f.classList.contains('attend'), 'un toucher fait repartir l\'attente'); q.avancer(0.6); assert.ok(!f.classList.contains('attend')); q.fermer();
});
test('au Carnet, une nouvelle dit quand et de qui, et ne se repete pas', () => {
  const p = ouvrir(poser('grade4.json', { evenement: { id: 'gala', homme: null }, journal: [{ texte: 'Vieille nouvelle', ton: 'bon', t: 3 }, { texte: 'Jackpot', ton: 'bon', t: 5, j: 31, n: 9, qui: '' }] })); p.avancer(1); p.boutons('appel').find((b) => /seau/.test(b.textContent)).click(); p.$('o-carnet').click(); p.avancer(1);
  const l = p.$('contenu').querySelector('.journal').children.map((e) => e.textContent); assert.match(l[0], /^\d+(er)? \S+Le curé\. Il te remercie, en regardant le ciel\.$/); assert.ok(l.includes('Vieille nouvelle')); assert.ok(l.some((t) => /^4 févrierJackpot 9 fois\.$/.test(t)), l.join('|')); p.fermer();
});
test('fermer puis rouvrir rend la meme partie', () => {
  const o = poser('grade5.json'), p = ouvrir(o); p.avancer(3); p.fermer(); const a = p.lire(), q = ouvrir(o); q.fermer(); const b = q.lire();
  for (const k of ['affaires', 'facades', 'zones', 'choix', 'hommes', 'rang', 'look']) assert.deepEqual(b[k], a[k], k); assert.ok(Math.abs(b.sale - a.sale) < 1);
});
test('deux pages : celle qu\'on vient d\'ouvrir garde la main', () => {
  const o = poser('grade4.json'), a = ouvrir(o); a.avancer(4); a.cacher(true); const b = ouvrir(o);
  for (let i = 0; i < 12; i++) { b.avancer(0.2); a.minuteries.filter((m) => m.repete && m.ms === 10000).forEach((m) => { if (i === 6) m.f(); }); }
  assert.doesNotMatch(b.texte('debit'), /autre page/); assert.match(a.texte('debit'), /autre page/);
});
test('une horloge qui recule pendant la veille ne coute rien', () => {
  const p = ouvrir(poser('grade4.json')); p.avancer(1); const avant = p.lire(); p.cacher(true); p.avancer(62, false); p.heure.t -= 7200e3; p.cacher(false); p.fermer();
  assert.ok(p.lire().propre >= avant.propre, `${avant.propre} -> ${p.lire().propre}`); assert.ok(p.lire().jours >= avant.jours);
});
test('huit heures dehors sont comptees une fois, pas deux', () => {
  const o = poser('grade5.json'); o.heure.t += 8 * 3600e3; const avant = JSON.parse(o.stock.l.get(CLE)), p = ouvrir(o); p.fermer(); const a = p.lire(); assert.ok(a.propre + a.sale > avant.propre + avant.sale, 'rien gagne'); assert.ok(Math.abs(a.t - avant.t - 8 * 3600) < 5);
  const q = ouvrir(o); q.fermer(); assert.ok(Math.abs(q.lire().t - a.t) < 5);
});
test('une page oubliee, qui n\'a rien entendu, n\'ecrase pas la partie jouee ailleurs', () => {
  const o = poser('grade4.json'), a = ouvrir(o); a.avancer(4); a.cacher(true); a.fermee = true; // gelee : elle ne recoit plus rien
  const b = ouvrir(o); b.boutons().find((x) => /^Acheter/.test(x.textContent) && x.getAttribute('aria-disabled') !== 'true').click(); b.avancer(30); b.fermer(); const joue = b.lire();
  a.fermee = false; a.cacher(false); a.avancer(12); a.fermer(); assert.deepEqual(a.lire().affaires, joue.affaires); assert.ok(a.lire().t >= joue.t);
});
test('une partie d\'une version plus recente reste intacte dans le stockage', () => {
  const o = poser('grade8.json', { eco: 99 }), avant = o.stock.l.get(CLE), p = ouvrir(o); assert.match(p.texte('debit'), /version plus récente/); p.avancer(25); p.fermer(); assert.equal(o.stock.l.get(CLE), avant);
});
test('juste au-dessus du seuil, le dossier ne « grossit » pas « de 0 par jour »', () => {
  const p = ouvrir(poser('grade4.json', { chaleur: 40.01 })); p.onglets().find((b) => b.id === 'o-police' || /Police/.test(b.textContent)).click(); assert.match(p.texte('contenu'), /il ne grossit presque pas/); assert.doesNotMatch(p.texte('contenu'), /grossit de 0 par jour/); p.fermer();
});
test('l\'outil des images charge le moteur comme la page : memes fichiers, meme ordre', () => {
  const RACINE = process.env.JEU || path.join(__dirname, '..'), liste = (f) => [...fs.readFileSync(path.join(RACINE, f), 'utf8').matchAll(/<script src="(?:\.\.\/)?js\/(\w+\.js)/g)].map((x) => x[1]);
  const page = liste('index.html'), outil = liste('outils/affiche.html'), moteur = page.slice(0, page.indexOf('moteur.js') + 1); assert.ok(moteur.length > 5);
  assert.deepEqual(outil.slice(0, moteur.length), moteur); assert.deepEqual(outil.filter((f) => !moteur.includes(f)), page.filter((f) => outil.includes(f) && !moteur.includes(f)));
});
test('index.html charge chaque fichier de js/, avec un seul numero de version', () => {
  const RACINE = process.env.JEU || path.join(__dirname, '..'), html = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
  assert.equal(new Set(html.match(/\?v=\d+/g)).size, 1); for (const f of fs.readdirSync(path.join(RACINE, 'js'))) assert.ok(html.includes(`js/${f}?v=`), f + ' n\'est pas charge');
});
