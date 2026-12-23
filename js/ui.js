/* Affichage et saisie. Chaque onglet construit son DOM une fois (cle = ce qui oblige à reconstruire)
   puis ne met à jour que ses textes, pour ne jamais voler un clic ou le focus. */
(function () {
  'use strict';
  const M = window.Moteur, G = window.Guide, D = M.D, Z = M.Z, X = M.X, I = window.Images, A = window.Allures, Scene = window.Scene, CLE = 'empire-du-crime', rng = Math.random;
  const $ = (id) => document.getElementById(id);
  let S, qte = 1, mise = 0.25, onglet = 'affaires', vue = null, cleVue = '', partieVue = null, rapport = null, dernier = Date.now(), effacer = false;

  // ---- Outils ------------------------------------------------------------
  function el(tag, props, ...enfants) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'clic') e.addEventListener('click', () => { if (e.getAttribute('aria-disabled') !== 'true') v(); else if (e.refus) e.refus(); });
      else if (k in e) e[k] = v; else e.setAttribute(k, v);
    }
    e.append(...enfants.filter((x) => x !== null && x !== undefined).map(lier)); return e;
  }
  // Un signe ou une unité ne part jamais seul à la ligne suivante.
  const lier = (t) => typeof t === 'string' ? t.replace(/ (?=[%:;!?»])/g, '\u00a0').replace(/« /g, '«\u00a0') : t;
  const mettre = (e, t) => { t = lier(t); if (e.textContent !== t) e.textContent = t; };
  const pouvoir = (b, ok) => { const v = String(!ok); if (b.getAttribute('aria-disabled') !== v) b.setAttribute('aria-disabled', v); };
  const SUF = ['', ' k', ' M', ' Md', ' Bn', ' Bd', ' Tn', ' Td', ' Qa', ' Qd'];
  const NF = [0, 1, 2].map((d) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d })); // en fabriquer un par montant coûtait les trois quarts d'un tour d'écran
  function nb(x) {
    if (x < 1000) return NF[x < 100 && x % 1 ? 1 : 0].format(x);
    const e = Math.floor(Math.log10(x) / 3 + 1e-9);
    if (e >= SUF.length) return x.toExponential(2).replace('.', ',').replace('e+', 'e');
    const y = x / 1000 ** e;
    return NF[y < 10 ? 2 : y < 100 ? 1 : 0].format(y) + SUF[e];
  }
  // Montants en toutes lettres jusqu'au million, dans la monnaie de la ville.
  function arg(x) {
    const v = x * M.ECO.TAUX[S.ville], f = (y, d) => NF[d].format(y);
    return (Math.abs(v) < 999999.5 ? f(v, Math.abs(v) < 10 ? 2 : 0) : Math.abs(v) < 999.5e6 ? f(v / 1e6, v < 1e7 ? 2 : 1) + '\u00a0M' : f(v / 1e9, 2) + '\u00a0Md') + '\u00a0' + M.V[S.ville].devise;
  }
  const parJour = (x) => arg(x * M.ECO.JOUR) + ' par jour';
  function duree(s) {
    s = Math.max(0, Math.ceil(s));
    if (s < 60) return s + '\u00a0s';
    if (s < 3600) return Math.floor(s / 60) + '\u00a0min' + (s % 60 ? ' ' + (s % 60) + '\u00a0s' : '');
    return Math.floor(s / 3600) + '\u00a0h' + (s % 3600 >= 60 ? ' ' + Math.floor(s % 3600 / 60) + '\u00a0min' : '');
  }
  // La fin d'un chantier : une durée si c'est pour bientôt, sinon l'heure à ta montre, puisqu'il avance même sans toi.
  function fini(s) {
    if (s < 3600) return 'encore ' + duree(s);
    const a = new Date(), d = new Date(Math.round((Date.now() + s * 1000) / 3e5) * 3e5), n = Math.round((new Date(d).setHours(0, 0, 0, 0) - a.setHours(0, 0, 0, 0)) / 864e5), m = d.getMinutes();
    return `fini ${n ? (n === 1 ? 'demain' : new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(d)) + ' ' : ''}vers ${d.getHours()}\u00a0h${m ? '\u00a0' + String(m).padStart(2, '0') : ''}`;
  }
  const maj1 = (t) => t[0].toUpperCase() + t.slice(1);
  const pct = (x) => Math.round(x * 100) + '\u00a0%';
  const chances = (p) => Math.round(p * 100) + ' % de chances';
  const JOUR_MOIS = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }), jourMois = (j) => JOUR_MOIS.format(M.temps.date({ ville: S.ville, jours: j })).replace(/^1 /, '1er ');
  // Des nouvelles : quand, de qui, quoi, et combien de fois.
  const journal = (notes, compte) => el('ul', { className: 'journal' }, ...notes.map((x) => el('li', { className: ['bon', 'mauvais'].includes(x.ton) ? x.ton : '' }, x.j >= 0 ? el('small', {}, jourMois(x.j)) : null,
    el('span', {}, x.qui ? el('b', {}, x.qui + '. ') : null, x.texte, compte && x.n > 1 ? el('small', {}, ` ${x.n} fois.`) : null))));
  // Un clic sur un bouton grisé y affiche ce qui manque (motif), puis il reprend son prix.
  function bouton(titre, clic, creux) {
    const s = el('small'), t = el('span', {}, titre), b = el('button', { type: 'button', className: 'b' + (creux ? ' creux' : ''), clic }, t, s); let dit = 0;
    const x = { b, motif: null, maj: (prix, ok, titre2) => { if (ok || Date.now() > dit) { mettre(s, prix); s.hidden = !prix; } if (titre2) mettre(t, titre2); pouvoir(b, ok); } };
    b.refus = () => { const m = x.motif && x.motif(); if (m) { dit = Date.now() + 3000; mettre(s, m); s.hidden = false; } };
    return x;
  }
  // Bouton à confirmer d'un second clic
  function sur(titre, confirme, action) {
    let arme = 0; const x = bouton(titre, () => { if (Date.now() - arme < 5000) action(); else { arme = Date.now(); x.maj('', true, confirme); setTimeout(() => x.maj('', true, titre), 5000); } }, true);
    x.maj('', true); return x.b;
  }
  function ligne(n, titre, ...reste) {
    const num = el('span', { className: 'n' }, n), p = el('p'), act = el('div', { className: 'actions' }, ...reste);
    const e = el('div', { className: n === '' ? 'ligne sans' : 'ligne' }, num, el('div', { className: 'texte' }, el('h3', {}, titre), p), act);
    return { e, num, p };
  }
  // Une image devant la ligne ; un visage devant une fiche.
  const illustrer = (l, image) => { l.e.classList.add('avec'); l.e.prepend(image); return l; };
  const visage = (qui, taille = 60, humeur) => I.portrait(typeof qui === 'string' ? A.qui(qui, S.ville) : qui, taille, humeur, { cadre: 44, bas: 3 });
  const face = (image, ...enfants) => el('div', { className: 'face' }, image, el('div', {}, ...enfants));
  // Une phrase suivie d'effets [texte, bon pour toi], refaite seulement quand elle change.
  function vivant(tag, props) {
    const e = el(tag, props); let vu;
    return { e, maj(tete, effets = [], fin = '') { const cle = tete + effets.join('|') + fin; if (cle === vu) return; vu = cle;
      e.replaceChildren(lier(tete), ...effets.flatMap(([t, bon], i) => [i ? ', ' : '', el('em', { className: bon ? 'bon' : 'mauvais' }, tete || i ? t : maj1(t))]), lier(fin)); } };
  }
  // Le chiffre saute quand il monte : on voit ce qu'on vient d'acheter.
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  function compter(e, n) { const t = nb(n); if (e.textContent === t) return; const avant = e.dataset.n; e.textContent = t; e.dataset.n = n; if (avant !== undefined && n > +avant && !calme.matches) e.animate([{ transform: 'scale(1.45)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); }
  // Ce qui manque pour payer ; vide si c'est payable.
  function manque(cout, bourse) {
    if (S[bourse] >= cout) return '';
    const t = M.attentePour(S, bourse, cout);
    return `il manque ${arg(cout - S[bourse])}${bourse === 'propre' ? ' propres' : ''}${t < 360000 ? `, prêt dans ${duree(t)}` : ''}`;
  }
  const agir = (f) => () => { f(); rafraichir(); };
  function segment(options, lire, ecrire, nom) {
    const bs = options.map(([v, t]) => el('button', { type: 'button', clic: agir(() => ecrire(v)) }, t));
    return { e: el('div', { className: 'seg', role: 'group', 'aria-label': nom }, ...bs), maj: () => bs.forEach((b, i) => b.setAttribute('aria-pressed', options[i][0] === lire())) };
  }

  // ---- Conséquences d'un choix --------------------------------------------
  // Chaque effet en quelques mots, et s'il arrange le joueur : [texte, bon].
  function effets(e, seul) {
    const l = [], f = (x) => '×' + x.toLocaleString('fr-FR', { maximumFractionDigits: 2 }), signe = (x) => (x > 0 ? '+' : '−') + Math.max(1, Math.abs(Math.round(x))), plus = (x) => signe((x - 1) * 100) + ' %', v = M.bilan(S, e);
    for (const m of Object.keys(e.m || {})) l.push([`${M.M[m].nom.toLowerCase()} rapporte${m === 'cols' ? 'nt' : ''} ${plus(e.m[m])}`, e.m[m] >= 1]);
    if (e.tout) l.push(['tous les revenus ' + plus(e.tout), e.tout >= 1]);
    if (e.deal) l.push(['deal à la main ' + plus(e.deal), e.deal >= 1]);
    if (e.coup) l.push(['butin des coups ' + plus(e.coup), e.coup >= 1]);
    if (e.cap) l.push(['blanchiment ' + plus(e.cap), e.cap >= 1]);
    if (e.com) l.push([`commission ${signe(e.com)} points`, e.com < 0]);
    if (e.sale) l.push([(e.sale > 0 ? '+' : '−') + arg(Math.abs(v.sale)), e.sale > 0]);
    if (e.propre) l.push([(e.propre > 0 ? '+' : '−') + arg(Math.abs(v.propre)) + ' propres', e.propre > 0]);
    if (e.mult) l.push([`tous les revenus ${f(e.mult[0])} pendant ${duree(e.mult[1])}`, e.mult[0] >= 1]);
    if (e.expo) l.push([`chaleur ${plus(e.expo)} en permanence`, e.expo < 1]);
    if (e.chaleur) l.push(['chaleur\u00a0' + signe(e.chaleur), e.chaleur < 0]);
    if (e.preuve) l.push([`le dossier se remplit ${Math.round(Math.abs(e.preuve - 1) * 100)} % ${e.preuve < 1 ? 'moins' : 'plus'} vite`, e.preuve < 1]);
    if (e.dossier) l.push(['dossier\u00a0' + signe(v.dossier), e.dossier < 0]);
    if (e.loyaute) l.push([(seul ? 'sa loyauté ' : 'loyauté de tous ') + signe(e.loyaute), e.loyaute > 0]);
    if (e.clan) { const [id, r, reste] = e.clan, nom = M.Z.clan(id).nom.replace(/^L/, 'l'); l.push([`relations avec ${nom} ${signe(r)}`, r > 0]); if (reste) l.push([`${Math.round(100 - 100 * reste)} % de leurs hommes en moins`, true]); }
    if (e.depart) l.push(['quitte ton équipe', false]);
    return l;
  }
  const decrire = (e) => { const t = effets(e).map(([x]) => x).join(', '); return t ? maj1(t) + '.' : ''; };
  // Les lignes à montrer sous un choix : ce qui arrive à coup sûr, ou si ça passe et si ça rate. Les montants suivent la partie.
  function issues(c, seul) {
    const es = [], majs = [];
    (c.ko ? [[`${Math.round(c.p * 100)} % de chances : `, c.ok], ['Si ça rate : ', seul ? M.echec(c) : c.ko]] : [['', c.ok]]).forEach(([tete, e]) => {
      const dits = () => effets(e, seul).map(([t, bon], i) => [i || tete ? t : maj1(t), bon]), ems = dits().map(([t, bon]) => el('em', { className: bon ? 'bon' : 'mauvais' }, t));
      es.push(el('span', {}, tete, ...(ems.length ? ems.flatMap((x, i) => i ? [', ', x] : [x]) : [tete ? 'aucune conséquence' : 'Aucune conséquence'])));
      majs.push(() => dits().forEach(([t], i) => mettre(ems[i], t)));
    });
    return { es, maj: () => majs.forEach((f) => f()) };
  }
  // Une réponse à un appel ou à une décision : son nom, ce qu'elle change, et ce qui manque pour la payer.
  function reponse(c, seul, manquant, faire, majs) {
    const x = issues(c, seul), note = el('span', { className: 'motif' }), b = el('button', { type: 'button', clic: agir(() => { annoncer(faire()); sauver(); }) }, el('b', {}, c.nom), ...x.es, note);
    const maj = () => { x.maj(); const m = manquant(); note.hidden = !m; mettre(note, !m ? '' : m.ouverte ? 'Tu n\'as pas la somme : tu donnes tout ce que tu as.' : maj1(manque(m.cout, m.bourse)) + '.'); pouvoir(b, !m || m.ouverte); };
    b.refus = () => nouvelle(note.textContent, 'mauvais'); maj(); majs.push(maj); return b;
  }
  function annoncer(r) { if (r) nouvelle(r.texte, r.reussi ? 'bon' : 'mauvais'); }
  // Une ligne à la fois. Un succès attend que la nouvelle précédente ait eu le temps d'être lue.
  let dite = 0, succes = null; const SUCCES = /^Succès/;
  function nouvelle(t, ton) { const n = $('nouvelle'); n.textContent = lier(t); n.className = ton || ''; dite = Date.now(); }

  // Au tout début, une affaire à la fois : la suivante se montre un peu avant de pouvoir ouvrir.
  const rueVisible = () => S.rangMax + S.peines + S.generation > 1 || M.niv(S, 'rue2') ? 3 : M.niv(S, 'rue1') >= 10 ? 3 : M.niv(S, 'rue0') >= 5 || M.niv(S, 'rue1') ? 2 : 1;

  // ---- Onglets -----------------------------------------------------------
  const VUES = {
    affaires: { nom: 'Affaires', badge: () => S.taches.liste.filter((x) => !x.pris && M.temps.avance(S, x) >= x.sur).length, cle: () => [S.rang, S.ville, Object.keys(S.facades).length, ['affaires', 'quantites', 'grade'].map((x) => +G.visible(S, x)), M.epreuves(S).length, rueVisible(), S.taches.cle, S.air && S.air.id, S.une, rapport && rapport.quand, M.AFFAIRES.filter((a) => a.rang <= S.rang && M.verrou(S, a.id)).length].join(), faire() {
      if (!G.visible(S, 'affaires')) return { e: ouverture(), maj() {} };
      const majs = [], quantites = segment([[1, '×1'], [10, '×10'], ['palier', 'Prochain palier'], ['max', 'Max']], () => qte, (v) => { qte = v; }, 'Quantité à acheter');
      majs.push(quantites.maj);
      const racine = el('div');
      if (rapport) racine.append(bureau.retour(rapport, rapport.titre, () => { rapport = null; }));
      if (S.une) racine.append(presse.page(...{ evasion: [['Filer par la boulangerie', lire]], main: [['Poser la valise', lire]] }[S.une] || [['Régner', lire], ['Passer la main', () => { lire(); aller('dynastie'); }]]));
      if (G.visible(S, 'grade')) racine.append(promotion(majs));
      const jour = bureau.jour(majs); if (jour) racine.append(jour);
      if (G.visible(S, 'quantites')) racine.append(el('div', { className: 'tete outils' }, el('div', {}, Object.keys(S.facades).length ? bureau.travaux(majs) : el('p', {}, 'Un palier (niveaux 10, 25, 50 et 100) ajoute 25 % au revenu.'), S.rang || S.peines ? el('p', {}, bureau.styles()) : null), quantites.e));
      for (let r = S.rang; r >= 0; r--) {
        const m = D.MILIEUX[r]; if (!m) continue;
        const info = el('p'), oeil = el('p', { className: 'oeil' }), modes = segment(M.MODES.map((x, i) => [i, x.nom]), () => S.modes[m.id] ?? 1, (v) => { S.modes[m.id] = v; }, 'Style : ' + m.nom);
        const bloc = el('section', { className: 'bloc' }, el('div', { className: 'tete' }, el('div', { className: 'sous-oeil' }, el('h2', { className: 'titre' }, m.nom), info, oeil), S.rang || S.peines ? modes.e : null));
        majs.push(modes.maj, () => {
          const p = M.perk(S, m.id);
          mettre(info, M.ferme(S, m.id) ? `Sous scellés encore ${duree(S.fermes[m.id] - S.t)}.` : `${m.perk} tous les 25 niveaux (${p} acquis).`);
          info.className = M.ferme(S, m.id) ? 'mauvais' : ''; oeil.hidden = M.police.surveille(S) !== m.id; if (!oeil.hidden) mettre(oeil, bureau.surveillance(m.id));
        });
        M.AFFAIRES.filter((a) => a.milieu === m.id && (r || a.x < rueVisible())).forEach((a) => {
          const verrou = M.verrou(S, a.id);
          if (verrou) { // pas encore ouverte : on dit ce qu'elle attend
            const v = M.AFFAIRES.find((x) => x.id === verrou.id), l = illustrer(ligne('0', M.nomAffaire(S, a)), I.sceau(a.id)); l.e.classList.add('zero', 'attend');
            majs.push(() => mettre(l.p, `S'ouvre quand « ${M.nomAffaire(S, v)} » atteint le niveau ${verrou.niveau}. Tu en es à ${M.niv(S, v.id)}.`)); bloc.append(l.e); return;
          }
          const am = bureau.ameliorer(a, majs), ac = bouton('Acheter', agir(() => M.acheterAffaire(S, a.id, qte)));
          const sceau = I.sceau(a.id, true), l = illustrer(ligne('0', M.nomAffaire(S, a), am, ac.b), sceau); l.e.dataset.aide = a.id;
          ac.motif = () => manque(M.lotAffaire(S, a.id, qte).cout, 'sale');
          let vu = '', gain = 0;
          majs.push(() => {
            const n = M.niv(S, a.id), lot = M.lotAffaire(S, a.id, qte), pal = M.prochainPalier(n), cle = [n, lot.k, Math.floor(S.t / 2)].join();
            if (cle !== vu) { vu = cle; gain = M.gainAffaire(S, a.id, lot.k); }
            compter(l.num, n); l.e.classList.toggle('zero', !n);
            const bas = M.EQ.paliers.filter((x) => x <= n).pop() || 0, tour = String(pal ? (n - bas) / (pal - bas) : 1); if (sceau.dataset.p !== tour) { sceau.dataset.p = tour; sceau.style.setProperty('--p', tour); }
            mettre(l.p, (n ? `${parJour(M.revenuAffaire(S, a))}${pal ? `, +25 % au niveau ${pal}` : ''}.` : 'Rien pour l\'instant.') + (n < M.EQ.niveauMax ? ` Cet achat : +${parJour(gain)}.` : ''));
            if (n >= M.EQ.niveauMax) ac.maj('au maximum', false, 'Complet'); else ac.maj(arg(lot.cout), S.sale >= lot.cout, 'Acheter ' + lot.k);
          });
          bloc.append(l.e);
        });
        racine.append(bloc);
      }
      return { e: racine, maj: () => majs.forEach((f) => f()) };
    } },

    produits: { nom: 'Marchandise', cle: () => [S.rang, S.ville, JSON.stringify(S.ventes), Object.keys(S.produits), D.PRODUITS.map((p) => M.fournisseur(S, p.id).no + '' + M.coupe(S, p.id))].join(), faire() {
      const majs = [], f = (x) => '×' + x.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
      const court = (id) => maj1(M.nomProduit(S, id).replace(/^(de la |de l'|du |des )/, ''));
      const avis = (c) => c >= 1.1 ? 'ils en raffolent' : c >= 0.8 ? 'ils en prennent volontiers' : c >= 0.4 ? 'beaucoup de clients s\'en vont' : 'presque tous les clients s\'en vont';
      const connus = D.PRODUITS.filter((p) => M.connait(S, p.id)), bilan = el('p', { className: 'intro' });
      const vq = el('section', { className: 'bloc', 'data-aide': 'quartiers' }, el('h2', { className: 'titre' }, 'Ce que tu vends, quartier par quartier'),
        el('p', { className: 'intro doux' }, 'Chaque quartier a ses clients. Une drogue dure se vend cher, mais fait fuir ceux qui n\'en veulent pas. Tu peux changer quand tu veux, gratuitement.'), bilan);
      majs.push(() => mettre(bilan, `En tout : revenus de la rue ${f(M.effetMarche(S, 'gain'))}, chaleur de la rue ${f(M.effetMarche(S, 'expo'))}${M.effetMarche(S, 'trace') >= 0.5 ? `, et dossier +${Math.round(M.effetMarche(S, 'trace'))} de plus à chaque descente à cause de la marchandise` : ''}.`));
      const suivantQ = D.QUARTIERS.find((q) => !M.quartiers(S).includes(q));
      M.quartiers(S).forEach((q) => {
        const ici = M.vendu(S, q.id);
        vq.append(el('div', { className: 'quartier' }, el('h3', {}, M.nomQuartier(S, q.id)), el('p', { className: 'doux' }, q.texte),
          el('div', { className: 'etal', role: 'group', 'aria-label': 'Produit vendu : ' + M.nomQuartier(S, q.id) }, ...connus.map((p) => {
            return el('button', { type: 'button', 'aria-pressed': String(p.id === ici), clic: agir(() => { M.vendre(S, q.id, p.id); sauver(); }) }, I.icone(p.id), el('b', {}, court(p.id)), el('small', {}, 'revenus ' + f(M.gainQuartier(q.id, p.id))), el('small', {}, 'chaleur ' + f(p.expo)));
          })), el('p', { className: M.clients(q.id, ici) < 0.4 ? 'mauvais' : 'doux' }, `${court(ici)} : ${avis(M.clients(q.id, ici))}.`)));
      });
      if (suivantQ) vq.append(el('div', { className: 'quartier doux' }, el('h3', {}, M.nomQuartier(S, suivantQ.id)), el('p', {}, `Pour y vendre, prends sur la carte : ${M.G.carte(S.ville).filter((z) => z.type === suivantQ.id).map((z) => z.nom).join(', ')}.`)));
      const e = el('section', { className: 'bloc', 'data-aide': 'produits' }, el('h2', { className: 'titre' }, 'Tes fournisseurs'), el('p', { className: 'intro doux' }, 'Un fournisseur content livre mieux. Sa confiance s\'use avec le temps : entretiens ceux dont tu vends la marchandise. Sous 15, il ne livre plus.'));
      const suite = D.PRODUITS.find((p) => p.rang > S.rang);
      D.PRODUITS.filter((p) => p.rang <= S.rang || p === suite).forEach((p) => {
        if (M.connait(S, p.id)) { if (M.ouvert(S, 'fournisseurs')) e.append(ficheFournisseur(p, majs)); return; }
        const b = bouton('Trouver un fournisseur', agir(() => { if (M.debloquerProduit(S, p.id)) { const ou = M.quartiers(S).filter((q) => M.vendu(S, q.id) === p.id).map((q) => M.nomQuartier(S, q.id)); nouvelle(`Tu peux vendre ${M.nomProduit(S, p.id)}.${ou.length ? ' En vente ici : ' + ou.join(', ') + '.' : ''}`, 'bon'); sauver(); } }));
        const l = illustrer(ligne('', court(p.id) + (p.dure ? ' (drogue dure)' : ''), b.b), I.sceau(p.id));
        l.p.textContent = `${p.texte} Prix ${f(p.gain)}, chaleur ${f(p.expo)}${p.trace ? `, jusqu'à +${p.trace} au dossier par descente` : ''}.`;
        b.motif = () => p.rang > S.rang ? '' : manque(M.coutProduit(S, p.id), 'propre');
        majs.push(() => b.maj(p.rang > S.rang ? M.auGrade(p.rang) : arg(M.coutProduit(S, p.id)) + ' propres', p.rang <= S.rang && S.propre >= M.coutProduit(S, p.id)));
        e.append(l.e);
      });
      return { e: el('div', {}, vq, e), maj: () => majs.forEach((x) => x()) };
    } },

    carte: null, // posé par js/carte.js, plus bas

    decisions: { nom: 'Décisions', badge: () => M.decisionsEnAttente(S).length, cle: () => [S.rang, Object.keys(S.choix), M.decisionsEnAttente(S).length].join(), faire() {
      const majs = [], att = M.decisionsEnAttente(S), e = el('div', { 'data-aide': 'decisions' }), venir = M.decisionsRestantes(S).filter((d) => d.dans > 0);
      const tant = 'tant que tu évites la prison' + (M.ouvert(S, 'dynastie') ? ', et que tu ne passes pas la main' : '');
      const suite = venir.length ? el('p', { className: 'intro doux' }) : null; // celles que l'on ne connaît pas encore
      if (suite) majs.push(() => { const l = M.decisionsRestantes(S).filter((d) => d.dans > 0), n = l.length; if (!n) return; const j = Math.ceil(l[0].dans); mettre(suite, `${n > 1 ? `${n} autres décisions arriveront` : 'Une autre décision arrivera'} à ce grade, ${n > 1 ? 'la première ' : ''}dans ${j} jour${j > 1 ? 's' : ''}.`); });
      if (!att.length) e.append(el('h2', { className: 'titre' }, 'Rien à trancher'), suite || '', el('p', { className: 'intro doux' }, `À chaque nouveau grade, tes hommes attendent plusieurs décisions. Elles valent ${tant}.`));
      else e.append(el('h2', { className: 'titre' }, D.RANGS[att[0].rang].nom), el('p', { className: 'intro' }, D.RANGS[att[0].rang].texte + ` Pas de retour en arrière, et pas de promotion tant que tout n'est pas tranché. Les effets durent ${tant}.`));
      att.forEach((d) => e.append(el('section', { className: 'decision' }, el('h2', {}, d.q), el('div', { className: 'choix' }, ...d.choix.map((c, i) => reponse(c, false, () => M.decouvert(S, c), () => M.decider(S, d.cle, i, rng), majs))))));
      if (att.length && suite) e.append(suite);
      const prises = Object.entries(S.choix);
      if (prises.length) {
        const cols = ['Grade', 'La question', 'Ton choix', 'Ce qui s\'est passé', 'Effet sur ta partie'];
        e.append(el('h2', { className: 'titre' }, 'Ce que tu as décidé'), el('p', { className: 'intro doux' }, `Ces effets durent ${tant}.`),
          el('table', { className: 'historique' }, el('thead', {}, el('tr', {}, ...cols.map((c) => el('th', { scope: 'col' }, c)))),
            el('tbody', {}, ...prises.sort(([a], [b]) => b.localeCompare(a)).map(([k, c]) => {
              const [r, i] = k.split('-'), q = X.PALIERS[r][i], o = q.choix[c.i], x = c.ok ? o.ok : o.ko;
              const issue = o.p ? (c.ok ? 'Pari réussi. ' : 'Pari raté. ') : '';
              const cases = [D.RANGS[r].nom, q.q, el('b', {}, o.nom), el('span', {}, issue ? el('b', { className: c.ok ? 'bon' : 'mauvais' }, issue) : null, x.r), effetHistorique(x)];
              return el('tr', {}, ...cases.map((v, n) => el('td', { 'data-col': cols[n] }, v)));
            }))));
      }
      return { e, maj: () => majs.forEach((f) => f()) };
    } },

    facades: { nom: 'Blanchiment', cle: () => S.rang + S.ville + S.placements.map((p) => p.id) + JSON.stringify(S.locaux) + M.FACADES.map((f) => +M.patronAttend(S, f.id)).join(''), faire() {
      const majs = [], etat = el('p', { className: 'intro' }), lab = el('label', { htmlFor: 'part' });
      const range = el('input', { type: 'range', id: 'part', min: 0, max: 100, step: 5, value: Math.round(S.part * 100) });
      range.addEventListener('input', () => { S.part = range.value / 100; rafraichir(); });
      const e = el('div', {}, el('h2', { className: 'titre' }, 'L\'argent sale ne paie pas tout'), etat, el('p', {}, lab), range);
      majs.push(() => {
        const cap = M.capacite(S), rev = M.revenu(S), d = M.debitBlanchi(S, rev), aucun = !Object.keys(S.facades).length;
        mettre(etat, 'Promotions, améliorations, lieutenants et pots-de-vin se paient en argent propre. ' + (aucun ? 'Tu n\'as encore aucun commerce pour en faire : commence par la laverie. Rien n\'est perdu d\'ici là.'
          : `Tes commerces avalent ${arg(cap * M.ECO.JOUR)} par jour au plus et gardent ${pct(M.commission(S))} de commission.${M.police.atteint(S, 1) ? ' La justice épluche leurs comptes : 30 % de capacité en moins.' : ''} Plus tu blanchis, moins il te reste d'argent sale pour acheter des affaires.`));
        mettre(lab, `Part des revenus envoyée au blanchiment : ${pct(S.part)}.` + (aucun ? '' : ` Sortie : ${arg(d * (1 - M.commission(S)) * M.ECO.JOUR)} propres par jour.${rev * S.part > cap ? ' Tes commerces sont pleins.' : ''}`));
      });
      const bloc = el('section', { className: 'bloc', 'data-aide': 'commerces' }, el('h2', { className: 'titre' }, 'Les commerces'), el('p', { className: 'intro doux' }, 'Ils blanchissent en continu, même en ton absence. Pour grandir au-delà de 10, 25, 50 puis 100 niveaux, il faut reprendre un local de plus. Aucun patron ne vend de bon cœur : un cadeau touche les sentimentaux, une offre ceux qui comptent leurs sous, la mairie use les têtus, une menace fait céder les peureux.'));
      const liste = M.FACADES.filter((f) => f.rang <= S.rang); if (Object.keys(S.facades).length) liste.reverse(); // le plus récent d'abord, sauf pour choisir le tout premier
      liste.forEach((f) => {
        if (M.patronAttend(S, f.id)) { bloc.append(negociation(f, majs)); return; }
        const paliers = () => M.EQ.paliers.filter((x) => (S.facades[f.id] || 0) >= x).length, dessin = () => I.boutique(S.ville, f.id, 'ouvert', M.nomFacade(S, f), paliers()); let etoiles = paliers();
        const ac = bouton('Agrandir', agir(() => { if (M.acheterFacade(S, f.id, qte)) Scene.briller(f.id); })), l = illustrer(ligne('0', M.nomFacade(S, f), ac.b), dessin()); ac.motif = () => manque(M.lotFacade(S, f.id, qte).cout, 'sale'); l.e.dataset.aide = f.id;
        majs.push(() => { const n = S.facades[f.id] || 0, lot = M.lotFacade(S, f.id, qte), lim = M.limiteFacade(S, f.id);
          compter(l.num, n); if (etoiles !== paliers()) { etoiles = paliers(); l.e.firstChild.replaceWith(dessin()); } mettre(l.p, f.texte + ` Cet achat : ${arg(M.gainFacade(S, f.id, lot.k) * M.ECO.JOUR)} de plus à blanchir par jour.` + (lim < Infinity ? ` Peut grandir jusqu'au niveau ${lim}, où sa capacité gagne 25 %.` : '') + (M.ouvert(S, 'carte') ? ` ${maj1(M.gestion.auLieu(S, f.id))}. ${VUES.carte.effetLieu(f.id)}` : ''));
          ac.maj(arg(lot.cout), S.sale >= lot.cout, 'Agrandir de ' + lot.k); });
        bloc.append(l.e);
      });
      const mises = segment([[0.1, '10 %'], [0.25, '25 %'], [0.5, '50 %'], [1, 'Tout']], () => mise, (v) => { mise = v; }, 'Part de l\'argent sale à miser');
      const pl = el('section', { className: 'bloc', 'data-aide': 'placements', style: 'margin-top:2rem' }, el('h2', { className: 'titre' }, 'Les placements'), el('p', { className: 'intro doux' }, 'Mise ton argent sale sur une activité : il ressort propre. Un carton le multiplie, un bide l\'avale et laisse une trace dans ton dossier.'),
        el('div', { className: 'tete' }, el('p', {}, 'Part de ta caisse à miser'), mises.e));
      majs.push(mises.maj);
      D.PLACEMENTS.filter((x) => x.rang <= S.rang).reverse().forEach((x) => {
        const b = bouton('Investir', agir(() => { M.placer(S, x.id, mise); sauver(); })), l = illustrer(ligne('', M.nomPlacement(S, x.id), b.b), I.sceau(x.id)), f = (v) => '×' + v.toLocaleString('fr-FR');
        b.motif = () => S.placements.some((p) => p.id === x.id) ? 'l\'argent revient tout seul' : 'ta caisse est vide';
        majs.push(() => { const en = S.placements.find((p) => p.id === x.id), m = M.mise(S, x.id, mise);
          mettre(l.p, `Carton ${pct(x.carton[0])} (${f(x.carton[1])}), correct ${pct(x.correct[0])} (${f(x.correct[1])}), bide ${pct(1 - x.carton[0] - x.correct[0])} (${f(x.bide)} et dossier +${Math.round(x.trace * M.mods(S).preuve)}). Mise maximale : ${arg(M.plafondMise(S, x.id))}.`);
          b.maj(en ? `${arg(en.mise)}, encore ${duree(en.fin - S.t)}` : `${arg(m)}, ${duree(x.duree)}`, !en && m >= 1, en ? 'En cours' : 'Investir'); });
        pl.append(l.e);
      });
      if (M.ouvert(S, 'placements') || S.placements.length) e.append(pl); e.append(bloc); return { e, maj: () => majs.forEach((f) => f()) };
    } },

    equipe: null, // posé par js/equipe.js, plus bas

    arsenal: { nom: 'Arsenal', cle: () => S.rang + S.ville, faire() {
      const majs = [], R = M.arsenal, etat = el('p', { className: 'intro' }), e = el('div', { 'data-aide': 'arsenal' }, el('h2', { className: 'titre' }, 'Les armes'), etat);
      majs.push(() => { const h = Math.round(Z.effectif(S)), n = R.armes(S);
        mettre(etat, `${Math.min(n, h)} de tes ${h} hommes sont armés. Chacun se bat comme ${R.puissance(S).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} homme à mains nues, en attaque et en défense.${n > h ? ` ${n - h} armes attendent des bras.` : ''} Une descente de police en saisit une sur cinq, et les plus lourdes chargent ton dossier.`); });
      const montre = (l) => l.filter((x) => x.rang <= S.rang + 1);
      const armes = el('section', { className: 'bloc' });
      montre(M.R.ARMES).reverse().forEach((x) => {
        const bs = [1, 10].map((q) => { const b = bouton('Acheter ' + q, agir(() => { R.acheter(S, x.id, q); sauver(); }), q === 1);
          b.motif = () => x.rang > S.rang ? '' : manque(R.cout(S, x.id, q), 'sale');
          majs.push(() => b.maj(x.rang > S.rang ? M.auGrade(x.rang) : arg(R.cout(S, x.id, q)), x.rang <= S.rang && S.sale >= R.cout(S, x.id, q))); return b; });
        const l = illustrer(ligne('0', x.nom, ...(x.rang > S.rang ? [bs[1].b] : bs.map((b) => b.b))), I.sceau(x.id)); l.p.textContent = `${x.texte} Force +${pct(x.force)} par homme.${x.trace ? ` Trouvées pendant une descente : dossier +${x.trace}.` : ''}`;
        majs.push(() => { compter(l.num, R.n(S, x.id)); l.e.classList.toggle('zero', !R.n(S, x.id)); }); armes.append(l.e);
      });
      const garage = el('section', { className: 'bloc', 'data-aide': 'garage' }, el('h2', { className: 'titre' }, 'Le garage'), el('p', { className: 'intro doux' }, 'Immatriculés, assurés, payés en argent propre. La police n\'a rien à saisir.'));
      montre(M.R.VEHICULES).forEach((x) => {
        const b = bouton('Acheter', agir(() => { R.acheter(S, x.id, 1); sauver(); })), l = illustrer(ligne('0', R.nom(S, x), b.b), I.vehicule(S.ville, x.id));
        l.p.textContent = x.texte + (x.max > 1 ? ` Jusqu'à ${x.max}, les effets s'ajoutent.` : '');
        b.motif = () => x.rang > S.rang || R.n(S, x.id) >= x.max ? '' : manque(R.cout(S, x.id, 1), 'propre');
        majs.push(() => { const n = R.n(S, x.id), c = R.cout(S, x.id, 1); compter(l.num, n); l.e.classList.toggle('zero', !n); b.maj(x.rang > S.rang ? M.auGrade(x.rang) : n >= x.max ? 'Au maximum' : arg(c) + ' propres', x.rang <= S.rang && n < x.max && S.propre >= c); });
        garage.append(l.e);
      });
      e.append(armes, garage); return { e, maj: () => majs.forEach((f) => f()) };
    } },

    projets: null, police: null, // posés par js/bureau.js, plus bas

    dynastie: { nom: 'Dynastie', cle: () => [S.generation, S.rang >= M.EQ.rangHeritage, S.conquises.length].join(), faire() {
      const majs = [], etat = el('p', { className: 'intro', 'data-aide': 'dynastie' }), e = el('div', {}, el('h2', { className: 'titre' }, 'Passer la main'), etat);
      majs.push(() => { const p = M.pointsHeritage(S);
        mettre(etat, `Génération ${S.generation}. ${S.heritageTotal} point${S.heritageTotal > 1 ? 's d\'héritage gagnés' : ' d\'héritage gagné'} : revenus +${Math.round(S.heritageTotal * M.EQ.heritageBonus * 100)} %. ` + (p ? `Si tu passes la main maintenant, quelqu'un de la famille reçoit ${p} points et recommence dans la ville de ton choix. Affaires, argent, grade, contacts et lieutenants, tout le reste est perdu.` : 'Deviens baron pour pouvoir transmettre ton nom.')); });
      const v = el('section', { className: 'bloc' });
      D.VILLES.forEach((x) => {
        const ouverte = x.gen <= S.generation + 1, b = M.pointsHeritage(S) && ouverte ? sur('S\'y installer', 'Confirmer le départ', () => { const N = M.passerLaMain(S, x.id); if (N) { S = N; onglet = 'affaires'; nouvelle('Tout est à refaire, sauf le nom.', 'bon'); sauver(); rafraichir(); } }) : null;
        const l = illustrer(ligne('', `${S.conquises.includes(x.id) ? '★ ' : ''}${x.nom}, ${x.annee}`, b), I.vue(x.id)); l.e.classList.toggle('inconnu', !ouverte);
        l.p.textContent = ouverte ? x.regle + (S.conquises.includes(x.id) ? ' Ville conquise.' : ' La conquérir : revenus +15 % pour toujours.') : `S'ouvre à la génération ${x.gen}.`;
        if (ouverte) l.p.before(el('p', { className: 'doux' }, x.famille));
        v.append(l.e);
      });
      const a = el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'Ce qui se transmet')), reste = el('p', { className: 'intro' });
      a.append(reste); majs.push(() => mettre(reste, `${S.heritage} point${S.heritage > 1 ? 's' : ''} à dépenser. Les dépenser ne réduit pas ton bonus de revenus.`));
      D.ATOUTS.forEach((t) => { const b = bouton('Transmettre', agir(() => M.acheterAtout(S, t.id))), l = ligne('0', t.nom, b.b); b.motif = () => (S.atouts[t.id] || 0) >= t.max ? '' : `il manque ${M.coutAtout(S, t.id) - S.heritage} points`;
        l.p.textContent = t.texte;
        majs.push(() => { const n = S.atouts[t.id] || 0, c = M.coutAtout(S, t.id); mettre(l.num, String(n)); l.e.classList.toggle('zero', !n); b.maj(n >= t.max ? 'Au maximum' : `${c} point${c > 1 ? 's' : ''}`, n < t.max && S.heritage >= c); });
        a.append(l.e); });
      e.append(v, a, presse.album() || ''); return { e, maj: () => majs.forEach((f) => f()) };
    } },

    toi: null, // posé par js/toi.js, plus bas

    // Une pastille par semaine sans fichier, à partir du grade 2 ; ouvrir le Carnet suffit à l'effacer.
    carnet: { nom: 'Carnet', badge: () => S.rangMax >= 2 && joursDepuis(Math.max(S.fichier, S.rappel)) >= 7 ? 1 : 0, cle: () => S.aideCoupee + '|' + Object.keys(S.succes).length + '|' + S.fichier + '|' + (S.journal[0] ? S.journal[0].t + S.journal[0].texte : ''), faire() {
      const zone = el('textarea', { id: 'zone', spellcheck: false, 'aria-label': 'Code de sauvegarde' }), n = joursDepuis(S.fichier); S.rappel = Date.now();
      const e = el('div', {}, el('h2', { className: 'titre' }, 'Dernières nouvelles'),
        S.journal.length ? journal(S.journal.slice(0, 12), true) : el('p', { className: 'intro doux' }, 'Rien à signaler. Commence par dealer.'),
        S.seances.length > 1 ? el('p', { className: 'doux intro' }, `Tu as joué ${S.seances.length} jours, ${duree(Math.floor(S.seances.reduce((s, x) => s + x.s, 0) / 60) * 60)} en tout.`) : null,
        el('section', { 'data-aide': 'sauvegarde' }, el('h2', { className: 'titre', style: 'margin-top:2rem' }, 'Sauvegarde'), el('p', { className: 'intro doux' }, 'La partie s\'enregistre seule dans ce navigateur, et nulle part ailleurs. Si tu effaces ses données, elle disparaît ; un iPhone le fait tout seul après une semaine sans visite. Une partie dure longtemps : garde un fichier. Il sert aussi à changer d\'appareil, et le temps passé entre les deux compte.'),
          el('p', { className: 'intro' }, !S.fichier ? 'Aucun fichier pour l\'instant.' : n < 1 ? 'Dernier fichier : aujourd\'hui.' : `Dernier fichier : il y a ${n} jour${n > 1 ? 's' : ''}.`),
          el('div', { className: 'actions gauche' }, simple('Télécharger ma partie', telecharger), simple('Ouvrir un fichier', choisirFichier), avantDernier() ? simple('Reprendre la partie d\'avant', () => ouvrir(avantDernier())) : null)),
        el('h2', { className: 'titre', style: 'margin-top:2rem' }, 'Comment ça marche'), el('ul', { className: 'grille' }, ...G.RESUME.filter((r) => r.length < 3 || M.ouvert(S, r[1])).map((r) => [r[0], r[r.length - 1]]).map(([t, x]) => el('li', {}, el('b', {}, t), el('br'), x))),
        el('div', { className: 'actions', style: 'justify-content:start;margin-top:.8rem' }, S.aideCoupee ? simple('Réactiver les conseils', () => { S.aideCoupee = 0; sauver(); rafraichir(); }) : simple('Revoir les conseils depuis le début', () => { S.aides = {}; sauver(); rafraichir(); })),
        el('h2', { className: 'titre', style: 'margin-top:2rem' }, `Succès, ${Object.keys(S.succes).length} sur ${D.SUCCES.length}`), el('p', { className: 'doux intro' }, 'Chacun augmente tes revenus de 1 %.'),
        el('ul', { className: 'grille' }, ...D.SUCCES.map((s) => el('li', { className: S.succes[s.id] ? '' : 'non' }, el('b', {}, (S.succes[s.id] ? '★ ' : '') + s.nom), el('br'), s.texte))),
        el('h2', { className: 'titre', style: 'margin-top:2rem' }, 'Changer d\'appareil sans fichier'), el('p', { className: 'intro doux' }, 'Affiche le code, copie-le, puis colle-le ici sur l\'autre appareil.'), zone,
        el('div', { className: 'actions gauche' },
          simple('Afficher mon code', () => { zone.value = btoa(unescape(encodeURIComponent(JSON.stringify({ ...S, quand: Date.now() })))); zone.select(); }), simple('Charger ce code', () => ouvrir(zone.value)),
          sur('Effacer la partie', 'Tout effacer, dynastie comprise', () => { effacer = true; localStorage.removeItem(CLE); localStorage.removeItem(HIER); location.reload(); })));
      return { e, maj() {} };
    } },
  };
  const outils = { etat: () => S, el, lier, mettre, pouvoir, arg, duree, fini, manque, agir, bouton, ligne, illustrer, visage, face, segment, compter, vivant, decrire, annoncer, nouvelle, journal, sauver: () => sauver(), rafraichir: () => rafraichir(), parJour, pct, etroit: matchMedia('(max-width: 860px)'), contenu: () => $('contenu') };
  VUES.toi = window.Toi.creer(outils); const bureau = window.Bureau.creer(outils); VUES.police = bureau.police; VUES.projets = bureau.projets; VUES.carte = window.Carte.creer(outils); VUES.equipe = window.Equipe.creer(outils);
  const presse = window.Une.creer(outils), lire = () => { S.une = ''; sauver(); rafraichir(); };
  const simple = (t, f) => { const b = bouton(t, f, true); b.maj('', true); return b.b; };
  // Effets d'une décision passée : ce qui dure encore, puis ce qui a joué sur le moment (sans montants, ils ont changé depuis).
  function effetHistorique(e) {
    const { sale, propre, chaleur, dossier, loyaute, clan, ...dure } = e, l = [];
    if (sale || propre) l.push((sale || propre) > 0 ? 'argent gagné' : 'argent dépensé');
    if (dossier) l.push(dossier > 0 ? 'dossier alourdi' : 'dossier allégé');
    if (chaleur) l.push(chaleur > 0 ? 'chaleur en hausse' : 'chaleur en baisse');
    if (loyaute) l.push(loyaute > 0 ? 'lieutenants plus loyaux' : 'lieutenants moins loyaux');
    if (clan) l.push(`${M.Z.clan(clan[0]).nom.replace(/^L/, 'l')} ${clan[1] > 0 ? 'mieux disposés' : 'fâchés'}`);
    return [decrire(dure), l.length ? `Sur le moment : ${l.join(', ')}.` : ''].filter(Boolean).join(' ');
  }

  // Le tout premier écran : ce que le jeu raconte, en une image.
  function ouverture() {
    const look = (rang, justice = null) => A.heros({ ...S, justice, rang, rangMax: rang }), b = bouton('J\'ai déjà une partie', choisirFichier, true); b.maj('ouvrir mon fichier', true);
    return el('div', { className: 'debut' }, el('h2', { className: 'titre' }, 'Empire du crime'),
      el('p', {}, 'Marseille, janvier 1993. Un sachet d\'herbe, un coin de rue, et personne ne connaît ton nom. Devant toi : douze quartiers, trois clans, et le commissaire Bonnefoi, qui vient d\'acheter un carnet.'),
      el('figure', {}, I.tapissage([[look(0), 'calme'], [look(4), 'fier'], [look(8), 'content'], [look(0, 'cellule'), 'triste', 'barreaux']], 560), el('figcaption', {}, ...['Petit dealer', 'Patron de clan', 'Parrain', 'Ou en prison'].map((t) => el('span', {}, t)))), b.b);
  }

  function promotion(majs) {
    if (S.rang >= 8) return el('div', { className: 'promo' }, el('p', {}, `${M.V[S.ville].nom} t'appartient. Continue à l'enrichir, ou passe la main dans l'onglet Dynastie.`));
    const suiv = D.RANGS[S.rang + 1], mil = D.MILIEUX[S.rang + 1], neuf = S.rang < S.rangMax ? [] : M.OUVERTURES.filter((o) => o.rang === S.rang + 1 && !M.ouvert(S, o.id)).map((o) => o.nom), reste = () => M.resteAFaire(S);
    const b = bouton('Monter en grade', agir(() => { const r = reste(); if (r) { montrer(r); return; }
      if (M.monter(S)) { nouvelle(`Te voilà ${suiv.nom.toLowerCase()}.${neuf.length ? ` Nouveau : ${neuf.join(', ')}.` : ''}`, 'bon'); aller(S.une ? 'affaires' : 'decisions'); sauver();
        if (etroit.matches) scrollTo({ top: 0, behavior: calme.matches ? 'instant' : 'smooth' }); } })); // au téléphone, on remonte voir ton nouveau costume
    b.motif = () => manque(M.coutRang(S), 'propre');
    const p = el('p', { className: 'doux' }), i = el('i'), liste = el('ul', { className: 'epreuves' }), bas = (t) => t.charAt(0).toLowerCase() + t.slice(1); let vues = '';
    // Le meilleur moyen d'aller plus vite : agrandir si les commerces sont pleins, sinon leur envoyer davantage.
    const conseil = (rev) => { const cap = M.capacite(S), plus = Math.min(cap, rev) - rev * S.part; return !cap ? '' : rev * S.part > cap ? ' Tes commerces sont pleins : agrandis-les.' : plus > 0.05 * rev ? ` Ils peuvent blanchir ${parJour(plus)} de plus : monte la part envoyée.` : ''; };
    majs.push(() => { const c = M.coutRang(S), r = reste(), rev = M.revenu(S), d = M.debitBlanchi(S, rev) * (1 - M.commission(S)), l = M.epreuves(S), cle = l.map((x) => [x.ok, x.a]).join();
      if (cle !== vues) { vues = cle; const faits = l.filter((x) => x.ok).map((x) => bas(x.texte)); // une ligne par chose à faire, une seule pour tout ce qui est fait
        liste.replaceChildren(...l.filter((x) => !x.ok).map((x) => el('li', {}, `À faire : ${bas(x.texte)}${x.sur > 1 ? ` (${x.a} sur ${x.sur})` : ''}`)), ...(faits.length ? [el('li', { className: 'fait' }, `Fait : ${faits.join(', ')}.`)] : [])); }
      i.style.width = Math.min(100, S.propre / c * 100) + '%';
      mettre(p, S.propre >= c ? (r ? `Tu as les ${arg(c)} propres. Termine la liste.` : 'Tu peux y aller.') : `Il faut ${arg(c)} propres.` + (d > 0 ? ` Encore ${duree((c - S.propre) / d)} à ce rythme.${conseil(rev)}` : ''));
      if (r) b.maj(bas(r.texte), true, 'Voir ce qu\'il reste'); else b.maj(arg(c) + ' propres', S.propre >= c, 'Monter en grade'); });
    const habit = A.heros({ ...S, justice: null, rang: S.rang + 1, rangMax: Math.max(S.rangMax, S.rang + 1), look: { ...S.look, tenue: -1, porte: { ...S.look.porte, tenue: undefined } } });
    return el('div', { className: 'promo', 'data-aide': 'promo' }, I.enPied(habit, 118, 'fier'), el('div', {}, el('h2', {}, `Prochain grade : ${suiv.nom.toLowerCase()}`), el('p', {}, `Ouvre ${[mil ? 'le milieu « ' + mil.nom.toLowerCase() + ' »' : 'le trône de la ville', ...neuf].join(', ')}.`), liste, p), b.b, el('div', { className: 'barre' }, i));
  }

  // ---- Patrons et fournisseurs --------------------------------------------
  function negociation(f, majs) {
    const n = S.facades[f.id] || 0, i = el('i'), etat = el('p', { className: 'doux' }), p0 = M.patron(S, f.id);
    const e = el('div', { className: 'nego', 'data-aide': f.id }, face(el('div', { className: 'duo' }, I.boutique(S.ville, f.id, 'vise', M.nomFacade(S, f), 0, 92), visage(A.patron(p0.nom, p0.temper.id), 56)), el('h3', {}, `${M.nomFacade(S, f)} ${n ? 'de plus, chez' : 'de'} ${p0.nom}`), el('p', {}, p0.temper.indice + (M.ouvert(S, 'carte') ? ` La boutique est ${M.gestion.auLieu(S, f.id)}.` : '')), etat, el('div', { className: 'barre' }, i)));
    const actions = el('div', { className: 'actions larges' });
    M.N.MOYENS.forEach((m) => {
      const b = bouton(m.nom, agir(() => { const r = M.negocier(S, f.id, m.id, rng); if (r) { annoncer(r); if (r.vendu) { Scene.briller(f.id); Scene.geste('salue', 1500, { humeur: 'content' }); } sauver(); } }), m.id === 'menacer');
      b.motif = () => { const p = M.patron(S, f.id); return p.pret > S.t ? `réponse dans ${duree(p.pret - S.t)}` : manque(M.coutNego(S, f.id, m.id), m.bourse); };
      majs.push(() => { const c = M.coutNego(S, f.id, m.id), p = M.patron(S, f.id), trace = (x) => 'dossier +' + Math.round(x * M.mods(S).preuve);
        b.maj((c ? arg(c) + (m.bourse === 'propre' ? ' propres' : '') : 'Gratuit') + ({ corrompre: ', ' + trace(2), menacer: `. Si ça rate : chaleur +10, ${trace(8)}` }[m.id] || ', sans risque') + (p.dernier === m.id ? '. Deux fois de suite : moitié moins efficace' : ''), p.pret <= S.t && S[m.bourse] >= c); });
      actions.append(b.b);
    });
    majs.push(() => { const p = M.patron(S, f.id); mettre(etat, `Réticence ${Math.max(0, Math.round(p.r))} sur 100.${p.pret > S.t ? ` Réfléchit encore ${duree(p.pret - S.t)}.` : ' À 0, l\'affaire est à toi.'}${n ? ` Tu as déjà ${n} niveaux dans cette activité.` : ''}`); i.style.width = p.r + '%'; });
    e.append(actions); return e;
  }
  function ficheFournisseur(p, majs) {
    const f0 = M.fournisseur(S, p.id), etat = el('p'), i = el('i'), actions = el('div', { className: 'actions larges' });
    const e = el('div', { className: 'nego' }, face(visage(f0.nom, 72), el('h3', {}, maj1(M.nomProduit(S, p.id).replace(/^(de la |de l'|du |des )/, '')) + ' : ' + f0.nom), el('p', { className: 'doux' }, maj1(f0.type.nom) + '. ' + f0.type.texte), etat, el('div', { className: 'barre' }, i)));
    const f = () => M.fournisseur(S, p.id), attente = () => f().pret > S.t ? `attends encore ${duree(f().pret - S.t)}` : '', trace = () => 'dossier +' + Math.round(8 * M.mods(S).preuve);
    [['cadeau', 'Offrir un cadeau', (c, x) => `${arg(c)}, confiance +${Math.round(12 * x.type.cadeau)}`, (c, x) => x.rel >= 100 ? 'confiance déjà au maximum' : manque(c, 'sale')],
      ['negocier', 'Négocier le prix', (c, x) => `${Math.round(x.rel)} % de chances : revenus +10 %. Refus : confiance −15`, attente],
      ['menacer', 'Le menacer', (c, x) => `Revenus +20 %, confiance −20. ${Math.round(x.type.risque * 100)} % de risque : confiance −40, chaleur +10, ${trace()}`, attente],
      ['changer', 'En changer', (c) => `${arg(c)} propres. Confiance à 40, remises perdues`, (c) => manque(c, 'propre')]].forEach(([g, nom, dit, motif]) => {
      const b = bouton(nom, agir(() => { const r = M.gererFournisseur(S, p.id, g, rng); if (r) { annoncer(r); sauver(); } }), g !== 'cadeau'); b.motif = () => motif(M.coutFournisseur(S, p.id, g), f()); actions.append(b.b);
      majs.push(() => { const c = M.coutFournisseur(S, p.id, g), x = f(), plein = x.marge >= M.MARGE_MAX, libre = x.pret <= S.t && !plein && x.rel >= 15;
        b.maj(plein && (g === 'negocier' || g === 'menacer') ? 'remise maximale' : dit(c, x), g === 'cadeau' ? x.rel < 100 && S.sale >= c : g === 'changer' ? S.propre >= c : libre); });
    });
    majs.push(() => { const x = f(), stop = M.coupe(S, p.id); i.style.width = x.rel + '%'; etat.className = stop ? 'mauvais' : '';
      mettre(etat, stop ? 'Livraisons coupées : ce produit ne rapporte plus rien. Offre-lui un cadeau, ou changes-en.' : `Confiance ${Math.round(x.rel)} sur 100, remise ${x.marge * 10} %. Revenus de ce produit ×${M.effetFournisseur(S, p.id).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}.`); });
    e.append(actions); return e;
  }

  // ---- Procès et cellule -------------------------------------------------
  const JUSTICE = {
    proces: () => el('div', { className: 'verdict' }, el('h2', { className: 'titre' }, 'La cour, levez-vous'), el('p', { className: 'intro' }, 'Ton dossier est complet. Trois cents pages, avec ta photo sur la première. Relaxé, ton dossier retombe à 40 et tu gardes tout. Condamné, c\'est la prison : tu perds affaires, argent et grade.'), bureau.temoin(),
      el('div', { className: 'choix' }, ...X.PROCES.map((c) => { const p = M.chanceProces(S, c.id), imp = c.id === 'livrer' && !M.moinsFidele(S), h = c.id === 'livrer' && !imp ? ` Ce serait ${M.H[M.moinsFidele(S)].nom}.` : '';
        const b = el('button', { type: 'button', clic: agir(() => { const r = M.plaider(S, c.id, rng); if (r) nouvelle(r.libre ? 'Relaxé. Ton dossier retombe à 40.' : 'Condamné.', r.libre ? 'bon' : 'mauvais'); sauver(); }) }, el('b', {}, c.nom), el('span', {}, imp ? 'Tu n\'as personne à livrer.' : (p ? `${Math.round(p * 100)} % de chances d'être relaxé. ` : '') + c.texte + (c.id === 'avocat' ? ` Soit ${arg(S.propre / 2)}.` : '') + h));
        pouvoir(b, !imp); return b; }))),
    cellule() {
      const R = M.restes(S), noms = R.fideles.map((h) => M.H[h].nom), k = Object.keys(R.contacts).length;
      return el('div', { className: 'verdict' }, S.une === 'chute' ? presse.coupure() : null, el('h2', { className: 'titre' }, 'Neuf mètres carrés'), el('p', { className: 'intro' }, 'Tes affaires, tes commerces, tes zones, ton argent et ton grade sont perdus. ' +
        (noms.length ? `Dehors, ${noms.map((x) => x.replace(/^Le /, 'le ').replace(/^Madame /, 'madame ')).join(', ').replace(/, ([^,]*)$/, ' et $1')} ${noms.length > 1 ? 't\'attendent, et chacun t\'a gardé une zone' : 't\'attend, et t\'a gardé une zone'}. ` : 'Dehors, personne ne t\'attend. ') +
        (k ? `${k} de tes contacts ${k > 1 ? 'décrochent' : 'décroche'} encore. ` : '') + (R.heritage ? `Ta famille gagne ${R.heritage} points d'héritage. ` : '') + `Et la ville se souvient de toi : revenus ×${M.EQ.retour.toLocaleString('fr-FR')} jusqu'à retrouver ton ancien grade.`), R.fideles.length ? el('div', { className: 'visages' }, ...R.fideles.map((h) => visage(h, 56))) : null,
        el('h2', { style: 'margin-bottom:.7rem' }, 'Comment passes-tu ta peine ?'), el('div', { className: 'choix' }, ...X.CELLULE.map((c) => el('button', { type: 'button', clic: agir(() => { const N = M.purger(S, c.id, rng); if (N) { S = N; onglet = 'affaires'; nouvelle(S.journal[0].texte, S.journal[0].ton); sauver(); } }) }, el('b', {}, c.nom), el('span', {}, c.id === 'trafic' ? `Tu sors avec ${arg(M.EQ.pecule * M.V[S.ville].prix)}${S.rang ? ' et le grade de chef de bande' : ''}.` : (c.p ? chances(c.p) + '. ' : '') + c.texte)))));
    },
  };

  // ---- Boucle d'affichage ------------------------------------------------
  const etroit = outils.etroit;
  // Au téléphone, un onglet s'ouvre par le haut, où qu'on soit dans la page.
  function aller(id) { onglet = id; rafraichir(); $('contenu').scrollTop = 0; const h = $('panneau').getBoundingClientRect().top; if (etroit.matches && (h < 0 || VUES[id].plein)) scrollTo({ top: h + scrollY, behavior: 'instant' }); }
  const boutonsOnglets = {};
  function preparer() {
    const nav = $('onglets');
    for (const [id, v] of Object.entries(VUES)) {
      const sup = el('sup'), b = el('button', { type: 'button', role: 'tab', id: 'o-' + id, 'aria-controls': 'contenu', clic: () => aller(id) }, v.nom, sup);
      boutonsOnglets[id] = { b, sup }; nav.append(b);
    }
    nav.addEventListener('keydown', (e) => {
      const ids = Object.keys(VUES).filter((x) => G.ongletVisible(S, x)), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return; e.preventDefault(); aller(ids[(ids.indexOf(onglet) + d + ids.length) % ids.length]); boutonsOnglets[onglet].b.focus();
    });
    const dealer = (ev) => { if (S.justice) return; const g = M.dealer(S), r = $('scene').getBoundingClientRect(); if (!g) return; rue.fermer(); Scene.deal(S); // la bulle cacherait le client
      flotter('+' + arg(g), ev.clientX ? [ev.clientX - r.left, ev.clientY - r.top] : null); rafraichir(); };
    $('deal').addEventListener('click', dealer);
    rue = window.Rue.creer({ etat: () => S, el, mettre, pouvoir, arg, duree, manque, flotter, dealer, sauver, rafraichir,
      aller: (id) => { aller(id); if (etroit.matches) $('panneau').scrollIntoView({ behavior: calme.matches ? 'instant' : 'smooth' }); }, viser: (id, cible) => montrer({ onglet: id, cible }) });
    // Au téléphone, l'argent suit le joueur : dès que l'affiche sort de l'écran, il se pose sous les onglets.
    new IntersectionObserver((l) => { const haut = $('haut'), loin = etroit.matches && !l[l.length - 1].isIntersecting; if (loin && !haut.classList.contains('loin')) haut.style.setProperty('--place', $('nouvelle').offsetHeight + 'px'); haut.classList.toggle('loin', loin); }).observe($('affiche'));
    addEventListener('pointerdown', () => { if ($('appel').classList.contains('attend')) eveiller(); }, true);
  }
  let rue = null;
  // Un montant qui s'envole d'un point de la scène.
  function flotter(texte, ou) {
    const L = $('scene').clientWidth, H = $('scene').clientHeight, [x, y] = ou || [L / 2, H * 0.75], f = el('span', {}, texte);
    f.style.left = Math.min(L - 90, Math.max(8, x - 20)) + 'px'; f.style.top = y - 40 + 'px';
    if ($('flottants').childElementCount < 25) { $('flottants').append(f); setTimeout(() => f.remove(), 900); }
  }
  // ---- Conseil -----------------------------------------------------------
  let cleGuide = '';
  function montrer(c) {
    if (c.onglet && onglet !== c.onglet) aller(c.onglet);
    const e = ['deal', 'appel', 'j-chaleur', 'j-dossier', 'b-heros'].includes(c.cible) ? $(c.cible) : $('contenu').querySelector(`[data-aide=${c.cible}]`);
    if (!e) return;
    e.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    e.classList.add('vise'); setTimeout(() => e.classList.remove('vise'), 2400);
  }
  function majGuide() {
    const c = G.conseil(S), cle = c ? c.id : '';
    if (cle === cleGuide) return; cleGuide = cle;
    $('guide').hidden = !c;
    $('guide').replaceChildren(...(c ? [el('p', {}, c.texte), el('div', {},
      el('button', { type: 'button', className: 'montrer', clic: () => montrer(c) }, 'Montre-moi'),
      el('button', { type: 'button', clic: agir(() => G.passer(S, c.id)) }, c.lire ? 'Compris' : 'Passer'),
      el('button', { type: 'button', clic: agir(() => { S.aideCoupee = 1; nouvelle('Conseils coupés. Tu peux les réactiver dans le Carnet.'); sauver(); }) }, 'Couper l\'aide'))] : []));
  }
  let cleAppel = '', majIssues = [], eveil = 0;
  // Une fiche qui vient de tomber sous le doigt n'écoute qu'après sept dixièmes de seconde sans toucher l'écran.
  function eveiller() { clearTimeout(eveil); eveil = setTimeout(() => $('appel').classList.remove('attend'), 700); }
  function majAppel() {
    // Une descente passe avant tout le monde, un clan en marche avant le téléphone ; l'appel en cours attend son tour.
    const raid = bureau.cleDescente(), clan = raid ? '' : bureau.cleAttaque(), v = S.justice ? null : S.evenement, cle = raid || clan || (v ? v.id + v.homme + S.prochainEvt : '');
    if (cle === cleAppel) { majIssues.forEach((f) => f()); return; } if (cle && cleAppel !== '-') { $('appel').classList.add('attend'); eveiller(); } cleAppel = cle; majIssues = [];
    if (raid || clan) { const x = raid ? bureau.descente() : bureau.attaque(); majIssues.push(x.maj); x.maj(); $('appel').replaceChildren(x.e); return; }
    if (!v) { $('appel').replaceChildren(); return; }
    const d = M.defEvt(v.id, v.bis);
    const qui = v.id === 'fournisseur' ? M.fournisseur(S, M.vendu(S, M.quartiers(S)[0].id)).nom : v.id === 'sosie' ? A.heros(S) : A.APPELS[v.id] || v.homme;
    $('appel').replaceChildren(el('div', { className: 'appel' }, face(typeof qui === 'object' || A.qui(qui) ? visage(qui, 64) : '', el('h2', {}, M.texteEvt(S, d.qui)), el('p', {}, M.texteEvt(S, d.texte))),
      el('div', { className: 'choix' }, ...d.choix.map((c, i) => reponse({ ...c, nom: M.texteEvt(S, c.nom) }, true, () => S.evenement && M.manqueAppel(S, i), () => M.choisir(S, i, rng), majIssues)))));
  }
  function jauge(id, v, seuil) { const j = $(id); mettre(j.querySelector('b'), Math.round(v) + ' / 100'); j.querySelector('u').style.width = v + '%'; j.classList.toggle('danger', v >= seuil); }
  // Le bouton « Dealer » : ceux qui attendent, ou le temps avant le prochain. Plus tu montes, moins tu touches la marchandise ; la recette, elle, ne change pas.
  const GESTES = [[8, 'Accorder une faveur'], [6, 'Recevoir quelqu\'un'], [4, 'Faire livrer'], [0, 'Dealer']];
  function majDeal() {
    const [t, bas] = $('deal').children, [file, n] = bas.children, k = Math.floor(S.clients), vide = !S.justice && k < 1; $('deal').disabled = !!S.justice; $('deal').classList.toggle('vide', vide); bas.hidden = !!S.justice;
    const visite = S.rang >= 6, quoi = GESTES.find(([r]) => S.rang >= r)[1] + (visite ? '' : ' ' + M.nomProduit(S, M.vendu(S, M.quartiers(S)[0].id)));
    mettre(t, S.justice ? 'Tu ne deales plus rien ici' : `${quoi}, +${arg(M.gainDeal(S))}`);
    const q = String(Math.min(16, k)); if (file.dataset.n !== q) { file.dataset.n = q; file.style.setProperty('--n', q); }
    mettre(n, vide ? `${visite ? 'Prochaine visite' : 'Prochain client'} dans ${duree(M.attenteClient(S))}` : `${k} ${visite ? 'personne' : 'client'}${k > 1 ? 's' : ''} attend${k > 1 ? 'ent' : ''}`);
  }
  const DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), dateDuJour = () => DATE.format(M.temps.date(S)).replace(/^1 /, '1er ');
  function rafraichir() {
    if (partieVue !== S) { if (partieVue) rapport = succes = null; partieVue = S; cleVue = cleAppel = '-'; } // autre partie : rien de l'ancienne ne doit rester à l'écran
    if (document.documentElement.dataset.ville !== S.ville) eclairer();
    const rev = M.revenu(S), lav = M.debitBlanchi(S, rev), v = M.V[S.ville], mult = M.multEffets(S);
    mettre($('rang'), S.justice === 'cellule' ? 'Détenu' : S.justice ? 'Accusé' : D.RANGS[S.rang].nom);
    mettre($('lieu'), `${S.look.nom ? S.look.nom.trim() + ', ' : ''}${v.nom}, ${dateDuJour()}` + (S.generation > 1 ? `, génération ${S.generation}` : ''));
    mettre($('air'), S.air && !S.justice ? `${M.temps.air(S).nom} : ${bureau.effetsAir(M.temps.air(S)).map(([t]) => t).join(', ')}` : ''); $('air').hidden = !S.air || !!S.justice;
    // Une seule sorte d'argent au début : on ne précise « sales » qu'une fois l'autre connue. En cellule, il n'y a plus rien à compter ; au procès, sur un téléphone, les montants couvriraient le juge.
    const deux = G.visible(S, 'propre'), devant = S.justice === 'proces' && etroit.matches, dedans = S.justice === 'cellule' || devant, sale = arg(S.sale) + (deux ? ' sales' : ''), propre = `${arg(S.propre)} propres`;
    mettre($('sale'), sale); $('sale').hidden = dedans; $('sale').style.display = dedans ? 'none' : ''; mettre($('bourse'), deux ? `${sale}, ${propre}` : sale); $('bourse').hidden = !!S.justice; $('nouvelle').classList.toggle('passee', Date.now() - dite > 8000);
    mettre($('debit'), S.justice ? 'Tout est à l\'arrêt' : `+${parJour(rev - lav)}` + (mult !== 1 ? ` (×${mult.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} encore ${Math.ceil((Math.min(...S.effets.filter((e) => e.fin > S.t).map((e) => e.fin)) - S.t) / 60)}\u00a0min)` : '') + (M.retour(S) > 1 ? `, retour en ville ×${M.retour(S).toLocaleString('fr-FR')}` : ''));
    mettre($('propre'), propre + (S.justice || !lav ? '' : `, +${parJour(lav * (1 - M.commission(S)))}`));
    majDeal();
    for (const [id, quoi] of [['j-chaleur', 'chaleur'], ['j-dossier', 'dossier'], ['propre', 'propre'], ['debit', 'debit']]) $(id).style.display = G.visible(S, quoi) && !(dedans && id === 'propre') && !(devant && id === 'debit') ? '' : 'none';
    jauge('j-chaleur', S.chaleur, 60); jauge('j-dossier', S.dossier, 55);
    document.title = `${S.descente && !S.justice ? 'Descente !' : arg(S.sale)} | Empire du crime`;
    $('onglets').hidden = !!S.justice; $('onglets').style.display = S.justice ? 'none' : '';
    if (!G.ongletVisible(S, onglet)) onglet = 'affaires';
    for (const [id, o] of Object.entries(boutonsOnglets)) {
      const n = VUES[id].badge ? VUES[id].badge() : 0; mettre(o.sup, String(n)); o.sup.hidden = !n; o.sup.style.display = n ? '' : 'none';
      o.b.style.display = G.ongletVisible(S, id) ? '' : 'none';
      o.b.setAttribute('aria-selected', id === onglet); o.b.tabIndex = id === onglet ? 0 : -1;
    }
    $('contenu').setAttribute('aria-labelledby', 'o-' + onglet);
    const cle = S.justice || onglet + '|' + VUES[onglet].cle();
    const saisie = onglet === 'carnet' && document.activeElement && document.activeElement.id === 'zone';
    if (cle !== cleVue && !(saisie && !S.justice)) { cleVue = cle; vue = S.justice ? { e: JUSTICE[S.justice](), maj() {} } : VUES[onglet].faire(); $('contenu').replaceChildren(vue.e); }
    vue.maj(); majAppel(); majGuide(); rue.maj();
  }

  // ---- Temps et sauvegarde -----------------------------------------------
  // La partie qu'on vient de remplacer reste de côté : on peut revenir en arrière.
  const AVANT = CLE + '-avant', avantDernier = () => { try { return localStorage.getItem(AVANT); } catch { return null; } };
  const HIER = CLE + '-hier'; // la dernière bonne partie d'un jour précédent : elle prend le relais si celle du jour s'abîme
  const joursDepuis = (t) => Math.floor((Date.now() - t) / 864e5);
  const cleDuJour = (d = new Date()) => { return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-'); };
  // Un seul champ de fichier pour tout le jeu, jamais affiché.
  const champ = el('input', { type: 'file', accept: '.json,.txt,application/json,text/plain', hidden: true, 'aria-label': 'Fichier de sauvegarde' }); document.body.append(champ);
  champ.addEventListener('change', async () => { const f = champ.files[0]; if (f) ouvrir(f.size < 2e6 ? await f.text() : ''); champ.value = ''; });
  const choisirFichier = () => champ.click();
  function telecharger() {
    S.fichier = Date.now(); const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ ...S, quand: S.fichier })], { type: 'application/json' })), download: `empire-du-crime-${cleDuJour()}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); nouvelle('Le fichier est dans tes téléchargements.', 'bon'); sauver();
    const place = window.navigator && navigator.storage; if (place && place.persist) place.persist().catch(() => {}); // demander au navigateur de ne pas faire le ménage ici
  }
  // Ouvre une partie : le contenu d'un fichier, ou le code recopié à la main. Le temps passé depuis compte comme une absence.
  function ouvrir(brut) {
    let N = null, texte = '', quand = 0; try { const t = brut.trim(); texte = t[0] === '{' ? t : decodeURIComponent(escape(atob(t))); N = M.charger(texte); quand = JSON.parse(texte).quand; } catch { /* illisible */ }
    if (M.tropRecente(texte)) { nouvelle('Cette partie vient d\'une version plus récente du jeu. Recharge la page, puis rouvre-la.', 'mauvais'); return; }
    if (!N) { nouvelle('Cette partie est incomplète ou abîmée. Reprends le fichier d\'origine, ou recopie le code en entier.', 'mauvais'); return; }
    try { localStorage.setItem(AVANT, JSON.stringify({ ...S, quand: Date.now() })); } catch { /* stockage plein */ }
    S = N; rapport = succes = partieVue = null; onglet = 'affaires'; nouvelle('Partie chargée. Celle d\'avant est gardée dans le Carnet.', 'bon'); const dt = (Date.now() - quand) / 1000; if (dt > 30) retourAbsence(dt); sauver(); rafraichir();
  }
  let ecrit = 0; // la marque de notre dernier enregistrement : si le stockage en porte une autre, la partie a continué ailleurs
  function sauver() { if (effacer || ailleurs) return; try { const la = ecrit && JSON.parse(localStorage.getItem(CLE) || 'null'); if (la && la.quand !== ecrit) return ceder(); ecrit = veille || Date.now(); localStorage.setItem(CLE, JSON.stringify({ ...S, quand: ecrit })); } catch { nouvelle('Ce navigateur refuse d\'enregistrer la partie. Copie ton code dans le carnet avant de fermer.', 'mauvais'); } }
  // Sans toi, la ville tourne au ralenti : page cachée plus d'une minute, ou rien touché depuis dix minutes.
  const CACHEE = 60, IMMOBILE = 600; let veille = 0, geste = Date.now(), cachee = 0, ailleurs = false;
  function retourAbsence(dt) {
    const avant = new Set(S.journal), g = M.absence(S, dt, rng); if (!g) return;
    const notes = S.journal.filter((x) => !avant.has(x)), mal = notes.some((x) => x.ton === 'mauvais');
    if (dt >= 300 || notes.length) rapport = { ...g, notes, quand: Date.now(), titre: presse.manchette(cleDuJour()) }; if (dt >= 300 && !S.justice) onglet = 'affaires';
    if (g.sale > 0) nouvelle(`Te revoilà. ${arg(g.sale)} sales et ${arg(g.propre)} propres t'attendaient.${mal ? ' Mais tout ne s\'est pas bien passé.' : ''}`, mal ? 'mauvais' : 'bon');
  }
  function revenir(ev) {
    geste = Date.now(); if (document.hidden) return;
    if (ailleurs) { if (!ev || ['pointerdown', 'keydown'].includes(ev.type)) location.reload(); return; } // on relit la partie là où l'autre page l'a laissée
    if (!veille) return; const dt = (geste - veille) / 1000; veille = 0; dernier = geste; retourAbsence(dt); sauver(); rafraichir();
  }
  function ceder(texte = 'Ta partie continue dans une autre page. Clique ici pour la reprendre.') { ailleurs = true; endormir(texte); }
  function endormir(texte) { mettre($('debit'), texte); $('debit').style.display = ''; nouvelle(texte); }
  function avancer() {
    if (veille || ailleurs) return; const t = Date.now(); let dt = Math.max(0, (t - dernier) / 1000);
    if (document.hidden && t - cachee > CACHEE * 1000 || t - geste > IMMOBILE * 1000) { // on s'arrête là, et on fera les comptes au retour
      veille = dernier; sauver(); if (!document.hidden) endormir('Rien touché depuis dix minutes : la ville tourne au ralenti. Touche l\'écran pour reprendre.'); return;
    }
    dernier = t; if (dt > CACHEE) retourAbsence(dt); // l'ordinateur s'était endormi
    else M.pointer(S, cleDuJour(), dt); while (dt > 0 && dt <= CACHEE) { const pas = Math.min(1, dt); dt -= pas; const tete = S.journal[0], r = M.tick(S, pas, rng);
      if (S.journal[0] !== tete) { const l = S.journal.slice(0, tete ? Math.max(1, S.journal.indexOf(tete)) : 1), x = l.find((y) => y.ton === 'mauvais') || l.find((y) => !SUCCES.test(y.texte)); succes = l.find((y) => SUCCES.test(y.texte)) || succes; if (x) nouvelle((x.qui ? x.qui + ' : ' : '') + x.texte, x.ton); }
      if (S.justice || r.descente) sauver(); }
    if (succes && t - dite > 6000) { nouvelle(succes.texte, succes.ton); succes = null; }
    if (M.temps.journee(S, cleDuJour(), rng)) sauver();
    rafraichir();
  }
  // La ville donne sa lumière à toute la page, jusqu'à la barre du navigateur.
  function eclairer() { const doc = document.documentElement, barre = document.querySelector('meta[name=theme-color]'); doc.dataset.ville = S.ville; if (barre) barre.content = getComputedStyle(doc).getPropertyValue('--ciel').trim(); }
  function demarrer() {
    let brut = null, hier = null; try { brut = localStorage.getItem(CLE); hier = localStorage.getItem(HIER); } catch { /* stockage interdit */ }
    S = brut && M.charger(brut); const perdue = brut && !S && !M.tropRecente(brut), secours = perdue && hier && M.charger(hier); S = S || secours || M.nouveau();
    nouvelle(brut ? 'Content de te revoir.' : 'On finit parrain, ou en prison.');
    if (perdue) { try { localStorage.setItem(AVANT, brut); } catch { /* stockage plein */ } nouvelle(secours ? 'Ta sauvegarde est abîmée. Tu reprends à la dernière bonne copie, faite un jour précédent.' : 'Ta sauvegarde est abîmée : elle est mise de côté, et une nouvelle partie commence. Si tu as un fichier, ouvre-le dans le Carnet.', 'mauvais'); }
    else if (brut) { try { const q = JSON.parse(brut).quand, dt = (Date.now() - q) / 1000; if (dt > 30) retourAbsence(dt); if (cleDuJour(new Date(q)) !== cleDuJour()) localStorage.setItem(HIER, brut); } catch { /* sauvegarde illisible */ } }
    eclairer(); Scene.init($('ville')); preparer(); rafraichir();
    if (M.tropRecente(brut)) ceder('Cette partie vient d\'une version plus récente du jeu. Clique ici pour recharger la page.'); else sauver(); // enregistrer en arrivant : la page qu'on vient d'ouvrir prend la main
    dernier = Date.now(); setInterval(avancer, 200); setInterval(sauver, 10000);
    addEventListener('pagehide', sauver); document.addEventListener('visibilitychange', () => { if (document.hidden) { cachee = Date.now(); sauver(); } else revenir(); });
    // La même partie ouverte dans deux pages : la dernière touchée continue, l'autre s'arrête et n'enregistre plus rien.
    addEventListener('storage', (ev) => { if (ev.key === CLE && !ailleurs) ceder(); });
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach((x) => addEventListener(x, revenir, { passive: true, capture: true }));
    const image = (t) => { Scene.dessiner(S, t); rue.image(); requestAnimationFrame(image); }; requestAnimationFrame(image); // la scène choisit sa cadence
  }
  demarrer();
})();
