const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js'), { temps: J, police: B } = M;
const oui = () => 0, non = () => 0.9999, proche = (x, y, quoi) => assert.ok(Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(y)), `${quoi} : ${x} au lieu de ${y}`);
const base = (rang = 3) => { const S = M.nouveau(); Object.assign(S, { rang, rangMax: rang, jours: 1000, prochainEvt: 1e9, prochainRaid: 1e9, prochaineRencontre: 1e9 }); M.Z.donner(S, 4); M.AFFAIRES.filter((a) => a.rang <= rang).forEach((a) => { S.affaires[a.id] = 10; }); S.hommes = { momo: { loyaute: 60 } }; return S; };

test('la date avance d\'un jour par minute jouée, et beaucoup moins vite en ton absence', () => {
  const S = M.nouveau(), jour = () => J.date(S).toISOString().slice(0, 10); assert.equal(jour(), '1993-01-04'); for (let i = 0; i < 60; i++) M.tick(S, 1, non); assert.equal(jour(), '1993-01-05');
  M.absence(S, 12 * 3600, non); assert.ok(S.jours > 10 && S.jours < 40, String(S.jours)); S.ville = 'neoparis'; assert.equal(J.date(S).getUTCFullYear(), 2084);
});

test('l\'air du temps : rien au début, jamais deux fois de suite le même, et il passe', () => {
  const P = base(1); for (let i = 0; i < 300; i++) M.tick(P, 60, oui); assert.equal(P.air, null);
  const S = base(7), vus = new Set(); let avant = '', graine = 7; const rng = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6000; i++) { S.jours++; J.souffler(S, rng); if (S.air && S.air.id !== avant) { avant = S.air.id; vus.add(avant); } } assert.ok(vus.size >= 12, String(vus.size)); assert.ok(S.dernierAir);
  M.J.AIRS.forEach((a) => { assert.ok(['m', 'expo', 'risque', 'cap', 'pots', 'clients'].some((k) => a[k]), a.id); Object.keys(a.m || {}).forEach((m) => assert.ok(M.M[m], a.id)); });
  const faible = base(2); for (let i = 0; i < 4000; i++) { faible.jours++; J.souffler(faible, rng); if (faible.air) Object.keys(J.air(faible).m).forEach((m) => assert.ok(M.D.MILIEUX.findIndex((x) => x.id === m) <= 2, 'un milieu pas encore ouvert : ' + m)); }
});

test('l\'air du temps change vraiment les règles', () => {
  const avec = (id) => { const S = base(6); S.facades.laverie = 10; S.chaleur = 60; S.air = id ? { id, fin: 1e9 } : null; return S; }, nu = avec();
  proche(B.risque(avec('greve')), 0.4 * B.risque(nu), 'descentes'); proche(B.pression(avec('autre')), 0.75 * B.pression(nu), 'chaleur'); proche(M.capacite(avec('fisc')), 0.7 * M.capacite(nu), 'blanchiment'); proche(B.coutEtouffer(avec('elections')), 0.6 * B.coutEtouffer(nu), 'pots-de-vin'); proche(M.coutContact(avec('elections'), 'agent'), 0.6 * M.coutContact(nu, 'agent'), 'contacts');
  const a = M.AFFAIRES.find((x) => x.milieu === 'nuit'); proche(M.revenuAffaire(avec('finale'), a), 1.25 * M.revenuAffaire(nu, a), 'la nuit'); const S = avec('festival'), T = avec(); S.clients = T.clients = 0; M.tick(S, 10, non); M.tick(T, 10, non); proche(S.clients, 1.5 * T.clients, 'clients');
});

test('trois choses par vrai jour : différentes, payées une fois, et la journée complète allège le dossier', () => {
  assert.equal(J.journee(M.nouveau(), 'a', oui), false, 'pas au tout début'); const S = base(3); S.dossier = 30; assert.ok(J.journee(S, 'a', oui)); assert.equal(J.journee(S, 'a', oui), false, 'une seule fois par jour');
  const ids = S.taches.liste.map((x) => x.id); assert.equal(new Set(ids).size, 3); assert.equal(J.encaisser(S, 0), null, 'pas encore faite');
  const p = S.propre; S.taches.liste.forEach((x) => { x.base -= x.sur; }); S.taches.liste.forEach((x, i) => { assert.equal(J.avance(S, x), x.sur); const r = J.encaisser(S, i); assert.equal(r.tout, i === 2); assert.equal(J.encaisser(S, i), null, 'déjà payée'); }); proche(S.propre - p, 3 * J.paie(S), 'paie'); proche(S.dossier, 30 - J.REPOS, 'dossier'); assert.equal(S.journees, 1);
  assert.ok(J.journee(S, 'b', oui)); assert.ok(S.taches.liste.every((x) => !ids.includes(x.id)), 'jamais deux jours de suite la même'); S.taches.liste[1].base -= S.taches.liste[1].sur; const q = S.propre; assert.ok(J.journee(S, 'c', oui)); proche(S.propre - q, J.paie(S), 'ce qui était fini hier est payé');
});

test('chaque chose à faire se compte pour de vrai', () => {
  const S = base(5), avance = (id, f) => { S.taches = { cle: 'x', liste: [{ id, base: J.tache(id).lire(S), sur: 99, pris: 0 }] }; f(); assert.ok(J.avance(S, S.taches.liste[0]) > 0, id); }; S.sale = S.propre = 1e12; S.t = 1e4;
  avance('clients', () => M.dealer(S)); avance('niveaux', () => M.acheterAffaire(S, 'rue0', 1)); avance('appels', () => { S.evenement = { id: M.D.EVENEMENTS[0].id, homme: 'momo' }; M.choisir(S, 0, oui); }); avance('passants', () => { S.rencontre = { id: 'dame', fin: 1e9, cle: 1 }; M.vie.repondre(S, 0, oui); });
  avance('calme', () => { S.chaleur = 0; S.modes = { rue: 0, casse: 0, contrebande: 0, nuit: 0, jeu: 0, faux: 0 }; B.passer(S, 60, non); }); avance('patrons', () => M.negocier(S, 'laverie', 'cadeau', non)); avance('chantier', () => { M.chantiers.ameliorer(S, 'rue1'); S.t += 1e6; M.chantiers.passer(S); }); avance('coup', () => { M.lancerCoup(S, 'recette'); S.descente = null; M.tick(S, 1e4, oui); S.descente = null; });
  avance('prime', () => M.prime(S, 'momo')); avance('zone', () => { const i = S.zones.findIndex((z, k) => !z.o && M.Z.aPortee(S, k)); assert.ok(M.Z.racheter(S, i)); }); avance('clan', () => { S.clans.dockers.pret = 0; assert.ok(M.Z.negocierClan(S, 'dockers', 'cadeau')); }); avance('contrat', () => { S.contratsFaits++; });
  assert.deepEqual(M.J.TACHES.map((x) => x.id).sort(), ['appels', 'calme', 'chantier', 'clan', 'clients', 'contrat', 'coup', 'niveaux', 'passants', 'patrons', 'prime', 'zone']); M.J.TACHES.forEach((x) => { assert.ok(x.texte(x.sur(S)).length > 8); assert.ok(x.sur(S) > 0); });
});

test('sauvegarde : la date, l\'air et les choses du jour reviennent, l\'invalide est écarté', () => {
  const S = base(3); S.air = { id: 'greve', fin: 1010 }; J.journee(S, 'a', oui); const T = M.charger(JSON.stringify(S)); ['jours', 'air', 'taches', 'faits', 'dernierAir'].forEach((k) => assert.deepEqual(T[k], S[k], k));
  const X = M.charger(JSON.stringify({ ...S, air: { id: 'zoo', fin: 5 }, taches: { cle: 4 }, faits: { niveaux: -5, zoo: 3 } })); assert.equal(X.air, null); assert.deepEqual(X.taches, { cle: '', liste: [] }); assert.equal(X.faits.niveaux, 0); assert.equal(X.faits.zoo, undefined);
});
