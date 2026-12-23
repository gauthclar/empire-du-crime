/* La rue : ton personnage, ceux qui l'entourent, et la ville qui grandit avec l'empire.
   Tout se compte en « unités » : 100 = la taille du personnage. x court le long de la rue, y vaut 0 au sol et diminue vers le haut.
   Ce fichier regarde la partie et la dessine ; il ne la modifie jamais. */
(function (racine) {
  'use strict';
  const M = racine.Moteur, P = racine.Personnages, A = racine.Allures, D = racine.Decor, TAU = Math.PI * 2;
  const { mele, fonce, clair, rond, forme, trait } = P, { boite, voile, halo, texte } = D;
  const $ = (id) => document.getElementById(id), borne = (a, x, b) => Math.max(a, Math.min(b, x)), alea = (a, b) => a + Math.random() * (b - a), un = (l) => l[Math.floor(Math.random() * l.length)];
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const RUE0 = -120, RUE1 = 640, PAS = 56, BASE = -27, LOIN = 0.3, MI = 0.66, HAUT = 92; // BASE : pied des boutiques ; LOIN, MI : tailles des gens au fond et au bord du trottoir
  const LAMPES = [-113, 55, 223, 391, 559], POSTES = [111, 167, 279, 335, 447, 503, 628, -62]; // entre deux boutiques : lampadaires, et lieutenants

  let cv, ctx, W = 0, HT = 0, dens = 1, plafond = 2, u = 3, sol = 0, vue = 190, large = true, visible = true, polices = 0;
  let Pal = null, L = null, villePal = '', cam = null, prec = 0, partie = null, vu = {}, menuOuvert = false, cadence = 33, lent = 0, images = 0;

  // ---- Tailles et couches ------------------------------------------------
  const couche = () => { const e = document.createElement('canvas'); return { e, c: e.getContext('2d'), cle: '', l: 0, h: 0 }; };
  const ciel = couche(), rangs = couche(), rue = couche(), salle = couche();
  function preparer(k, l, h) { k.e.width = Math.ceil(l * dens); k.e.height = Math.ceil(h * dens); k.l = l; k.h = h; k.c.setTransform(dens, 0, 0, dens, 0, 0); return k.c; }
  function tailler() {
    const r = cv.getBoundingClientRect(); W = r.width; HT = r.height; if (!W) return;
    const pied = $('pied').offsetHeight; large = matchMedia('(min-width: 861px)').matches;
    dens = Math.min(plafond, racine.devicePixelRatio || 1); cv.width = Math.round(W * dens); cv.height = Math.round(HT * dens);
    u = (large ? borne(150, HT * 0.35, Math.min(345, W * 0.62)) : borne(130, (HT - pied) * 0.56, 230)) / 100;
    sol = HT - pied + (large ? 8 : 5); vue = W / u; cam = null; [ciel, rangs, rue, salle].forEach((k) => { k.cle = ''; });
  }
  function init(canvas) {
    cv = canvas; ctx = cv.getContext('2d'); const o = new ResizeObserver(tailler); o.observe(cv); o.observe($('pied')); tailler();
    document.fonts.load('17px Shrikhand').then(() => { polices++; }, () => {}); // les enseignes se redessinent dès que leur police est là
    new IntersectionObserver((l) => { visible = l[l.length - 1].isIntersecting; }).observe(cv);
  }
  // De la fin du jour à la nuit et retour en cinq minutes, par paliers pour ne pas tout redessiner à chaque image.
  function eclairer(S) {
    if (villePal !== S.ville) { villePal = S.ville; const s = getComputedStyle(document.documentElement); Pal = {}; ['ciel', 'horizon', 'soleil', 'ombre', 'titre', 'accent'].forEach((k) => { Pal[k] = s.getPropertyValue('--' + k).trim(); }); L = null; }
    const n = Math.round((1 - Math.cos((S.t + 25) / 300 * TAU)) / 2 * 18) / 18; if (!L || L.n !== n) L = D.lumiere(Pal, n);
  }
  const paliers = (n) => M.EQ.paliers.filter((p) => n >= p).length;
  const etat = (S, f) => S.facades[f.id] ? 'ouvert' : M.patronAttend(S, f.id) && racine.Guide.ongletVisible(S, 'facades') ? 'vise' : 'ferme';
  const pres = () => mele(L.ombre, L.horizon, 0.2 - 0.08 * L.n);

  function peindreCiel(S) {
    const l = W + 0.05 * (RUE1 - RUE0) * u, y0 = sol + BASE * u, c = preparer(ciel, l, sol), e = Math.max(1.14, (l / u + 24) / 330);
    D.ciel(c, l, sol, y0, u, L, S.ville); c.translate(l * 0.5, y0); c.scale(u * e, u * e); D.PAYSAGES[S.ville](c, L);
  }
  // Les grands projets : où ils poussent, et où en est chacun (0 rien, 1 à 9 en travaux, 10 bâti).
  const LIEUX = { port: 96, hopital: 122, tour: 150, stade: 187 }, ECART = 60; // au téléphone, plus à droite : pas sous les chiffres
  const etape = (S, id) => { if (S.projets[id]) return 10; const x = S.chantiers.find((k) => k.quoi === 'projet' && k.id === id); return x ? borne(1, Math.ceil(9 * (1 - (x.fin - S.t) / x.duree)), 9) : 0; };
  function peindreRangs(S) {
    const l = W + 0.13 * (RUE1 - RUE0) * u, h = 170 * u, c = preparer(rangs, l, h); c.translate(0, h); c.scale(u, u);
    for (let m = Math.min(7, S.rang); m >= 0; m--) { D.rangee(c, m, S.ville, L, 0, l / u, Math.min(1, M.niveauMilieu(S, M.D.MILIEUX[m].id) / 200)); if (m === 1) for (const id of Object.keys(LIEUX)) if (etape(S, id)) D.projet(c, id, LIEUX[id] + (large ? 0 : ECART), L, etape(S, id)); }
  }
  function peindreRue(S) {
    const l = RUE1 - RUE0, c = preparer(rue, l * u, (HAUT + 26) * u); c.translate(-RUE0 * u, HAUT * u); c.scale(u, u);
    // sols
    const fond = mele(L.ombre, L.horizon, 0.3 - 0.1 * L.n), route = mele(L.ombre, '#05070f', 0.35), devant = pres(), marque = mele(route, L.horizon, 0.42 - 0.12 * L.n);
    boite(c, fond, RUE0, BASE, l, 5.4); boite(c, clair(fond, 0.12), RUE0, -22, l, 0.9); boite(c, route, RUE0, -21.1, l, 13.4);
    for (let x = RUE0; x < RUE1; x += 26) boite(c, marque, x, -14.9, 12, 0.9);
    for (let i = 0; i < 7; i++) forme(c, marque, `M${268 + i * 6} -20.4 ${271 + i * 6} -20.4 ${270 + i * 6} -8.8 ${266 + i * 6} -8.8Z`);
    boite(c, clair(devant, 0.18), RUE0, -8, l, 1.5); boite(c, devant, RUE0, -6.5, l, 40);
    for (let x = RUE0; x < RUE1; x += 21) { trait(c, fonce(devant, 0.2), 0.45, x, -6.5, x - 5, 26); trait(c, fonce(fond, 0.16), 0.3, x, BASE, x - 1, -22); }
    trait(c, fonce(devant, 0.2), 0.45, RUE0, 5, RUE1, 5);
    // façades
    c.translate(0, BASE); c.save(); c.translate(-D.GARAGE - 7, 0); D.garage(c, S, L, S.arsenal); c.restore();
    M.FACADES.forEach((f, i) => { c.save(); c.translate(i * PAS, 0); D.boutique(c, f.id, etat(S, f), M.nomFacade(S, f), L, paliers(S.facades[f.id] || 0)); c.restore(); });
    const k = mele('#94604c', L.ombre, 0.3 + 0.25 * L.n); boite(c, k, 562, -46, 78, 46); boite(c, clair(k, 0.12), 561, -47.6, 80, 2.2); for (let y = -42; y < 0; y += 4.2) trait(c, fonce(k, 0.16), 0.35, 562, y, 640, y);
    texte(c, S.look.nom || 'Respect', 600, -23, 66, 17, mele(L.accent, L.ombre, 0.12)); trait(c, mele(L.accent, L.ombre, 0.3), 1, 574, -11, 626, -13);
  }
  function rafraichirCouches(S) {
    const niveaux = M.D.MILIEUX.map((m) => Math.floor(M.niveauMilieu(S, m.id) / 5)).join('-');
    const faire = [[ciel, [S.ville, L.n].join(), peindreCiel], [rangs, [S.ville, L.n, S.rang, niveaux, Object.keys(LIEUX).map((id) => etape(S, id))].join(), peindreRangs],
      [rue, [S.ville, L.n, polices, S.look.nom, M.FACADES.map((f) => etat(S, f) + paliers(S.facades[f.id] || 0)), M.R.VEHICULES.map((v) => S.arsenal[v.id] || 0)].join(), peindreRue]].filter(([k, cle]) => k.cle !== cle);
    // Une seule couche refaite par image quand rien n'est urgent : pas d'à-coup.
    const urgent = faire.some(([k]) => !k.cle); (urgent ? faire : faire.slice(0, 1)).forEach(([k, cle, f]) => { f(S); k.cle = cle; });
  }

  // ---- Gens --------------------------------------------------------------
  const lesPoses = new Map(), pose = (n) => { let p = lesPoses.get(n); if (!p) { p = P.pose(n); lesPoses.set(n, p); } return p; };
  const fini = (l) => ({ ...P.completer(l), fini: 1 });
  const perso = (look, x, o) => ({ look: fini(look), p: P.pose((o && o.pose) || 'repos'), x, sens: 1, f: Math.random(), marche: 0, g: Math.random() * 9000, ...o });
  // Rapproche quelqu'un de but ; vrai une fois arrivé.
  function aller(n, but, v, dt, taille) {
    const d = but - n.x; n.marche = 0; if (Math.abs(d) < 0.5) return true;
    if (calme.matches || Math.abs(d) <= v * dt) { n.x = but; return true; }
    n.sens = Math.sign(d); n.x += n.sens * v * dt; n.f += v * dt / (88 * taille); n.marche = v > 100 * taille ? 1.55 : 1; return false;
  }
  // Un cercle de lumière au sol sous celui qu'on s'apprête à toucher.
  let vise = '';
  function anneau(c, x, y, e = 1) { voile(c, 0.3, () => rond(c, '#fff3cf', x, y, 21 * e, 3.6 * e)); c.strokeStyle = '#fff3cf'; c.lineWidth = 0.9; c.beginPath(); c.ellipse(x, y, 21 * e, 3.6 * e, 0, 0, TAU); c.stroke(); }
  // Dessine quelqu'un et rend ses points utiles (mains, bouche, tête) dans le repère de la rue.
  function montrer(c, n, y, e, nom, t, dt, o = {}) {
    let q = pose(nom); if (n.marche) { q = P.pose('repos'); P.marcher(q, n.f, n.marche); q.tour = 0.75; }
    P.vers(n.p, q, calme.matches ? 1 : 1 - Math.exp(-dt * (n.marche ? 16 : 9)));
    voile(c, 0.26 * (o.alpha ?? 1), () => rond(c, '#05070f', n.x, y + 0.5, 15 * e, 2.1 * e));
    const w = (t + n.g) % 4300, avant = c.globalAlpha; c.globalAlpha = avant * (o.alpha ?? 1);
    c.save(); c.translate(n.x, y); c.scale(n.sens * e, e);
    const pts = P.dessiner(c, n.look, n.p, { humeur: n.look.humeur, clin: w < 130 ? 1 : 0, resp: Math.sin((t + n.g) / 800), marche: n.marche ? 1 : 0, bouche: n.look.bouche, tientD: n.look.tientD, tientG: n.look.tientG, t, ...o });
    c.restore(); c.globalAlpha = avant;
    const lieu = (p) => p && [n.x + n.sens * e * p[0], y + e * p[1]]; return { d: lieu(pts.d), g: lieu(pts.g), bouche: lieu(pts.bouche), tete: lieu(pts.tete) };
  }

  // ---- Ton personnage ----------------------------------------------------
  const H = { ...perso({}, 30), but: null, flane: 0, geste: '', finGeste: 0, humeur: '', finHumeur: 0, finParle: 0, tient: null, tour: 0.3, idee: 9000, balade: 45000, regard: 0, vise: 0.3, cle: '', bouffee: 0, pts: null };
  const maintenant = () => performance.now(), cote = () => (large ? 1 : -1);
  function habiller(S) { const cle = JSON.stringify([S.look, S.rang, S.ville, S.justice]); if (cle !== H.cle) { H.cle = cle; H.look = fini(A.heros(S)); } }
  function geste(nom, ms, o = {}) { H.geste = nom; H.finGeste = maintenant() + ms; H.tient = o.tient ?? null; if (o.sens) H.sens = o.sens; if (o.humeur) humeur(o.humeur, ms); H.idee = maintenant() + ms + 6000; }
  function humeur(h, ms) { H.humeur = h; H.finHumeur = maintenant() + ms; }
  const parler = (ms) => { H.finParle = maintenant() + ms; };
  // Ton coin de rue : devant ton dernier commerce, trois boutiques par coin. Tu y reviens à chaque fois que tu ouvres le jeu.
  const coin = (S) => Math.floor(M.FACADES.reduce((i, f, k) => (S.facades[f.id] ? k : i), 0) / 3) * 3 * PAS, place = (S) => Math.min((large ? 30 : 132) + coin(S), RUE1 - vue * (large ? 0.71 : 0.2));
  const flaner = (S) => { H.flane = 1; H.but = borne(-70, H.x + un([-1, 1]) * alea(45, 130), 600); };
  function idees(S) { const l = H.look; return ['pense', 'montre', 'croises', 'hanche', ...(l.tete && !['capuche', 'roi'].includes(l.tete[0]) ? ['chapeau'] : ['front']), ...(S.rang >= 2 ? ['telephone'] : []), ...(l.bouche ? [] : ['fume']), ...(S.chaleur >= 35 ? ['profil', 'front'] : ['compte'])]; }
  const TIENT = { compte: 'billets', fume: 'cigarette', tend: 'sachet' };
  function vivre(c, S, t, dt) {
    const seul = !S.evenement && !renc && !client && !menuOuvert && !raid && !guet;
    if (H.but !== null) { if (aller(H, H.but, Math.abs(H.but - H.x) > 160 ? 120 : H.flane ? 40 : 76, dt, 1)) { H.but = null; H.flane = 0; H.sens = cote(); } } else H.marche = 0;
    if (seul && !H.marche && !calme.matches) {
      if (t > H.balade) { flaner(S); H.balade = t + alea(50000, 90000); }
      else if (t > H.idee) { const n = un(idees(S)); geste(n, alea(2300, 4300)); H.idee = t + alea(10000, 19000); }
    }
    if (t > H.regard) { H.regard = t + alea(2200, 6500); H.vise = un([0.3, 0.3, 0.7, -0.5, 0]); }
    const enGeste = H.finGeste > t && !H.marche, nom = enGeste ? H.geste : S.evenement ? 'telephone' : H.look.pose || 'poches', regarde = enGeste ? 0 : H.vise - 0.3;
    H.tour += (regarde - H.tour) * Math.min(1, dt * 4);
    const h = H.finHumeur > t ? H.humeur : S.attaque ? 'colere' : S.descente || S.chaleur >= 60 || S.dossier >= 55 ? 'inquiet' : S.clients >= 8 ? 'content' : S.rang >= 4 ? 'fier' : 'calme';
    const tient = H.marche ? null : enGeste && H.tient !== null ? H.tient : nom === 'telephone' ? (S.ville === 'chicago' ? 'combine' : 'telephone') : TIENT[nom] || (nom === 'canne' ? 'canne' : null);
    if (vise === 'heros') anneau(c, H.x, 0.6);
    const p = H.p, avant = p.tour; p.tour = borne(-1, p.tour + H.tour, 1);
    H.pts = montrer(c, H, 0, 1, nom, t, dt, { humeur: h, parle: H.finParle > t || (S.evenement && Math.sin(t / 900) > 0.2) ? Math.abs(Math.sin(t / 75)) : 0, rx: H.tour, sueur: !!S.descente || S.chaleur >= 75, tientD: tient, tientG: null, bouche: nom === 'fume' ? null : H.look.bouche });
    p.tour = avant;
    if (!calme.matches && t > H.bouffee && (H.look.bouche === 'cigare' || nom === 'fume')) { H.bouffee = t + alea(420, 900); const b = nom === 'fume' ? H.pts.d : H.pts.bouche; particules.push({ type: 'fumee', x: b[0] + H.sens * 5, y: b[1] - 3, vx: alea(-3, 3), vy: -alea(9, 14), t0: t, vie: 2200 }); }
  }

  // ---- Clients, rencontres, lieutenants, chien ---------------------------
  const partants = []; let client = null, renc = null, numero = Math.floor(Math.random() * 1e5), chien = null, billetSol = null;
  // Un deal : le client paie, le sachet change de main, et le suivant s'avance.
  function deal(S) {
    const t = maintenant(), k = renc ? -cote() : cote(); if (H.but !== null && H.flane) H.but = null;
    if (!client) { client = perso(A.passant('c' + numero++, S.ville), H.x + k * (calme.matches ? 31 : 74), { k, servi: 0, fin: 0 }); }
    client.servi++; client.fin = t + 1500; geste('tend', 620, { tient: S.rang >= 6 ? '' : 'sachet', sens: client.k }); // les derniers grades serrent des mains H.p.bd[0] += 9;
    if (particules.length < 60 && !calme.matches) particules.push({ type: 'vol', x: client.x - client.k * 9, y: -48, x1: H.x + client.k * 4, y1: -44, t0: t, vie: 420, tour: alea(-1, 1) });
    if (client.servi >= 7) { partants.push(client); client = null; if (partants.length > 3) partants.shift(); }
  }
  function lesClients(c, S, t, dt) {
    if (client && t > client.fin) { partants.push(client); client = null; }
    for (let i = partants.length - 1; i >= 0; i--) { const n = partants[i], loin = Math.abs(n.x - H.x); aller(n, H.x + n.k * 190, 66, dt, 1); if (loin > 150 || calme.matches) { partants.splice(i, 1); continue; } montrer(c, n, -1.5, 0.96, 'repos', t, dt, { alpha: borne(0, (150 - loin) / 40, 1), humeur: 'content' }); }
    if (client) { const la = aller(client, H.x + client.k * 32, 150, dt, 1); if (la) client.sens = -client.k; montrer(c, client, -1.5, 0.96, la ? 'recoit' : 'repos', t, dt, { tientD: la ? 'billet' : null }); }
  }
  function laRencontre(c, S, t, dt) {
    const r = S.rencontre, k = cote(), bord = k > 0 ? cam + vue + 24 : cam - 24;
    if (r && (!renc || renc.cle !== r.cle)) { const d = M.vie.def(r.id), l = d.qui === 'passant' ? A.passant(r.cle, S.ville) : A.qui(d.qui, S.ville) || {}; renc = { ...perso(l, calme.matches ? H.x + k * 44 : bord), cle: r.cle, id: r.id, objet: d.objet, but: H.x + k * (d.objet ? 34 : 44), t0: t, k }; }
    if (!r && renc && !renc.part) { renc.part = 1; renc.pris = renc.pris || 0; }
    if (!renc) return; const n = renc;
    if (n.part && (calme.matches || n.pris || n.x < cam - 30 || n.x > cam + vue + 30)) { renc = null; return; }
    if (!n.part && Math.abs(H.x + k * 40 - n.but) > 45 && H.but === null) n.but = H.x + k * 40; // tu t'éloignes : on te suit
    if (n.objet === 'billet') { const v = borne(0, (t - n.t0) / 1700, 1), w = calme.matches ? 1 : v; if (n.part) n.x += k * 60 * dt; else n.x = n.but + (1 - w) * k * 60; n.y = -(1 - w) * 90 - (n.part ? 8 : 0); n.la = w >= 1 && !n.part; c.save(); c.translate(n.x, n.y - 1); c.rotate(w < 1 || n.part ? Math.sin(t / 160) * 0.8 : -0.1); c.scale(1, w < 1 || n.part ? 0.5 + 0.5 * Math.abs(Math.cos(t / 130)) : 0.42); boite(c, '#8cc79c', -8, -4.4, 16, 8.8); boite(c, '#a9dcb4', -7, -3.5, 14, 7); rond(c, '#5c9a73', 0, 0, 2.4); c.restore(); if (n.la) signe(c, n.x, -14, t); return; }
    const v = n.objet ? 62 : 46, la = n.part ? (aller(n, n.k > 0 ? cam + vue + 60 : cam - 60, v, dt, 1), false) : aller(n, n.but, v, dt, 1);
    if (la) n.sens = -k; n.la = la;
    if (n.objet === 'chien') { n.f += n.marche ? dt * 1.6 : 0; P.chien(c, n.x, 1, n.sens, { f: n.f, marche: n.marche, assis: la, t, e: 0.98, fixe: calme.matches }); if (vise === 'rencontre') anneau(c, n.x, 1.4); if (la) signe(c, n.x - k * 4, -46, t); return; }
    if (vise === 'rencontre') anneau(c, n.x, 0);
    n.pts = montrer(c, n, -0.6, 0.97, n.look.pose && la ? n.look.pose : la ? 'hanche' : 'repos', t, dt, { parle: n.parle > t ? Math.abs(Math.sin(t / 75)) : 0 }); if (la && !menuOuvert) signe(c, n.pts.tete[0], n.pts.tete[1] - 26, t);
  }
  // Le petit signe au-dessus de quelqu'un qui attend qu'on lui parle.
  function signe(c, x, y, t) { const e = calme.matches ? 1 : 1 + 0.07 * Math.sin(t / 240); c.save(); c.translate(x, y); c.scale(e, e); D.coins(c, '#fffaf0', -6.4, -11, 12.8, 11, 4); forme(c, '#fffaf0', 'M-2.4-.6 2.4-.6 0 3.4Z'); [-3, 0, 3].forEach((d) => rond(c, '#2a2530', d, -5.4, 1.05)); c.restore(); }
  const equipe = new Map();
  // Le jour du sacre, toute l'équipe descend dans la rue, même ceux qui tiennent une zone ; elle remonte quand le journal est lu.
  const AUTOUR = [40, 62, 84, 106, -36, 128, -52, 150];
  function lesHommes(c, S, t, dt) {
    const fete = S.une === 'sacre' || S.une === 'cinq';
    M.D.HOMMES.forEach((h, i) => {
      if (!S.hommes[h.id] || !fete && (M.gestion.poste(S, h.id) >= 0 || M.gestion.absent(S, h.id))) { equipe.delete(h.id); return; }
      let n = equipe.get(h.id); if (!n) { n = perso(A.qui(h.id), fete ? H.x + cote() * 210 : POSTES[i], { salut: 0, dernier: 0 }); equipe.set(h.id, n); }
      if (!aller(n, fete ? H.x + cote() * AUTOUR[i] : POSTES[i], 95, dt, MI)) { if (n.x > cam - 25 && n.x < cam + vue + 25) n.pts = montrer(c, n, -6.6, MI, 'repos', t, dt, { humeur: n.look.humeur }); return; }
      if (n.x < cam - 25 || n.x > cam + vue + 25) return;
      const d = Math.abs(H.x - n.x), l = S.hommes[h.id].loyaute; if (H.marche && d < 26 && t > n.dernier) { n.dernier = t + 20000; n.salut = t + 1500; }
      if (vise === h.id) anneau(c, n.x, -6.2, MI);
      n.sens = H.x < n.x ? -1 : 1; n.pts = montrer(c, n, -6.6, MI, n.parle > t ? 'repos' : fete && (t + n.g) % 4200 < 1700 ? 'fete' : n.salut > t ? (n.look.tete ? 'chapeau' : 'salue') : n.look.pose || 'repos', t, dt, { humeur: l < 25 ? 'colere' : l < 50 ? 'calme' : n.look.humeur, parle: n.parle > t ? Math.abs(Math.sin(t / 75)) : 0, tientD: n.salut > t ? null : n.look.tientD });
    });
  }
  function leChien(c, S, t, dt) {
    if (!M.vie.aChien(S)) { chien = null; return; }
    if (!chien) chien = { x: renc && renc.id === 'chien' ? renc.x : H.x - 30, sens: 1, f: 0, marche: 0, pause: 0, joie: 0 };
    const n = chien, joie = n.joie > t, k = H.marche ? H.sens : cote(), but = H.x - k * (H.marche ? 36 : 29), d = Math.abs(but - n.x);
    if (joie && !H.marche) { n.marche = 0; n.sens = H.x < n.x ? -1 : 1; } // on le caresse : il ne bouge plus
    else if (d > (n.marche ? 1.5 : 14)) { aller(n, but, d > 60 ? 130 : 66, dt, 1); n.f += dt * 1.2; n.pause = t; } else { n.marche = 0; n.sens = k; }
    if (vise === 'chien') anneau(c, n.x, 2.4); P.chien(c, n.x, 2, n.sens, { fixe: calme.matches, f: n.f, marche: n.marche, assis: !n.marche && !joie && t - n.pause > 900, joie: joie || H.marche, collier: 1, t, saut: joie && !calme.matches ? Math.abs(Math.sin(t / 110)) * 7 : 0 });
  }

  // ---- Au fond : passants, circulation, police ----------------------------
  const foule = [], trafic = []; let prochaineVoiture = 0, prochainPassant = 0, raid = null, guet = false, vol = null, prochainVol = 40000;
  const TEINTES = { marseille: ['#c94f3d', '#e9e2d0', '#3a6ea8', '#7a8a5a', '#4a5560'], chicago: ['#2a2d35', '#5a3626', '#3f5044', '#6a5e48'], miami: ['#ff7f8d', '#5ce0d2', '#f3ead9', '#ffd06b', '#7a6ad0'], tokyo: ['#f1ece0', '#3b3e48', '#9c2334', '#6a7a8c'], neoparis: ['#2b5f9c', '#7a4a90', '#dfe8f4', '#3a4678'] };
  function lesPassants(c, S, t, dt) {
    const total = Object.values(S.affaires).reduce((s, n) => s + n, 0) + 6 * Object.keys(S.facades).length, voulu = 1 + Math.min(5, Math.floor(Math.sqrt(total) / 3));
    if (foule.length < voulu && t > prochainPassant && !raid && !guet) { const s = un([-1, 1]), n = perso(A.passant(numero++, S.ville), s > 0 ? cam - 15 : cam + vue + 15, { v: alea(9, 17), dir: s, y: alea(-25.6, -23) }); if (!foule.length && !vu.rue) { n.x = cam + alea(0.3, 0.9) * vue; } foule.push(n); prochainPassant = t + alea(700, 3800); }
    vu.rue = 1; foule.sort((a, b) => a.y - b.y);
    for (let i = foule.length - 1; i >= 0; i--) { const n = foule[i]; if (n.x < cam - 40 || n.x > cam + vue + 40) foule.splice(i, 1); }
    foule.forEach((n) => { if (raid || guet) n.v = raid ? 46 : 30; aller(n, n.x + n.dir * 50, n.v, dt, LOIN * 1.05); if (calme.matches) n.x -= n.dir * 50; montrer(c, n, n.y, LOIN, 'repos', t, dt); });
  }
  function roule(S, o) { const droite = o.droite ?? Math.random() < 0.5; trafic.push({ x: droite ? cam - 50 : cam + vue + 50, dir: droite ? 1 : -1, v: alea(58, 92), k: un(TEINTES[S.ville]), type: 'voiture', ...o }); }
  function laCirculation(c, S, t, dt, voie) {
    if (voie === 0 && t > prochaineVoiture && !raid && !guet && !calme.matches) {
      prochaineVoiture = t + (S.chaleur >= 45 ? alea(2600, 6000) : alea(3500, 9000)); const miens = ['scooter', 'berline', 'camion', 'blinde'].filter((id) => S.arsenal[id]);
      if (S.attaque && Math.random() < 0.6) roule(S, { k: racine.Images.lumiere(S.ville)[S.attaque.de], v: 34, rival: 1 });
      else if (S.chaleur >= 35 && Math.random() < 0.15 + (S.chaleur - 35) / 90) roule(S, { k: D.POLICE[S.ville], police: 1, droite: true, v: 44 });
      else if (miens.length && Math.random() < 0.3) roule(S, { type: un(miens) }); else if (Math.random() < 0.18) roule(S, { type: 'scooter' }); else roule(S, { taxi: S.ville === 'tokyo' && Math.random() < 0.35 });
    }
    // une camionnette de fleuriste qui ne vend jamais de fleurs
    if (voie === 0 && S.dossier >= 30) { c.save(); c.translate(250, -19.4); c.scale(0.56, 0.56); D.vehicule(c, 'camion', S.ville === 'miami' ? 'marseille' : S.ville, 0); texte(c, 'Fleurs', -18, -33, 46, 13, '#4a8a5a'); trait(c, '#2a2d35', 1.2, -40, -52, -40, -66); c.restore(); }
    for (let i = trafic.length - 1; i >= 0; i--) {
      const n = trafic[i]; if ((n.dir > 0 ? 1 : 0) !== voie) continue;
      if (n.arret !== undefined) { const d = n.arret - n.x; n.x += Math.max(0, d) * Math.min(1, dt * 2.4); } else n.x += n.dir * n.v * dt;
      if ((n.x < cam - 90 || n.x > cam + vue + 90) && n.arret === undefined) { trafic.splice(i, 1); continue; }
      const y = voie ? -10.6 : -17.2; voile(c, 0.35, () => rond(c, '#05070f', n.x, y + 0.6, 30, 1.8)); c.save(); c.translate(n.x, y); c.scale(n.dir * 0.62, 0.62);
      if (n.type === 'voiture') D.voiture(c, S.ville, n.k, n.x * 14 * n.dir, { police: n.police, taxi: n.taxi, conducteur: 1 }); else D.vehicule(c, n.type, S.ville, n.x * 14 * n.dir, { eteint: 0 }); c.restore();
      if (n.police) { const b = Math.floor(t / 180) % 2 && !calme.matches; halo(c, b ? '#5a8aff' : '#ff4a3c', n.x, y - 29, 26, 0.75); }
    }
  }
  // Avant la descente : deux voitures se garent à côté de toi, gyrophares allumés, et attendent la fin du compte à rebours.
  const GARE = () => (large ? [-44, 52] : [-52, -114]); // de part et d'autre de toi, là où il y a de la place
  function garer(S) { GARE().forEach((d) => roule(S, { k: D.POLICE[S.ville], police: 1, droite: true, arret: H.x + d, ...(calme.matches ? { x: H.x + d } : {}) })); }
  function repartir() { if (calme.matches) trafic.length = 0; trafic.forEach((n) => { if (n.arret !== undefined) { n.arret = undefined; n.v = 70; } }); }
  function guetter(S) { if (raid || guet === !!S.descente) return; guet = !!S.descente; if (guet) { H.but = null; garer(S); geste('front', 2200, { humeur: 'surpris' }); } else repartir(); }
  // La descente : les agents courent, tout le monde s'écarte.
  function laDescente(c, S, t, dt) {
    if (!raid) return; const a = (t - raid.t0) / 1000; if (a > 7) { raid = null; repartir(); return; }
    if (a > 1.3) raid.agents.forEach((n, i) => { const but = raid.x + 14 + i * 9; aller(n, a > 5.2 ? n.dep : but, 52, dt, LOIN); montrer(c, n, -23.4 + i * 0.4, LOIN * 1.03, i ? 'pointe' : 'recoit', t, dt); });
  }
  function descendre(S) {
    const t = maintenant(), g = GARE(), x = Math.round(borne(0, (H.x + (large ? 60 : -60)) / PAS, 9)) * PAS, la = trafic.filter((n) => n.arret !== undefined), ou = la.length > 1 ? la.map((n) => n.arret) : g.map((d) => H.x + d);
    raid = { t0: t, x, agents: [0, 1, 2, 3].map((i) => { const d = ou[i < 2 ? 0 : 1] - 4 + (i % 2) * 8; return perso(A.qui(i ? 'agent' : 'flic', S.ville), d, { dep: d }); }) };
    if (la.length < 2) { trafic.length = 0; garer(S); } guet = false; geste('enlair', 4200, { humeur: 'surpris' }); H.but = null;
  }

  // ---- Particules --------------------------------------------------------
  const particules = [];
  function lesParticules(c, t, dt) {
    for (let i = particules.length - 1; i >= 0; i--) {
      const p = particules[i], a = (t - p.t0) / p.vie; if (a >= 1) { particules.splice(i, 1); continue; } if (a < 0) continue;
      if (p.type === 'vol') { const x = p.x + (p.x1 - p.x) * a, y = p.y + (p.y1 - p.y) * a - Math.sin(a * Math.PI) * 13; c.save(); c.translate(x, y); c.rotate(p.tour * a * 4); boite(c, '#a9dcb4', -4, -2.2, 8, 4.4); rond(c, '#5c9a73', 0, 0, 1.2); c.restore(); continue; }
      p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
      if (p.type === 'fumee') voile(c, 0.3 * (1 - a), () => rond(c, '#f3efe6', p.x, p.y, 1.4 + a * 5));
      else if (p.type === 'confetti') { p.vy += 46 * dt; if (p.y > 0) { p.y = 0; p.vx = p.vy = 0; } voile(c, a > 0.8 ? (1 - a) * 5 : 1, () => { c.save(); c.translate(p.x, p.y); c.rotate(p.r + t / 260); c.scale(1, Math.cos(t / 120 + p.r)); boite(c, p.k, -1.6, -1, 3.2, 2); c.restore(); }); }
      else if (p.type === 'coeur') voile(c, 1 - a, () => { c.save(); c.translate(p.x, p.y); c.scale(1.1, 1.1); forme(c, '#e8506a', 'M0 3.2C-6-1-3.4-4.6 0-1.8 3.4-4.6 6-1 0 3.2Z'); c.restore(); });
      else if (p.type === 'eclat') voile(c, 1 - a, () => D.etoile(c, '#ffe9a8', p.x, p.y, 1 + 3 * Math.sin(a * Math.PI)));
    }
  }
  const semer = (n, f) => { if (!calme.matches) for (let i = 0; i < n; i++) particules.push({ t0: maintenant(), ...f(i) }); };
  function feter(ms) { geste('fete', ms, { humeur: 'rire' }); semer(46, () => ({ type: 'confetti', x: H.x + alea(-55, 60), y: -alea(112, 190), vx: alea(-14, 14), vy: alea(6, 40), r: alea(0, 6), vie: alea(2600, 4600), k: un([L.accent, L.soleil, '#e8506a', '#5fb0e8', '#7fd08a']) })); }
  function briller(id) { const i = M.FACADES.findIndex((f) => f.id === id); if (i >= 0) semer(9, () => ({ type: 'eclat', x: i * PAS + alea(2, 52), y: BASE - alea(8, 52), vie: alea(500, 1100), t0: maintenant() + alea(0, 400) })); }

  // ---- Ce qui vient de changer dans la partie ------------------------------
  function observer(S) {
    const n = { rang: S.rang, rafles: S.rafles, zones: M.Z.miennes(S), hommes: Object.keys(S.hommes).length, note: S.journal[0], appel: !!S.evenement, attaque: !!S.attaque, justice: S.justice, rue: vu.rue, coin: coin(S) };
    if (partie !== S) { const neuf = partie; partie = S; vu = n; cam = null; client = renc = raid = null; guet = false; foule.length = trafic.length = partants.length = particules.length = 0; equipe.clear(); H.x = place(S); H.but = null; H.finGeste = 0; H.sens = cote(); if (neuf) geste('hausse', 1800); return; }
    if (S.justice !== vu.justice) { H.finGeste = 0; H.but = null; cam = null; }
    if (n.rafles > vu.rafles && !S.justice) descendre(S); else guetter(S);
    if (n.rang > vu.rang) feter(3600);
    else if (n.rafles > vu.rafles) { /* les agents sont déjà là */ }
    else if (n.zones > vu.zones) feter(1800);
    else if (n.zones < vu.zones) geste('front', 2600, { humeur: 'triste' });
    else if (n.hommes > vu.hommes) geste('salue', 1500, { humeur: 'content' });
    else if (n.attaque && !vu.attaque) geste('pointe', 2200, { humeur: 'colere' });
    else if (n.note !== vu.note && n.note) humeur(n.note.ton === 'bon' ? 'content' : n.note.ton === 'mauvais' ? 'triste' : 'calme', 2600);
    if (n.coin > vu.coin && !S.justice) { H.flane = 0; H.but = place(S); } // un commerce plus loin dans la rue : tu vas le voir
    vu = n;
  }

  // ---- La rue, du fond vers l'avant --------------------------------------
  function laRue(S, t, dt) {
    const c = ctx, r = large ? 0.29 : 0.8, but = borne(RUE0, H.x - r * vue, RUE1 - vue); cam = cam === null || calme.matches ? but : cam + (but - cam) * (1 - Math.exp(-dt * 3.4)); const dx = cam - RUE0;
    const poserCouche = (k, x, y) => { const sx = Math.max(0, x), l = Math.min(W, k.l - sx); c.drawImage(k.e, sx * dens, 0, l * dens, k.h * dens, 0, y, l, k.h); };
    poserCouche(ciel, dx * 0.05 * u, 0); poserCouche(rangs, dx * 0.13 * u, sol + BASE * u - rangs.h);
    const lx = Math.min(W * 0.62, 330), ly = large ? 300 : 210, g0 = c.createRadialGradient(0, 0, 0, 0, 0, 1); g0.addColorStop(0, L.ciel); g0.addColorStop(0.55, L.ciel + 'cc'); g0.addColorStop(1, L.ciel + '00'); voile(c, 0.8, () => { c.save(); c.scale(lx, ly); c.fillStyle = g0; c.fillRect(0, 0, 1, 1); c.restore(); });
    c.fillStyle = pres(); c.fillRect(0, sol, W, HT - sol); poserCouche(rue, dx * u, sol - HAUT * u);
    c.save(); c.translate(-cam * u, sol); c.scale(u, u);
    if (S.arsenal.helico && !calme.matches) { if (!vol && t > prochainVol) { vol = { x: cam - 40 }; prochainVol = t + alea(50000, 110000); } if (vol) { vol.x += 44 * dt; c.save(); c.translate(vol.x, -150 + Math.sin(t / 700) * 3); c.scale(0.46, 0.46); D.vehicule(c, 'helico', S.ville, t, { vol: 1 }); c.restore(); if (vol.x > cam + vue + 60) vol = null; } }
    M.FACADES.forEach((f, i) => { if (!S.facades[f.id] || i * PAS > cam + vue || i * PAS + 54 < cam) return; c.save(); c.translate(i * PAS, BASE); D.animer(c, f.id, calme.matches ? 900 : t, S.ville); c.restore(); });
    lesPassants(c, S, t, dt); laDescente(c, S, t, dt); laCirculation(c, S, t, dt, 0); laCirculation(c, S, t, dt, 1);
    for (const x of LAMPES) if (x > cam - 60 && x < cam + vue + 60) { c.save(); c.translate(x, -6.8); c.scale(0.95, 0.95); const [lx, ly] = D.lampadaire(c, L, S.ville); D.cone(c, L, lx, -ly); c.restore(); }
    [[-14, 'M'], [80, 'p'], [195, 'b'], [307, 'M'], [365, 'p'], [419, 'b'], [531, 'M']].forEach(([x, k]) => { if (x < cam - 30 || x > cam + vue + 30) return; c.save(); c.translate(x, -6.2); c.scale(MI, MI); if (k === 'M') D.MOBILIER[S.ville](c, L); else if (k === 'b') D.banc(c, L); else D.poubelle(c, L); c.restore(); });
    lesHommes(c, S, t, dt);
    // la nuit tombe sur tout, sauf sur ceux du premier plan
    if (L.n > 0) voile(c, 0.2 * L.n, () => boite(c, '#070b1e', cam - 2, -260, vue + 4, 320));
    laRencontre(c, S, t, dt); lesClients(c, S, t, dt); vivre(c, S, t, dt); leChien(c, S, t, dt); lesParticules(c, t, dt); c.restore();
    // la police approche : lueurs au ras de la rue, puis le projecteur
    if (S.chaleur >= 45 || raid || guet) {
      const force = raid ? 0.5 : Math.max(guet ? 0.32 : 0, (S.chaleur - 45) / 55 * 0.42), alt = !calme.matches && Math.floor(t / (raid ? 260 : guet ? 460 : 700)) % 2;
      [[alt ? W * 0.98 : W * 0.02, '#5082ff'], [alt ? W * 0.02 : W * 0.98, '#ff463c']].forEach(([x, k]) => { const g = c.createRadialGradient(x, sol - 20 * u, 0, x, sol - 20 * u, W * 0.62); g.addColorStop(0, k); g.addColorStop(1, k + '00'); voile(c, force, () => { c.fillStyle = g; c.fillRect(0, 0, W, HT); }); });
      if (S.chaleur >= 70 && !raid) { const x = W * (0.5 + 0.42 * Math.sin(calme.matches ? 0.8 : t / 2300)); voile(c, 0.13, () => { c.fillStyle = '#fdf6df'; c.beginPath(); c.moveTo(W * 0.9 - 6, 0); c.lineTo(W * 0.9 + 6, 0); c.lineTo(x + 26 * u, sol + 4 * u); c.lineTo(x - 26 * u, sol + 4 * u); c.fill(); }); }
    }
  }

  // ---- Au tribunal, puis en cellule ---------------------------------------
  function leTribunal(S, t, dt) {
    const c = ctx, k = cote(), bois = mele('#7a4f34', L.ombre, 0.42), clairBois = mele('#a8754c', L.ombre, 0.36); c.fillStyle = mele('#c9b48e', L.ombre, 0.62); c.fillRect(0, 0, W, HT);
    c.save(); c.translate(W * (large ? 0.27 : 0.76), sol); c.scale(u, u); const x0 = -vue, l = vue * 2;
    boite(c, bois, x0, -96, l, 96); boite(c, clairBois, x0, -98, l, 3); for (let x = x0; x < vue; x += 27) { boite(c, fonce(bois, 0.16), x, -88, 21, 62); boite(c, mele(bois, clairBois, 0.4), x + 1.4, -86.6, 18.2, 59); }
    boite(c, fonce(bois, 0.35), x0, -16, l, 60); const j = k * 84;
    // la balance, au-dessus du juge
    halo(c, '#ffe2a0', j, -128, 46, 0.35); const or = '#d9b45a'; rond(c, mele(or, L.ombre, 0.2), j, -128, 17); rond(c, bois, j, -128, 15); trait(c, or, 1.6, j, -139, j, -118); trait(c, or, 1.4, j - 9, -135, j + 9, -135); trait(c, or, 1.8, j - 5, -117.6, j + 5, -117.6); [-9, 9].forEach((d) => { trait(c, or, 0.6, j + d, -135, j + d - 3.4, -126); trait(c, or, 0.6, j + d, -135, j + d + 3.4, -126); forme(c, or, `M${j + d - 4.4} -126 ${j + d + 4.4} -126 ${j + d} -122Z`); });
    const coup = !calme.matches && t % 5200 < 700; const juge = salle.juge || (salle.juge = perso(A.qui('juge'), j)); juge.x = j; juge.sens = -k; montrer(c, juge, -26, 0.86, coup && t % 350 < 175 ? 'pointe' : 'recoit', t, dt * 2, { humeur: 'calme', parle: t % 9000 < 2600 ? Math.abs(Math.sin(t / 80)) : 0 });
    boite(c, clairBois, j - 47, -66, 94, 5); boite(c, bois, j - 43, -61, 86, 61); for (let x = j - 38; x < j + 36; x += 19.4) { boite(c, fonce(bois, 0.2), x, -54, 15.6, 44); boite(c, mele(bois, clairBois, 0.5), x + 1.2, -52.8, 13.2, 41.6); }
    const avocat = salle.avocat || (salle.avocat = perso(A.qui('avocat'), 0)); avocat.x = -k * 37; avocat.sens = k; montrer(c, avocat, -2, 0.93, t % 12000 < 3200 ? 'tend' : 'croises', t, dt, { tientD: t % 12000 < 3200 ? 'classeur' : null, parle: t % 12000 < 3200 ? Math.abs(Math.sin(t / 75)) : 0 });
    H.x = 0; H.sens = k; H.marche = 0; H.pts = montrer(c, H, 0, 1, H.finGeste > t ? H.geste : 'menottes', t, dt, { humeur: H.finHumeur > t ? H.humeur : 'inquiet', bouche: null, tientD: null, tientG: null, sueur: S.dossier >= 90, parle: H.finParle > t ? Math.abs(Math.sin(t / 75)) : 0 });
    if (H.finGeste <= t) { const [a, b] = [H.pts.g, H.pts.d].sort((p, q) => p[0] - q[0]), m = (a[0] + b[0]) / 2, y = Math.min(a[1], b[1]) - 3.2; [[a[0] - 3.4, -0.5], [b[0] + 3.4, 0.5]].forEach(([x, r]) => { c.save(); c.translate(x, y); c.rotate(r); D.coins(c, '#8f969e', -3.6, -1.5, 7.2, 3, 1.2); D.coins(c, '#d9dde2', -3.6, -1.5, 7.2, 1.7, 0.9); c.restore(); }); [-2.6, 0, 2.6].forEach((d) => { c.strokeStyle = '#c3c8ce'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(m + d, y + 1.2 - Math.abs(d) * 0.3, 1.5, 0.9, 0, 0, TAU); c.stroke(); }); }
    // la barre
    [-1, 1].forEach((s) => boite(c, clairBois, s * 27 - 1.6, -36, 3.2, 40)); boite(c, clairBois, -31, -38, 62, 3.6); boite(c, fonce(clairBois, 0.2), -31, -34.8, 62, 0.9); c.restore(); cam = -W * (large ? 0.27 : 0.76) / u;
  }
  function laCellule(S, t, dt) {
    const c = ctx, k = cote(), mur = mele('#6f7d86', L.ombre, 0.5); c.fillStyle = mur; c.fillRect(0, 0, W, HT); c.save(); c.translate(W * (large ? 0.27 : 0.76), sol); c.scale(u, u); const x0 = -vue;
    for (let y = -12, i = 0; y > -250; y -= 13, i++) { trait(c, fonce(mur, 0.16), 0.5, x0, y, vue, y); for (let x = x0 + (i % 2) * 14; x < vue; x += 28) trait(c, fonce(mur, 0.16), 0.5, x, y, x, y - 13); } boite(c, fonce(mur, 0.42), x0, -12, vue * 2, 90);
    // la fenêtre et son rayon de lune
    const f = k * 62; boite(c, fonce(mur, 0.5), f - 17, -142, 34, 32); const g = c.createLinearGradient(0, -140, 0, -112); g.addColorStop(0, L.ciel); g.addColorStop(1, L.horizon); c.fillStyle = g; c.fillRect(f - 14.6, -139.6, 29.2, 27.2); rond(c, clair(L.soleil, 0.3), f + 6, -131, 4); [-7, 0, 7].forEach((x) => boite(c, '#20262c', f + x - 1, -140, 2, 28)); voile(c, 0.1, () => forme(c, clair(L.soleil, 0.3), `M${f - 14}-112 ${f + 14}-112 ${f - k * 30 + 26} 4 ${f - k * 30 - 34} 4Z`));
    // la couchette
    const b = k * 88, fer = '#39434b'; [-86, -36].forEach((y, i) => { boite(c, fer, b - 42, y, 84, 3); D.coins(c, mele(i ? '#8a9a86' : '#9a8f7a', L.ombre, 0.35), b - 40, y - 8, 80, 8.4, 2.4); D.coins(c, mele('#e8e2d0', L.ombre, 0.28), b + k * 26 - 11, y - 11.4, 22, 6, 2.4); }); [-42, 40].forEach((x) => boite(c, fer, b + x, -96, 2.6, 96));
    // un paquet de traits par séjour
    c.lineCap = 'round'; for (let i = 0; i < Math.min(10, S.peines + 1); i++) { const x = -k * 46 + (i % 5) * 13 * -k * 0.0 + (i % 2) * 15 - 6, y = -92 + Math.floor(i / 2) * 12; for (let n = 0; n < 4; n++) trait(c, clair(mur, 0.42), 0.8, x + n * 2.4, y, x + n * 2.4 + 0.4, y - 7); trait(c, clair(mur, 0.42), 0.8, x - 1.4, y - 1.4, x + 9, y - 5.6); } c.lineCap = 'butt';
    H.x = 0; H.sens = k; H.marche = 0; const nom = H.finGeste > t ? H.geste : 'barreaux'; H.pts = montrer(c, H, -3, 1, nom, t, dt, { humeur: H.finHumeur > t ? H.humeur : t % 15000 < 9000 ? 'triste' : 'calme', bouche: null, tientD: null, tientG: null, parle: H.finParle > t ? Math.abs(Math.sin(t / 75)) : 0 });
    // les barreaux, espacés pour tomber sous ses mains
    const m = pose('barreaux'), ecart = salle.ecart || (salle.ecart = mesurerMains(m)), haut = -152; c.fillStyle = '#242b31'; for (let i = -14; i <= 14; i++) { boite(c, '#242b31', i * ecart - ecart / 2 - 1.8, haut, 3.6, 240); boite(c, '#4b5862', i * ecart - ecart / 2 - 1.1, haut, 0.9, 240); } boite(c, '#242b31', x0, haut - 5, vue * 2, 6); boite(c, '#4b5862', x0, haut - 5, vue * 2, 1); boite(c, '#242b31', x0, -30, vue * 2, 4.4);
    if (nom === 'barreaux') [H.pts.g, H.pts.d].forEach(([x, y]) => { rond(c, H.look.peau, x, y, 3.1, 3.4); trait(c, fonce(H.look.peau, 0.25), 0.6, x - 2.4, y - 0.6, x + 2.4, y - 0.6); trait(c, fonce(H.look.peau, 0.25), 0.6, x - 2.4, y + 1.2, x + 2.4, y + 1.2); }); c.restore(); cam = -W * (large ? 0.27 : 0.76) / u;
  }
  function mesurerMains(p) { const e = document.createElement('canvas').getContext('2d'), r = P.dessiner(e, H.look, p, {}); return Math.abs(r.d[0] - r.g[0]); }

  // ---- Image ---------------------------------------------------------------
  function placer(id, ou) {
    const e = $(id); if (!e) return; if (!ou) { if (!e.hidden) e.hidden = true; return; }
    const [x, y, l, h] = ou.map(Math.round), s = `${x},${y},${l},${h}`; if (e.hidden) e.hidden = false; if (e.dataset.ou === s) return; e.dataset.ou = s; e.style.transform = `translate(${x}px, ${y}px)`; e.style.width = l + 'px'; e.style.height = h + 'px';
  }
  const cadre = (x, y, l, h) => [(x - l / 2 - cam) * u, sol + (y - h) * u, l * u, h * u];
  function dessiner(S, t) {
    if (!W || !visible || t - prec < (calme.matches ? 240 : cadence)) return;
    const d0 = performance.now(), dt = borne(0, (t - prec) / 1000, 0.1); prec = t;
    eclairer(S); habiller(S); observer(S); ctx.setTransform(dens, 0, 0, dens, 0, 0);
    if (S.justice === 'proces') leTribunal(S, t, dt); else if (S.justice) laCellule(S, t, dt); else { rafraichirCouches(S); laRue(S, t, dt); }
    placer('b-heros', cadre(H.x, 0, 40, 104)); placer('b-chien', !S.justice && chien ? cadre(chien.x, 3, 44, 44) : null); placer('b-rencontre', !S.justice && renc && renc.la && !renc.part ? (renc.objet ? cadre(renc.x, 3, 40, renc.objet === 'chien' ? 44 : 24) : cadre(renc.x, 0, 38, 100)) : null);
    // Trop lent pour cette machine : moins fin d'abord, moins souvent ensuite.
    const ms = performance.now() - d0; lent += (ms - lent) * 0.06; if (++images > 90 && lent > 15) { images = 0; if (plafond > 1) { plafond = plafond > 1.5 ? 1.5 : 1; tailler(); } else if (cadence < 60) cadence = 62; }
  }

  // Ce qui se trouve sous un point de la scène, en pixels.
  function sous(px, py, S) {
    if (S.justice || cam === null) return { quoi: 'rien' }; const x = px / u + cam, y = (py - sol) / u;
    for (const [id, n] of equipe) if (Math.abs(x - n.x) < 12 && y > -76 && y < -4) return { quoi: 'homme', id };
    if (y > -23) return { quoi: 'sol', x };
    if (y > BASE - 52 && y <= BASE) { if (x >= 0 && x < M.FACADES.length * PAS) return { quoi: 'boutique', id: M.FACADES[Math.floor(x / PAS)].id }; if (x > -D.GARAGE - 7 && x < -7) return { quoi: 'garage' }; }
    return { quoi: 'ville' };
  }
  const tete = (qui) => { const i = qui.startsWith('f:') ? M.FACADES.findIndex((f) => f.id === qui.slice(2)) : -1; if (i >= 0 || qui === 'garage') return S0() ? null : [((i >= 0 ? i * PAS + 27 : -D.GARAGE / 2 - 7) - cam) * u, sol + (BASE - 47) * u]; const n = qui === 'heros' ? H : qui === 'rencontre' ? renc : qui === 'chien' ? chien && { pts: { tete: [chien.x + 8, -34] } } : equipe.get(qui); return n && n.pts ? [(n.pts.tete[0] - cam) * u, sol + (n.pts.tete[1] - 13) * u] : null; };
  const S0 = () => !partie || partie.justice || cam === null;
  racine.Scene = { init, dessiner, sous, tete, viser: (q) => { vise = q || ''; }, unite: () => u, ici: (px) => px / u + (cam || 0), deal, geste, humeur, parler, briller, feter,
    marcher: (x) => { H.flane = 0; H.but = borne(-75, x, 612); H.finGeste = 0; }, pas: (k) => { H.flane = 0; H.but = borne(-75, H.x + k * 60, 612); H.finGeste = 0; }, arreter: () => { H.but = null; },
    menu: (o) => { menuOuvert = o; if (o) { H.but = null; H.marche = 0; } }, repond: (qui, ms) => { const n = qui === 'rencontre' ? renc : equipe.get(qui); if (n) n.parle = maintenant() + ms; },
    ramasser: () => { if (renc) { renc.pris = 1; semer(1, () => ({ type: 'vol', x: renc.x, y: -3, x1: H.x + 4, y1: -44, vie: 520, tour: 1 })); } }, caresse: () => { const n = chien || renc; if (n) { n.joie = maintenant() + 1900; geste('penche', 1500, { humeur: 'content', sens: n.x < H.x ? -1 : 1 }); semer(5, (i) => ({ type: 'coeur', x: n.x + alea(-8, 12), y: -alea(30, 44), vx: alea(-5, 5), vy: -alea(12, 22), vie: 1300, t0: maintenant() + i * 170 })); } },
    adopter: () => { chien = { x: renc ? renc.x : H.x - 30, sens: 1, f: 0, marche: 0, pause: maintenant(), joie: maintenant() + 2600 }; renc = null; semer(6, (i) => ({ type: 'coeur', x: H.x + cote() * alea(20, 44), y: -alea(30, 46), vx: alea(-5, 5), vy: -alea(12, 22), vie: 1500, t0: maintenant() + i * 150 })); }, etatDebug: () => ({ x: H.x, cam, u, vue, lent, plafond, cadence, foule: foule.length, trafic: trafic.length, n: L && L.n, renc: renc && renc.id }) };
})(window);
