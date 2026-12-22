const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js'), { police: B, ECO } = M, R = M.B.REGLES;
const oui = () => 0, non = () => 0.9999, proche = (x, y, quoi) => assert.ok(Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y)), `${quoi} : ${x} au lieu de ${y}`);
// Un caïd ordinaire : trois milieux, des hommes, deux lieutenants, des armes, deux contacts.
function caid(plus = {}) {
  const S = M.nouveau(); Object.assign(S, { rang: 3, rangMax: 3, jours: 1000, t: 1000, sale: 2e6, propre: 1e9, chaleur: 60, dossier: 20, troupes: 12, prochainEvt: 1e9, prochainRaid: 1e9, prochaineRencontre: 1e9 });
  M.Z.donner(S, 4); M.AFFAIRES.filter((a) => a.rang <= 3).forEach((a) => { S.affaires[a.id] = 30; }); S.hommes = { momo: { loyaute: 60 }, vera: { loyaute: 50 } }; S.arsenal = { fusils: 10 }; S.contacts = { agent: 2, commissaire: 2 };
  S.choix = { '1-0': { i: 0, ok: true } }; return Object.assign(S, plus);
}
const prevenu = (plus) => { const S = caid(plus); B.annoncer(S, () => 0.5); assert.ok(S.descente); return S; };
const photo = (S) => ({ sale: S.sale, propre: S.propre, chaleur: S.chaleur, dossier: S.dossier, troupes: S.troupes, momo: S.hommes.momo && S.hommes.momo.loyaute, fusils: S.arsenal.fusils, affaires: { ...S.affaires } });

test('sous 35 aucune descente, au-dessus le risque grimpe, et elle prévient toujours', () => {
  assert.equal(B.risque(caid({ chaleur: 35 })), 0); let avant = 0; for (const c of [40, 50, 60, 75, 90, 100]) { const r = B.risque(caid({ chaleur: c })); assert.ok(r > avant, String(c)); avant = r; } assert.equal(avant, 1);
  const calme = caid({ chaleur: 20 }); M.D.MILIEUX.forEach((m) => { calme.modes[m.id] = 0; }); calme.affaires = { rue0: 10 }; for (let i = 0; i < 2000; i++) M.tick(calme, 1, oui); assert.ok(calme.chaleur < 35); assert.equal(calme.rafles, 0);
  const S = prevenu(); assert.equal(S.descente.fin - S.t, R.preavis + 2 * R.parAgent, 'les agents préviennent plus tôt'); assert.equal(S.rafles, 0);
});

test('laissée sans réponse, elle prend exactement ce qui était annoncé, puis laisse souffler', () => {
  const S = prevenu({ chaleur: 60 }), { m, fin } = S.descente, e = B.pleine(S, m), a = photo(S); S.t = fin; const r = B.passer(S, 0, non);
  assert.equal(r.milieu, m); assert.equal(S.rafles, 1); assert.equal(S.descente, null); proche(S.sale - a.sale, e.sale, 'caisse'); proche(S.chaleur, R.reste, 'chaleur'); assert.equal(a.affaires[e.niveaux[0]] - S.affaires[e.niveaux[0]], e.niveaux[1]);
  assert.ok(M.ferme(S, m)); proche(S.fermes[m] - S.t, e.ferme * ECO.JOUR, 'fermeture'); proche(S.dossier - a.dossier, e.dossier * M.mods(S).preuve, 'dossier'); assert.equal(S.arsenal.fusils, 8);
  S.chaleur = 99; B.passer(S, 1, oui); assert.equal(S.descente, null, 'pas deux de suite'); S.t = S.calme; B.passer(S, 1, oui); assert.ok(S.descente);
});

test('chaque réponse fait exactement ce qui est écrit dessus', () => {
  let vus = 0;
  for (const chaleur of [45, 80]) for (const c of B.parades(prevenu({ chaleur }))) for (const ok of [true, false]) {
    if (!ok && !c.ko) continue; const S = prevenu({ chaleur }), { m } = S.descente, d = B.parades(S).find((x) => x.id === c.id), e = ok ? d.ok : d.ko, a = photo(S), r = B.parer(S, c.id, ok ? oui : non), quoi = `${c.id} ${ok} : `; vus++;
    assert.equal(r.reussi, ok, quoi); assert.equal(r.texte, e.r); assert.ok(e.r.length > 10); assert.equal(S.descente, null); assert.equal(S.parees, ok ? 1 : 0); assert.equal(S.rafles, ok ? 0 : 1);
    proche(S.sale - a.sale, e.sale || 0, quoi + 'caisse'); proche(a.propre - S.propre, d.cout || 0, quoi + 'prix'); proche(S.chaleur - a.chaleur, Math.max(-a.chaleur, e.chaleur || 0), quoi + 'chaleur');
    proche(S.dossier - a.dossier, (e.dossier || 0) * M.mods(S).preuve, quoi + 'dossier'); assert.equal(S.troupes - a.troupes, e.hommes || 0); proche(S.hommes.momo.loyaute - a.momo, e.loyaute || 0, quoi + 'loyauté');
    proche(Math.max(0, (S.fermes[m] || 0) - S.t), (e.ferme || 0) * ECO.JOUR, quoi + 'fermeture'); assert.equal(S.arsenal.fusils, e.armes ? 8 : 10); for (const id of Object.keys(a.affaires)) assert.equal(a.affaires[id] - S.affaires[id], e.niveaux && e.niveaux[0] === id ? e.niveaux[1] : 0, quoi + id);
  }
  assert.equal(vus, 12);
});

test('un milieu en style agressif laisse plus de traces, et se calmer après l\'annonce n\'y change rien', () => {
  const m = prevenu().descente.m, S = prevenu({ modes: { [m]: 2 } }), T = prevenu(); assert.equal(S.descente.m, m); assert.ok(S.descente.agressif && !T.descente.agressif);
  const lire = (U) => ({ rien: B.pleine(U, m).dossier, ...Object.fromEntries(B.parades(U).map((p) => [p.id, p.ok.dossier || 0])), pari: B.parades(U).find((p) => p.id === 'nier').ko.dossier }), a = lire(T), b = lire(S);
  for (const k of ['rien', 'vider', 'tomber', 'pari']) assert.equal(b[k] - a[k], R.traces, k); assert.equal(b.commissaire, 0, 'le commissaire efface tout, à son prix');
  S.modes[m] = 0; assert.deepEqual(lire(S), b); assert.ok(M.charger(JSON.stringify(S)).descente.agressif); T.modes[m] = 2; assert.deepEqual(lire(T), a, 'changer de style pendant l\'attente ne change rien, dans aucun sens');
});

test('certaines réponses se refusent, et aucune ne marche sans descente', () => {
  assert.deepEqual(B.parades(caid()), []); assert.equal(B.parer(caid(), 'vider', oui), null);
  const seul = prevenu({ rang: 0, rangMax: 0, contacts: {} }); assert.deepEqual(B.parades(seul).map((x) => x.id), ['vider', 'nier'], 'un petit dealer n\'a pas encore d\'hommes à sacrifier');
  const S = prevenu({ troupes: 2 }); assert.equal(B.parer(S, 'tomber', oui), null); assert.ok(S.descente); S.contacts.commissaire = 0; assert.ok(!B.parades(S).some((x) => x.id === 'commissaire'));
  const T = prevenu({ propre: 10 }); assert.equal(B.parer(T, 'commissaire', oui), null); assert.equal(T.propre, 10); assert.ok(T.descente); assert.equal(B.parer(T, 'fuir', oui), null);
});

test('le dossier : il enfle tout seul au chaud, maigrit au frais, et pèse bien avant le procès', () => {
  const pente = (c, d = 20) => B.pente(caid({ chaleur: c, dossier: d })); assert.ok(pente(70) > pente(50) && pente(50) > 0); assert.equal(pente(38), 0); assert.ok(pente(20) < 0);
  const S = caid({ chaleur: 70 }), a = S.dossier, p = B.pente(S); B.passer(S, 0.06, non); proche(S.dossier - a, p * 0.001, 'pente annoncée');
  const descend = (d) => { const T = caid({ chaleur: 95, dossier: d }); T.modes = { rue: 0, casse: 0, contrebande: 0, nuit: 0 }; B.passer(T, 60, non); return 95 - T.chaleur; }; assert.ok(descend(10) > 1.8 * descend(40), 'filature');
  const cap = (d) => M.capacite(caid({ dossier: d, facades: { laverie: 10 } })); proche(cap(60), cap(20) * 0.7, 'comptes épluchés');
  proche(B.risque(caid({ dossier: 85 })), 1.5 * B.risque(caid()), 'mise en examen'); proche(B.coutEtouffer(caid({ dossier: 85 })), 2 * B.coutEtouffer(caid()), 'pots-de-vin'); proche(M.coutContact(caid({ dossier: 85 }), 'agent'), 2 * M.coutContact(caid(), 'agent'), 'contacts');
  const J = prevenu({ dossier: 99 }); M.instruire(J, 5); assert.equal(J.justice, 'proces'); assert.equal(J.descente, null); assert.equal(J.dossier, 100);
});

test('étouffer et faire disparaître : une attente, un prix qui monte puis qu\'on oublie, et un risque', () => {
  const S = caid(), c = B.coutEtouffer(S), n = S.propre; assert.ok(B.etouffer(S)); proche(n - S.propre, c, 'prix'); proche(S.chaleur, 60 - R.etouffe, 'chaleur'); assert.equal(B.etouffer(S), false, 'il faut attendre'); proche(B.coutEtouffer(S), 1.5 * c, 'plus cher');
  S.t += B.attenteEtouffer(S); assert.ok(B.etouffer(S)); for (let i = 0; i < 60; i++) B.passer(S, ECO.JOUR, non); proche(B.coutEtouffer(S), c, 'oublié');
  const T = caid({ dossier: 50 }); assert.equal(B.nettoyer(T, non), null, 'personne au greffe'); T.contacts.greffier = 1; const k = B.coutNettoyer(T); assert.ok(B.nettoyer(T, non).reussi); proche(T.dossier, 50 - R.piecesOtees, 'pièces'); proche(1e9 - T.propre, k, 'prix'); assert.equal(B.nettoyer(T, non), null, 'il faut attendre');
  T.t += B.attenteNettoyer(T); assert.ok(B.coutNettoyer(T) > k); const d = T.dossier; assert.equal(B.nettoyer(T, oui).reussi, false); proche(T.dossier - d, R.pieceRatee * M.mods(T).preuve, 'raté');
  const G = caid(); let avant = 1; for (const g of [1, 4, 8, 10]) { G.contacts.greffier = g; const r = B.risqueNettoyer(G); assert.ok(r <= avant && r >= 0.05); avant = r; }
});

test('on se cache, mais on ne disparaît jamais', () => {
  const S = caid(), nu = B.cible({ ...S, contacts: {} }); assert.ok(B.cible(S) < nu); M.CONTACTS.forEach((c) => { S.contacts[c.id] = 10; }); S.atouts.silence = 5; S.projets.hopital = 1; S.zones.forEach((z, i) => { z.o = 'moi'; S.amenages[i] = { t: 'planque', n: 3 }; });
  assert.ok(B.couverture(S) >= R.plancher); assert.ok(B.brute(S) > 0 && B.pression(S) >= B.brute(S) * R.plancher * 0.99); const parts = M.D.MILIEUX.reduce((s, m) => s + B.part(S, m.id), 0); proche(parts, B.cible(S), 'la somme des parts');
  const T = caid(); const c = B.cible(T); T.modes.rue = 0; assert.ok(B.cible(T) < c); T.modes.rue = 2; assert.ok(B.cible(T) > c); assert.ok(B.cible(T) < 100);
});

test('partir n\'arrête pas les camionnettes, mais aucune descente ne commence en ton absence', () => {
  const S = prevenu(); M.absence(S, 600, non); assert.equal(S.rafles, 1); assert.equal(S.descente, null); const T = caid({ chaleur: 100 }); M.absence(T, 9e4, oui); assert.equal(T.rafles, 0); assert.equal(T.descente, null); assert.ok(T.calme > T.t);
});

test('sauvegarde : une descente en cours revient, une descente abîmée disparaît', () => {
  const S = prevenu(); assert.deepEqual(M.charger(JSON.stringify(S)).descente, S.descente); for (const d of [{ m: 'zoo', fin: 5 }, { m: 'rue' }, 3, { m: 'cyber', fin: 9 }]) assert.equal(M.charger(JSON.stringify({ ...S, descente: d })).descente, null);
});

test('une partie de la version précédente continue sans mauvaise surprise', () => {
  const S = M.charger(JSON.stringify({ v: 1, eco: 2, t: 5000, rang: 4, rangMax: 4, chaleur: 95, dossier: 92, sale: 5e6, affaires: { rue0: 60, casse0: 40 }, amelio: { rue0: 2 }, nettoyages: 9, placements: [{ id: 'musique', mise: 1000, fin: 99999 }] }));
  assert.ok(S.chaleur <= 30 && S.dossier <= 35 && S.nettoyages <= 2); assert.equal(S.eco, 3); assert.equal(S.sale, 5e6); assert.equal(S.affaires.rue0, 60); assert.equal(S.faits.chantiers, 2); assert.equal(S.jours, 500);
  for (let i = 0; i < 4 * 60; i++) M.tick(S, 1, () => 0.5); assert.equal(S.rafles, 0); assert.equal(S.placements.length, 0); const T = M.charger(JSON.stringify({ ...S, chaleur: 80 })); assert.equal(T.chaleur, 80, 'une seule adaptation');
});
