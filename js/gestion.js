/* Gérer ce qu'on tient : aménagements des zones, lieutenants en poste, commerces par zone, contrats.
   Un aménagement ou un poste n'agit que si la zone est à toi ; il revient si tu la reprends. */
(function (racine) {
  'use strict';
  // aime : types de quartier où l'effet est multiplié par 1,5.
  const AMENAGEMENTS = [
    { id: 'vente', nom: 'Point de vente', court: 'vente', aime: ['campus', 'beaux'], effet: 0.05, dit: (x) => `+${x} % de revenus partout` },
    { id: 'boxe', nom: 'Salle de boxe', court: 'boxe', aime: ['cite'], effet: 0.05, dit: (x) => `un homme gratuit tous les ${Math.round(100 / x)} jours, tant que ta réserve est petite` },
    { id: 'caisse', nom: 'Bureau de change', court: 'change', aime: ['boites'], effet: 0.08, dit: (x) => `+${x} % de capacité de blanchiment` },
    { id: 'planque', nom: 'Planque', court: 'planque', aime: ['friche'], effet: 0.025, dit: (x) => `tu te vois ${x} % de moins` },
    { id: 'bastion', nom: 'Bastion', court: 'bastion', aime: [], effet: 0.5, dit: (x) => `+${x} % de défense pour cette zone` },
  ];
  const NIVEAU_MAX = 3, MINUTES = [20, 90, 300]; // durée des travaux, niveau par niveau
  const LIEUX = { laverie: 0, kebab: 1, barber: 4, snack: 5, lavage: 8, salon: 2, restaurant: 7, galerie: 6, club: 9, fondation: 11 };

  function creer({ revenuBase, payer, ref, noter, fidelite, gagner, territoire: Z, G, ouvert, chantiers }) {
    const a = (id) => AMENAGEMENTS.find((x) => x.id === id), tenue = (S, i) => !!S.zones[i] && S.zones[i].o === 'moi';
    const type = (i) => G.DEPART[i][0], nomZone = (S, i) => G.carte(S.ville)[i].nom;
    const poste = (S, h) => S.hommes[h] && tenue(S, S.chefs[h]) ? S.chefs[h] : -1;
    const titulaire = (S, i) => Object.keys(S.chefs).find((h) => poste(S, h) === i) || null;
    // Parti sur un coup, un lieutenant ne tient plus sa zone et n'aide plus aux attaques. Il retrouve sa place en rentrant.
    const absent = (S, h) => S.coups.some((c) => c.qui === h), chef = (S, i) => { const h = titulaire(S, i); return h && !absent(S, h) ? h : null; };
    const libres = (S) => Object.keys(S.hommes).filter((h) => poste(S, h) < 0 && !absent(S, h));
    function nommer(S, h, i) { if (S.justice || !S.hommes[h] || !tenue(S, i)) return false; const avant = titulaire(S, i); if (avant) delete S.chefs[avant]; S.chefs[h] = i; return true; }
    function rappeler(S, h) { if (S.justice || S.chefs[h] === undefined) return false; delete S.chefs[h]; return true; }

    const bonusLieu = (i, id) => a(id).aime.includes(type(i)) ? 1.5 : 1;
    const effetZone = (S, i, id, n) => a(id).effet * n * bonusLieu(i, id) * (chef(S, i) ? 1.5 : 1);
    const total = (S, id) => Object.entries(S.amenages).reduce((s, [i, x]) => s + (x.t === id && tenue(S, i) ? effetZone(S, +i, id, x.n) : 0), 0);
    const coutAmenager = (S, n) => 6 * ref(S) * 1.8 ** n; // en jours de recettes normales
    const niveau = (S, i, id) => (S.amenages[i] && S.amenages[i].t === id ? S.amenages[i].n : 0);
    // C'est un chantier : une équipe, du temps, et l'effet à la fin.
    function amenager(S, i, id) {
      const n = niveau(S, i, id);
      if (S.justice || !a(id) || !tenue(S, i) || n >= NIVEAU_MAX || chantiers.trouver(S, 'zone', i) || chantiers.attente(S) > 0 || !payer(S, 'propre', coutAmenager(S, n))) return false;
      return chantiers.lancer(S, 'zone', i, MINUTES[n], { t: id });
    }
    // Même type : un niveau de plus. Autre type : on rase et on repart au niveau 1.
    function livrer(S, i, id) { const n = Math.min(NIVEAU_MAX, niveau(S, i, id) + 1); S.amenages[i] = { t: id, n }; return `${a(id).nom.toLowerCase()} de niveau ${n}, ${nomZone(S, i)}`; }
    const defense = (S, i) => { const x = S.amenages[i]; return (1 + (x && x.t === 'bastion' ? effetZone(S, i, 'bastion', x.n) : 0)) * (chef(S, i) ? 1.4 : 1); };

    // Un commerce rapporte plus chez toi, et se fait racketter chez un clan qui n'est pas ton allié.
    function lieu(S, f) { const o = S.zones[LIEUX[f]].o; return o === 'moi' ? 1.25 : o && !S.clans[o].allie && ouvert(S, 'clans') ? 0.6 : 1; }
    // « au Vieux-Port », « aux Tours », « à La Friche »
    const au = (nom) => (nom.startsWith('Le ') ? 'au ' + nom.slice(3) : nom.startsWith('Les ') ? 'aux ' + nom.slice(4) : 'à ' + nom), auLieu = (S, f) => au(nomZone(S, LIEUX[f]));
    const commerces = (i) => Object.keys(LIEUX).filter((f) => LIEUX[f] === i);
    function chute(S, i) { const h = Object.keys(S.chefs).find((x) => S.chefs[x] === i); if (h) { delete S.chefs[h]; if (S.hommes[h]) fidelite(S, h, -15); } }

    // ---- Contrats. ref : ce qu'on mesure au départ. tenir : réussi si rien ne casse avant la fin.
    const clan = (id) => Z.clan(id), niveaux = (S) => Object.values(S.amenages).reduce((s, x) => s + x.n, 0) + S.chantiers.filter((c) => c.quoi === 'zone').length;
    const deLa = (id) => ({ casta: 'aux frères Casta', anciens: 'aux Anciens', dockers: 'aux gars des Docks' })[id];
    const CONTRATS = {
      prendre: { duree: 2400, gain: { sale: 360 }, cible: true, texte: (S, c) => `Prendre une zone ${deLa(c.cible)}`, ref: (S, c) => [Z.miennes(S), Z.zonesDe(S, c.cible)], fait: (S, c) => Z.miennes(S) > c.ref[0] && Z.zonesDe(S, c.cible) < c.ref[1] },
      coup: { duree: 1800, gain: { sale: 200 }, texte: () => 'Réussir un coup, n\'importe lequel', ref: (S) => [S.coupsReussis], fait: (S, c) => S.coupsReussis > c.ref[0] },
      chantier: { duree: 3600, gain: { hommes: 6 }, texte: () => 'Lancer un chantier dans une de tes zones', possible: (S) => Object.keys(S.amenages).length < Z.miennes(S), ref: (S) => [niveaux(S)], fait: (S, c) => niveaux(S) > c.ref[0] },
      discret: { duree: 900, gain: { dossier: 8 }, tenir: true, texte: () => 'Garder la chaleur sous 50', possible: (S) => S.chaleur < 45, ref: () => [], casse: (S) => S.chaleur >= 50 },
      tenir: { duree: 1200, gain: { propre: 360 }, tenir: true, texte: () => 'Ne perdre aucune zone', possible: (S) => Z.miennes(S) > 1, ref: (S) => [Z.miennes(S)], casse: (S, c) => Z.miennes(S) < c.ref[0] },
    };
    function offrir(S, rng) {
      const vivants = G.CLANS.map((c) => c.id).filter((id) => Z.zonesDe(S, id)), l = [], ids = Object.keys(CONTRATS).filter((id) => !CONTRATS[id].possible || CONTRATS[id].possible(S));
      const tire = (t) => t.splice(Math.min(t.length - 1, Math.floor(rng() * t.length)), 1)[0];
      while (l.length < 3 && ids.length && vivants.length) {
        const id = tire(ids), de = vivants[Math.min(vivants.length - 1, Math.floor(rng() * vivants.length))], c = { id, de };
        if (CONTRATS[id].cible) { const cibles = vivants.filter((x) => x !== de && !S.clans[x].allie); if (!cibles.length) continue; c.cible = tire(cibles); }
        l.push(c);
      }
      S.offres = l; S.prochainesOffres = S.t + 1200;
    }
    function accepter(S, k) {
      const c = S.offres[k]; if (S.justice || S.contrat || !c) return false;
      S.offres.splice(k, 1); S.contrat = { ...c, ref: CONTRATS[c.id].ref(S, c), fin: S.t + CONTRATS[c.id].duree }; return true;
    }
    const rel = (S, id, x) => { S.clans[id].rel = Math.max(-100, Math.min(100, S.clans[id].rel + x)); };
    function finir(S, ok) {
      const c = S.contrat, d = CONTRATS[c.id], g = d.gain; S.contrat = null; rel(S, c.de, ok ? 12 : -8);
      if (!ok) { noter(S, `Contrat raté : ${d.texte(S, c).replace(/^./, (x) => x.toLowerCase())}. ${clan(c.de).nom} s'en souviendront.`, 'mauvais'); return; }
      if (g.sale) gagner(S, g.sale * revenuBase(S)); if (g.propre) S.propre += g.propre * 0.4 * revenuBase(S);
      if (g.hommes) S.troupes += g.hommes; if (g.dossier) S.dossier = Math.max(0, S.dossier - g.dossier);
      S.contratsFaits++; noter(S, `Contrat rempli. ${clan(c.de).nom} paient, et t'apprécient un peu plus.`, 'bon');
    }
    function valider(S, o) {
      const objet = (x) => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, zone = (i) => Number.isInteger(+i) && +i >= 0 && +i < 12;
      S.amenages = Object.fromEntries(Object.entries(objet(o.amenages)).filter(([i, x]) => zone(i) && x && a(x.t) && Number.isInteger(x.n) && x.n >= 1 && x.n <= NIVEAU_MAX).map(([i, x]) => [i, { t: x.t, n: x.n }]));
      S.chefs = Object.fromEntries(Object.entries(objet(o.chefs)).filter(([h, i]) => S.hommes[h] && Number.isInteger(i) && zone(i)));
      const bon = (c) => c && Object.hasOwn(CONTRATS, c.id) && clan(c.de) && (!CONTRATS[c.id].cible || clan(c.cible));
      S.offres = (Array.isArray(o.offres) ? o.offres : []).filter(bon).slice(0, 3);
      const c = o.contrat; S.contrat = bon(c) && Number.isFinite(c.fin) && Array.isArray(c.ref) && c.ref.every(Number.isFinite) && c.ref.length === CONTRATS[c.id].ref(S, c).length ? c : null;
    }
    const recrueMax = (S) => 10 + 5 * S.rang;
    function passer(S, dt, rng) {
      if (S.troupes < recrueMax(S)) { S.recrue += total(S, 'boxe') * dt / 60; const k = Math.floor(S.recrue); S.recrue -= k; S.troupes += k; }
      if (S.contrat) { const c = S.contrat, d = CONTRATS[c.id];
        if (d.tenir ? d.casse(S, c) : d.fait(S, c)) finir(S, !d.tenir); else if (S.t >= c.fin) finir(S, !!d.tenir); }
      if (ouvert(S, 'contrats') && S.t >= S.prochainesOffres) offrir(S, rng);
    }
    return { a, poste, titulaire, absent, chef, libres, nommer, rappeler, effetZone, bonusLieu, total, coutAmenager, niveau, amenager, livrer, defense, lieu, auLieu, commerces, chute, CONTRATS, offrir, accepter, valider, passer, recrueMax, nomZone, type };
  }
  const X = { AMENAGEMENTS, NIVEAU_MAX, MINUTES, LIEUX, creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Gestion = X;
})(typeof window !== 'undefined' ? window : globalThis);
