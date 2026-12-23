/* La carte : 12 zones par ville, trois clans rivaux, la guerre et la diplomatie.
   Contenu et géométrie d'abord, règles ensuite (creer reçoit du moteur ce dont elles ont besoin). */
(function (racine) {
  'use strict';
  const CLANS = [
    { id: 'casta', nom: 'Les frères Casta', court: 'Casta', texte: 'Bagarreurs et susceptibles. Attaquent souvent.', rel: -25, ardeur: 1.4 },
    { id: 'anciens', nom: 'Les Anciens', court: 'Anciens', texte: 'Riches, patients, sensibles aux bonnes manières.', rel: 10, ardeur: 0.6 },
    { id: 'dockers', nom: 'Les gars des Docks', court: 'Docks', texte: 'Tiennent les quais. Loyaux envers qui tient parole.', rel: 0, ardeur: 1 },
  ];
  // Grille 4 x 3 : type de clientèle (voir QUARTIERS), occupant et force de départ.
  const DEPART = [
    ['cite', 'moi', 3], ['campus', '', 3], ['campus', 'casta', 12], ['beaux', 'casta', 16],
    ['boites', '', 6], ['cite', '', 9], ['boites', 'casta', 13], ['beaux', 'anciens', 18],
    ['friche', '', 8], ['friche', 'dockers', 12], ['cite', 'dockers', 14], ['beaux', 'anciens', 20],
  ];
  const NOMS = {
    marseille: ['Les Tours', 'La Fac', 'Saint-Charles', 'Le Prado', 'Le Vieux-Port', 'Noailles', 'La Plaine', 'La Corniche', 'La Friche', 'Arenc', 'L\'Estaque', 'Le Roucas'],
    chicago: ['West Side', 'Hyde Park', 'Little Italy', 'Gold Coast', 'Bronzeville', 'Back Yards', 'Le Loop', 'Lincoln Park', 'Les Abattoirs', 'Les Quais', 'Pilsen', 'Lake Shore'],
    miami: ['Les Motels', 'Le Campus', 'Allapattah', 'Star Island', 'Ocean Drive', 'Flagler', 'South Beach', 'Coral Gables', 'Les Docks', 'La Rivière', 'Hialeah', 'Key Biscayne'],
    tokyo: ['Adachi', 'Shibuya', 'Ikebukuro', 'Ginza', 'Kabukicho', 'Ueno', 'Roppongi', 'Azabu', 'Le Port', 'Odaiba', 'Kamata', 'Daikanyama'],
    neoparis: ['Tours Basses', 'L\'Académie', 'Sorbonne-2', 'Dôme Royal', 'Niveau Néon', 'Belleville', 'Pigalle Zéro', 'Dôme Élysée', 'Zone Inondée', 'Quai Noyé', 'Les Ruches', 'Dôme Céleste'],
  };
  // Contours convexes, dans un cadre de 600 x 400.
  const CONTOURS = {
    marseille: [[25, 0], [450, -5], [605, 25], [600, 350], [500, 405], [60, 400], [0, 345], [-5, 60]],
    chicago: [[0, 0], [540, 0], [585, 110], [605, 260], [600, 400], [0, 400]],
    miami: [[40, 0], [570, 0], [605, 160], [585, 400], [20, 400], [-5, 200]],
    tokyo: [[70, 0], [530, 0], [600, 50], [605, 340], [540, 402], [60, 400], [-5, 340], [0, 45]],
    neoparis: [[45, 0], [555, 0], [605, 50], [605, 350], [555, 400], [45, 400], [-5, 350], [-5, 50]],
  };
  // Zones à contrôler pour accéder à chaque grade ; le dernier demande toute la ville.
  const BESOIN = [0, 1, 2, 3, 5, 6, 8, 9, 12];
  const ORDRE = [0, 1, 4, 8, 7, 5, 2, 9, 6, 10, 3, 11]; // zones offertes (reprise d'ancienne partie, carnet, évasion)

  const cartes = {};
  function carte(ville) {
    if (cartes[ville]) return cartes[ville];
    let g = 17 + ville.length * 977 + ville.charCodeAt(0) * 31;
    const h = () => (g = (g * 16807) % 2147483647) / 2147483647, contour = CONTOURS[ville];
    const pts = DEPART.map((_, i) => [75 + (i % 4) * 150 + (h() - 0.5) * 40, 67 + Math.floor(i / 4) * 133 + (h() - 0.5) * 50]);
    const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    // Voronoi : le contour, recoupé par la médiatrice avec chaque autre point.
    const zones = pts.map((p, i) => {
      let poly = contour;
      pts.forEach((q, j) => {
        if (i === j) return;
        const f = (v) => d2(v, q) - d2(v, p), out = [];
        poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length], x = f(a), y = f(b);
          if (x >= 0) out.push(a);
          if (x * y < 0) { const t = x / (x - y); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
        poly = out;
      });
      let aire = 0, cx = 0, cy = 0; // centre de gravité de la surface
      poly.forEach((v, k) => { const w = poly[(k + 1) % poly.length], x = v[0] * w[1] - w[0] * v[1]; aire += x; cx += (v[0] + w[0]) * x; cy += (v[1] + w[1]) * x; });
      const c = [cx / (3 * aire), cy / (3 * aire)];
      return { poly, centre: c, nom: NOMS[ville][i], type: DEPART[i][0], voisins: [] };
    });
    zones.forEach((z, i) => pts.forEach((q, j) => {
      if (i !== j && z.poly.filter((v) => Math.abs(Math.sqrt(d2(v, pts[i])) - Math.sqrt(d2(v, q))) < 0.01).length >= 2) z.voisins.push(j);
    }));
    return (cartes[ville] = zones);
  }

  const zonesDepart = () => DEPART.map(([, o, f]) => ({ o, f }));
  const clansDepart = () => Object.fromEntries(CLANS.map((c) => [c.id, { rel: c.rel, treve: 0, allie: 0, pret: 0 }]));
  const estClan = (id) => CLANS.some((c) => c.id === id);

  function creer({ payer, prix, ref, ECO, chauffer, instruire, noter, arsenal, gestion, ouvert }) {
    const clan = (id) => CLANS.find((c) => c.id === id);
    const miennes = (S) => S.zones.filter((z) => z.o === 'moi').length;
    const allie = (S) => CLANS.find((c) => S.clans[c.id].allie && S.zones.some((z) => z.o === c.id));
    const controlees = (S) => { const a = allie(S); return S.zones.filter((z) => z.o === 'moi' || (a && z.o === a.id)).length; };
    const zonesDe = (S, id) => S.zones.filter((z) => z.o === id).length;
    const types = (S) => new Set(S.zones.map((z, i) => z.o === 'moi' ? DEPART[i][0] : null).filter(Boolean));
    const voisin = (S, i, o) => carte(S.ville)[i].voisins.some((j) => S.zones[j].o === o);
    const aPortee = (S, i) => S.zones[i].o !== 'moi' && (voisin(S, i, 'moi') || arsenal.vole(S));
    const enTreve = (S, id) => S.clans[id].treve > S.t;

    const effectif = (S) => S.troupes + S.zones.reduce((s, z) => s + (z.o === 'moi' ? z.f : 0), 0);
    const solde = (S) => Math.min(0.4, 0.002 * Math.max(0, effectif(S) - 10)); // les dix premiers viennent par amitié
    // Chaque zone rapporte 6 %, un allié 10 %, et les hommes se paient sur les revenus.
    const multiplicateur = (S) => (1 + 0.06 * (miennes(S) - 1) + (allie(S) ? 0.1 : 0)) * (1 - solde(S));

    const coutHommes = (S, n) => n * ECO.HOMME_DE_MAIN[S.rang] * prix(S) * (1 + effectif(S) / 100);
    function engager(S, n) { if (S.justice || !(n > 0) || !payer(S, 'sale', coutHommes(S, n))) return false; S.troupes += n; return true; }

    const renfortAllie = (S, i) => { const a = allie(S); return a && voisin(S, i, a.id) ? 0.25 * S.zones.reduce((s, z) => s + (z.o === a.id ? z.f : 0), 0) : 0; };
    const force = (S, i) => S.troupes * arsenal.puissance(S) * (1 + 0.08 * gestion().libres(S).length) + renfortAllie(S, i);
    const proba = (a, d) => a * a / (a * a + (1.1 * d) ** 2 || 1);
    const chance = (S, i) => proba(force(S, i), S.zones[i].f);
    function empeche(S, i) {
      const o = S.zones[i].o;
      if (o === 'moi') return 'Cette zone est déjà à toi.';
      if (!aPortee(S, i)) return 'Trop loin : il faut tenir une zone voisine.';
      if (o && !ouvert(S, 'clans')) return 'Ce clan est trop fort pour toi. Occupe-toi des zones libres, la guerre s\'ouvre au grade de caïd.';
      if (o && S.clans[o].allie) return 'C\'est ton allié. Romps d\'abord l\'alliance.';
      if (o && enTreve(S, o)) return 'Une trêve est en cours avec ce clan.';
      return '';
    }
    const perdus = (n) => (n > 1 ? `${n} hommes perdus` : n ? 'Un homme perdu' : 'Aucun homme perdu');
    // Ce que coûte une attaque : les hommes perdus si elle rate, et le reste dans tous les cas.
    const apresDefaite = (S, n) => Math.floor(n * (1 - 0.55 * arsenal.pertes(S)));
    const risque = (S, i) => ({ perdus: S.troupes - apresDefaite(S, S.troupes), chaleur: S.zones[i].o ? 7 : 3, relations: S.zones[i].o ? 20 : 0 });
    function attaquer(S, i, rng) {
      if (S.justice || !S.zones[i] || empeche(S, i) || S.troupes < 1 || S.pretAttaque > S.t) return null;
      const z = S.zones[i], nom = carte(S.ville)[i].nom, p = chance(S, i), avant = z.o, n = S.troupes, x = risque(S, i);
      S.pretAttaque = S.t + 120 * arsenal.recuperation(S); chauffer(S, x.chaleur); if (avant) instruire(S, 1);
      if (avant) S.clans[avant].rel = Math.max(-100, S.clans[avant].rel - x.relations);
      if (rng() < p) {
        const reste = Math.max(1, Math.round(n - (n * 0.5 * (1 - p) + 0.25 * Math.min(z.f, n)) * arsenal.pertes(S))), garnison = Math.max(1, Math.ceil(reste / 3));
        z.o = 'moi'; z.f = garnison; S.troupes = reste - garnison; S.faits.zones++;
        if (S.attaque && S.attaque.zone === i) S.attaque = null;
        if (avant && !zonesDe(S, avant)) noter(S, `${clan(avant).nom} n'ont plus rien. La ville retient la leçon.`, 'bon');
        return { reussi: true, texte: `Une zone de plus : ${nom}. ${perdus(n - reste)}.` };
      }
      S.troupes = apresDefaite(S, n); z.f = Math.max(1, Math.round(z.f * 0.7));
      return { reussi: false, texte: `Repoussés devant ${nom}. ${perdus(n - S.troupes)}, mais en face aussi, ça saigne.` };
    }
    // n > 0 : de la réserve vers la zone ; n < 0 : l'inverse, en laissant toujours un homme.
    function deplacer(S, i, n) {
      const z = S.zones[i]; if (!z || z.o !== 'moi' || S.justice) return false;
      const k = n > 0 ? Math.min(n, S.troupes) : -Math.min(-n, z.f - 1);
      if (!k) return false; z.f += k; S.troupes -= k; return true;
    }
    const coutZone = (S) => ECO.ZONE * prix(S) * 1.7 ** (miennes(S) - 1);
    function racheter(S, i) {
      if (S.justice || !S.zones[i] || S.zones[i].o || !aPortee(S, i) || !payer(S, 'sale', coutZone(S))) return null;
      S.zones[i] = { o: 'moi', f: Math.max(1, Math.floor(S.zones[i].f / 2)) }; S.faits.zones++;
      return { reussi: true, texte: `Une zone de plus : ${carte(S.ville)[i].nom}. Sans un coup de feu.` };
    }

    // ---- Diplomatie
    const COUTS = { cadeau: 1, treve: 3, alliance: 12, absorber: 40, rompre: 0 }; // en jours de recettes normales
    const TREVE = 45; // minutes
    const coutDiplo = (S, geste) => COUTS[geste] * ref(S);
    function refusDiplo(S, id, geste) {
      const c = S.clans[id], a = allie(S);
      if (!zonesDe(S, id)) return 'Ce clan n\'existe plus.';
      if (geste === 'cadeau') return c.rel >= 100 ? 'Vous ne pourriez pas mieux vous entendre.' : c.pret > S.t ? 'Laisse-leur le temps d\'apprécier le dernier.' : '';
      if (geste === 'treve') return c.allie ? 'Vous êtes déjà alliés.' : enTreve(S, id) ? 'La trêve est déjà signée.' : c.rel < 0 ? 'Il faut des relations à 0 ou plus.' : '';
      if (geste === 'alliance') return c.allie ? 'Vous êtes déjà alliés.' : a ? 'Un seul allié à la fois.' : c.rel < 60 ? 'Il faut des relations à 60 ou plus.' : '';
      if (geste === 'absorber') return !c.allie ? 'Il faut d\'abord être alliés.' : c.rel < 90 ? 'Il faut des relations à 90 ou plus.' : miennes(S) < 2 * zonesDe(S, id) ? 'Il te faut deux fois plus de zones qu\'eux.' : '';
      return c.allie || enTreve(S, id) ? '' : 'Il n\'y a rien à rompre.';
    }
    function negocierClan(S, id, geste) {
      if (S.justice || !estClan(id) || COUTS[geste] === undefined || refusDiplo(S, id, geste) || !payer(S, 'sale', coutDiplo(S, geste))) return null;
      const c = S.clans[id], nom = clan(id).nom, bouge = (x) => { c.rel = Math.max(-100, Math.min(100, c.rel + x)); };
      if (geste === 'cadeau') { bouge(id === 'anciens' ? 18 : 12); c.pret = S.t + 300; S.faits.cadeaux++; return { reussi: true, texte: `${nom} ont reçu ton cadeau. Relations à ${Math.round(c.rel)}.` }; }
      if (geste === 'treve') { c.treve = S.t + TREVE * 60; if (S.attaque && S.attaque.de === id) S.attaque = null; return { reussi: true, texte: `Trêve de ${TREVE} minutes avec ${nom.replace(/^L/, 'l')}.` }; }
      if (geste === 'alliance') { c.allie = 1; if (S.attaque && S.attaque.de === id) S.attaque = null; return { reussi: true, texte: `${nom} sont tes alliés. Leurs zones comptent avec les tiennes.` }; }
      if (geste === 'absorber') { S.zones.forEach((z) => { if (z.o === id) { z.o = 'moi'; z.f = Math.max(1, Math.round(z.f / 2)); } }); c.allie = 0; return { reussi: true, texte: `${nom} rejoignent ta famille. Leurs zones sont à toi.` }; }
      const trahison = c.allie; c.allie = 0; c.treve = 0; bouge(trahison ? -70 : -35);
      if (trahison) CLANS.forEach((x) => { if (x.id !== id) S.clans[x.id].rel = Math.max(-100, S.clans[x.id].rel - 10); });
      return { reussi: false, texte: trahison ? 'Alliance rompue. Toute la ville sait maintenant ce que vaut ta parole.' : 'Trêve rompue. Ils s\'en souviendront.' };
    }

    // Une décision ou un appel change ce qu'un clan pense de toi, et parfois le nombre des siens.
    function toucher(S, id, rel, reste = 1) { const c = S.clans[id]; c.rel = Math.max(-100, Math.min(100, c.rel + rel)); S.zones.forEach((z) => { if (z.o === id) z.f = Math.max(1, z.f * reste); }); }

    // ---- Le temps qui passe
    const plafond = (S) => 10 + 3 * S.rang;
    function passer(S, dt, rng) {
      S.zones.forEach((z) => { if (estClan(z.o) && z.f < plafond(S)) z.f = Math.min(plafond(S), z.f + dt / 300); });
      if (S.attaque && S.attaque.fin <= S.t) subir(S, rng);
      if (S.t < S.prochainRaid) return;
      S.prochainRaid = S.t + 420 + rng() * 480;
      if (S.attaque || S.rang < 3) return;
      const c = CLANS[Math.min(2, Math.floor(rng() * 3))], e = S.clans[c.id];
      if (e.allie || !zonesDe(S, c.id)) return;
      const cibles = S.zones.map((z, i) => i).filter((i) => S.zones[i].o !== c.id && voisin(S, i, c.id));
      const chezMoi = cibles.filter((i) => S.zones[i].o === 'moi'), libres = cibles.filter((i) => !S.zones[i].o);
      if (miennes(S) > 1 && chezMoi.length && e.rel < 30 && !enTreve(S, c.id) && rng() < Math.max(0.1, (0.25 - e.rel / 300) * c.ardeur)) {
        const zone = chezMoi[Math.min(chezMoi.length - 1, Math.floor(rng() * chezMoi.length))];
        S.attaque = { de: c.id, zone, force: Math.round((3 + 2 * S.rang) * (0.6 + 0.8 * rng())), fin: S.t + 120 };
        noter(S, `${c.nom} marchent sur ${carte(S.ville)[zone].nom}. Tu as deux minutes pour réagir.`, 'mauvais');
      } else if (libres.length && rng() < 0.12) {
        const i = libres[0]; S.zones[i] = { o: c.id, f: Math.round(plafond(S) / 2) };
        noter(S, `${c.nom} ont pris ${carte(S.ville)[i].nom}.`, 'mauvais');
      }
    }
    // Perdre une zone, c'est aussi perdre sa caisse : une part de l'argent sale, trois jours de recettes au plus.
    const CAISSE = 0.15, caisse = (S) => Math.min(S.sale * CAISSE, 3 * ref(S));
    // Ce qu'on peut répondre à une attaque : on ne gagne pas toujours, on choisit ce qu'on perd.
    const CEDER = 25, DENONCER = { p: 0.6, chaleur: 8, dossier: 2, rel: 25 };
    const tenir = (S, plus) => 1 - proba(S.attaque.force, defense(S, S.attaque.zone, plus));
    function ripostes(S) {
      const a = S.attaque; if (!a || S.justice || S.zones[a.zone].o !== 'moi') return [];
      return [{ id: 'renfort', nom: 'Envoyer toute la réserve', hommes: S.troupes, p: tenir(S, S.troupes), refus: S.troupes ? '' : 'Ta réserve est vide.' },
        { id: 'treve', nom: 'Payer une trêve', cout: coutDiplo(S, 'treve'), refus: refusDiplo(S, a.de, 'treve') },
        { id: 'ceder', nom: 'Leur laisser la zone', hommes: S.zones[a.zone].f, rel: CEDER, refus: miennes(S) > 1 ? '' : 'C\'est ta dernière zone.' },
        { id: 'denoncer', nom: 'Donner leur adresse à la police', ...DENONCER, refus: '' }];
    }
    function riposter(S, id, rng) {
      const c = ripostes(S).find((x) => x.id === id); if (!c || c.refus) return null;
      const a = S.attaque, z = S.zones[a.zone], nom = carte(S.ville)[a.zone].nom, e = S.clans[a.de], qui = clan(a.de).nom;
      if (id === 'treve') return negocierClan(S, a.de, 'treve');
      if (id === 'ceder') { const n = Math.round(z.f); gestion().chute(S, a.zone); S.troupes += n; z.o = a.de; z.f = Math.max(2, Math.round(a.force * 0.6)); e.rel = Math.min(100, e.rel + c.rel); S.attaque = null; return { reussi: true, texte: `Zone cédée sans un cri : ${nom}. Ils t'ont laissé le temps de prendre la cafetière.` }; }
      if (id === 'renfort') { deplacer(S, a.zone, S.troupes); return subir(S, rng) ? { reussi: true, texte: `${qui} ont compté tes hommes, puis leurs places dans les voitures.` } : { reussi: false, texte: 'Ils étaient plus nombreux, et ils n\'avaient rien d\'autre de prévu ce soir.' }; }
      if (rng() < c.p) { S.attaque = null; chauffer(S, c.chaleur); instruire(S, c.dossier); return { reussi: true, texte: 'Un barrage, trois contrôles de papiers, une soirée gâchée. La leur.' }; }
      e.rel = Math.max(-100, e.rel - c.rel); const tenu = subir(S, rng); return { reussi: false, texte: `La police a noté l'adresse. C'était la sienne. ${tenu ? 'Tes hommes ont tenu sans elle.' : 'Eux ont trouvé la tienne.'}` };
    }
    const defense = (S, i, plus = 0) => (S.zones[i].f + plus) * arsenal.puissance(S) * gestion().defense(S, i);
    const chanceTenir = (S) => S.attaque ? 1 - proba(S.attaque.force, defense(S, S.attaque.zone)) : 1;
    // Le compte à rebours est fini. Rend vrai si la zone a tenu.
    function subir(S, rng) {
      const a = S.attaque, z = S.zones[a.zone], nom = carte(S.ville)[a.zone].nom; S.attaque = null;
      if (z.o !== 'moi') return true;
      chauffer(S, 4);
      if (rng() < 1 - proba(a.force, defense(S, a.zone))) { z.f = Math.max(1, Math.round(z.f * 0.75)); noter(S, `Attaque repoussée : ${nom}. ${clan(a.de).nom} rentrent chez eux.`, 'bon'); return true; }
      if (miennes(S) < 2) return true;
      S.sale -= caisse(S); gestion().chute(S, a.zone); z.o = a.de; z.f = Math.max(2, Math.round(a.force * 0.6)); noter(S, `Zone perdue : ${nom}. ${clan(a.de).nom} y ont mis leurs guetteurs, et la main sur la caisse.`, 'mauvais'); return false;
    }
    function donner(S, n) { for (const i of ORDRE) { if (miennes(S) >= n) break; if (S.zones[i].o !== 'moi') S.zones[i] = { o: 'moi', f: 3 + S.rang }; } }
    function valider(S, o) {
      const ok = Array.isArray(o.zones) && o.zones.length === 12 && o.zones.every((z) => z && (z.o === '' || z.o === 'moi' || estClan(z.o)) && Number.isFinite(z.f) && z.f >= 0) && o.zones.some((z) => z.o === 'moi');
      S.zones = ok ? o.zones.map((z) => ({ o: z.o, f: z.f })) : zonesDepart();
      if (!ok) donner(S, BESOIN[Math.min(8, S.rang + 1)] || 1);
      const c = clansDepart(); for (const id of Object.keys(c)) { const v = o.clans && o.clans[id]; if (v && ['rel', 'treve', 'allie', 'pret'].every((k) => Number.isFinite(v[k]))) c[id] = { rel: Math.max(-100, Math.min(100, v.rel)), treve: v.treve, allie: v.allie ? 1 : 0, pret: v.pret }; }
      S.clans = c; S.attaque = null;
      const a = o.attaque; if (ok && a && estClan(a.de) && S.zones[a.zone] && Number.isFinite(a.force) && Number.isFinite(a.fin)) S.attaque = { de: a.de, zone: a.zone, force: a.force, fin: a.fin };
    }
    return { clan, miennes, allie, controlees, zonesDe, types, aPortee, enTreve, effectif, solde, multiplicateur, coutHommes, engager, renfortAllie, force, chance, risque, empeche, attaquer, deplacer,
      coutZone, racheter, TREVE, coutDiplo, refusDiplo, negocierClan, toucher, ripostes, riposter, caisse, passer, subir, chanceTenir, donner, valider };
  }
  const X = { CLANS, NOMS, BESOIN, DEPART, CONTOURS, carte, zonesDepart, clansDepart, creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Territoire = X;
})(typeof window !== 'undefined' ? window : globalThis);
