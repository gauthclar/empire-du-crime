/* L'onglet « Carte ». plan.js dessine la ville ; ici on pose dessus ce qui change et ce qu'on touche :
   qui tient quoi, combien d'hommes, tes chances. Puis la fiche de la zone choisie, tes hommes, et les autres clans. */
(function (racine) {
  'use strict';
  const M = racine.Moteur, Plan = racine.Plan, I = racine.Images, A = racine.Allures, D = M.D, Z = M.Z, G = M.G, E = M.gestion, L = M.chantiers, rng = Math.random;
  const svg = (tag, attrs, ...enfants) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.append(...enfants); return e; };
  const regle = document.createElement('canvas').getContext('2d');

  function creer({ etat, el, mettre, arg, parJour, pct, duree, fini, manque, agir, bouton, visage, face, annoncer, sauver, rafraichir, etroit, contenu }) {
    let vue = 0; // la zone qu'on regarde
    const occupant = (o) => o === 'moi' ? 'À toi' : o ? Z.clan(o).nom : 'À personne', hommes = (n) => `${n} homme${n > 1 ? 's' : ''}`;
    // Qui se montre sur une zone : le lieutenant en poste, toi dans ton quartier, un chef de clan dans son fief. Une tête par zone, un fief par clan.
    const fief = (S, o) => S.zones.reduce((m, z, i) => (z.o === o && (m < 0 || z.f > S.zones[m].f + 0.5) ? i : m), -1);
    const tete = (S, i) => { const o = S.zones[i].o; return !o ? null : o === 'moi' ? E.chef(S, i) || (S.zones.findIndex((z) => z.o === 'moi') === i ? A.heros(S) : null) : fief(S, o) === i ? o : null; };
    const enVitrine = (S, i) => E.commerces(i).filter((f) => M.F[f].rang <= S.rang || S.facades[f])[0];
    // Ce que la toile de fond a besoin de savoir : elle n'est redessinée que si cela change.
    const decor = (S) => ({ zones: S.zones.map((z) => z.o), commerces: Object.fromEntries(S.zones.map((_, i) => [i, enVitrine(S, i)]).filter(([, f]) => f).map(([i, f]) => [i, [f, S.facades[f] ? 'ouvert' : 'ferme']])), projets: Object.keys(S.projets) });

    // ---- Le plan -----------------------------------------------------------
    const HOMME = 'M0-6.200a2.700 2.700 0 1 1-.01 0ZM-4.700 5.600C-4.700 1.700-2.800.4 0 .4S4.700 1.700 4.700 5.600Z';
    // Le jeton d'une zone : ses hommes, et tes chances de la prendre quand elle est à portée.
    function jeton(e) {
      const nb = svg('text', { x: 6, y: 5, class: 'nb' }), ch = svg('text', { x: 60, y: 5, class: 'ch' }), bout = svg('path', { d: 'M40-11H72a9 9 0 0 1 9 9V2a9 9 0 0 1-9 9H40Z', class: 'bout' }), fond = svg('rect', { x: 0, y: -11, height: 22, rx: 9, class: 'fond' });
      const g = svg('g', { class: 'jeton' }, fond, bout, svg('path', { d: HOMME, transform: 'translate(12 .4)', class: 'homme' }), nb, ch); nb.setAttribute('x', 28); let vu = '';
      return { g, large: 40, maj(n, p) { const cle = n + '|' + p; if (cle === vu) return false; const avant = this.large; vu = cle; this.large = p === '' ? 40 : 81; mettre(nb, String(n)); mettre(ch, p === '' ? '' : Math.round(p * 100) + '\u00a0%');
        fond.setAttribute('width', p === '' ? 40 : 60); bout.setAttribute('class', 'bout' + (p === '' ? ' non' : p >= 0.6 ? ' bon' : p >= 0.35 ? '' : ' mauvais')); return avant !== this.large; } };
    }
    function plan(majs) {
      const S = etat(), K = Plan.cadre(S.ville, etroit.matches), t = K.debout ? 17 : 16, pc = (x, l) => (100 * x / l).toFixed(2) + '%';
      const dessin = svg('svg', { viewBox: [K.x, K.y, K.l, K.h].join(' '), role: 'group', 'aria-label': 'Carte de la ville' }), tetes = el('div', { className: 'tetes', 'aria-hidden': 'true' }), al = Z.allie(S);
      const bords = (qui, classe) => { const d = Plan.contour(K.zones, (i) => S.zones[i].o === qui).map(([a, b]) => `M${a.map((v) => v.toFixed(1))}L${b.map((v) => v.toFixed(1))}`).join(''); return [svg('path', { d, class: 'bord dessous' }), svg('path', { d, class: 'bord ' + classe })]; };
      const noms = svg('g', { class: 'noms' });
      K.zones.forEach((z, i) => {
        const o = S.zones[i].o, [x, y] = z.centre, siege = S.attaque && S.attaque.zone === i, g = svg('g', { class: `zone${i === vue ? ' vue' : ''}${siege ? ' assiegee' : ''}`, role: 'button', tabindex: 0 }, svg('polygon', { points: z.poly.map((p) => p.map((v) => v.toFixed(1)).join()).join(' ') }));
        regle.font = `750 ${t}px Archivo, sans-serif`; const place = Plan.largeur(z.poly, y - 5) - 14, taille = Math.min(t, t * place / Math.max(1, regle.measureText(z.nom).width));
        const j = jeton(), h = tete(S, i), en = L.trouver(S, 'zone', i), bati = o === 'moi' ? S.amenages[i] : null, quoi = en ? en.t : bati && bati.t;
        const cadre = h ? el('span', { className: 'minois ' + (o || '') }, visage(h, 40)) : null, signe = quoi ? svg('g', { class: 'signe' + (en ? ' chantier' : '') }, svg('circle', { r: 11.5 }), I.icone(quoi)) : null;
        if (signe) { const d = signe.children[1]; ['x', 'y'].forEach((k) => d.setAttribute(k, -7.5)); ['width', 'height'].forEach((k) => d.setAttribute(k, 15)); }
        // La rangée : la tête, le jeton, ce que tu y as bâti. Centrée sous le nom.
        const ranger = () => { const l = (h ? 30 : 0) + j.large + (signe ? 27 : 0); let u = x - l / 2; if (cadre) { cadre.style.left = pc(u + 13 - K.x, K.l); cadre.style.top = pc(y + 17 - K.y, K.h); u += 30; } j.g.setAttribute('transform', `translate(${u.toFixed(1)} ${(y + 17).toFixed(1)})`); u += j.large; if (signe) signe.setAttribute('transform', `translate(${(u + 15.5).toFixed(1)} ${(y + 17).toFixed(1)})`); };
        noms.append(svg('text', { x: x.toFixed(1), y: (y - 0.5).toFixed(1), class: 'nom', style: `font-size:${taille.toFixed(1)}px` }, z.nom), j.g, ...(signe ? [signe] : [])); if (cadre) tetes.append(cadre);
        const voir = () => { vue = i; rafraichir(); montrer(); };
        g.addEventListener('click', voir); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); voir(); const n = contenu().querySelector('.zone.vue'); if (n) n.focus({ preventScroll: true }); } });
        j.maj(Math.round(S.zones[i].f), ''); ranger();
        majs.push(() => { const S = etat(), f = Math.round(S.zones[i].f), p = S.zones[i].o !== 'moi' && S.troupes >= 1 && !Z.empeche(S, i) ? Z.chance(S, i) : ''; if (j.maj(f, p)) ranger();
          g.setAttribute('aria-label', `${z.nom}, ${occupant(S.zones[i].o)}, ${hommes(f)}${p === '' ? '' : `, ${pct(p)} de chances de la prendre`}`); });
        dessin.append(g);
      });
      dessin.prepend(...(al ? bords(al.id, 'ami') : []), ...bords('moi', 'mien'));
      if (S.attaque) dessin.append(fleche(S, K));
      dessin.append(noms);
      return el('div', { className: 'plan' + (K.debout ? ' debout' : '') }, Plan.toile(K, S.ville, I.lumiere(S.ville), decor(S)), dessin, tetes);
    }
    // D'où vient l'attaque : une flèche qui part de leur zone la plus proche.
    function fleche(S, K) {
      const but = K.zones[S.attaque.zone].centre, loin = (p) => Math.hypot(p[0] - but[0], p[1] - but[1]), d = K.zones.filter((_, i) => S.zones[i].o === S.attaque.de).map((z) => z.centre).sort((a, b) => loin(a) - loin(b))[0]; if (!d) return svg('g', {});
      const n = loin(d) || 1, u = [(but[0] - d[0]) / n, (but[1] - d[1]) / n], a = [d[0] + u[0] * n * 0.24, d[1] + u[1] * n * 0.24 - 14], b = [d[0] + u[0] * n * 0.62, d[1] + u[1] * n * 0.62 - 14], m = [(a[0] + b[0]) / 2 - u[1] * 16, (a[1] + b[1]) / 2 + u[0] * 16], v = [b[0] - m[0], b[1] - m[1]], angle = Math.atan2(v[1], v[0]) * 180 / Math.PI, d1 = `M${a}Q${m} ${b}`;
      return svg('g', { class: 'fleche ' + S.attaque.de }, svg('path', { d: d1, class: 'dessous' }), svg('path', { d: d1, class: 'trajet' }), svg('path', { d: 'M12 0-6-10-2 0-6 10Z', transform: `translate(${b}) rotate(${angle.toFixed(1)})`, class: 'pointe' }));
    }
    // Au téléphone, la fiche se glisse sous la carte : on la remonte juste assez pour lire la suite, sans perdre la zone des yeux.
    function montrer() { const f = contenu().querySelector('.fiche'); if (!f || !etroit.matches) return; const h = f.getBoundingClientRect().top - innerHeight * 0.6; if (h > 0) scrollBy({ top: h, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }

    // ---- La zone choisie ---------------------------------------------------
    const effetLieu = (f) => ({ 1.25: 'Il blanchit 25 % de plus, car la zone est à toi.', 0.6: 'Il blanchit 40 % de moins : le clan qui tient la zone se sert.', 1: 'Prends la zone et il blanchira 25 % de plus.' })[E.lieu(etat(), f)];
    function gerer(fiche, i, majs) {
      const S = etat(), x = S.amenages[i], h = E.titulaire(S, i), valeur = (id, n) => { const v = E.effetZone(etat(), i, id, n) * 100; return E.a(id).dit(Math.round(v)); };
      const chantier = () => L.trouver(etat(), 'zone', i), travaux = el('p', { className: 'doux' });
      const parti = h && E.absent(S, h) && S.coups.find((c) => c.qui === h), retour = el('p', { className: 'doux' });
      fiche.append(el('h3', { className: 'sous' }, 'Aménagement'), el('p', {}, x ? `${E.a(x.t).nom}, niveau ${x.n} sur ${M.E.NIVEAU_MAX} : ${valeur(x.t, x.n)}. En choisir un autre fait perdre celui-ci.` : 'Rien encore. Choisis ce que cette zone t\'apporte, un seul aménagement à la fois.'), travaux);
      majs.push(() => { const c = chantier(), w = L.attente(etat()); mettre(travaux, c ? `En travaux : ${E.a(c.t).nom.toLowerCase()}, ${fini(c.fin - etat().t)}.` : w ? `Tes équipes sont prises. La prochaine se libère dans ${duree(w)}.` : ''); });
      const act = el('div', { className: 'actions larges' });
      M.E.AMENAGEMENTS.forEach((m) => {
        const n = x && x.t === m.id ? x.n : 0, b = bouton(n ? 'Améliorer' : m.nom, agir(() => { E.amenager(etat(), i, m.id); sauver(); }), !!x && !n);
        if (n >= M.E.NIVEAU_MAX) return;
        b.motif = () => chantier() ? 'cette zone est déjà en travaux' : L.attente(etat()) ? `équipe libre dans ${duree(L.attente(etat()))}` : manque(E.coutAmenager(etat(), n), 'propre');
        majs.push(() => { const c = E.coutAmenager(etat(), n); b.maj(`${valeur(m.id, n + 1)}. ${arg(c)} propres, ${duree(M.E.MINUTES[n] * 60)} de travaux`, !chantier() && !L.attente(etat()) && etat().propre >= c); }); b.b.prepend(I.icone(m.id)); b.b.classList.add('image'); act.append(b.b);
      });
      fiche.append(act, el('h3', { className: 'sous' }, 'Responsable'), h ? visage(h, 52) : '', el('p', {}, parti ? `${M.H[h].nom} est sur un coup. D'ici son retour, la zone n'a ni défense ni aménagement renforcés.` : h ? `${M.H[h].nom} tient la zone : défense +40 %, aménagement +50 %.` : Object.keys(S.hommes).length ? 'Personne. Un lieutenant en poste : défense +40 %, aménagement +50 %. En échange, plus d\'aide aux attaques, et 15 de loyauté en moins si la zone tombe.' : 'Recrute un lieutenant dans Équipe pour lui confier une zone.'));
      if (parti) { fiche.append(retour); majs.push(() => { const c = etat().coups.find((k) => k.qui === h); mettre(retour, c ? `De retour dans ${duree(c.fin - etat().t)}.` : ''); }); }
      const gens = el('div', { className: 'actions gauche' });
      if (h) { const b = bouton('Rappeler ' + M.H[h].nom, agir(() => { E.rappeler(etat(), h); sauver(); }), true); b.maj('attaques +8 %', true); gens.append(b.b); }
      else Object.keys(S.hommes).forEach((id) => { const p = E.poste(S, id), b = bouton('Nommer ' + M.H[id].nom, agir(() => { E.nommer(etat(), id, i); sauver(); }), true); b.maj(p < 0 ? 'libre' : 'quittera ' + E.nomZone(S, p), true); gens.append(b.b); });
      fiche.append(gens);
    }
    function ficheZone(majs) {
      const S = etat(), i = vue, z = G.carte(S.ville)[i], ici = S.zones[i], q = M.Q[z.type], qui = ici.o === 'moi' ? E.chef(S, i) || A.heros(S) : ici.o, image = Plan.vignette(S.ville, i, I.lumiere(S.ville), ici.o);
      const f = el('section', { className: 'bloc fiche', 'data-aide': 'zone' }, face(qui ? el('div', { className: 'duo' }, image, visage(qui, 46)) : image, el('h2', {}, z.nom), el('p', { className: 'doux' }, `${occupant(ici.o)}. Clientèle : ${q.texte.charAt(0).toLowerCase() + q.texte.slice(1)}`))), info = el('p'), actions = el('div', { className: 'actions' });
      const boutiques = E.commerces(i).filter((x) => M.F[x].rang <= S.rang).map((x) => M.nomFacade(S, M.F[x]).toLowerCase());
      if (boutiques.length) f.append(el('p', { className: 'doux' }, `Commerce ici : ${boutiques.join(', ')}. ${effetLieu(E.commerces(i)[0])}`));
      f.append(info, actions);
      if (ici.o === 'moi' && M.ouvert(S, 'zones')) gerer(f, i, majs);
      const action = (nom, faire, motif, creux) => { const b = bouton(nom, agir(() => { faire(); sauver(); }), creux); b.motif = motif; actions.append(b.b); return b; };
      if (ici.o === 'moi') {
        const plus = action('Envoyer 5 hommes', () => Z.deplacer(etat(), i, 5), () => 'personne en réserve'), moins = action('En rappeler 5', () => Z.deplacer(etat(), i, -5), () => 'il en faut au moins un', true);
        majs.push(() => { const S = etat(), n = Math.round(S.zones[i].f); mettre(info, `${n > 1 ? n + ' hommes la défendent' : 'Un seul homme la défend'}. ${S.attaque && S.attaque.zone === i ? '' : 'Elle ajoute 6 % à tous tes revenus.'}`); plus.maj('', S.troupes >= 1); moins.maj('', S.zones[i].f > 1); });
      } else {
        const att = action('Attaquer', () => annoncer(Z.attaquer(etat(), i, rng)), () => Z.empeche(etat(), i) ? '' : etat().troupes < 1 ? 'personne en réserve' : `tes hommes soufflent encore ${duree(etat().pretAttaque - etat().t)}`);
        majs.push(() => { const S = etat(), n = Math.round(S.zones[i].f), r = Z.empeche(S, i), a = Z.renfortAllie(S, i), x = Z.risque(S, i); mettre(info, r || `${n > 1 ? n + ' hommes la tiennent' : 'Un seul homme la tient'}. Avec ${S.troupes > 1 ? `tes ${S.troupes} hommes` : S.troupes ? 'ton seul homme' : 'personne'} en réserve${a ? ` et ${Math.round(a)} de ton allié` : ''}, tu as ${pct(Z.chance(S, i))} de chances de la prendre. Si ça rate : ${x.perdus} homme${x.perdus > 1 ? 's' : ''} perdu${x.perdus > 1 ? 's' : ''}. Dans tous les cas : chaleur +${x.chaleur}${x.relations ? `, relations −${x.relations} avec ce clan` : ''}.`); att.maj(r ? '' : pct(Z.chance(S, i)) + ' de chances', !r && S.troupes >= 1 && S.pretAttaque <= S.t); });
        if (!ici.o) { const ra = action('Acheter la zone', () => annoncer(Z.racheter(etat(), i)), () => Z.aPortee(etat(), i) ? manque(Z.coutZone(etat()), 'sale') : 'trop loin de tes zones', true); majs.push(() => { const S = etat(); ra.maj(arg(Z.coutZone(S)) + ', sans combat', Z.aPortee(S, i) && S.sale >= Z.coutZone(S)); }); }
      }
      return f;
    }

    // ---- Tes hommes, et les autres clans -----------------------------------
    function armee(majs) {
      const p = el('p', { className: 'intro doux' }), recrue = el('div', { className: 'actions gauche' });
      [1, 5, 20].forEach((n) => { const b = bouton(`Engager ${n}`, agir(() => { Z.engager(etat(), n); sauver(); }), n > 1), c = () => Z.coutHommes(etat(), n); b.motif = () => manque(c(), 'sale'); recrue.append(b.b); majs.push(() => b.maj(arg(c()), etat().sale >= c())); });
      majs.push(() => { const S = etat(); mettre(p, `${S.troupes} en réserve, ${Math.round(Z.effectif(S) - S.troupes)} en défense. Leur solde te coûte ${parJour(M.revenuBase(S) * Z.solde(S) / (1 - Z.solde(S)))} : au-delà de dix hommes, chacun prend 0,2 % de tes revenus.`); });
      return el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'Tes hommes de main'), p, recrue);
    }
    function clans(majs) {
      const S = etat(), dip = el('section', { className: 'bloc', 'data-aide': 'clans' }, el('h2', { className: 'titre' }, 'Les autres clans'));
      G.CLANS.forEach((c) => {
        const p = el('p'), i = el('i'), act = el('div', { className: 'actions larges' });
        if (!Z.zonesDe(S, c.id)) { dip.append(el('div', { className: 'nego' }, el('h3', {}, c.nom), el('p', { className: 'doux' }, 'Ils ne tiennent plus rien en ville.'))); return; }
        const lie = S.clans[c.id].allie;
        [['cadeau', 'Faire un cadeau', `relations +${c.id === 'anciens' ? 18 : 12}`], ['treve', 'Signer une trêve', `${Z.TREVE} minutes sans attaque`],
          lie ? ['absorber', 'Absorber le clan', 'toutes leurs zones sont à toi'] : ['alliance', 'S\'allier', 'revenus +10 %, leurs zones comptent avec les tiennes'],
          ['rompre', lie ? 'Rompre l\'alliance' : 'Rompre la trêve', `relations −${lie ? 70 : 35}${lie ? ', et −10 avec les autres' : ''}`]].forEach(([g, nom, effet]) => {
          const b = bouton(nom, agir(() => { annoncer(Z.negocierClan(etat(), c.id, g)); sauver(); }), g !== 'cadeau'); act.append(b.b);
          b.motif = () => Z.refusDiplo(etat(), c.id, g) || manque(Z.coutDiplo(etat(), g), 'sale');
          majs.push(() => { const S = etat(), r = Z.refusDiplo(S, c.id, g), k = Z.coutDiplo(S, g); if (g === 'rompre') b.b.hidden = !!r; b.maj(g === 'rompre' ? effet : `${arg(k)}, ${effet}`, !r && S.sale >= k); });
        });
        majs.push(() => { const S = etat(), x = S.clans[c.id], n = Z.zonesDe(S, c.id); i.style.width = (x.rel + 100) / 2 + '%';
          mettre(p, `${n} zone${n > 1 ? 's' : ''}. Relations ${String(Math.round(x.rel)).replace('-', '−')} (de −100 à 100), ${x.allie ? 'alliés' : Z.enTreve(S, c.id) ? 'trêve encore ' + duree(x.treve - S.t) : x.rel >= 30 ? 'en paix' : x.rel >= 0 ? 'méfiants' : 'hostiles'}.`); });
        dip.append(el('div', { className: 'nego' }, face(visage(c.id, 72), el('h3', {}, el('i', { className: 'pastille ' + c.id }), c.nom), el('p', { className: 'doux' }, c.texte), p, el('div', { className: 'barre' }, i)), act));
      });
      return dip;
    }

    function faire() {
      const S = etat(), majs = [], but = el('p', { className: 'intro' }), e = el('div', { 'data-aide': 'carte' }, el('h2', { className: 'titre' }, 'Toute la ville, ou rien'), but);
      majs.push(() => { const S = etat(), n = Z.controlees(S), a = Z.allie(S), b = M.zonesRequises(S);
        mettre(but, `Tu contrôles ${n} zone${n > 1 ? 's' : ''} sur 12${a ? `, dont ${Z.zonesDe(S, a.id)} par ton allié` : ''}. ${S.rang >= 8 ? (n < 12 ? 'Tu es parrain, mais des zones t\'échappent.' : 'La ville est à toi. Encore faut-il la garder.') : b === 12 ? 'Il te les faut toutes pour devenir parrain.' : `Il en faut ${b} pour devenir ${D.RANGS[S.rang + 1].nom.toLowerCase()}, et les 12 pour être parrain.`}`); });
      if (S.attaque) { const al = el('p', { className: 'alerte' }), nom = G.carte(S.ville)[S.attaque.zone].nom; e.append(al); majs.push(() => { const S = etat(); if (S.attaque) mettre(al, `${Z.clan(S.attaque.de).nom} attaquent ${nom} dans ${duree(S.attaque.fin - S.t)} avec ${S.attaque.force} hommes. Chances de tenir : ${pct(Z.chanceTenir(S))}. Envoie des renforts, ou signe une trêve.`); }); }
      e.append(el('ul', { className: 'legende' }, ...[['moi', 'Toi'], ...G.CLANS.filter((c) => Z.zonesDe(S, c.id)).map((c) => [c.id, c.nom]), ...(S.zones.some((z) => !z.o) ? [['libre', 'À personne']] : [])].map(([c, t]) => el('li', {}, el('i', { className: c }), t))), plan(majs));
      const aide = el('p', { className: 'doux dessous-plan' }); e.append(aide); majs.push(() => { const S = etat(), n = S.zones.filter((_, i) => !Z.empeche(S, i)).length; mettre(aide, !n ? 'Aucune zone à ta portée.' : S.troupes < 1 ? `${n} zone${n > 1 ? 's' : ''} à ta portée, mais personne en réserve pour y aller.` : 'En %, tes chances de prendre une zone à ta portée avec toute ta réserve.'); aide.hidden = !n && Z.controlees(S) === 12; });
      e.append(ficheZone(majs), armee(majs)); if (M.ouvert(S, 'clans')) e.append(clans(majs));
      return { e, maj: () => majs.forEach((f) => f()) };
    }
    const cle = () => { const S = etat(); return JSON.stringify([vue, etroit.matches, S.ville, S.rang, S.attaque && [S.attaque.zone, S.attaque.de], S.amenages, S.chefs, S.coups.map((c) => c.qui), Object.keys(S.hommes), G.CLANS.map((c) => S.clans[c.id].allie), S.chantiers.filter((c) => c.quoi === 'zone').map((c) => [c.id, c.t]), decor(S)]); };
    return { nom: 'Carte', plein: true, badge: () => etat().attaque ? 1 : 0, cle, faire, effetLieu };
  }
  racine.Carte = { creer };
})(window);
