/* Toucher la rue : ton personnage, ceux qu'il croise, son chien, ses hommes, ses boutiques.
   Rien ne s'ouvre tout seul. Une bulle n'arrive que si l'on touche quelqu'un, et chaque geste dit d'avance ce qu'il change. */
(function (racine) {
  'use strict';
  const M = racine.Moteur, V = M.vie, G = racine.Guide, Sc = racine.Scene, rng = Math.random, $ = (id) => document.getElementById(id);
  const TIENT = { tend: 'billet', compte: 'billets' };

  function creer({ etat, el, mettre, pouvoir, arg, duree, manque, flotter, dealer, aller, viser, sauver, rafraichir }) {
    const bulle = $('parole'), scene = $('scene'), cv = $('ville'), B = { heros: $('b-heros'), chien: $('b-chien'), rencontre: $('b-rencontre') };
    let ouvert = null, ouvreur = null, fin = 0, tenu = null, dernierDeal = 0;
    const maj1 = (t) => t[0].toUpperCase() + t.slice(1);

    // Ce que change un geste ou une réponse, en quelques mots : [texte, bon pour toi].
    function effets(e) {
      const l = [], signe = (x) => (x > 0 ? '+' : '−') + Math.max(1, Math.abs(Math.round(x)));
      if (e.argent) l.push([(e.argent > 0 ? '+' : '−') + arg(Math.abs(e.argent)), e.argent > 0]);
      if (e.chaleur) l.push(['chaleur\u00a0' + signe(M.police.chauffe(etat(), e.chaleur)), e.chaleur < 0]);
      if (e.dossier) l.push(['dossier\u00a0' + signe(e.dossier * (e.dossier > 0 ? M.mods(etat()).preuve : 1)), e.dossier < 0]);
      if (e.clients) l.push([`+${e.clients} clients dans la rue`, true]);
      if (e.loyaute) l.push(['loyauté de tous ' + signe(e.loyaute), true]);
      if (e.vise) l.push(['tu sauras quel milieu est surveillé', true]);
      if (e.ruse) l.push(['tes habitudes sont oubliées', true]);
      if (e.chien) l.push([etat().chien.n + 1 < V.AMI ? 'il s\'attache à toi' : 'il reste avec toi', true]);
      return l;
    }
    const enLigne = (l, tete = '') => el('span', {}, tete, ...l.flatMap(([t, bon], i) => [i ? ', ' : null, el('em', { className: bon ? 'bon' : 'mauvais' }, i || tete ? t : maj1(t))]));
    const suites = (c) => c.ko ? [enLigne(effets(c.ok(etat())), `${Math.round(c.p * 100)} % de chances : `), enLigne(effets(c.ko(etat())), 'Si ça rate : ')] : [enLigne(effets(c.ok(etat())))];

    // ---- La bulle ----------------------------------------------------------
    // options : { nom, suites: [éléments], refus: () => pourquoi c'est impossible, agir }
    function ouvrir(qui, { titre, texte, options, clavier }) {
      fermer(); ouvert = { qui, S: etat(), majs: [], cle: etat().rencontre && etat().rencontre.cle }; ouvreur = clavier ? document.activeElement : null;
      const boutons = options.map((o) => {
        const s = o.suites || [], motif = el('span', { hidden: true }), b = el('button', { type: 'button', clic: () => { fermer(true); o.agir(); } }, el('b', {}, o.nom), ...s, motif);
        ouvert.majs.push(() => { const r = o.refus ? o.refus() : ''; pouvoir(b, !r); motif.hidden = !r; mettre(motif, r ? maj1(r) : ''); s.forEach((x) => { x.hidden = !!r; }); }); return b;
      });
      bulle.className = 'menu'; bulle.setAttribute('role', 'dialog'); bulle.setAttribute('aria-label', titre);
      bulle.replaceChildren(el('button', { type: 'button', className: 'fermer', 'aria-label': 'Fermer', clic: () => fermer(true) }, '×'), el('h2', {}, titre), texte ? el('p', {}, texte) : '', el('div', { className: 'choix' }, ...boutons));
      ouvert.majs.forEach((f) => f()); bulle.hidden = false; Sc.menu(true); poser(); if (clavier) boutons[0].focus();
    }
    // Quelques mots au-dessus d'une tête, qui s'effacent d'eux-mêmes.
    function dire(qui, texte, liste = []) {
      fermer(); const ms = Math.min(6500, 1900 + 48 * texte.length); ouvert = { qui, S: etat(), majs: [], mot: true }; fin = performance.now() + ms;
      bulle.className = 'mot'; bulle.setAttribute('role', 'status'); bulle.removeAttribute('aria-label'); bulle.replaceChildren(el('p', {}, texte), liste.length ? el('p', { className: 'suite' }, enLigne(liste)) : '');
      bulle.hidden = false; if (qui === 'heros') Sc.parler(Math.min(ms, 1500)); poser();
    }
    function fermer(rendre) {
      if (!ouvert) return; ouvert = null; bulle.hidden = true; bulle.style.transform = ''; Sc.menu(false);
      const o = ouvreur; ouvreur = null; if (rendre && o) (o.isConnected && !o.hidden ? o : B.heros).focus();
    }
    const menu = () => ouvert && !ouvert.mot;
    // À côté de la tête s'il y a la place, sinon au-dessus. Sur téléphone, un menu s'ouvre en bas de l'écran (voir style.css).
    function poser() {
      if (!ouvert) return; if (ouvert.mot && performance.now() > fin) { fermer(); return; }
      const p = Sc.tete(ouvert.qui); if (!p) { fermer(); return; }
      if (getComputedStyle(bulle).position === 'fixed') { bulle.style.transform = ''; bulle.style.maxWidth = ''; return; }
      const W = scene.clientWidth, H = scene.clientHeight - $('pied').offsetHeight, lieu = ouvert.qui.startsWith('f:') || ouvert.qui === 'garage', r = lieu ? 0 : 15 * Sc.unite(), haut = $('affiche').offsetHeight;
      const droite = W - 12 - (p[0] + r + 14), gauche = p[0] - r - 26, mini = ouvert.mot ? 140 : 250; bulle.style.maxWidth = '';
      let x, y, bec; const large = bulle.offsetWidth;
      if (!lieu && droite >= Math.min(large, mini) && droite >= gauche) { bulle.style.maxWidth = Math.min(large, droite) + 'px'; x = p[0] + r + 14; bec = 'g'; }
      else if (!lieu && gauche >= Math.min(large, mini)) { bulle.style.maxWidth = Math.min(large, gauche) + 'px'; x = p[0] - r - 14 - Math.min(large, gauche); bec = 'd'; }
      else { x = Math.max(12, Math.min(W - large - 12, p[0] - 64)); bec = 'b'; }
      const l = bulle.offsetWidth, h = bulle.offsetHeight, sommet = x < 250 && l + x > 30 ? haut : 12;
      if (bec === 'd') x = p[0] - r - 14 - l;
      y = bec === 'b' ? p[1] - h - 12 : p[1] + r * 1.1 - Math.min(h * 0.4, 70); y = Math.max(bec === 'b' ? 12 : Math.min(sommet, H - h - 12), Math.min(H - h - 12, y)); if (y < 12) y = 12;
      bulle.dataset.bec = bec; bulle.style.setProperty('--bec', Math.round(bec === 'b' ? Math.max(18, Math.min(l - 18, p[0] - x)) : Math.max(16, Math.min(h - 16, p[1] + r * 1.1 - y))) + 'px');
      bulle.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }

    // ---- Ton personnage ----------------------------------------------------
    function heros(clavier) {
      const S = etat(); B.heros.classList.remove('vise'); if (menu() && ouvert.qui === 'heros') { fermer(true); return; }
      const p = V.pensee(S, rng); Sc.humeur(p.humeur, 3500); if (S.justice) { dire('heros', p.texte); return; }
      Sc.parler(1500);
      ouvrir('heros', { titre: S.look.nom || 'Toi', texte: p.texte, clavier, options: [
        ...V.gestes(S).map((g) => ({ nom: g.nom, suites: [g.mise ? el('span', {}, 'Une chance sur deux : ', el('em', { className: 'bon' }, '+' + arg(g.mise(S))), ' ou ', el('em', { className: 'mauvais' }, '−' + arg(g.mise(S)))) : enLigne(effets(g.effet(S)))],
          refus: () => V.attente(etat(), g.id) > 0 ? `encore ${duree(V.attente(etat(), g.id))}` : V.refus(etat(), g.id), agir: () => jouer(g) })),
        { nom: 'Se changer', suites: [el('span', {}, 'Ton nom, ton visage, tes vêtements')], agir: () => { S.look.vu = 1; aller('toi'); sauver(); } }] });
    }
    function jouer(g) {
      const r = V.faire(etat(), g.id, rng); if (!r) return;
      Sc.geste(g.pose, 2600, { tient: TIENT[g.pose], humeur: r.reussi ? 'content' : 'triste' }); if (r.argent) flotter((r.argent > 0 ? '+' : '−') + arg(Math.abs(r.argent)), Sc.tete('heros'));
      dire('heros', r.texte, effets(r.effet)); sauver(); rafraichir();
    }

    // ---- Ceux qu'il croise -------------------------------------------------
    function rencontre(clavier) {
      const S = etat(), r = S.rencontre; if (!r || S.justice) return; const d = V.def(r.id);
      if (d.objet) { repondre(0); return; } // un billet se ramasse, un chien se caresse
      if (menu() && ouvert.qui === 'rencontre') { fermer(true); return; }
      V.retenir(S); Sc.repond('rencontre', 2400);
      ouvrir('rencontre', { titre: V.titre(S, d), texte: V.dire(S, d), clavier, options: [...d.choix.map((c, i) => ({ nom: c.nom, suites: suites(c), agir: () => repondre(i) })), { nom: 'Passer ton chemin', suites: [el('span', {}, 'Rien ne change')], agir() {} }] });
    }
    function repondre(i) {
      const S = etat(), d = V.def(S.rencontre.id), c = d.choix[i], r = V.repondre(S, i, rng); if (!r) return;
      if (B.rencontre.matches(':focus-visible')) B.heros.focus(); // il s'en va : au clavier, on revient sur ton personnage
      if (d.objet === 'chien') Sc.caresse(); else Sc.geste(c.pose, 1700, { tient: TIENT[c.pose], humeur: r.reussi ? 'content' : 'surpris' });
      if (d.objet === 'billet') Sc.ramasser(); if (r.adopte) Sc.adopter();
      if (r.argent) flotter((r.argent > 0 ? '+' : '−') + arg(Math.abs(r.argent)), Sc.tete('heros')); dire('heros', r.texte, effets(r.effet).filter(() => !r.adopte)); sauver(); rafraichir();
    }
    function chien() {
      const S = etat(), r = V.caresser(S, rng); if (!r) return; Sc.caresse(); if (!r.texte) return;
      if (r.argent) flotter('+' + arg(r.argent), Sc.tete('chien')); dire('heros', `${S.chien.nom || 'Le chien'} ${r.texte}`, effets(r)); sauver(); rafraichir();
    }
    function homme(id) {
      const S = etat(), h = M.H[id]; Sc.repond(id, 2400);
      ouvrir(id, { titre: h.nom, texte: V.parole(S, id, rng), options: [
        { nom: 'Verser une prime', suites: [enLigne([['loyauté +10', true], [`−${arg(M.coutPrime(S))} propres`, false]])], refus: () => etat().hommes[id].loyaute >= 100 ? 'sa loyauté est déjà au maximum' : manque(M.coutPrime(etat()), 'propre'), agir: () => { if (M.prime(etat(), id)) { Sc.geste('tend', 1400, { tient: 'billets' }); dire(id, 'Je n\'ai rien demandé. Mais merci.', [['loyauté +10', true]]); sauver(); rafraichir(); } } },
        { nom: 'Voir l\'équipe', suites: [el('span', {}, `Loyauté ${Math.round(S.hommes[id].loyaute)} sur 100`)], agir: () => viser('equipe', 'hommes') }] });
    }

    // ---- Les murs ----------------------------------------------------------
    function boutique(id) {
      const S = etat(), f = M.F[id], n = S.facades[id] || 0, nom = M.nomFacade(S, f), pres = G.ongletVisible(S, 'facades');
      const voir = (t, s) => ({ nom: t, suites: [el('span', {}, s)], agir: () => viser('facades', id) });
      if (n) ouvrir('f:' + id, { titre: nom, texte: f.texte, options: [voir('Voir les comptes', `Niveau ${n}. Blanchit jusqu'à ${arg(-M.gainFacade(S, id, -n) * M.ECO.JOUR)} par jour`)] });
      else if (M.patronAttend(S, id) && pres) ouvrir('f:' + id, { titre: nom, texte: `${M.patron(S, id).nom} tient la caisse. Pour l'instant.`, options: [voir('Aller négocier', `Réticence ${Math.round(M.patron(S, id).r)} sur 100`)] });
      else dire('f:' + id, f.rang > S.rang ? `Rideau baissé. Le patron te parlera quand tu seras ${M.D.RANGS[f.rang].nom.toLowerCase()}.` : 'Rideau baissé. Fais-toi d\'abord un nom dans la rue.');
    }
    function garage() {
      const S = etat(); if (!M.ouvert(S, 'arsenal')) { dire('garage', 'Un garage vide, à louer. Il servira quand tu auras de quoi le remplir.'); return; }
      const l = M.R.VEHICULES.filter((v) => S.arsenal[v.id]).map((v) => `${M.arsenal.nom(S, v).toLowerCase()} : ${S.arsenal[v.id]}`);
      ouvrir('garage', { titre: 'Ton garage', texte: l.length ? maj1(l.join(', ')) + '.' : 'Quatre murs, une tache d\'huile, pas encore de voiture.', options: [{ nom: 'Voir l\'arsenal', suites: [el('span', {}, 'Armes et véhicules')], agir: () => viser('arsenal', 'garage') }] });
    }

    // ---- Doigt, souris, clavier --------------------------------------------
    const place = (ev) => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const sous = (ev) => Sc.sous(...place(ev), etat());
    B.heros.addEventListener('click', (ev) => heros(!ev.detail)); B.chien.addEventListener('click', chien); B.rencontre.addEventListener('click', (ev) => rencontre(!ev.detail));
    Object.entries(B).forEach(([id, b]) => { b.addEventListener('pointerenter', () => Sc.viser(id)); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) Sc.viser(id); }); ['pointerleave', 'blur'].forEach((x) => b.addEventListener(x, () => Sc.viser(''))); });
    B.heros.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k && !etat().justice) { e.preventDefault(); fermer(); Sc.pas(k); } });
    // Appuyer sur le trottoir : on y va, et on continue tant qu'on garde le doigt posé.
    cv.addEventListener('pointerdown', (ev) => { if (ev.button) return; const q = sous(ev); if (q.quoi === 'sol') tenu = place(ev)[0]; });
    cv.addEventListener('pointermove', (ev) => { if (tenu !== null) tenu = place(ev)[0]; else if (ev.pointerType === 'mouse') { const q = sous(ev); Sc.viser(q.quoi === 'homme' ? q.id : ''); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((x) => cv.addEventListener(x, () => { tenu = null; if (x === 'pointerleave') Sc.viser(''); }));
    cv.addEventListener('click', (ev) => {
      if (etat().justice) return; const q = sous(ev), presse = Date.now() - dernierDeal < 1500; // en pleine série de deals, on n'ouvre rien par accident
      if (q.quoi === 'sol') { Sc.marcher(q.x); return; }
      if (q.quoi === 'homme' && !presse) { homme(q.id); return; } if (q.quoi === 'boutique' && !presse) { boutique(q.id); return; } if (q.quoi === 'garage' && !presse) { garage(); return; }
      dernierDeal = Date.now(); dealer(ev);
    });
    document.addEventListener('pointerdown', (ev) => { if (menu() && !bulle.contains(ev.target) && !ev.target.closest('.touche')) fermer(); });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && menu()) { ev.preventDefault(); fermer(true); } });

    return { fermer,
      // à chaque image : la bulle suit, et le personnage marche tant qu'on appuie
      image() { if (tenu !== null && !etat().justice) Sc.marcher(Sc.ici(tenu)); poser(); },
      // cinq fois par seconde : textes, et ce qui n'a plus lieu d'être se referme
      maj() {
        const S = etat(), nom = (b, t) => { if (b.getAttribute('aria-label') !== t) b.setAttribute('aria-label', t); };
        nom(B.heros, `${S.look.nom || 'Ton personnage'} : que faire ?`); nom(B.chien, `Caresser ${S.chien.nom || 'ton chien'}`); if (S.rencontre) nom(B.rencontre, V.titre(S, V.def(S.rencontre.id)));
        if (!ouvert) return; if (ouvert.S !== S || S.justice && !ouvert.mot || menu() && (S.evenement || S.descente) || ouvert.qui === 'rencontre' && (!S.rencontre || S.rencontre.cle !== ouvert.cle) || M.H[ouvert.qui] && !S.hommes[ouvert.qui]) { fermer(); return; }
        ouvert.majs.forEach((f) => f());
      } };
  }
  racine.Rue = { creer };
})(window);
