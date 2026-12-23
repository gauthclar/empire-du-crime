/* Un joueur automatique qui joue par séances, comme quelqu'un de normal : sert à régler le rythme et la police.
   Usage : node outils/simulation.js [profil] [villes] [vrais jours au plus par ville]
   Profils : regulier (2 fois 30 min par jour), occasionnel (1 fois 30), acharne (3 fois 60), continu.
   Variables : GRAINE=7 (tirage), IMPRUDENT=1 (ne regarde jamais la police, répète la même réponse, lance tout en force), DISTRAIT=1 (ne regarde pas la police non plus, mais lit les fiches qui s'ouvrent), LENT=36 (secondes entre deux décisions), DETAIL=1 (une ligne par séance), SANSPLAN=1 (lance chaque coup comme prévu, seul). */
const M = require('../js/moteur.js'), { police: B, chantiers: L, temps: J, gestion: E, Z } = M;
const PROFILS = { regulier: [2, 30], occasionnel: [1, 30], acharne: [3, 60], continu: [24, 60] };
const profil = process.argv[2] || 'regulier', VILLES = Number(process.argv[3] || 1), JMAX = Number(process.argv[4] || 90);
const [FOIS, MINUTES] = PROFILS[profil], DISTRAIT = !!process.env.DISTRAIT, IMPRUDENT = DISTRAIT || !!process.env.IMPRUDENT, PAS = Number(process.env.LENT || 12); // il agit toutes les douze secondes
let graine = Number(process.env.GRAINE || 7); const rng = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 5; i++) rng();
const ORDRE = ['marseille', 'chicago', 'miami', 'tokyo', 'neoparis'], fr = (x) => Math.round(x).toLocaleString('fr-FR').replace(/\s/g, ' ');

const peur = (S) => !IMPRUDENT && (S.dossier > 35 || S.chaleur > 60);
// Entre plusieurs réponses : la sûre quand la police est proche, sinon au petit bonheur.
const choix = (S, l) => { const surs = l.map((c, i) => i).filter((i) => !l[i].p); return peur(S) && surs.length ? surs[Math.floor(rng() * surs.length)] : Math.floor(rng() * l.length); };

function surveiller(S) {
  if (S.descente) {
    // Dossier déjà lourd : il ne joue plus. Sinon il tente sa chance de temps en temps.
    const l = B.parades(S).filter((x) => !x.refus && (!x.cout || x.cout <= S.propre)), c = l.find((x) => x.id === 'commissaire'), envie = IMPRUDENT ? 'nier' : S.dossier > 60 || rng() < 0.4 ? 'vider' : c ? 'commissaire' : rng() < 0.5 ? 'vider' : 'nier';
    // Il lit la carte : si la police s'y attend, il fait autre chose. L'imprudent, lui, répète toujours la même réponse.
    const neuves = l.filter((x) => !x.attendu), hasard = neuves.length ? neuves : l, id = DISTRAIT ? hasard[Math.floor(rng() * hasard.length)].id : IMPRUDENT || !neuves.length || neuves.some((x) => x.id === envie) ? envie : (neuves.find((x) => !x.p) || neuves[0]).id;
    const r = B.parer(S, id, rng); if (r) bilan[r.reussi ? 'parees' : 'subies']++;
  }
  if (IMPRUDENT) return;
  // Il baisse d'un ton les milieux les plus voyants tant que la chaleur visée dépasse ce qu'il accepte.
  const max = S.dossier > 45 ? 33 : S.dossier > 25 ? 42 : 52, milieux = M.D.MILIEUX.map((m) => m.id).filter((m) => M.niveauMilieu(S, m));
  milieux.forEach((m) => { S.modes[m] = 1; });
  while (B.cible(S) > max) {
    const l = milieux.filter((m) => S.modes[m] === 1); if (!l.length) break;
    const cout = (m) => M.AFFAIRES.filter((a) => a.milieu === m).reduce((s, a) => s + M.revenuAffaire(S, a), 0) / Math.max(1e-9, B.exposition(S, m));
    S.modes[l.sort((a, b) => cout(a) - cout(b))[0]] = 0;
  }
  if (S.dossier > 40 && B.coutNettoyer(S) < S.propre * 0.5) { const r = B.nettoyer(S, rng); if (r) bilan.nettoyages++; }
  if (S.chaleur > 65 && B.coutEtouffer(S) < S.propre * 0.5 && B.etouffer(S)) bilan.etouffes++;
}

function investir(S) {
  const prixRang = M.coutRang(S), plein = Math.min(prixRang, 1e99), pret = M.epreuves(S).every((e) => e.ok);
  // Une fois tout le reste prêt, il garde son argent propre pour le grade.
  const budget = (part) => (pret && S.propre > plein * 0.4 ? 0 : Math.min(S.propre * 0.9, plein * part));
  for (const p of M.D.PRODUITS) if (M.coutProduit(S, p.id) < budget(0.25)) M.debloquerProduit(S, p.id);
  const connus = M.D.PRODUITS.filter((p) => M.connait(S, p.id));
  for (const q of M.quartiers(S)) M.vendre(S, q.id, S.dossier > 55 && !IMPRUDENT ? 'herbe' : connus.slice().sort((x, y) => M.gainQuartier(q.id, y.id) - M.gainQuartier(q.id, x.id))[0].id);
  if (M.ouvert(S, 'fournisseurs')) for (const q of M.quartiers(S)) { const id = M.vendu(S, q.id); if (M.fournisseur(S, id).rel < 60 && M.coutFournisseur(S, id, 'cadeau') < S.sale * 0.2) M.gererFournisseur(S, id, 'cadeau', rng); }
  if (M.ouvert(S, 'equipe')) for (const h of M.D.HOMMES) if (!S.hommes[h.id] && M.coutHomme(S, h.id) < budget(0.35)) M.recruter(S, h.id);
  if (S.rang >= 2 && M.coutPrime(S) < budget(0.05)) { const h = Object.keys(S.hommes).sort((a, b) => S.hommes[a].loyaute - S.hommes[b].loyaute)[0]; if (h && S.hommes[h].loyaute < 60) M.prime(S, h); else if (h && S.rang === 4 && Math.max(...Object.values(S.hommes).map((x) => x.loyaute)) < 72) M.prime(S, h); }
  const travaux = S.rang === 4 && Object.keys(S.amenages).length + S.chantiers.filter((c) => c.quoi === 'zone').length < 2; // une équipe pour les zones quand le grade en demande
  if (!L.attente(S) && !travaux) {
    const l = M.AFFAIRES.filter((a) => L.pretAmelio(S, a.id) && !L.trouver(S, 'amelio', a.id) && M.coutAmelio(S, a.id) < budget(0.2)).sort((a, b) => M.gainAmelio(S, b.id) / M.coutAmelio(S, b.id) - M.gainAmelio(S, a.id) / M.coutAmelio(S, a.id));
    if (l.length) L.ameliorer(S, l[0].id);
  }
  if (M.ouvert(S, 'projets')) for (const p of M.L.PROJETS) if (L.coutProjet(S, p.id) < budget(0.6) && L.batir(S, p.id)) break;
  if (S.rang >= 1) for (const c of M.CONTACTS) if (M.coutContact(S, c.id) < budget(0.12)) M.corrompre(S, c.id);
}

function conquerir(S) {
  if (S.rang < 1) return;
  for (let i = 0; i < 12; i++) if (!S.zones[i].o && Z.aPortee(S, i) && Z.coutZone(S) < S.sale * 0.7) Z.racheter(S, i);
  if (Z.controlees(S) < M.zonesRequises(S) && S.rang >= 3) {
    const arme = M.R.ARMES.filter((x) => x.rang <= S.rang).pop(), nus = Math.ceil(Z.effectif(S)) - M.arsenal.n(S, arme.id);
    if (nus > 0 && M.arsenal.cout(S, arme.id, nus) < S.sale * 0.3) M.arsenal.acheter(S, arme.id, nus);
    if (Z.effectif(S) < 140 && Z.coutHommes(S, 5) < S.sale * 0.3) Z.engager(S, 5);
    if (!S.attaque) S.zones.forEach((z, i) => { if (z.o === 'moi' && z.f > 8) Z.deplacer(S, i, -Math.floor(z.f - 6)); });
    const cible = [...S.zones.keys()].filter((i) => !Z.empeche(S, i)).sort((a, b) => Z.chance(S, b) - Z.chance(S, a))[0];
    if (cible !== undefined && Z.chance(S, cible) > 0.75) { const r = Z.attaquer(S, cible, rng); if (r) bilan.guerres[r.reussi ? 0 : 1]++; }
  }
  if (S.rang === 3 && M.arsenal.armes(S) < 10) M.arsenal.acheter(S, 'pistolets', 2);
  if (S.attaque && Z.chanceTenir(S) < 0.6) Z.deplacer(S, S.attaque.zone, 5);
  if (S.rang >= 3) for (const id of ['anciens', 'dockers']) { if (!Z.refusDiplo(S, id, 'cadeau') && S.clans[id].rel < 95 && Z.coutDiplo(S, 'cadeau') < S.sale * 0.3) { Z.negocierClan(S, id, 'cadeau'); break; } }
  if (S.rang >= 3) for (const id of ['anciens', 'dockers']) { if (Z.coutDiplo(S, 'alliance') < S.sale * 0.6) Z.negocierClan(S, id, 'alliance'); if (Z.coutDiplo(S, 'absorber') < S.sale * 0.8) Z.negocierClan(S, id, 'absorber'); }
  if (S.rang >= 4) {
    for (let i = 0; i < 12; i++) if (S.zones[i].o === 'moi' && (!S.amenages[i] || S.amenages[i].n < 3)) {
      const t = S.amenages[i] ? S.amenages[i].t : (M.E.AMENAGEMENTS.find((m) => m.aime.includes(E.type(i))) || { id: 'vente' }).id;
      if (E.coutAmenager(S, E.niveau(S, i, t)) < Math.min(S.propre * 0.6, M.coutRang(S) * 0.1)) E.amenager(S, i, t);
    }
    E.libres(S).slice(1).forEach((h) => { const i = S.zones.findIndex((z, k) => z.o === 'moi' && S.amenages[k] && !E.chef(S, k)); if (i >= 0) E.nommer(S, h, i); });
  }
}

function acheter(S) {
  for (let i = 0; i < 30; i++) {
    // Les affaires que le grade suivant réclame passent d'abord, puis ce qui se rembourse le plus vite.
    let best = null, bv = 0; const g = M.multGlobal(S);
    for (const a of M.AFFAIRES) {
      if (a.rang > S.rang) break;
      const n = M.niv(S, a.id); if (n >= M.EQ.niveauMax || M.verrou(S, a.id)) continue;
      const avant = M.revenuAffaire(S, a, g), demande = (S.rang === 0 && a.id === 'rue0' && n < 25) || ([1, 3, 5, 6, 7].includes(S.rang) && a.milieu === [0, 'rue', 0, 'contrebande', 0, 'jeu', 'faux', 'cyber'][S.rang] && n < 25);
      for (const q of [1, 'palier']) {
        const l = M.lotAffaire(S, a.id, q); S.affaires[a.id] = n + l.k;
        const v = (M.revenuAffaire(S, a, g) - avant) / l.cout * (demande ? 2 : 1); S.affaires[a.id] = n;
        if (v > bv && l.cout < Math.max(S.sale, M.revenu(S) * 120)) { bv = v; best = { a, q, l }; }
      }
    }
    if (M.capacite(S) < M.revenu(S) * S.part) {
      for (const x of M.FACADES) if (M.patronAttend(S, x.id)) { const m = ['cadeau', 'offre', 'corrompre'].sort((a, b) => M.effetNego(S, x.id, b) - M.effetNego(S, x.id, a)).find((k) => M.coutNego(S, x.id, k) < S[k === 'corrompre' ? 'propre' : 'sale'] * 0.5); if (m) M.negocier(S, x.id, m, rng); }
      const f = M.FACADES.filter((x) => x.rang <= S.rang && !M.patronAttend(S, x.id)).sort((x, y) => y.cap / M.lotFacade(S, y.id, 1).cout - x.cap / M.lotFacade(S, x.id, 1).cout)[0];
      if (f && M.lotFacade(S, f.id, 1).cout < S.sale) { M.acheterFacade(S, f.id, 1); continue; }
    }
    if (!best || !M.acheterAffaire(S, best.a.id, best.q)) break;
  }
}

// Une réponse trop chère se refuse : il se rabat d'abord sur celles qui ne risquent rien.
const ordre = (S, l) => [choix(S, l), ...l.map((c, i) => i).sort((a, b) => !!l[a].p - !!l[b].p)];

function agir(S) {
  surveiller(S);
  for (const d of M.decisionsEnAttente(S)) ordre(S, d.choix).some((i) => M.decider(S, d.cle, i, rng));
  if (S.evenement) ordre(S, M.defEvt(S.evenement.id).choix).some((i) => M.choisir(S, i, rng));
  S.taches.liste.forEach((x, i) => { if (J.encaisser(S, i)) bilan.taches++; });
  S.part = S.rang >= 1 ? 0.6 : 0.4;
  M.monter(S); investir(S); conquerir(S);
  if (!S.contrat && S.offres.length) E.accepter(S, 0);
  S.coups.filter(M.coups.attend).forEach((c) => M.coups.repondre(S, c.id, Math.floor(rng() * 2)));
  if (S.rang >= 2) for (const c of [...M.D.COUPS].reverse()) if (M.rangCoup(c.id) <= S.rang && (S.dossier < 60 || IMPRUDENT) && (c.duree <= 600 || bientot)) {
    // En force quand la police regarde ailleurs, en douceur quand elle approche ; et le complice qui rapporte le plus.
    if (!process.env.SANSPLAN) { const qui = ['croupier', 'vera', 'notaire', 'zero', 'lola', 'capitaine', 'momo', 'encre'].find((h) => !M.coups.refusComplice(S, h)); M.coups.preparer(S, c.id, { m: DISTRAIT ? 'prevu' : IMPRUDENT || S.chaleur < 35 && S.dossier < 25 && S.troupes >= 2 ? 'force' : S.chaleur > 55 || S.dossier > 40 ? 'douceur' : 'prevu' }); if (qui) M.coups.preparer(S, c.id, { qui }); }
    M.lancerCoup(S, c.id);
  }
  if (S.rang >= 2 && bientot && !peur(S)) for (const p of M.D.PLACEMENTS) if (p.duree > 3600) M.placer(S, p.id, 0.2);
  acheter(S);
}

const bilan = { parees: 0, subies: 0, nettoyages: 0, etouffes: 0, taches: 0, proces: 0, prison: 0, guerres: [0, 0], chaud: 0, joue: 0, chaleur: 0, dossierMax: 0 };
let S = M.nouveau(), bientot = false, reel = 0; // reel : en secondes, depuis le tout début
for (let g = 1; g <= VILLES; g++) {
  const debut = reel, jour = () => (reel - debut) / 86400; let r = S.rang, vu = reel, seances = 0;
  console.log(`\n${S.ville}, ${profil}, graine ${process.env.GRAINE || 7}${DISTRAIT ? ', distrait' : IMPRUDENT ? ', imprudent' : ''}`);
  while (S.rang < 8 && jour() < JMAX) {
    J.journee(S, 'j' + Math.floor(reel / 86400), rng); seances++;
    for (let s = 0; s < MINUTES * 60 && S.rang < 8; s += PAS) {
      bientot = s > MINUTES * 60 - 120;
      for (let i = 0; i < PAS; i += 2) { M.tick(S, 2, rng); if (S.rang < 2 || rng() < 0.4) M.dealer(S); }
      reel += PAS; agir(S); bilan.joue += PAS; bilan.chaleur += S.chaleur * PAS; if (S.chaleur > 35) bilan.chaud += PAS; bilan.dossierMax = Math.max(bilan.dossierMax, S.dossier);
      if (S.justice) {
        bilan.proces++; const libre = M.plaider(S, 'avocat', rng).libre; console.log(`  jour ${jour().toFixed(1)} : procès au grade ${S.rang}, ${libre ? 'relaxe' : 'prison'}`);
        if (!libre) { bilan.prison++; S = M.purger(S, 'allies', rng); r = S.rang; }
      }
      if (S.rang !== r) {
        const n = M.AFFAIRES.reduce((t, a) => t + M.niv(S, a.id), 0), am = Object.values(S.amelio).reduce((a, b) => a + b, 0);
        console.log(`  grade ${S.rang} : jour ${jour().toFixed(1)} (+${((reel - vu) / 86400).toFixed(1)}), séance ${seances}, joué ${(bilan.joue / 3600).toFixed(1)} h, date ${J.date(S).toISOString().slice(0, 10)}, par jour ${fr(M.revenuBase(S) * M.ECO.JOUR)} F, niveaux ${n}, amélio ${am}, zones ${Z.miennes(S)}, contacts ${Object.values(S.contacts).join('/') || 0}, chaleur ${S.chaleur.toFixed(0)}, dossier ${S.dossier.toFixed(0)}, descentes ${bilan.subies} subies ${bilan.parees} parées`);
        r = S.rang; vu = reel;
      }
    }
    if (process.env.DETAIL) console.log(`    séance ${seances} (jour ${jour().toFixed(1)}) grade ${S.rang}, caisse ${fr(S.sale)}, propre ${fr(S.propre)} / ${fr(M.coutRang(S))}, par jour ${fr(M.revenuBase(S) * M.ECO.JOUR)}, chaleur ${S.chaleur.toFixed(0)} -> ${B.cible(S).toFixed(0)}, dossier ${S.dossier.toFixed(0)}, manque ${M.epreuves(S).filter((e) => !e.ok).map((e) => e.texte).join(' ; ') || 'rien'}`);
    const pause = 86400 / FOIS - MINUTES * 60; if (pause > 0) { M.absence(S, pause, rng); reel += pause; }
  }
  console.log(`  bilan : ${jour().toFixed(1)} vrais jours, ${(bilan.joue / 3600).toFixed(1)} h jouées, chaleur moyenne ${(bilan.chaleur / bilan.joue).toFixed(0)}, au-dessus de 35 ${(100 * bilan.chaud / bilan.joue).toFixed(0)} % du temps, dossier au pire ${bilan.dossierMax.toFixed(0)}, descentes ${bilan.subies} subies et ${bilan.parees} parées, procès ${bilan.proces}, prison ${bilan.prison}, pièces ${bilan.nettoyages}, étouffées ${bilan.etouffes}, tâches ${bilan.taches}, guerres ${bilan.guerres.join(' à ')}`);
  if (g === VILLES) break;
  const N = M.passerLaMain(S, ORDRE[g]); if (!N) { console.log('  bloqué au grade ' + S.rang); break; }
  S = N; for (const a of ['nom', 'poigne', 'comptable', 'silence']) M.acheterAtout(S, a);
}
