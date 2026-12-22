/* Un joueur automatique qui achète ce qui se rembourse le plus vite : sert à régler l'équilibrage.
   Usage : node outils/simulation.js [heures max par génération] [générations] */
const M = require('../js/moteur.js');
const HMAX = Number(process.argv[2] || 60), GEN = Number(process.argv[3] || 3);
let graine = Number(process.env.GRAINE || 7); const rng = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const ORDRE = ['marseille', 'chicago', 'miami', 'tokyo', 'neoparis'];
const sage = (l) => { const sur = l.map((c, i) => i).filter((i) => !l[i].p); return !process.env.IMPRUDENT && S.dossier > 35 && sur.length ? sur[Math.floor(rng() * sur.length)] : Math.floor(rng() * l.length); };
const guerres = [0, 0];
function gerer(S) {
  for (const d of M.decisionsEnAttente(S)) M.decider(S, d.cle, sage(d.choix), rng);
  if (!process.env.IMPRUDENT && S.dossier > 60) M.nettoyer(S);
  for (const p of M.D.PRODUITS) if (M.coutProduit(S, p.id) < M.coutRang(S) * 0.1) M.debloquerProduit(S, p.id);
  const connus = M.D.PRODUITS.filter((p) => M.connait(S, p.id)), chaud = M.cibleChaleur(S) > 95;
  for (const q of M.quartiers(S)) M.vendre(S, q.id, chaud ? 'herbe' : connus.slice().sort((x, y) => M.gainQuartier(q.id, y.id) - M.gainQuartier(q.id, x.id))[0].id);
  for (const q of M.quartiers(S)) { const id = M.vendu(S, q.id); if (M.fournisseur(S, id).rel < 60 && M.coutFournisseur(S, id, 'cadeau') < S.sale * 0.2) M.gererFournisseur(S, id, 'cadeau', rng); }
  M.monter(S);
  for (const h of M.D.HOMMES) if (!S.hommes[h.id] && M.coutHomme(S, h.id) < M.coutRang(S) * 0.3) M.recruter(S, h.id);
  for (const a of M.AFFAIRES) if (M.coutAmelio(S, a.id) < Math.min(M.coutRang(S), 1e99) * 0.1) M.ameliorer(S, a.id);
  if (M.cibleChaleur(S) > 90) for (const c of M.CONTACTS) if (c.rang <= S.rang && M.coutContact(S, c.id) < S.propre * 0.3) M.corrompre(S, c.id);
  if (S.evenement) M.choisir(S, sage(M.defEvt(S.evenement.id).choix), rng);
}
function jouer(S) {
  gerer(S);
  // guerre : achète les zones libres, attaque à bonnes chances, défend, garde une armée mesurée
  if (S.rang >= 1) for (let i = 0; i < 12; i++) if (!S.zones[i].o && M.Z.aPortee(S, i) && M.Z.coutZone(S) < S.sale * 0.7) M.Z.racheter(S, i);
  if (S.rang >= 1 && M.Z.controlees(S) < M.zonesRequises(S)) {
    const arme = M.R.ARMES.filter((x) => x.rang <= S.rang).pop(), nus = Math.ceil(M.Z.effectif(S)) - M.arsenal.n(S, arme.id);
    if (nus > 0 && M.arsenal.cout(S, arme.id, nus) < S.sale * 0.3) M.arsenal.acheter(S, arme.id, nus);
    if (M.Z.effectif(S) < 140 && M.Z.coutHommes(S, 5) < S.sale * 0.3) M.Z.engager(S, 5);
    if (!S.attaque) S.zones.forEach((z, i) => { if (z.o === "moi" && z.f > 8) M.Z.deplacer(S, i, -Math.floor(z.f - 6)); });
    const cible = [...S.zones.keys()].filter((i) => !M.Z.empeche(S, i)).sort((a, b) => M.Z.chance(S, b) - M.Z.chance(S, a))[0];
    if (cible !== undefined && M.Z.chance(S, cible) > 0.75) { const r = M.Z.attaquer(S, cible, rng); if (r) guerres[r.reussi ? 0 : 1]++; }
  }
  const E = M.gestion;
  if (S.rang >= 2 && !S.coups.length) M.lancerCoup(S, 'recette');
  if (S.rang === 3 && M.arsenal.armes(S) < 10) M.arsenal.acheter(S, 'fusils', 2);
  for (let i = 0; i < 12; i++) if (S.rang >= 4 && S.zones[i].o === 'moi' && (!S.amenages[i] || S.amenages[i].n < 3)) { const t = S.amenages[i] ? S.amenages[i].t : (M.E.AMENAGEMENTS.find((m) => m.aime.includes(E.type(i))) || { id: 'vente' }).id;
    if (E.coutAmenager(S, S.amenages[i] ? S.amenages[i].n : 0) < S.propre * 0.6) E.amenager(S, i, t); }
  if (!S.contrat && S.offres.length) E.accepter(S, 0);
  if (S.rang >= 4) E.libres(S).slice(1).forEach((h) => { const i = S.zones.findIndex((z, k) => z.o === 'moi' && S.amenages[k] && !E.chef(S, k)); if (i >= 0) E.nommer(S, h, i); });
  if (S.attaque && M.Z.chanceTenir(S) < 0.6) M.Z.deplacer(S, S.attaque.zone, 5);
  for (const id of ['anciens', 'dockers']) if (S.rang >= 2 && !M.Z.refusDiplo(S, id, 'cadeau') && S.clans[id].rel < 95 && M.Z.coutDiplo(S, 'cadeau') < S.sale * 0.4) { M.Z.negocierClan(S, id, 'cadeau'); break; }
  for (const id of ['anciens', 'dockers']) { M.Z.negocierClan(S, id, 'alliance'); M.Z.negocierClan(S, id, 'absorber'); }
  if (S.rang >= 1 && M.Z.controlees(S) < M.zonesRequises(S) && Math.floor(S.t / 120) % 2) return; // met de côté pour la guerre
  for (let i = 0; i < 40; i++) {
    let best = null, bv = 0;
    for (const a of M.AFFAIRES) {
      if (a.rang > S.rang) break; if (M.niv(S, a.id) >= M.EQ.niveauMax) continue;
      const n = M.niv(S, a.id), avant = M.revenuAffaire(S, a);
      for (const q of [1, 'palier']) {
        const l = M.lotAffaire(S, a.id, q); S.affaires[a.id] = n + l.k;
        const v = (M.revenuAffaire(S, a) - avant) / l.cout; S.affaires[a.id] = n;
        if (v > bv && l.cout < Math.max(S.sale, M.revenu(S) * 120)) { bv = v; best = { a, q, l }; }
      }
    }
    if (M.capacite(S) < M.revenu(S) * S.part) {
      for (const x of M.FACADES) if (M.patronAttend(S, x.id)) { const m = ['cadeau', 'offre', 'corrompre'].sort((a, b) => M.effetNego(S, x.id, b) - M.effetNego(S, x.id, a)).find((k) => M.coutNego(S, x.id, k) < S[k === 'corrompre' ? 'propre' : 'sale'] * 0.5); if (m) M.negocier(S, x.id, m, rng); }
      const f = M.FACADES.filter((x) => x.rang <= S.rang && !M.patronAttend(S, x.id)).sort((x, y) => y.cap * 2 / M.lotFacade(S, y.id, 1).cout - x.cap * 2 / M.lotFacade(S, x.id, 1).cout)[0];
      if (f && M.lotFacade(S, f.id, 1).cout < S.sale) { M.acheterFacade(S, f.id, 1); continue; }
    }
    if (!best || !M.acheterAffaire(S, best.a.id, best.q)) break;
  }
}
let S = M.nouveau(), debut = 0;
for (let g = 1; g <= GEN; g++) {
  console.log(`Generation ${g} ${S.ville}`); let r = S.rang;
  while (S.t < HMAX * 3600 && S.rang < 8) {
    if (S.t < debut + 600) for (let i = 0; i < 6; i++) M.dealer(S);
    M.tick(S, 2, rng); jouer(S);
    if (S.justice) { const l = M.plaider(S, 'avocat', rng).libre; console.log(`  proces a ${(S.t / 60).toFixed(0)} min : ${l ? 'relaxe' : 'prison'}`); if (!l) { const t = S.t; S = M.purger(S, 'allies', rng); S.t = debut = t; S.prochainEvt = t + 90; S.prochainJackpot = t + 60; r = S.rang; } }
    if (S.rang !== r) { r = S.rang; console.log(`  rang ${r} a ${(S.t / 60).toFixed(1)} min, zones ${M.Z.miennes(S)}, contrats ${S.contratsFaits}, armee ${Math.round(M.Z.effectif(S))}, guerres ${guerres}, par jour ${Math.round(M.revenu(S) * 10).toLocaleString('fr')}, caisse ${Math.round(S.sale).toLocaleString('fr')}, ${(1).toExponential(1)}, rafles ${S.rafles}, chaleur ${S.chaleur.toFixed(0)}, heritage ${M.pointsHeritage(S)}`); }
  }
  const N = M.passerLaMain(S, ORDRE[g] || 'marseille'); if (!N) { console.log('  bloque au rang', S.rang); break; }
  S = N; debut = 0; for (const a of ['nom', 'poigne', 'comptable', 'silence']) M.acheterAtout(S, a);
}
