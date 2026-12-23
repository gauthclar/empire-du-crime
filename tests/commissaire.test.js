'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const M = require('../js/moteur.js'), G = require('../js/guide.js'), A = require('../js/allures.js'), P = require('../js/personnages.js'), { ouvrir } = require('./navigateur.js');
const { police: B, flic: F, FLIC: { GENS, NOTES, MOTS, REGLES }, ECO } = M, RUSES = M.B.RUSES;
const PARTIES = process.env.PARTIES || path.join(__dirname, 'parties'), lire = (n) => fs.readFileSync(path.join(PARTIES, `grade${n}.json`), 'utf8');
const oui = () => 0, non = () => 0.9999, proche = (a, b, quoi) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${quoi || ''} ${a} au lieu de ${b}`);
// Un baron que rien ne derange : tous les milieux jusqu'au jeu, des hommes, et les contacts qu'on demande.
const partie = (plus = {}) => { const S = M.charger(lire(5)); return Object.assign(S, { coups: [], descente: null, attaque: null, evenement: null, calme: 0, contacts: {}, troupes: 30, sale: 1e6, propre: 1e9, chaleur: 50, dossier: 10, prochaineRencontre: 1e12, prochainRaid: 1e12, prochainEvt: 1e12, ...F.neuf() }, plus); };
const prevenir = (S) => { S.calme = 0; B.annoncer(S, () => 0.5); assert.ok(S.descente); return S; };
const page = (S, options = {}) => { const heure = { t: Date.UTC(2026, 11, 22, 12) }, stock = { l: new Map([['empire-du-crime', JSON.stringify({ ...S, quand: heure.t })]]), pages: [] }, p = ouvrir({ stock, heure, ...options }); p.avancer(2); return p; };
const bouton = (p, texte) => [...p.boutons('appel'), ...p.boutons()].find((b) => b.textContent.startsWith(texte));

test('une personne par ville : son nom, son visage, et la grammaire suit', () => {
  const dits = { marseille: ['Le commissaire Bonnefoi', 'du commissaire Bonnefoi', 'il'], chicago: ['Le capitaine Drywater', 'du capitaine Drywater', 'il'], miami: ['L\'inspectrice Palmera', 'de l\'inspectrice Palmera', 'elle'], tokyo: ['L\'inspecteur Nemurenai', 'de l\'inspecteur Nemurenai', 'il'], neoparis: ['La commissaire K-7', 'de la commissaire K-7', 'elle'] };
  assert.deepEqual(Object.keys(GENS).sort(), M.D.VILLES.map((v) => v.id).sort());
  for (const v of M.D.VILLES) { const S = { ville: v.id }; assert.deepEqual(['{Flic}', '{duflic}', '{ilflic}'].map((t) => F.dire(S, t)), dits[v.id]); assert.equal(F.dire(S, 'Voici {flic}, {Ilflic}.'), `Voici ${dits[v.id][0][0].toLowerCase()}${dits[v.id][0].slice(1)}, ${dits[v.id][2][0].toUpperCase()}${dits[v.id][2].slice(1)}.`); assert.equal(M.deVille(S, '{Flic} et {dame}'), `${dits[v.id][0]} et ${v.dame}`); }
  const tetes = M.D.VILLES.map((v) => JSON.stringify(A.qui('flic', v.id))); assert.equal(new Set(tetes).size, 5); assert.ok(A.qui('flic')); assert.notEqual(JSON.stringify(A.qui('commissaire')), tetes[0], 'l\'adjoint a sa tete a lui'); assert.ok(P);
  for (const c of M.CONTACTS) assert.doesNotMatch(M.deVille({ ville: 'tokyo' }, c.nom), /[{}]/); // plus personne ne s'appelle « Commissaire » tout court
  assert.equal(M.deVille({ ville: 'miami' }, M.CONTACTS.find((c) => c.id === 'commissaire').nom), 'Adjoint de l\'inspectrice Palmera');
});

test('un seul milieu surveille a la fois, et c\'est la que tombe la descente', () => {
  const S = partie(), vus = new Set(); let graine = 3; const rng = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) { S.dossier = 10; F.libere(S); prevenir(S); assert.equal(S.descente.m, S.flic.vise); B.parer(S, 'vider', oui); assert.equal(S.flic.vise, '', 'apres une descente, ailleurs'); S.sale = 1e6; F.viser(S, B.exposes(S), rng); vus.add(S.flic.vise); S.t += 400; }
  assert.ok(vus.size >= 4, [...vus].join()); // le plus voyant est le plus souvent vise, pas toujours
  const T = partie(), garde = F.viser(T, B.exposes(T), () => 0.5); assert.ok(T.flic.fin - T.t >= REGLES.avis[0] * ECO.JOUR && T.flic.fin - T.t <= REGLES.avis[1] * ECO.JOUR);
  for (let i = 0; i < 600; i++) { B.passer(T, 1, non); T.t += 1; } assert.equal(T.flic.vise, garde, 'dix jours plus tard, toujours la');
  T.fermes[garde] = T.t + 1e4; B.passer(T, 1, non); assert.notEqual(T.flic.vise, garde, 'rien a voir derriere des scelles'); T.affaires = {}; B.passer(T, 1, non); assert.equal(T.flic.vise, ''); assert.equal(B.surveille(T), '');
});

test('on ne sait ou il regarde que si quelqu\'un le dit', () => {
  const S = partie(); F.viser(S, B.exposes(S), () => 0.5); assert.ok(S.flic.vise); assert.equal(B.surveille(S), ''); S.contacts.agent = 1; assert.equal(B.surveille(S), S.flic.vise);
  S.t = S.flic.fin; const avant = S.flic.vise; for (let i = 0; i < 30 && S.flic.vise === avant; i++) { S.flic.fin = S.t; F.viser(S, B.exposes(S), () => (i * 0.37 + 0.03) % 1); } assert.notEqual(S.flic.vise, avant); assert.match(S.journal[0].texte, /^Ton agent de quartier prévient : le commissaire Bonnefoi regarde ailleurs\. Milieu surveillé : /);
  const seul = partie(); seul.affaires = { rue0: 40 }; F.viser(seul, B.exposes(seul), oui); assert.equal(B.surveille(seul), 'rue', 'un seul milieu : inutile de demander');
  // dans la rue, on peut poser la question : la reponse vaut douze jours
  const T = partie(); F.viser(T, B.exposes(T), () => 0.5); const d = M.vie.def('flic'); assert.ok(d.quand(T)); T.rencontre = { id: 'flic', fin: T.t + 9, cle: 1 }; const r = M.vie.repondre(T, 0, oui); assert.ok(r.texte.includes(M.M[T.flic.vise].nom.toLowerCase()), r.texte);
  assert.equal(B.surveille(T), T.flic.vise); T.t += REGLES.indic * ECO.JOUR - 1; assert.equal(B.surveille(T), T.flic.vise); T.t += 1; assert.equal(B.surveille(T), '');
});

test('la meme reponse deux fois de suite marche moins bien, exactement comme c\'est ecrit', () => {
  const attendu = { vider: [0.1, 0.15, 0.2, 0.25, 0.25], nier: [0.35, 0.25, 0.15, 0.05, 0.05], tomber: [3, 4, 5, 6, 6], commissaire: [0.64, 0.54, 0.44, 0.34, 0.34] };
  for (const id of RUSES) { const S = partie({ contacts: id === 'commissaire' ? { commissaire: 1 } : {} });
    attendu[id].forEach((x, k) => {
      prevenir(S); S.sale = 1e6; S.troupes = 30; S.propre = 1e12; S.dossier = 10; const c = B.parades(S).find((y) => y.id === id); proche(id === 'vider' ? -c.ok.sale / S.sale : id === 'tomber' ? -c.ok.hommes : c.p, x, `${id}, ${k + 1}e fois :`);
      assert.equal(!!c.attendu, k > 0, id); if (k) assert.match(c.attendu, { vider: new RegExp(`^Il s'y attend : ${Math.round(x * 100)} % de la caisse, au lieu de 10\\.$`), nier: new RegExp(`^Il s'y attend : ${Math.round(x * 100)} % de chances, au lieu de 35\\.$`), tomber: /^Il s'y attend : (quatre|cinq|six) hommes, au lieu de trois\.$/, commissaire: new RegExp(`^Il s'y attend : ${Math.round(x * 100)} % de chances, au lieu de 64\\.$`) }[id]);
      for (const autre of B.parades(S)) if (autre.id !== id) assert.equal(autre.attendu, undefined, 'les autres restent neuves');
      const a = { sale: S.sale, troupes: S.troupes }, r = B.parer(S, id, k % 2 && c.ko ? non : oui); assert.equal(r.reussi, !(k % 2 && c.ko)); if (!c.ko) { proche(a.sale - S.sale, -(c.ok.sale || 0)); assert.equal(S.troupes - a.troupes, c.ok.hommes || 0); }
      M.MODES.forEach((_, m) => { S.fermes = {}; S.modes = { rue: m }; }); S.modes = {};
    });
    // une autre reponse, ou aucune, et il a tout a reapprendre
    prevenir(S); S.contacts = {}; B.parer(S, id === 'vider' ? 'nier' : 'vider', oui); assert.equal(F.usure(S, id), 0); assert.equal(F.usure(S, id === 'vider' ? 'nier' : 'vider'), 1); S.fermes = {}; prevenir(S); S.t = S.descente.fin; B.passer(S, 0, non); for (const y of RUSES) assert.equal(F.usure(S, y), 0, 'sans reponse, rien a retenir');
  }
  const S = partie(); prevenir(S); B.parer(S, 'tomber', oui); S.fermes = {}; prevenir(S); S.troupes = 3; const c = B.parades(S).find((x) => x.id === 'tomber'); assert.equal(c.nom, 'Laisser quatre hommes tomber'); assert.equal(c.refus, 'il te faut quatre hommes en réserve'); assert.equal(B.parer(S, 'tomber', oui), null);
  // le canape offert dans la rue efface tout
  S.rencontre = { id: 'flic', fin: S.t + 9, cle: 1 }; M.vie.repondre(S, 1, oui); assert.equal(F.usure(S, 'tomber'), 0);
});

test('le carnet se remplit petit a petit, sans jamais se repeter ni mentir sur la date', () => {
  for (const n of [1, 4, 8]) {
    const S = M.charger(lire(n)); Object.assign(S, { descente: null, attaque: null, evenement: null, calme: 1e12, prochainRaid: 1e12, prochainEvt: 1e12 }); assert.equal(S.flic.notes.length, 0, 'une partie d\'avant n\'a pas de carnet'); let avant = 0, dernier = -99;
    for (let j = 0; j < 60; j++) { M.tick(S, 30, non); if (S.flic.notes.length > avant) { assert.equal(S.flic.notes.length, avant + 1, 'une ligne a la fois'); assert.ok(S.jours - dernier >= REGLES.page - 0.51, 'trois jours entre deux lignes'); dernier = S.jours; avant++; } }
    const l = F.carnet(S); assert.ok(l.length >= (n === 1 ? 2 : 8), `grade ${n} : ${l.length} lignes`); assert.equal(new Set(l.map((x) => x.id)).size, l.length); for (const x of l) { assert.ok(x.j <= S.jours && x.j >= 0); assert.ok(x.texte.length > 20 && x.texte.length < 130 && !/undefined|NaN|[{}]/.test(x.texte), x.texte); }
    assert.deepEqual(l.map((x) => x.j), l.map((x) => x.j).sort((a, b) => a - b)); assert.equal(l[0].id, 'debut');
  }
});

test('chaque ligne du carnet peut arriver, et aucune n\'arrive a quelqu\'un qui debute', () => {
  const dures = new Set(M.D.PRODUITS.filter((p) => p.dure).map((p) => p.id)), vraies = (S) => NOTES.filter((n) => n.quand && n.quand(S, dures)).map((n) => n.id);
  assert.deepEqual(vraies(M.nouveau()), ['debut']); assert.equal(new Set(NOTES.map((n) => n.id)).size, NOTES.length);
  const S = M.charger(lire(8)), debut = { ...S.debut, n: 0, p: 0, k: 0, c: 0, j: 0, t: 0, f: 0 }; Object.assign(S, { debut, parees: 5, rafles: 1, dossier: 81, chaleur: 76, cartons: 1, journees: 1, coupsReussis: 10, gagne: 2e6, ventes: { vieux: 'coke' } }); S.affaires.rue0 = 50; S.look.nom = 'Nour'; S.look.achats = { dore: 1, fourrure: 1 }; S.gestes = { saluer: 1, caisse: 1 }; S.chien.n = 3; S.faits.chantiers = 5;
  M.FACADES.forEach((f) => { S.facades[f.id] = 1; }); M.D.HOMMES.forEach((h) => { S.hommes[h.id] = { loyaute: 50 }; }); M.CONTACTS.forEach((c) => { S.contacts[c.id] = 1; }); M.L.PROJETS.forEach((p) => { S.projets[p.id] = 1; }); Object.assign(S.arsenal, { battes: 1, fusils: 1, helico: 1 }); S.zones.forEach((z) => { z.o = 'moi'; }); S.clans.dockers.allie = 1;
  const manque = NOTES.filter((n) => n.quand && !vraies(S).includes(n.id)).map((n) => n.id).sort(); assert.deepEqual(manque, ['calme', 'famille', 'retour']); S.chaleur = 10; S.faits.calme = 60; S.vies = [{ ville: S.ville, fin: 'prison' }]; S.generation = 2; for (const id of manque) assert.ok(vraies(S).includes(id), id);
  assert.ok(NOTES.length >= 55); const N = M.D.SUCCES.find((x) => x.id === 'carnet25'); S.flic.notes = NOTES.slice(0, 24).map((n) => [n.id, 1]); assert.equal(N.test(S), false); S.flic.notes.push([NOTES[24].id, 2]); assert.equal(N.test(S), true);
  S.ville = 'miami'; assert.match(F.carnet({ ...S, flic: { notes: [['momo', 3]] } })[0].texte, /saluée/); S.ville = 'tokyo'; assert.match(F.carnet({ ...S, flic: { notes: [['momo', 3]] } })[0].texte, /salué par/);
});

test('sa phrase suit la situation, et ne tutoie jamais', () => {
  const S = partie({ jours: 40, dossier: 0, chaleur: 0, vies: [], peines: 0 }), dit = (plus, jours) => F.parole({ ...S, ...plus, jours: jours ?? S.jours }); S.flic.issue = '';
  assert.equal(dit({}, 42), 'Tout est calme. Je n\'aime pas quand tout est calme.'); assert.equal(dit({}, 49), GENS.marseille.mot); assert.equal(dit({ ville: 'tokyo' }, 49), GENS.tokyo.mot); assert.match(dit({ jours: 3 }, 3), /pas encore/); assert.match(dit({ chaleur: 40 }, 42), /chemise/); assert.match(dit({ dossier: 31, chaleur: 40 }, 42), /fleurs/); assert.match(dit({ descente: { m: 'rue' }, dossier: 90 }, 42), /en bas/); assert.match(dit({ justice: 'proces' }, 42), /cravate/); assert.equal(dit({ justice: 'cellule' }), '');
  for (const [quand, l] of MOTS) { assert.equal(typeof quand, 'function'); assert.equal(l.length, 2); for (const t of l) if (t) assert.doesNotMatch(t, /\b(tu|toi|ton|ta|tes|te)\b/i, t); }
  const T = partie({ vies: [], dossier: 0, chaleur: 50 }); prevenir(T); B.parer(T, 'vider', oui); T.dossier = T.chaleur = 0; assert.match(F.parole(T), /canapé|mère/); prevenir(Object.assign(T, { fermes: {} })); T.t = T.descente.fin; B.passer(T, 0, non); T.dossier = T.chaleur = 0; assert.match(F.parole(T), /cartons|poisson/); T.t = T.calme; assert.doesNotMatch(F.parole(T), /cartons|poisson/);
});

test('en prison il garde le carnet, dans une autre ville il y en a un neuf', () => {
  const S = partie({ justice: 'cellule', dossier: 100 }); S.flic = { vise: 'rue', fin: 1e9, su: 1e9, ruse: 'nier', fois: 3, issue: 'subie', notes: [['debut', 2], ['laverie', 30]], ecrit: 30 }; const j = Math.floor(S.jours), N = M.purger(S, 'droit', () => 0.5);
  assert.deepEqual(N.flic, { vise: '', fin: 0, su: 0, ruse: '', fois: 0, issue: '', notes: [['debut', 2], ['laverie', 30]], ecrit: 0 }); M.tick(N, 1, non); assert.equal(F.carnet(N).pop().id, 'retour'); assert.ok(F.carnet(N).pop().j >= j + 729);
  const Q = M.passerLaMain(Object.assign(M.charger(lire(8)), { parees: 7, rafles: 4, coupsReussis: 12, journees: 3, cartons: 2, faits: { ...M.charger(lire(8)).faits, chantiers: 9, calme: 90 }, flic: { ...F.neuf().flic, notes: [['debut', 2]] } }), 'chicago'); assert.deepEqual(Q.flic, F.neuf().flic); M.tick(Q, 1, non); assert.deepEqual(F.carnet(Q).map((x) => x.id), ['famille']);
  // les compteurs courent depuis la premiere generation : ce qui s'est passe dans l'ancienne ville ne le regarde pas
  Q.prochainRaid = Q.prochainEvt = 1e12; for (let i = 0; i < 80; i++) { Q.chaleur = 5; M.tick(Q, 30, non); } const lus = F.carnet(Q).map((x) => x.id); for (const id of ['rafle', 'paree', 'paree5', 'coup', 'coups10', 'journee', 'carton', 'travaux', 'calme']) assert.ok(!lus.includes(id), id);
  const R = M.charger(JSON.stringify(Object.assign(M.charger(lire(4)), { justice: 'proces', dossier: 100 }))); M.plaider(R, 'livrer', oui); assert.equal(R.justice, null); assert.ok(R.flic.notes.some(([id]) => id === 'relaxe')); assert.equal(R.flic.issue, 'relaxe');
});

test('sauvegarde : son carnet et sa memoire reviennent, rien d\'abime ne passe', () => {
  const S = partie({ jours: 200 }); S.flic = { vise: 'rue', fin: S.t + 500, su: S.t + 60, ruse: 'vider', fois: 2, issue: 'paree', notes: [['debut', 2], ['laverie', 30]], ecrit: 199 }; assert.deepEqual(M.charger(JSON.stringify(S)).flic, S.flic);
  const o = JSON.parse(JSON.stringify(S)), abime = (flic) => M.charger(JSON.stringify({ ...o, flic })).flic, neuf = F.neuf().flic;
  for (const x of [undefined, null, 4, 'non', []]) assert.deepEqual(abime(x), neuf); assert.deepEqual(abime({ vise: 'lune', fin: 3, su: 'x', ruse: 'fuir', fois: 2, issue: 'gagne', notes: 'x', ecrit: -4 }), neuf);
  assert.deepEqual(abime({ notes: [['debut', 2], ['debut', 3], ['inconnu', 4], null, ['laverie', 'x'], ['bus', 9999]], ecrit: 1e9, ruse: 'nier', fois: 1e9 }), { ...neuf, notes: [['debut', 2], ['bus', 200]], ecrit: 200, ruse: 'nier', fois: 99 });
});

test('a l\'ecran : la fiche de descente dit a quoi il s\'attend, l\'onglet Police dit le reste', () => {
  const S = partie({ jours: 120, contacts: { agent: 1 } }); S.flic = { ...F.neuf().flic, vise: 'rue', fin: S.t + 1e6, ruse: 'vider', fois: 1, notes: [['debut', 2], ['bus', 9], ['laverie', 14], ['salue', 21], ['nom', 30], ['kebab', 44]], ecrit: 120 }; S.descente = { m: 'rue', fin: S.t + 60, agressif: false };
  const p = page(S); assert.match(p.texte('appel'), /Descente dans .*Le commissaire Bonnefoi vise la rue\. Choisis ce que tu perds\./); assert.match(bouton(p, 'Tout déménager').textContent, /Il s'y attend\s: 15\s% de la caisse, au lieu de 10\./); assert.doesNotMatch(bouton(p, 'Faire comme si').textContent, /attend/);
  bouton(p, 'Faire comme si').click(); p.avancer(1); p.fermer(); assert.equal(p.lire().flic.ruse, 'nier');
  const q = page({ ...S, descente: null }); assert.match(q.texte('contenu'), /Le commissaire Bonnefoi surveille ce milieu\s: c'est ici que tomberait la prochaine descente\./); q.$('o-police').click(); q.avancer(1); const t = q.texte('contenu');
  assert.match(t, /^Le commissaire Bonnefoi«\s.+\s»Il surveille la rue\s: c'est là que tomberait la prochaine descente\.Il s'attend à ce que tu déménages encore\./); assert.match(t, /Son carnet.*A repris une laverie.*N'y mange jamais/); assert.doesNotMatch(t, /Nouvelle tête/); assert.match(t, /Adjoint du commissaire Bonnefoi/);
  bouton(q, 'Relire depuis le début').click(); q.avancer(1); assert.match(q.texte('contenu'), /5 janv\. 93|6 janv\. 93/); assert.match(q.texte('contenu'), /Nouvelle tête au coin de la rue/); bouton(q, 'Ne garder que les dernières').click(); q.avancer(1); assert.doesNotMatch(q.texte('contenu'), /Nouvelle tête/); q.fermer();
  const r = page({ ...S, descente: null, contacts: {}, ville: 'neoparis' }); assert.doesNotMatch(r.texte('contenu'), /surveille ce milieu/); r.$('o-police').click(); r.avancer(1); assert.match(r.texte('contenu'), /Elle surveille un de tes milieux\. Un agent de quartier te dirait lequel\./); r.fermer();
  const u = page({ ...S, descente: null, justice: 'proces', dossier: 100 }); assert.match(u.texte('contenu'), /Le commissaire Bonnefoi lit son carnet à la cour\s: «\sA repris un commerce de bouche\. N'y mange jamais\. Se renseigner\.\s»/); u.fermer();
});

test('l\'aide previent a la deuxieme descente, pas a la premiere', () => {
  const S = partie({ aides: {}, aideCoupee: 0 }); G.ETAPES.forEach((e) => { S.aides[e.id] = 2; }); ['quartier', 'attaque', 'imprevu', 'appel', 'dossier', 'chaleur', 'dynastie'].forEach((id) => { S.aides[id] = 2; });
  prevenir(S); assert.equal(G.conseil(S).id, 'descente'); B.parer(S, 'vider', oui); assert.equal(G.conseil(S), null); F.retenir(S, ''); S.fermes = {}; prevenir(S); assert.equal(G.conseil(S), null, 'sans habitude, rien a dire'); B.parer(S, 'vider', oui); S.fermes = {}; prevenir(S); assert.equal(G.conseil(S).id, 'habitude'); B.parer(S, 'vider', oui); assert.equal(G.conseil(S), null); S.fermes = {}; prevenir(S); assert.equal(G.conseil(S), null, 'une seule fois');
});
