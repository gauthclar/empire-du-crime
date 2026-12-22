const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/moteur.js');
const oui = () => 0, non = () => 0.999;

function riche(rang) {
  const S = M.nouveau(); S.rang = rang; S.rangMax = rang; S.jours = 1000; M.Z.donner(S, M.G.BESOIN[rang + 1] || 12); S.sale = S.propre = 1e30;
  M.AFFAIRES.filter((a) => a.rang <= rang).forEach((a) => { S.affaires[a.id] = 10; });
  return S;
}
function toutDecider(S) { M.decisionsEnAttente(S).forEach((d) => M.decider(S, d.cle, 0, oui)); }

test('contenu : chaque ville nomme ses 24 affaires et chaque choix risqué a un échec', () => {
  M.D.VILLES.forEach((v) => assert.equal(v.affaires.length, 24, v.id));
  const choix = [...M.D.EVENEMENTS, M.D.TRAHISON].flatMap((e) => e.choix)
    .concat(Object.values(M.X.PALIERS).flat().flatMap((d) => d.choix));
  choix.forEach((c) => { assert.ok(c.ok.r, c.nom); assert.equal(c.p !== undefined, !!c.ko, c.nom); });
  assert.deepEqual(Object.keys(M.X.PALIERS), ['1', '2', '3', '4', '5', '6', '7', '8']);
});

test('on peut démarrer : dealer paie la première affaire, qui rapporte', () => {
  const S = M.nouveau();
  for (let i = 0; i < 12; i++) M.dealer(S);
  assert.ok(M.acheterAffaire(S, 'rue0', 1));
  const avant = S.gagne; M.tick(S, 10, non);
  assert.ok(S.gagne > avant);
});

test('les clients arrivent à leur rythme : une file vide ne rapporte rien', () => {
  const S = M.nouveau(); assert.equal(S.clients, M.EQ.clients); let n = 0; while (M.dealer(S)) n++; assert.equal(n, M.EQ.clients);
  const c = S.sale; assert.equal(M.dealer(S), 0); assert.equal(S.sale, c); const t = M.attenteClient(S); assert.ok(t > 0 && t <= M.EQ.arrivee); M.tick(S, t, non); assert.ok(M.dealer(S) > 0);
  M.tick(S, 9999, non); assert.equal(S.clients, M.EQ.clients, 'la file a une limite'); S.clients = 20; M.tick(S, 60, non); assert.equal(S.clients, 20, 'les clients en plus ne partent pas');
});

test('un achat impossible ne change rien', () => {
  const S = M.nouveau();
  assert.equal(M.acheterAffaire(S, 'rue0', 1), false);
  S.sale = 1e20;
  assert.equal(M.acheterAffaire(S, 'casse0', 1), false, 'milieu fermé à ce rang');
  assert.equal(S.sale, 1e20);
});

test('acheter au maximum ne dépense jamais plus que la caisse', () => {
  for (const argent of [100, 1370, 5e4]) {
    const S = M.nouveau(); S.sale = argent;
    assert.ok(M.acheterAffaire(S, 'rue0', 'max')); assert.ok(S.sale >= 0);
    assert.ok(M.lotAffaire(S, 'rue0', 1).cout > S.sale);
  }
  const S = M.nouveau(); S.sale = 1e9; M.acheterAffaire(S, 'rue0', 'max'); assert.equal(S.affaires.rue0, 100); assert.equal(M.acheterAffaire(S, 'rue0', 1), false, 'complet');
});

test('le blanchiment convertit moins la commission', () => {
  const S = M.nouveau(); S.affaires.rue0 = 5; S.facades.laverie = 50; S.part = 1;
  const rev = M.revenu(S); M.tick(S, 1, non);
  assert.ok(Math.abs(S.propre - rev * (1 - M.commission(S))) < 1e-9);
  assert.ok(Math.abs(S.sale) < 1e-9);
});

test('commerces : kebab dès le début, barber shop au rang suivant, un nouveau par grade', () => {
  const S = M.nouveau(); S.sale = 1e6;
  assert.ok(M.patronAttend(S, 'kebab')); assert.ok(!M.patronAttend(S, 'barber')); S.rang = 1; assert.ok(M.patronAttend(S, 'barber'));
  M.FACADES.forEach((f) => { if (f.noms) assert.equal(f.noms.length, M.D.VILLES.length); });
  M.FACADES.filter((f) => !['kebab', 'barber'].includes(f.id)).forEach((f, i) => { assert.equal(f.rang, i); });
});

test('les prévisions affichées disent vrai et ne modifient rien', () => {
  const S = riche(1); S.facades.laverie = 9; S.locaux.laverie = 1; const copie = JSON.stringify(S);
  const g = M.gainAffaire(S, 'rue0', 15), f = M.gainFacade(S, 'laverie', 1), a = M.gainAmelio(S, 'rue1'), att = M.attentePour({ ...S, sale: 0 }, 'sale', 1000);
  assert.equal(JSON.stringify(S), copie);
  const proche = (x, y) => assert.ok(Math.abs(x - y) <= Math.abs(y) * 1e-9, x + ' / ' + y);
  let r = M.revenuBase(S); M.acheterAffaire(S, 'rue0', 15); proche(g, M.revenuBase(S) - r);
  const T = JSON.parse(copie); r = M.capacite(T); M.acheterFacade(T, 'laverie', 1); proche(f, M.capacite(T) - r);
  const U = JSON.parse(copie); r = M.revenuBase(U); assert.ok(M.chantiers.ameliorer(U, 'rue1')); U.t += 1e5; M.chantiers.passer(U); proche(a, M.revenuBase(U) - r);
  const W = JSON.parse(copie); W.sale = 0; proche(att, 1000 / (M.revenu(W) - M.debitBlanchi(W, M.revenu(W))));
  assert.equal(M.attentePour(M.nouveau(), 'propre', 5), Infinity);
});

test('patrons : aucun commerce sans négocier, limite par local, moyens usés par la répétition', () => {
  const S = M.nouveau(); S.sale = S.propre = 1e9;
  assert.equal(M.acheterFacade(S, 'laverie', 1), false);
  let n = 0; while (M.patronAttend(S, 'laverie') && n++ < 20) { const p = M.patron(S, 'laverie'), moyen = n % 2 ? 'cadeau' : 'offre'; const r = M.negocier(S, 'laverie', moyen, non); assert.ok(r); if (!r.vendu) { assert.equal(M.negocier(S, 'laverie', 'offre', non), null, 'il réfléchit'); assert.ok(M.effetNego(S, 'laverie', moyen) < p.temper.effet[moyen]); } S.t += 60; }
  assert.equal(S.locaux.laverie, 1); assert.equal(S.facades.laverie, 1); assert.equal(S.negos.laverie, undefined);
  assert.ok(M.acheterFacade(S, 'laverie', 'max')); assert.equal(S.facades.laverie, 10);
  assert.ok(M.patronAttend(S, 'laverie')); assert.equal(M.acheterFacade(S, 'laverie', 1), false);
});

test('menacer : gratuit, mais un raté braque le patron et laisse des traces', () => {
  const S = riche(1), r0 = M.patron(S, 'kebab').r, argent = S.sale;
  const r = M.negocier(S, 'kebab', 'menacer', oui); assert.equal(r.reussi, false);
  assert.equal(S.sale, argent); assert.ok(M.patron(S, 'kebab').r > r0); assert.ok(S.dossier > 0 && S.chaleur > 0);
  const T = riche(1); assert.ok(M.negocier(T, 'kebab', 'menacer', non).reussi); assert.equal(T.dossier, 0); assert.ok(!T.negos.kebab || T.negos.kebab.r < r0);
});

test('fournisseurs : la confiance paie, s\'use sans jamais couper seule, et se perd par la force', () => {
  const S = riche(5); S.fournisseurs = {}; const base = M.effetMarche(S, 'gain');
  M.gererFournisseur(S, 'herbe', 'cadeau', oui); assert.ok(M.effetMarche(S, 'gain') > base);
  assert.ok(M.gererFournisseur(S, 'herbe', 'negocier', oui).reussi); assert.equal(M.gererFournisseur(S, 'herbe', 'negocier', oui), null, 'il faut attendre');
  for (let i = 0; i < 400; i++) M.tick(S, 60, () => 0.5); assert.equal(S.fournisseurs.herbe.rel, 35); assert.ok(!M.coupe(S, 'herbe'));
  assert.equal(M.gererFournisseur(S, 'herbe', 'menacer', oui).reussi, false); assert.ok(M.coupe(S, 'herbe')); assert.equal(M.effetMarche(S, 'gain'), 0);
  S.sale = S.propre = 1e30; M.gererFournisseur(S, 'herbe', 'changer', oui); assert.ok(!M.coupe(S, 'herbe')); assert.equal(S.fournisseurs.herbe.marge, 0);
});

test('deux fournisseurs ne portent jamais le même surnom, même après un changement', () => {
  const noms = (S) => M.D.PRODUITS.map((p) => M.fournisseur(S, p.id).nom); let vus = new Set();
  M.D.VILLES.forEach((v) => { for (let g = 1; g <= 30; g++) { const S = M.nouveau(); S.ville = v.id; S.generation = g; assert.equal(new Set(noms(S)).size, 6, noms(S).join(', ')); noms(S).forEach((n) => vus.add(n));
    for (let k = 1; k < 64; k++) { M.D.PRODUITS.forEach((p, i) => { S.fournisseurs[p.id] = { rel: 50, marge: 0, no: k >> i & 1, pret: 0 }; }); assert.equal(new Set(noms(S)).size, 6, noms(S).join(', ')); } } });
  assert.equal(vus.size, 12, 'tous les surnoms servent');
  const S = riche(5), avant = M.fournisseur(S, 'herbe').nom; assert.ok(M.gererFournisseur(S, 'herbe', 'changer', oui).reussi); assert.notEqual(M.fournisseur(S, 'herbe').nom, avant);
});

test('les fournisseurs se gèrent au grade 5, sauf pour qui les gérait déjà au grade 4 dans une version d\'avant', () => {
  const S = riche(4); S.produits.shit = 1; M.tick(S, 1, () => 0.5); assert.ok(!M.ouvert(S, 'fournisseurs')); assert.deepEqual(S.fournisseurs, {}); assert.ok(M.ouvert(riche(5), 'fournisseurs'));
  // Un fournisseur fâché ne livre plus rien : sans sa fiche, cette partie n'aurait aucun moyen de le calmer avant le grade 5.
  const O = M.charger(JSON.stringify({ ...S, fournisseurs: { shit: { rel: 10, marge: 1, no: 0, pret: 0 } } })); assert.ok(M.coupe(O, 'shit')); assert.ok(M.ouvert(O, 'fournisseurs')); assert.ok(M.gererFournisseur(O, 'shit', 'cadeau', oui).reussi); assert.ok(!M.coupe(O, 'shit'));
  assert.ok(M.ouvert(O, 'contrats')); O.rang = O.rangMax = 3; assert.ok(!M.ouvert(O, 'fournisseurs'));
});

test('un nom de zone ou d\'affaire n\'est jamais sujet d\'un verbe : « Les Tours change de mains », « Guetteurs rapporte »', () => {
  const dossier = require('node:path').join(__dirname, '..', 'js'), fs = require('node:fs');
  for (const f of fs.readdirSync(dossier)) assert.doesNotMatch(fs.readFileSync(dossier + '/' + f, 'utf8'), /(\$\{nom\}|\{zone\}) (est|a|rapporte|change|passe|tient|tombe|devient)\s/, f);
});

test('une sauvegarde d\'avant les patrons garde ses commerces', () => {
  const S = M.charger(JSON.stringify({ v: 1, rang: 2, facades: { laverie: 30, kebab: 10 } }));
  assert.equal(S.locaux.laverie, 3); assert.equal(S.locaux.kebab, 1); assert.equal(S.facades.laverie, 30);
});

test('la promotion attend que toutes les décisions soient prises', () => {
  const S = riche(0);
  assert.equal(M.monter(S), false, 'étape pas encore prise en main'); S.affaires.rue0 = 25; S.facades.laverie = 1; S.faits.chantiers = 1;
  assert.ok(M.monter(S)); assert.equal(M.decisionsRestantes(S).length, 3); assert.equal(M.decisionsEnAttente(S).length, 1, 'une seule tout de suite'); S.produits.shit = 1; S.affaires.rue1 = S.affaires.rue2 = 25;
  assert.equal(M.monter(S), false); toutDecider(S); M.Z.donner(S, 2); assert.equal(M.monter(S), false, 'les autres décisions arrivent avec les jours');
  const [suivante] = M.decisionsRestantes(S); assert.equal(M.decider(S, suivante.cle, 0, oui), null); S.jours += suivante.dans; assert.equal(M.decisionsEnAttente(S).length, 1);
  S.jours += 100; toutDecider(S); S.zones[1].o = ''; assert.equal(M.monter(S), false, 'il manque une zone'); M.Z.donner(S, 2); assert.ok(M.monter(S)); assert.equal(S.rang, 2);
});

test('une décision agit durablement et ne se prend qu\'une fois', () => {
  const S = riche(1); const avant = M.revenuAffaire(S, M.AFFAIRES[0]);
  M.decider(S, '1-0', 2, oui);
  assert.ok(Math.abs(M.revenuAffaire(S, M.AFFAIRES[0]) / avant - 1.25) < 1e-9);
  assert.equal(M.decider(S, '1-0', 0, oui), null);
});

test('un mauvais choix alimente le dossier, un dossier plein ouvre le procès et arrête le temps', () => {
  const S = riche(1); S.dossier = 90;
  M.decider(S, '1-1', 1, non);
  assert.equal(S.justice, 'proces');
  const t = S.t; M.tick(S, 10, non); assert.equal(S.t, t);
  assert.equal(M.lancerCoup(S, 'recette'), false);
});

test('la prison remet presque tout à zéro mais garde contacts et fidèles', () => {
  const S = riche(5); toutDecider(S);
  S.contacts = { agent: 6, greffier: 1 }; S.hommes = { momo: { loyaute: 80 }, vera: { loyaute: 30 } };
  S.justice = 'proces';
  assert.equal(M.plaider(S, 'avocat', non).libre, false);
  const N = M.purger(S, 'droit', non);
  assert.equal(N.rang, 0); assert.equal(N.sale, 0); assert.equal(N.propre, 0);
  assert.deepEqual(N.affaires, {}); assert.deepEqual(N.choix, {});
  assert.deepEqual(N.contacts, { agent: 3, greffier: 1 });
  assert.deepEqual(Object.keys(N.hommes), ['momo']); assert.equal(M.Z.miennes(N), 2, 'momo a gardé une zone');
  assert.equal(N.peines, 1); assert.equal(N.dossier, 0); assert.equal(N.justice, null);
  assert.equal(M.retour(N), M.EQ.retour); assert.ok(M.EQ.retour > 1); assert.equal(N.generation, 1); assert.ok(N.jours >= S.jours + 700, 'deux ans ont passé');
});

test('les alliés de promenade multiplient par 2,1 au lieu de 1,5, mais seulement jusqu\'à l\'ancien grade', () => {
  const sortir = (choix) => { const S = riche(5); toutDecider(S); S.justice = 'cellule'; return M.purger(S, choix, non); }, N = sortir('allies'), T = sortir('droit');
  assert.ok(Math.abs(M.retour(N) - 2.1) < 1e-9); assert.ok(Math.abs(M.retour(T) - 1.5) < 1e-9); N.rang = N.ancienRang; assert.equal(M.retour(N), 1);
});
test('plaider coupable garde plus de contacts, être relaxé garde l\'empire', () => {
  const S = riche(3); S.contacts = { agent: 8 }; S.justice = 'proces';
  M.plaider(S, 'coupable', oui); assert.equal(M.restes(S).contacts.agent, 6);
  const L = riche(3); L.justice = 'proces';
  assert.ok(M.plaider(L, 'avocat', oui).libre); assert.equal(L.rang, 3); assert.equal(L.justice, null);
});

test('évasion : réussie elle rend la moitié du grade, ratée elle coûte les contacts', () => {
  const faire = (rng) => { const S = riche(6); S.contacts = { agent: 4 }; S.justice = 'cellule'; S.peine = 0.5; return M.purger(S, 'evasion', rng); };
  const a = faire(oui), b = faire(non);
  assert.equal(a.rang, 3); assert.deepEqual(a.contacts, { agent: 2 });
  assert.equal(b.rang, 0); assert.deepEqual(b.contacts, {});
});

test('chaleur au maximum : la descente est annoncée, puis elle ferme un milieu et charge le dossier', () => {
  const S = riche(7); S.chaleur = 100; M.D.MILIEUX.forEach((m) => { S.modes[m.id] = 2; });
  assert.equal(M.tick(S, 1, oui).descente, null); assert.ok(S.descente); assert.equal(S.rafles, 0); const { m, fin } = S.descente; S.evenement = null; S.prochainEvt = 1e9;
  let r = null; while (S.t < fin) r = M.tick(S, 1, non); assert.equal(r.descente.milieu, m); assert.equal(S.rafles, 1); assert.ok(S.dossier > 0); assert.ok(M.ferme(S, m)); assert.equal(S.descente, null);
});

test('l\'absence rapporte, plafonnée, sans jamais ouvrir de procès', () => {
  const S = riche(2); S.sale = 0; S.dossier = 99; S.coups = [{ id: 'fourgon', fin: 100 }];
  const g = M.absence(S, 8 * 3600, non), T = riche(2); T.sale = 0;
  const h = M.absence(T, 100 * 3600, non);
  assert.ok(g.sale > 0); assert.ok(Math.abs(g.sale - h.sale) < g.sale * 1e-9); assert.equal(S.justice, null);
});

test('passer la main garde l\'héritage et refuse une ville pas encore ouverte', () => {
  const S = riche(8); S.gagne = 1e18;
  assert.equal(M.passerLaMain(S, 'neoparis'), null);
  const N = M.passerLaMain(S, 'chicago');
  assert.equal(N.generation, 2); assert.equal(N.rang, 0); assert.ok(N.heritageTotal > 0); assert.equal(N.ville, 'chicago');
});

test('placement : la mise part sale, revient propre, et un bide marque le dossier', () => {
  M.D.PLACEMENTS.forEach((p) => { assert.equal(p.noms.length, M.D.VILLES.length); assert.equal(p.textes.length, 3); assert.ok(p.carton[0] + p.correct[0] < 1); });
  const faire = (rng) => { const S = M.nouveau(); S.sale = 1000; assert.ok(M.placer(S, 'musique', 0.5)); assert.equal(S.sale, 500);
    assert.equal(M.placer(S, 'musique', 0.5), false, 'déjà en cours'); assert.equal(M.placer(S, 'boxe', 0.5), false, 'rang trop bas');
    const d = M.D.PLACEMENTS[0]; M.tick(S, d.duree - 1, rng); assert.equal(S.placements.length, 1); M.tick(S, 2, rng); assert.equal(S.placements.length, 0); return S; };
  const a = faire(oui), b = faire(non), d = M.D.PLACEMENTS[0];
  assert.equal(a.propre, 500 * d.carton[1]); assert.equal(a.cartons, 1); assert.equal(a.dossier, 0);
  assert.equal(b.propre, 500 * d.bide); assert.ok(b.dossier > 0);
  const S = M.nouveau(); S.sale = 1e6; const max = M.plafondMise(S, 'musique'); assert.ok(max < 1e4); assert.equal(M.mise(S, 'musique', 1), max); assert.ok(M.placer(S, 'musique', 1)); assert.equal(S.sale, 1e6 - max, 'un rappeur n\'avale pas toute une caisse');
});

test('marchandise : fournisseur selon le rang, mise en vente là où elle plaît, sans toucher aux autres quartiers', () => {
  [...M.D.PRODUITS, ...M.D.QUARTIERS].forEach((x) => assert.equal(x.noms.length, M.D.VILLES.length));
  M.D.QUARTIERS.forEach((q) => assert.equal(q.clients.length, M.D.PRODUITS.length));
  const S = riche(0);
  assert.equal(M.effetMarche(S, 'gain'), 1); assert.equal(M.effetMarche(S, 'expo'), 1);
  assert.equal(M.debloquerProduit(S, 'coke'), false, 'rang trop bas'); assert.equal(M.vendre(S, 'cite', 'shit'), false, 'pas de fournisseur');
  S.rang = 2; M.Z.donner(S, 3); assert.ok(M.debloquerProduit(S, 'shit')); M.vendre(S, 'cite', 'shit'); assert.ok(M.debloquerProduit(S, 'coke'));
  assert.equal(M.vendu(S, 'boites'), 'coke'); assert.equal(M.vendu(S, 'cite'), 'shit');
  assert.equal(M.vendre(S, 'beaux', 'coke'), false, 'quartier fermé');
});

test('vendre du dur partout fait perdre des clients : adapter chaque quartier rapporte plus et chauffe moins', () => {
  const S = riche(5); M.D.PRODUITS.forEach((p) => { S.produits[p.id] = 1; });
  const mettre = (f) => { M.quartiers(S).forEach((q) => M.vendre(S, q.id, f(q.id))); return [M.revenuBase(S), M.police.exposition(S, 'rue')]; };
  const mieux = (q) => [...M.D.PRODUITS].sort((x, y) => M.gainQuartier(q, y.id) - M.gainQuartier(q, x.id))[0].id;
  const mixte = mettre(mieux), choix = new Set(Object.values(S.ventes)); assert.ok(choix.size >= 4, [...choix].join());
  for (const p of M.D.PRODUITS) assert.ok(mettre(() => p.id)[0] < mixte[0], p.id);
  assert.ok(mettre(() => 'crack')[1] > mixte[1]); assert.ok(M.vendDur(S)); mettre(() => 'herbe'); assert.ok(!M.vendDur(S));
});

test('une ancienne sauvegarde à produit unique est répartie par quartier, une vente inconnue est écartée', () => {
  const S = M.charger(JSON.stringify({ v: 1, rang: 3, produit: 'coke', produits: { shit: 1, cachets: 1, coke: 1, heroine: 1 } }));
  assert.equal(S.ventes.cite, 'shit'); assert.equal(S.ventes.boites, 'coke'); assert.ok(!Object.values(S.ventes).includes('heroine'));
  assert.deepEqual(M.charger(JSON.stringify({ v: 1, ventes: { cite: 'crack', zzz: 'herbe', campus: 3 } })).ventes, {});
});

test('les évènements de drogue dure ne tombent que si on en vend', () => {
  const tires = (produit) => { const S = riche(3); S.produits[produit] = 1; S.ventes.boites = produit; const vus = new Set(); for (let i = 0; i < 400; i++) { M.tirerEvenement(S, () => (i % 40) / 40); vus.add(S.evenement.id); } return vus; };
  assert.ok(!tires('herbe').has('overdose')); assert.ok(tires('coke').has('overdose'));
});

test('scooter doré : gros gain si le vol réussit, dossier alourdi sinon, texte adapté à chaque ville', () => {
  const voler = (rng, ville) => { const S = riche(1); S.sale = 0; if (ville) S.ville = ville; S.evenement = { id: 'scooter', homme: null }; return [S, M.revenuBase(S), M.choisir(S, 0, rng)]; };
  const [a, rev] = voler(oui); assert.ok(a.sale >= 240 * rev); assert.equal(a.dossier, 0);
  const [b] = voler(non); assert.equal(b.sale, 0); assert.ok(b.dossier > 0);
  M.D.VILLES.forEach((v) => { const t = voler(oui, v.id)[2].texte; assert.ok(t.includes(v.dore) && !t.includes('{'), t); });
});

test('sauvegarde : aller-retour fidèle, et données abîmées écartées', () => {
  const S = riche(4); toutDecider(S); S.hommes = { momo: { loyaute: 40 } }; S.justice = 'proces';
  assert.deepEqual(JSON.parse(JSON.stringify(M.charger(JSON.stringify(S)))), JSON.parse(JSON.stringify(S)));
  assert.equal(M.charger('pas du json'), null); assert.equal(M.charger('{"v":99}'), null);
  const X = M.charger(JSON.stringify({ v: 1, sale: 'x', affaires: { zzz: 3, rue0: 'a', rue1: 2 }, choix: { '9-9': { i: 0 } }, ville: 'atlantide', hommes: { momo: null } }));
  assert.equal(X.sale, 0); assert.deepEqual(X.affaires, { rue1: 2 }); assert.deepEqual(X.choix, {}); assert.equal(X.ville, 'marseille');
  M.tick(X, 1, non);
});

test('patrons et fournisseurs ont des caractères variés d\'une partie à l\'autre', () => {
  const types = {}, tempers = {}; let pareils = 0;
  M.D.VILLES.forEach((v) => { for (let g = 1; g <= 20; g++) { const S = M.nouveau(); S.ville = v.id; S.generation = g;
    const t = M.D.PRODUITS.map((p) => M.fournisseur(S, p.id).type.id); t.forEach((x) => { types[x] = (types[x] || 0) + 1; }); if (new Set(t).size === 1) pareils++;
    M.FACADES.forEach((f) => { const x = M.patron(S, f.id).temper.id; tempers[x] = (tempers[x] || 0) + 1; }); } });
  assert.equal(Object.keys(types).length, 3); assert.ok(Math.min(...Object.values(types)) > 120, JSON.stringify(types)); assert.ok(pareils < 10);
  assert.equal(Object.keys(tempers).length, 5); assert.ok(Math.min(...Object.values(tempers)) > 100, JSON.stringify(tempers));
});

// Ce que l'interface annonce avant un choix (bilan, echec, risque) est exactement ce que le moteur applique.
test('les conséquences annoncées sont celles qui arrivent', () => {
  const proche = (x, y, quoi) => assert.ok(Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y)), `${quoi} : ${x} au lieu de ${y}`);
  const etat = () => { const S = riche(5); S.sale = S.propre = 1e9; S.chaleur = 45; S.dossier = 50; S.hommes = { momo: { loyaute: 40 }, vera: { loyaute: 40 } }; S.choix['1-0'] = { i: 0, ok: true }; return S; };
  let vus = 0;
  const comparer = (S, e, agir, quoi) => { const v = M.bilan(S, e), a = { sale: S.sale, propre: S.propre, chaleur: S.chaleur, dossier: S.dossier }; agir(); for (const k of Object.keys(a)) proche(S[k] - a[k], v[k], quoi + ', ' + k); vus++; };
  for (const e of [...M.D.EVENEMENTS, M.D.TRAHISON]) e.choix.forEach((c, i) => [true, false].filter((ok) => ok || c.ko).forEach((ok) => {
    const S = etat(); S.evenement = { id: e.id, homme: e.homme ? 'momo' : null };
    comparer(S, ok ? c.ok : M.echec(c), () => assert.equal(M.choisir(S, i, () => (ok ? 0 : 0.999)).reussi, ok), e.id + ' ' + i);
  }));
  for (const d of M.decisionsEnAttente(etat())) d.choix.forEach((c, i) => [true, false].filter((ok) => ok || c.ko).forEach((ok) => { const S = etat(); comparer(S, ok ? c.ok : c.ko, () => M.decider(S, d.cle, i, () => (ok ? 0 : 0.999)), d.cle + ' ' + i); }));
  assert.ok(vus > 90, vus + ' cas');
  const S = etat(); S.troupes = 20; S.chaleur = 10; const i = S.zones.findIndex((z, k) => z.o !== 'moi' && !M.Z.empeche(S, k)), x = M.Z.risque(S, i), o = S.zones[i].o, rel = o && S.clans[o].rel;
  assert.equal(M.Z.attaquer(S, i, () => 0.9999).reussi, false); assert.equal(20 - S.troupes, x.perdus); proche(S.chaleur - 10, x.chaleur, 'attaque'); if (o) assert.equal(rel - S.clans[o].rel, x.relations);
});
