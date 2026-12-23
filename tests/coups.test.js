'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const M = require('../js/moteur.js'), G = require('../js/guide.js'), { ouvrir } = require('./navigateur.js'), O = M.coups, { MANIERES, TALENTS, IMPREVUS, MOTS, REGLES } = M.O, COUPS = M.D.COUPS;
const PARTIES = process.env.PARTIES || path.join(__dirname, 'parties'), lire = (n) => fs.readFileSync(path.join(PARTIES, `grade${n}.json`), 'utf8');
// Une partie du grade 8, sans rien qui tourne : tous les coups et tous les lieutenants y sont.
const partie = (plus = {}) => { const S = M.charger(lire(8)); return Object.assign(S, { coups: [], descente: null, attaque: null, evenement: null, chaleur: 20, dossier: 10, troupes: 10 }, plus); };
const oui = () => 0, non = () => 0.999, proche = (a, b, quoi) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${quoi || ''} ${a} au lieu de ${b}`);
const finir = (S, id, rng) => { const c = S.coups.find((x) => x.id === id); S.t = c.fin; O.absence(S, rng); };

test('sans rien preparer, un coup vaut exactement ce qu\'il valait avant', () => {
  for (const n of [2, 3, 5, 8]) { const S = M.charger(lire(n)); S.coups = []; for (const c of COUPS) {
    const h = M.D.HOMMES.find((x) => x.milieu === c.milieu).id, d = O.devis(S, c.id, { m: 'prevu', qui: null });
    proche(d.chance, Math.min(0.97, c.chance + (S.hommes[h] ? S.hommes[h].loyaute / 500 : 0) + 0.04 * (S.arsenal.berline || 0)), c.id); proche(d.butin, c.gain * M.revenuBase(S) * (1 + 0.1 * M.perk(S, 'casse')) * M.mods(S).coup + 200, c.id);
    assert.deepEqual([d.duree, d.ok.chaleur, d.ko.chaleur, d.ko.dossier, d.hommes, d.propre], [c.duree, c.chaleur / 2, c.chaleur, c.chaleur / 2, 0, 0], c.id); proche(d.chance, M.chanceCoup(S, c.id)); proche(d.butin, M.gainCoup(S, c.id));
  } }
});
test('ce qui est annonce est ce qui arrive, reussi ou rate, pour chaque maniere et chaque complice', () => {
  for (const { id: m } of MANIERES) for (const qui of [null, ...Object.keys(TALENTS)]) for (const passe of [true, false]) {
    const S = partie(); if (qui) S.hommes[qui].loyaute = 60; O.preparer(S, 'fourgon', { m, qui }); assert.deepEqual(O.plan(S, 'fourgon'), { m, qui });
    const reserve = S.troupes; assert.ok(M.lancerCoup(S, 'fourgon')); const c = S.coups[0], d = O.bilan(S, c); assert.equal(S.troupes, reserve - d.hommes); proche(c.fin - c.debut, d.duree); assert.ok(d.chance < 1 && d.chance > 0);
    const a = { sale: S.sale, propre: S.propre, chaleur: S.chaleur, dossier: S.dossier, reussis: S.coupsReussis }; finir(S, 'fourgon', passe ? oui : non);
    const x = passe ? d.ok : d.ko, cas = [m, qui, passe].join(); proche(S.sale - a.sale, passe ? d.butin - d.propre : 0, cas); proche(S.propre - a.propre, passe ? d.propre : 0, cas); proche(S.chaleur - a.chaleur, M.police.chauffe(S, x.chaleur), cas);
    proche(S.dossier - a.dossier, passe ? 0 : d.ko.dossier * M.mods(S).preuve, cas); assert.equal(S.troupes, passe ? reserve : reserve - d.hommes, cas); assert.equal(S.coupsReussis, a.reussis + (passe ? 1 : 0)); if (qui) assert.equal(S.hommes[qui].loyaute, 60 + x.loyaute, cas);
    assert.equal(S.coups.length, 0); assert.equal(S.dernierCoup.ok, passe); if (qui) assert.ok(S.journal.some((l) => l.texte.includes(MOTS[qui][passe ? 0 : 1])), cas);
  }
});
test('aucune maniere n\'est la meilleure en tout, et chaque talent se voit dans le devis', () => {
  const S = partie(); for (const c of COUPS) { const [a, b, f] = MANIERES.map(({ id }) => O.devis(S, c.id, { m: id, qui: null }));
    assert.ok(a.butin < b.butin && b.butin < f.butin && a.chance >= b.chance && b.chance >= f.chance && a.ko.chaleur < b.ko.chaleur && b.ko.chaleur < f.ko.chaleur && a.duree > b.duree && b.duree > f.duree, c.id); }
  const seul = O.devis(S, 'coffre', { m: 'prevu', qui: null }), avec = (qui) => O.devis(S, 'coffre', { m: 'prevu', qui });
  proche(avec('momo').ok.chaleur, seul.ok.chaleur * 0.6); proche(avec('vera').butin, seul.butin * 1.15); proche(avec('capitaine').duree, seul.duree * 0.7); proche(avec('lola').chance, seul.chance + 0.06);
  proche(avec('croupier').butin, seul.butin * 1.25); proche(avec('croupier').chance, seul.chance - 0.04); assert.equal(avec('encre').ko.dossier, 0); assert.ok(seul.ko.dossier > 0); proche(avec('zero').chance, seul.chance + 0.09); proche(avec('notaire').propre, seul.butin * 0.3);
  assert.deepEqual(Object.keys(TALENTS).sort(), M.D.HOMMES.map((h) => h.id).sort()); assert.deepEqual(Object.keys(MOTS).sort(), Object.keys(TALENTS).sort());
});
test('le butin se compte au depart : ce qui change ensuite en ville n\'y touche pas', () => {
  const S = partie(); O.preparer(S, 'coffre', { qui: 'vera' }); const d = O.devis(S, 'coffre'); M.lancerCoup(S, 'coffre'); proche(O.bilan(S, S.coups[0]).butin, d.butin, 'son absence de sa zone ne change rien'); S.zones.forEach((z, i) => { if (i > 3) z.o = 'casta'; }); S.affaires = { rue0: 1 }; const avant = S.sale; finir(S, 'coffre', oui); proche(S.sale - avant, d.butin);
});
test('en force, il faut deux hommes ; ils reviennent, ou pas', () => {
  const S = partie({ troupes: 1 }); O.preparer(S, 'recette', { m: 'force' }); assert.match(O.refus(S, 'recette'), /deux hommes/); assert.equal(M.lancerCoup(S, 'recette'), false); assert.equal(S.troupes, 1); S.troupes = 2; assert.ok(M.lancerCoup(S, 'recette')); assert.equal(S.troupes, 0);
});
test('la maniere s\'ouvre au premier coup reussi, le complice au deuxieme', () => {
  const S = partie({ coupsReussis: 0 }); assert.equal(O.preparer(S, 'recette', { m: 'force' }), false); S.coupsReussis = 1; assert.ok(O.preparer(S, 'recette', { m: 'force' })); assert.equal(O.preparer(S, 'recette', { qui: 'momo' }), false); S.coupsReussis = 2; assert.ok(O.preparer(S, 'recette', { qui: 'momo' })); assert.deepEqual(O.plan(S, 'recette'), { m: 'force', qui: 'momo' });
  S.coupsReussis = 0; assert.deepEqual(O.plan(S, 'recette'), { m: 'prevu', qui: null }); assert.equal(O.preparer(S, 'recette', { m: 'nimporte' }), false); assert.equal(O.preparer(S, 'inconnu', { m: 'force' }), false);
});
test('un complice ne va que sur un coup a la fois, et laisse sa zone sans responsable', () => {
  const S = partie(); S.atouts.reseau = 2; const E = M.gestion, zone = S.zones.findIndex((z) => z.o === 'moi'); S.chefs = {}; assert.ok(E.nommer(S, 'vera', zone)); const forte = E.defense(S, zone), aide = E.libres(S).length;
  O.preparer(S, 'fourgon', { qui: 'vera' }); O.preparer(S, 'recette', { qui: 'vera' }); O.preparer(S, 'gala', { qui: 'lola' }); assert.ok(M.lancerCoup(S, 'fourgon')); assert.equal(E.chef(S, zone), null); assert.equal(E.titulaire(S, zone), 'vera'); assert.ok(E.defense(S, zone) < forte); assert.equal(E.libres(S).length, aide);
  assert.match(O.refusComplice(S, 'vera'), /déjà sur un coup/); assert.equal(O.plan(S, 'recette').qui, null); assert.ok(M.lancerCoup(S, 'recette')); assert.equal(S.coups[1].qui, null); assert.ok(M.lancerCoup(S, 'gala')); assert.equal(E.libres(S).length, aide - 1);
  S.t = S.coups[0].fin; O.absence(S, oui); assert.equal(E.chef(S, zone), 'vera'); proche(E.defense(S, zone), forte); assert.equal(O.plan(S, 'recette').qui, 'vera', 'le choix est garde');
});
test('un lieutenant qui t\'aime peu garde parfois la moitie, et le bouton l\'annonce', () => {
  const S = partie(); S.hommes.vera.loyaute = 20; O.preparer(S, 'fourgon', { qui: 'vera' }); M.lancerCoup(S, 'fourgon'); const d = O.bilan(S, S.coups[0]), avant = S.sale; assert.ok(d.vol); finir(S, 'fourgon', oui); proche(S.sale - avant, d.butin / 2); assert.ok(S.dernierCoup.vole);
  const U = partie(), tirages = [0, REGLES.vol]; U.hommes.vera.loyaute = 20; O.preparer(U, 'fourgon', { qui: 'vera' }); M.lancerCoup(U, 'fourgon'); const tout = O.bilan(U, U.coups[0]).butin, caisse = U.sale; finir(U, 'fourgon', () => (tirages.length > 1 ? tirages.shift() : tirages[0])); proche(U.sale - caisse, tout); assert.equal(U.dernierCoup.vole, false, 'trois fois sur quatre, le compte y est');
  const T = partie(); T.hommes.vera.loyaute = REGLES.doute; assert.equal(O.devis(T, 'fourgon', { m: 'prevu', qui: 'vera' }).vol, false);
});
test('il part avec eux, il te quitte en route : son talent part avec lui, rien ne casse', () => {
  const S = partie(); O.preparer(S, 'fourgon', { qui: 'vera' }); const seul = O.devis(S, 'fourgon', { m: 'prevu', qui: null }).butin; M.lancerCoup(S, 'fourgon'); delete S.hommes.vera; const avant = S.sale; finir(S, 'fourgon', oui); proche(S.sale - avant, seul); assert.equal(S.dernierCoup.qui, null);
});

// ---- L'imprevu
const enRoute = (id = 'coffre', plus = {}) => { const S = partie(plus); assert.ok(M.lancerCoup(S, id)); return S; };
test('l\'imprevu : a mi-chemin, une fois, seulement si tu es la, jamais avant le troisieme coup', () => {
  const S = enRoute(); S.t += 2000; O.passer(S, oui); assert.equal(S.coups[0].imp, undefined, 'trop tot'); S.t += 1000; O.passer(S, oui); assert.ok(O.attend(S.coups[0])); const n = S.coups[0].imp.n; assert.match(S.journal[0].texte, /./); assert.equal(S.journal[0].qui, 'La chambre forte du casino'); O.passer(S, oui); assert.equal(S.coups[0].imp.n, n);
  const calme = enRoute(); calme.t += 3000; O.passer(calme, non); assert.equal(calme.coups[0].imp, null); O.passer(calme, oui); assert.equal(calme.coups[0].imp, null, 'un seul tirage'); const absent = enRoute(); absent.t += 3000; O.absence(absent, oui); O.passer(absent, oui); assert.equal(absent.coups[0].imp, null, 'en ton absence, tout suit le plan');
  const neuf = enRoute('coffre', { coupsReussis: 1 }); neuf.t += 3000; O.passer(neuf, oui); assert.equal(neuf.coups[0].imp, null); const S2 = partie(); S2.imprevus.coffre = 1; M.lancerCoup(S2, 'coffre'); S2.t += 3000; O.passer(S2, oui); assert.equal(S2.coups[0].imp.n, 1, 'la deuxieme histoire apres la premiere');
  COUPS.forEach((c) => assert.ok(O.risqueImprevu(c.id) > 0.2 && O.risqueImprevu(c.id) <= 0.8)); assert.ok(O.risqueImprevu('recette') < O.risqueImprevu('gala'));
});
test('chaque imprevu : deux reponses, toujours mieux que le silence, jamais gratuites, et ce qu\'elles annoncent arrive', () => {
  const textes = new Set(); assert.deepEqual(Object.keys(IMPREVUS).sort(), COUPS.map((c) => c.id).sort());
  for (const c of COUPS) IMPREVUS[c.id].forEach((h, n) => { assert.equal(h.choix.length, 2); [h.t, ...h.choix.map((x) => x.nom), ...h.choix.map((x) => x.r)].forEach((t) => { assert.ok(!textes.has(t), t); textes.add(t); });
    h.choix.forEach(({ e }, i) => {
      const S = enRoute(c.id, { sale: 1e12, chaleur: 5, dossier: 5 }), k = S.coups[0]; S.t = (k.debut + k.fin) / 2 + 1; k.imp = { n, r: -1 }; const muet = O.bilan(S, k), prevu = O.bilan(S, k, {}), d = O.bilan(S, k, e), cas = `${c.id} ${n} ${i}`;
      assert.ok(muet.chance < prevu.chance || muet.butin < prevu.butin, cas + ' : le silence coute'); assert.ok(d.chance > muet.chance || d.butin > muet.butin, cas + ' : repondre sert'); assert.ok(e.duree || e.cout || e.chaleur || e.dossier || e.butin < 1 || e.chance < 0, cas + ' : rien n\'est gratuit');
      const a = { sale: S.sale, chaleur: S.chaleur, dossier: S.dossier, fin: k.fin }, prix = O.cout(S, k, i); proche(prix, (e.cout || 0) * prevu.butin); assert.ok(O.repondre(S, c.id, i).texte); proche(a.sale - S.sale, prix, cas); proche(S.chaleur - a.chaleur, e.chaleur ? M.police.chauffe(S, e.chaleur) : 0, cas); proche(S.dossier - a.dossier, (e.dossier || 0) * M.mods(S).preuve, cas); proche(k.fin - a.fin, (e.duree || 0) * (a.fin - k.debut), cas);
      proche(O.bilan(S, k).chance, d.chance); proche(O.bilan(S, k).butin, d.butin); assert.equal(O.repondre(S, c.id, i), null, 'une seule reponse'); const avant = S.sale; finir(S, c.id, oui); proche(S.sale - avant, d.butin - d.propre, cas);
    }); });
});
test('sans reponse, le malus annonce s\'applique ; sans argent, une reponse payante se refuse', () => {
  const S = enRoute('container'), k = S.coups[0]; k.imp = { n: 1, r: -1 }; S.sale = 0; assert.equal(O.repondre(S, 'container', 0), null); assert.equal(k.imp.r, -1); const d = O.bilan(S, k); proche(d.chance, O.bilan(S, k, {}).chance - 0.08); S.t = k.fin; O.passer(S, () => d.chance + 0.01); assert.equal(S.dernierCoup.ok, false); assert.equal(O.repondre(S, 'container', 1), null);
});

// ---- La sauvegarde
test('le plan, le coup en route et son imprevu survivent a la sauvegarde ; un ancien coup suit l\'ancien plan', () => {
  const S = partie(); O.preparer(S, 'coffre', { m: 'force', qui: 'croupier' }); M.lancerCoup(S, 'coffre'); S.t += 3000; O.passer(S, oui); const N = M.charger(JSON.stringify(S)); assert.deepEqual(N.coups, S.coups); assert.deepEqual(N.plans, S.plans); assert.deepEqual(N.imprevus, S.imprevus);
  const T = enRoute(); T.t += 10; assert.equal('imp' in JSON.parse(JSON.stringify(T)).coups[0], false); const U = M.charger(JSON.stringify(T)); U.t += 3000; O.passer(U, oui); assert.ok(O.attend(U.coups[0]), 'l\'imprevu reste a venir');
  const V = M.charger(JSON.stringify({ ...JSON.parse(lire(5)), coups: [{ id: 'fourgon', fin: JSON.parse(lire(5)).t + 100 }], plans: undefined, imprevus: undefined, dernierCoup: undefined })); assert.deepEqual([V.coups[0].m, V.coups[0].qui, V.coups[0].imp], ['prevu', null, null]); assert.deepEqual([V.plans, V.imprevus, V.dernierCoup], [{}, {}, null]); proche(V.coups[0].fin - V.coups[0].debut, 600);
});
test('une sauvegarde bricolee ne fait rien passer d\'inconnu', () => {
  const base = JSON.parse(lire(8)), t = base.t, S = M.charger(JSON.stringify({ ...base, plans: { coffre: { m: 'magie', qui: 'personne' }, inconnu: { m: 'force' }, gala: null }, imprevus: { coffre: 'x', gala: 3 }, dernierCoup: { id: 'coffre', ok: true, sale: 'beaucoup' }, coups: [{ id: 'coffre', debut: t - 10, fin: t + 10, m: 'force', qui: 'personne', imp: { n: 9, r: 4 } }, { id: 'gala', debut: t, fin: t - 5, m: 'force', imp: { n: 0, r: -1 } }] }));
  assert.deepEqual(S.plans, { coffre: { m: 'prevu', qui: null } }); assert.deepEqual(S.imprevus, { gala: 3 }); assert.equal(S.dernierCoup, null); assert.deepEqual(S.coups.map((c) => [c.m, c.qui, c.imp]), [['force', null, null], ['prevu', null, null]]);
});
test('apres la prison ou chez l\'heritier, les plans repartent de zero mais on sait toujours preparer', () => {
  const S = partie(); O.preparer(S, 'coffre', { m: 'force' }); M.lancerCoup(S, 'coffre'); const N = M.passerLaMain(S, 'chicago'); assert.ok(N); assert.deepEqual([N.plans, N.coups, N.dernierCoup], [{}, [], null]); assert.ok(O.choisitManiere(N)); S.justice = 'cellule'; assert.deepEqual(M.purger(S, 'allies', oui).plans, {});
});

// ---- Les conseils et l'ecran
test('le guide explique la maniere, puis le complice, puis le premier imprevu, une fois chacun', () => {
  const S = partie({ coupsReussis: 1, plans: {} }); G.ETAPES.forEach((e) => { if (!['preparer', 'complice'].includes(e.id)) S.aides[e.id] = 2; }); G.ALERTES.forEach((e) => { if (e.id !== 'imprevu') S.aides[e.id] = 2; }); S.aides.preparer = S.aides.complice = S.aides.imprevu = 0; S.jourRang = S.jours - 10; S.aideCoupee = 0;
  const id = () => (G.conseil(S) || {}).id; assert.equal(id(), 'preparer'); O.preparer(S, 'fourgon', { m: 'douceur' }); assert.equal(id(), undefined); S.coupsReussis = 2; assert.equal(id(), 'complice'); M.lancerCoup(S, 'coffre'); S.coups[0].imp = { n: 0, r: -1 }; assert.equal(id(), 'imprevu'); O.repondre(S, 'coffre', 0); assert.equal(id(), 'complice'); O.preparer(S, 'gala', { qui: 'lola' }); assert.equal(id(), undefined);
});
const page = (n, plus = {}, o = {}) => { const heure = { t: Date.UTC(2026, 11, 22, 12) }, stock = { l: new Map(), pages: [] }, S = { ...JSON.parse(lire(n)), quand: heure.t, evenement: null, descente: null, attaque: null, prochainEvt: 1e9, coups: [], aideCoupee: 1, ...plus }; stock.l.set('empire-du-crime', JSON.stringify(S)); const p = ouvrir({ stock, heure, ...o }); p.$('o-equipe').click(); p.avancer(1); return Object.assign(p, { S, dit: () => p.texte('contenu').replace(/\s/g, ' '), touche: (re, k = 0) => p.boutons().filter((b) => re.test(b.textContent))[k].click() }); };
test('a l\'ecran : on prepare, on lance, et la fois suivante un clic suffit', () => {
  const p = page(4, { troupes: 6 }), avant = p.lire() || p.S; assert.doesNotMatch(p.dit(), /Avec qui/); p.touche(/^Préparer/, 2); p.avancer(1); assert.match(p.dit(), /En douceur.*Comme prévu.*En force.*Avec qui.*Personne.*Momo la Puce/); assert.doesNotMatch(p.dit(), /NaN|undefined|Infinity/);
  p.touche(/^En force/); p.touche(/^Véra Pied-de-biche/); p.avancer(1); assert.match(p.dit(), /En force, avec Véra Pied-de-biche\. .+ de réussite/); assert.equal(p.boutons().filter((b) => b.getAttribute('aria-pressed') === 'true').length, 2); const lancer = p.boutons().filter((b) => /^Lancer/.test(b.textContent) && b.parentNode.parentNode.classList.contains('prepa')); assert.equal(lancer.length, 1); lancer[0].click(); p.avancer(1);
  assert.match(p.dit(), /De retour dans/); assert.doesNotMatch(p.dit(), /Avec qui/); p.fermer(); const S = p.lire(); assert.equal(S.coups.length, 1); assert.equal(S.coups[0].m, 'force'); assert.equal(S.coups[0].qui, 'vera'); assert.equal(S.troupes, 4); assert.deepEqual(S.plans[S.coups[0].id], { m: 'force', qui: 'vera' }); assert.ok(avant);
  const q = page(4, { troupes: 6, plans: S.plans }); q.touche(/^Lancer/, 2); q.fermer(); assert.deepEqual([q.lire().coups[0].id, q.lire().coups[0].m, q.lire().coups[0].qui], [S.coups[0].id, 'force', 'vera']);
});
test('a l\'ecran : un imprevu allume une pastille, dit ce que change chaque reponse, et s\'efface une fois regle', () => {
  const t = JSON.parse(lire(4)).t, p = page(4, { coups: [{ id: 'fourgon', m: 'prevu', qui: 'vera', debut: t - 400, fin: t + 200, imp: { n: 0, r: -1 } }] }); assert.match(p.$('o-equipe').textContent, /1$/); assert.match(p.dit(), /Un imprévu\. Le fourgon du mardi est là\. On est lundi\./); assert.match(p.dit(), /Revenir demain3 min 30 s de plus, \d+ % de réussite/); assert.match(p.dit(), /Faire comme si on était mardiChaleur \+\d, butin de .+, \d+ % de réussite/); assert.match(p.dit(), /Sans réponse, ils se débrouillent : \d+ % de réussite\./); const g = page(4, { coups: [{ id: 'gala', m: 'prevu', qui: null, debut: t - 400, fin: t + 200, butin: 100000, imp: { n: 0, r: -1 } }] }); assert.match(g.dit(), /Sans réponse, ils se débrouillent : butin de 80 000 F, \d+ % de réussite\./); g.fermer();
  p.touche(/^Revenir demain/); p.avancer(1); assert.match(p.texte('nouvelle'), /dormi dans la voiture/); assert.match(p.dit(), /Revenir demain\. Ils ont dormi/); assert.doesNotMatch(p.dit(), /Sans réponse/); assert.doesNotMatch(p.$('o-equipe').textContent, /[1-9]/); p.fermer(); assert.equal(p.lire().coups[0].imp.r, 0);
});
test('a l\'ecran : le dernier coup se resume en une ligne, tant qu\'il y en a eu un', () => {
  const dernier = { id: 'fourgon', ok: false, sale: 0, propre: 0, chaleur: 19, dossier: 8, hommes: 2, qui: 'momo', loyaute: -8, vole: false }, p = page(4, { dernierCoup: dernier }); assert.match(p.dit(), /Dernier coup, le fourgon du mardi : raté, chaleur \+\d+, dossier \+\d+, 2 hommes perdus, loyauté de Momo la Puce −8\./); assert.equal(p.$('contenu').querySelector('.dernier').visible, true); p.fermer();
  const q = page(4, { dernierCoup: { ...dernier, ok: true, sale: 9000, dossier: 0, hommes: 0, loyaute: 2 } }); assert.match(q.dit(), /Dernier coup, le fourgon du mardi : réussi, \+9 000 F, chaleur \+\d+, loyauté de Momo la Puce \+2\./); q.fermer(); const r = page(4, { dernierCoup: null }); assert.equal(r.$('contenu').querySelector('.dernier').visible, false); r.fermer();
});
test('a l\'ecran : tant que rien n\'est ouvert, on lance sans preparer ; et l\'on sait pourquoi un bouton refuse', () => {
  const p = page(2, { coupsReussis: 0 }); assert.equal(p.boutons().filter((b) => /^Préparer/.test(b.textContent)).length, 0); assert.ok(p.boutons().filter((b) => /^Lancer/.test(b.textContent)).length >= 2); p.fermer();
  const q = page(4, { troupes: 0, plans: { fourgon: { m: 'force', qui: null } } }); q.touche(/^Lancer/, 3); q.avancer(0.4); assert.match(q.dit(), /Il te faut deux hommes en réserve/); q.fermer(); assert.equal(q.lire().coups.length, 0);
});
