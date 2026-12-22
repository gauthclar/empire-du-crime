/* Affichage et saisie. Chaque onglet construit son DOM une fois (cle = ce qui oblige à reconstruire)
   puis ne met à jour que ses textes, pour ne jamais voler un clic ou le focus. */
(function () {
  'use strict';
  const M = window.Moteur, G = window.Guide, B = window.Bulles, D = M.D, X = M.X, CLE = 'empire-du-crime', rng = Math.random;
  const $ = (id) => document.getElementById(id);
  let S, zoneVue = 0, qte = 1, mise = 0.25, onglet = 'affaires', vue = null, cleVue = '', dernier = Date.now(), effacer = false;

  // ---- Outils ------------------------------------------------------------
  function el(tag, props, ...enfants) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'clic') e.addEventListener('click', () => { if (e.getAttribute('aria-disabled') !== 'true') v(); });
      else if (k in e) e[k] = v; else e.setAttribute(k, v);
    }
    e.append(...enfants.filter((x) => x !== null && x !== undefined)); return e;
  }
  const mettre = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const pouvoir = (b, ok) => { const v = String(!ok); if (b.getAttribute('aria-disabled') !== v) b.setAttribute('aria-disabled', v); };
  const SUF = ['', ' k', ' M', ' Md', ' Bn', ' Bd', ' Tn', ' Td', ' Qa', ' Qd'];
  function nb(x) {
    if (x < 1000) return x.toLocaleString('fr-FR', { maximumFractionDigits: x < 100 && x % 1 ? 1 : 0 });
    const e = Math.floor(Math.log10(x) / 3 + 1e-9);
    if (e >= SUF.length) return x.toExponential(2).replace('.', ',').replace('e+', 'e');
    const y = x / 1000 ** e;
    return y.toLocaleString('fr-FR', { maximumFractionDigits: y < 10 ? 2 : y < 100 ? 1 : 0 }) + SUF[e];
  }
  // Montants en toutes lettres jusqu'au million, dans la monnaie de la ville.
  function arg(x) {
    const v = x * M.ECO.TAUX[S.ville], f = (y, d) => y.toLocaleString('fr-FR', { maximumFractionDigits: d });
    return (Math.abs(v) < 999999.5 ? f(v, Math.abs(v) < 10 ? 2 : 0) : Math.abs(v) < 999.5e6 ? f(v / 1e6, v < 1e7 ? 2 : 1) + ' M' : f(v / 1e9, 2) + ' Md') + ' ' + M.V[S.ville].devise;
  }
  const parJour = (x) => arg(x * M.ECO.JOUR) + ' par jour';
  function duree(s) {
    s = Math.max(0, Math.ceil(s));
    if (s < 60) return s + ' s';
    if (s < 3600) return Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) + ' s' : '');
    return Math.floor(s / 3600) + ' h' + (s % 3600 >= 60 ? ' ' + Math.floor(s % 3600 / 60) + ' min' : '');
  }
  const maj1 = (t) => t[0].toUpperCase() + t.slice(1);
  const pct = (x) => Math.round(x * 100) + ' %';
  const chances = (p) => Math.round(p * 100) + ' % de chances';
  function bouton(titre, clic, creux) {
    const s = el('small'), t = el('span', {}, titre), b = el('button', { type: 'button', className: 'b' + (creux ? ' creux' : ''), clic }, t, s);
    return { b, maj: (prix, ok, titre2) => { mettre(s, prix); s.hidden = !prix; if (titre2) mettre(t, titre2); pouvoir(b, ok); } };
  }
  // Bouton à confirmer d'un second clic
  function sur(titre, confirme, action) {
    let arme = 0; const x = bouton(titre, () => { if (Date.now() - arme < 5000) action(); else { arme = Date.now(); x.maj('', true, confirme); setTimeout(() => x.maj('', true, titre), 5000); } }, true);
    x.maj('', true); return x.b;
  }
  function ligne(n, titre, ...reste) {
    const num = el('span', { className: 'n' }, n), p = el('p'), act = el('div', { className: 'actions' }, ...reste);
    const e = el('div', { className: n === '' ? 'ligne sans' : 'ligne' }, num, el('div', {}, el('h3', {}, titre), p), act);
    return { e, num, p };
  }
  // Ligne « il te manque » d'une bulle ; vide si c'est payable.
  function manque(cout, bourse) {
    if (S[bourse] >= cout) return '';
    const t = M.attentePour(S, bourse, cout);
    return `\nIl te manque ${arg(cout - S[bourse])}${bourse === 'propre' ? ' propres' : ''}${t < 360000 ? `, soit ${duree(t)} à ce rythme` : bourse === 'propre' ? '. Blanchis davantage' : '. Deale pour avancer'}.`;
  }
  const rang = (r) => `\nIl faut d'abord devenir ${D.RANGS[r].nom.toLowerCase()}.`;
  const agir = (f) => () => { f(); rafraichir(); };
  function segment(options, lire, ecrire, nom) {
    const bs = options.map(([v, t, aide]) => { const b = el('button', { type: 'button', clic: agir(() => ecrire(v)) }, t); return aide ? B.sur(b, () => aide) : b; });
    return { e: el('div', { className: 'seg', role: 'group', 'aria-label': nom }, ...bs), maj: () => bs.forEach((b, i) => b.setAttribute('aria-pressed', options[i][0] === lire())) };
  }

  // ---- Description d'un effet de décision --------------------------------
  function decrire(e, seul) {
    const l = [], f = (x) => '×' + x.toLocaleString('fr-FR'), signe = (x) => (x > 0 ? '+' : '−') + Math.abs(Math.round(x));
    for (const m of Object.keys(e.m || {})) l.push(M.M[m].nom.toLowerCase() + ' ' + f(e.m[m]));
    if (e.tout) l.push('tous les revenus ' + f(e.tout));
    if (e.deal) l.push('deal à la main ' + f(e.deal));
    if (e.coup) l.push('butin des coups ' + f(e.coup));
    if (e.cap) l.push('blanchiment ' + f(e.cap));
    if (e.com) l.push(`commission ${signe(e.com)} points`);
    if (e.expo) l.push(e.expo > 1 ? 'tu te fais plus remarquer' : 'tu te fais moins remarquer');
    if (e.preuve) l.push(e.preuve > 1 ? 'les preuves s\'accumulent plus vite' : 'les preuves s\'accumulent moins vite');
    if (e.loyaute) l.push((seul ? 'sa loyauté ' : 'loyauté de tous ') + signe(e.loyaute));
    if (e.mult) l.push(`tous les revenus ${f(e.mult[0])} pendant ${duree(e.mult[1])}`);
    if (e.depart) l.push('il quitte ton équipe');
    if (e.dossier) l.push('dossier ' + signe(e.dossier > 0 ? e.dossier * M.mods(S).preuve : e.dossier));
    if (e.chaleur) l.push('chaleur ' + signe(e.chaleur));
    if (e.sale) l.push((e.sale > 0 ? 'gagne ' : 'coûte ') + arg(Math.abs(e.sale) * (M.revenuBase(S) + 0.5)));
    if (e.propre) l.push((e.propre > 0 ? 'gagne ' : 'coûte ') + arg(Math.abs(e.propre) * (M.revenuBase(S) + 0.5) * 0.4) + ' propres');
    const t = l.join(', '); return t ? t[0].toUpperCase() + t.slice(1) + '.' : '';
  }
  // Traduit en chiffres les formules floues d'une décision.
  function preciser(c) {
    const l = [], lire = (e, avant) => { const x = [];
      if (e.expo) x.push('la chaleur visée est ×' + e.expo.toLocaleString('fr-FR'));
      if (e.preuve) x.push('tout ajout au dossier est ×' + e.preuve.toLocaleString('fr-FR'));
      if (e.com) x.push(`tes façades gardent ${Math.abs(e.com)} points de ${e.com > 0 ? 'plus' : 'moins'}`);
      if (e.m) x.push('le bonus vaut pour les trois affaires du milieu');
      if (x.length) l.push(avant + x.join(', ') + '.'); };
    lire(c.ok, 'En clair : '); if (c.ko) lire(c.ko, 'Si ça rate : ');
    l.push('Effet gardé jusqu\'à la prison ou jusqu\'à ce que tu passes la main.');
    return l.join('\n');
  }
  // Conséquences d'une réponse au téléphone, trace au dossier comprise (même règle que Moteur.choisir).
  function consequences(c) {
    const ok = decrire(c.ok, true) || 'Rien de particulier.';
    if (!c.ko) return ok;
    const trace = Math.max(6, (c.ko.chaleur || 0) * 0.6);
    return `Si ça passe (${Math.round(c.p * 100)} %) : ${ok}\nSi ça rate : ${decrire({ ...c.ko, dossier: (c.ko.dossier || 0) + trace }, true)}`;
  }
  function annoncer(r) { if (r) nouvelle(r.texte, r.reussi ? 'bon' : 'mauvais'); }
  function nouvelle(t, ton) { const n = $('nouvelle'); n.textContent = t; n.title = t; n.className = ton || ''; }

  // Au tout début, une affaire à la fois : la suivante se montre quand la précédente atteint le niveau 10.
  const rueVisible = () => S.rangMax + S.peines + S.generation > 1 || M.niv(S, 'rue2') ? 3 : M.niv(S, 'rue1') >= 10 ? 3 : M.niv(S, 'rue0') >= 10 || M.niv(S, 'rue1') ? 2 : 1;

  // ---- Onglets -----------------------------------------------------------
  const VUES = {
    affaires: { nom: 'Affaires', cle: () => S.rang + S.ville + Object.keys(S.facades).length + ['affaires', 'quantites', 'grade'].map((x) => +G.visible(S, x)) + M.epreuves(S).length + rueVisible(), faire() {
      if (!G.visible(S, 'affaires')) return { e: el('div', { className: 'debut' }, el('h2', { className: 'titre' }, 'Un sachet d\'herbe, un coin de rue'), el('p', {}, 'Personne ne connaît ton nom. Vends d\'abord de quoi payer quelqu\'un.')), maj() {} };
      const majs = [], quantites = segment([[1, '×1', 'Achète un niveau à la fois.'], [10, '×10', 'Achète dix niveaux à la fois.'], ['palier', 'Prochain palier', 'Achète juste ce qu\'il faut pour atteindre le prochain bonus.'], ['max', 'Max', 'Achète autant de niveaux que ta caisse le permet.']], () => qte, (v) => { qte = v; }, 'Quantité à acheter');
      majs.push(quantites.maj);
      const racine = el('div');
      if (G.visible(S, 'grade')) racine.append(promotion(majs));
      if (G.visible(S, 'quantites')) racine.append(el('div', { className: 'tete' }, el('p', {}, 'Chaque palier (10, 25, 50, 100) ajoute 25 % au revenu d\'une affaire.'), quantites.e));
      for (let r = S.rang; r >= 0; r--) {
        const m = D.MILIEUX[r]; if (!m) continue;
        const info = el('p'), modes = segment(M.MODES.map((x, i) => [i, x.nom, `${['Fais-toi oublier.', 'Le rythme habituel.', 'Tout pour l\'argent.'][i]} Ce milieu : revenus ×${x.rev.toLocaleString('fr-FR')}, chaleur ×${x.expo.toLocaleString('fr-FR')}.`]), () => S.modes[m.id] ?? 1, (v) => { S.modes[m.id] = v; }, 'Style : ' + m.nom);
        const bloc = el('section', { className: 'bloc' }, el('div', { className: 'tete' }, el('div', {}, el('h2', { className: 'titre' }, m.nom), info), S.rang || S.peines ? modes.e : null));
        majs.push(modes.maj, () => {
          const p = M.perk(S, m.id);
          mettre(info, M.ferme(S, m.id) ? `Sous scellés encore ${duree(S.fermes[m.id] - S.t)}.` : `${m.perk} tous les 25 niveaux (${p} acquis).`);
          info.className = M.ferme(S, m.id) ? 'mauvais' : '';
        });
        M.AFFAIRES.filter((a) => a.milieu === m.id && (r || a.x < rueVisible())).forEach((a) => {
          const am = bouton('Améliorer +25 %', agir(() => M.ameliorer(S, a.id)), true), ac = bouton('Acheter', agir(() => M.acheterAffaire(S, a.id, qte)));
          const l = ligne('0', M.nomAffaire(S, a), am.b, ac.b); l.e.dataset.aide = a.id;
          B.sur(ac.b, () => { const lot = M.lotAffaire(S, a.id, qte), g = M.gainAffaire(S, a.id, lot.k);
            return `Ajoute ${lot.k} niveau${lot.k > 1 ? 'x' : ''} : +${parJour(g)}. Remboursé en ${duree(lot.cout / g)}.${manque(lot.cout, 'sale')}`; });
          B.sur(am.b, () => `Augmente pour de bon le revenu de cette affaire : +${parJour(M.gainAmelio(S, a.id))}. ${M.AMELIO_MAX - (S.amelio[a.id] || 0)} améliorations restantes, de plus en plus chères.${manque(M.coutAmelio(S, a.id), 'propre')}`);
          majs.push(() => {
            const n = M.niv(S, a.id), lot = M.lotAffaire(S, a.id, qte), pal = M.prochainPalier(n), k = S.amelio[a.id] || 0;
            mettre(l.num, nb(n)); l.e.classList.toggle('zero', !n);
            mettre(l.p, n ? `${parJour(M.revenuAffaire(S, a))}${pal ? `, +25 % au niveau ${pal}` : ''}` : 'Pas encore ouvert');
            am.b.hidden = !n || !Object.keys(S.facades).length || k >= M.AMELIO_MAX;
            am.maj(arg(M.coutAmelio(S, a.id)) + ' propres', S.propre >= M.coutAmelio(S, a.id));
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
      majs.push(() => mettre(bilan, `En tout : revenus de la rue ${f(M.effetMarche(S, 'gain'))}, chaleur de la rue ${f(M.effetMarche(S, 'expo'))}, et +${Math.round(M.effetMarche(S, 'trace'))} au dossier par descente à cause de la marchandise.`));
      const suivantQ = D.QUARTIERS.find((q) => !M.quartiers(S).includes(q));
      M.quartiers(S).forEach((q) => {
        const ici = M.vendu(S, q.id);
        vq.append(el('div', { className: 'quartier' }, el('h3', {}, M.nomQuartier(S, q.id)), el('p', { className: 'doux' }, q.texte),
          el('div', { className: 'etal', role: 'group', 'aria-label': 'Produit vendu : ' + M.nomQuartier(S, q.id) }, ...connus.map((p) => {
            const c = M.clients(q.id, p.id);
            return B.sur(el('button', { type: 'button', 'aria-pressed': String(p.id === ici), clic: agir(() => { M.vendre(S, q.id, p.id); sauver(); }) }, el('b', {}, court(p.id)), el('small', {}, f(M.gainQuartier(q.id, p.id)))),
              () => `${court(p.id)} ici : ${avis(c)}.\nPrix ${f(p.gain)}, clientèle ${pct(c)}, donc revenus ${f(M.gainQuartier(q.id, p.id))}. Chaleur ${f(p.expo)}.`);
          })), el('p', { className: M.clients(q.id, ici) < 0.4 ? 'mauvais' : 'doux' }, `${court(ici)} : ${avis(M.clients(q.id, ici))}.`)));
      });
      if (suivantQ) vq.append(el('div', { className: 'quartier doux' }, el('h3', {}, M.nomQuartier(S, suivantQ.id)), el('p', {}, `Pour y vendre, prends sur la carte : ${M.G.carte(S.ville).filter((z) => z.type === suivantQ.id).map((z) => z.nom).join(', ')}.`)));
      const e = el('section', { className: 'bloc', 'data-aide': 'produits' }, el('h2', { className: 'titre' }, 'Tes fournisseurs'), el('p', { className: 'intro doux' }, 'Un fournisseur content livre mieux. Sa confiance s\'use avec le temps : entretiens ceux dont tu vends la marchandise. Sous 15, il ne livre plus.'));
      const suite = D.PRODUITS.find((p) => p.rang > S.rang);
      D.PRODUITS.filter((p) => p.rang <= S.rang || p === suite).forEach((p) => {
        if (M.connait(S, p.id)) { if (M.ouvert(S, 'fournisseurs')) e.append(ficheFournisseur(p, majs)); return; }
        const b = bouton('Trouver un fournisseur', agir(() => { if (M.debloquerProduit(S, p.id)) { const ou = M.quartiers(S).filter((q) => M.vendu(S, q.id) === p.id).map((q) => M.nomQuartier(S, q.id)); nouvelle(`Tu peux vendre ${M.nomProduit(S, p.id)}.${ou.length ? ' En vente ici : ' + ou.join(', ') + '.' : ''}`, 'bon'); sauver(); } }));
        const l = ligne('', court(p.id) + (p.dure ? ' (drogue dure)' : ''), b.b);
        l.p.textContent = `${p.texte} Prix ${f(p.gain)}, chaleur ${f(p.expo)}${p.trace ? `, jusqu'à +${p.trace} au dossier par descente` : ''}.`;
        B.sur(b.b, () => 'Débloque ce produit pour tous tes quartiers. Rien ne t\'oblige à le vendre partout.' + (p.rang > S.rang ? rang(p.rang) : manque(M.coutProduit(S, p.id), 'propre')));
          majs.push(() => b.maj(p.rang > S.rang ? 'au rang ' + D.RANGS[p.rang].nom.toLowerCase() : arg(M.coutProduit(S, p.id)) + ' propres', p.rang <= S.rang && S.propre >= M.coutProduit(S, p.id)));
        e.append(l.e);
      });
      return { e: el('div', {}, vq, e), maj: () => majs.forEach((x) => x()) };
    } },

    carte: { nom: 'Carte', badge: () => S.attaque ? 1 : 0, cle: () => [S.ville, zoneVue, S.zones.map((z) => z.o), S.attaque && S.attaque.zone, D_CLANS.map((c) => S.clans[c.id].allie), S.rang, JSON.stringify([S.amenages, S.chefs]), Object.keys(S.hommes)].join(), faire: () => faireCarte() },

    decisions: { nom: 'Décisions', badge: () => M.decisionsEnAttente(S).length, cle: () => S.rang + Object.keys(S.choix).join(), faire() {
      const att = M.decisionsEnAttente(S), e = el('div', { 'data-aide': 'decisions' });
      if (!att.length) e.append(el('h2', { className: 'titre' }, 'Rien à trancher'), el('p', { className: 'intro doux' }, 'À chaque nouveau grade, tes hommes attendent plusieurs décisions. Elles valent jusqu\'à ce que tu passes la main, ou que tu ailles en prison.'));
      else e.append(el('h2', { className: 'titre' }, D.RANGS[att[0].rang].nom), el('p', { className: 'intro' }, D.RANGS[att[0].rang].texte + ' Pas de retour en arrière, et pas de promotion tant que tout n\'est pas tranché.'));
      att.forEach((d) => e.append(el('section', { className: 'decision' }, el('h2', {}, d.q), el('div', { className: 'choix' }, ...d.choix.map((c, i) => B.sur(el('button', { type: 'button', clic: agir(() => { annoncer(M.decider(S, d.cle, i, rng)); sauver(); }) },
        el('b', {}, c.nom), el('span', {}, (c.p ? chances(c.p) + '. ' : '') + decrire(c.ok)), c.ko ? el('span', { className: 'mauvais' }, 'Si ça rate : ' + decrire(c.ko).replace(/^./, (x) => x.toLowerCase())) : null), () => preciser(c)))))));
      const prises = Object.entries(S.choix);
      if (prises.length) {
        const cols = ['Grade', 'La question', 'Ton choix', 'Ce qui s\'est passé', 'Effet sur ta partie'];
        e.append(el('h2', { className: 'titre' }, 'Ce que tu as décidé'), el('p', { className: 'intro doux' }, 'Ces effets durent jusqu\'à la prison, ou jusqu\'à ce que tu passes la main.'),
          el('table', { className: 'historique' }, el('thead', {}, el('tr', {}, ...cols.map((c) => el('th', { scope: 'col' }, c)))),
            el('tbody', {}, ...prises.sort(([a], [b]) => b.localeCompare(a)).map(([k, c]) => {
              const [r, i] = k.split('-'), q = X.PALIERS[r][i], o = q.choix[c.i], x = c.ok ? o.ok : o.ko;
              const issue = o.p ? (c.ok ? 'Pari réussi. ' : 'Pari raté. ') : '';
              const cases = [D.RANGS[r].nom, q.q, el('b', {}, o.nom), el('span', {}, issue ? el('b', { className: c.ok ? 'bon' : 'mauvais' }, issue) : null, x.r), effetHistorique(x)];
              return el('tr', {}, ...cases.map((v, n) => el('td', { 'data-col': cols[n] }, v)));
            }))));
      }
      return { e, maj() {} };
    } },

    facades: { nom: 'Blanchiment', cle: () => S.rang + S.ville + S.placements.map((p) => p.id) + JSON.stringify(S.locaux) + M.FACADES.map((f) => +M.patronAttend(S, f.id)).join(''), faire() {
      const majs = [], etat = el('p', { className: 'intro' }), lab = el('label', { htmlFor: 'part' });
      const range = el('input', { type: 'range', id: 'part', min: 0, max: 100, step: 5, value: Math.round(S.part * 100) });
      B.sur(range, () => 'Plus tu blanchis, plus tu montes vite en grade, mais moins il te reste d\'argent sale pour acheter des affaires. Au-delà de la capacité de tes façades, pousser le curseur ne sert à rien.');
      range.addEventListener('input', () => { S.part = range.value / 100; rafraichir(); });
      const e = el('div', {}, el('h2', { className: 'titre' }, 'L\'argent sale ne paie pas tout'), etat, el('p', {}, lab), range);
      majs.push(() => {
        const cap = M.capacite(S), rev = M.revenu(S), d = M.debitBlanchi(S, rev);
        mettre(etat, `Promotions, améliorations, lieutenants et pots-de-vin se paient en argent propre. Tes façades avalent ${arg(cap * M.ECO.JOUR)} par jour au plus et gardent ${pct(M.commission(S))} de commission.`);
        mettre(lab, `Part des revenus envoyée au blanchiment : ${pct(S.part)}. Sortie : ${arg(d * (1 - M.commission(S)) * M.ECO.JOUR)} propres par jour.${rev * S.part > cap ? ' Tes façades saturent.' : ''}`);
      });
      const bloc = el('section', { className: 'bloc', }, el('h2', { className: 'titre' }, 'Les commerces'), el('p', { className: 'intro doux' }, 'Ils blanchissent en continu, même en ton absence. Mais aucun patron ne vend de bon cœur : chacun a son caractère, à toi de trouver le bon argument. Pour grandir au-delà de 10, 25, 50 puis 100 niveaux, il faut reprendre un local de plus.'));
      M.FACADES.filter((f) => f.rang <= S.rang).reverse().forEach((f) => {
        if (M.patronAttend(S, f.id)) { bloc.append(negociation(f, majs)); return; }
        const ac = bouton('Agrandir', agir(() => M.acheterFacade(S, f.id, qte))), l = ligne('0', M.nomFacade(S, f), ac.b); B.sur(ac.b, () => { const lot = M.lotFacade(S, f.id, qte); return `Tes façades pourront blanchir ${arg(M.gainFacade(S, f.id, lot.k) * M.ECO.JOUR)} de plus par jour. Utile seulement si elles saturent.${manque(lot.cout, 'sale')}`; }); l.e.dataset.aide = f.id;
        majs.push(() => { const n = S.facades[f.id] || 0, lot = M.lotFacade(S, f.id, qte), lim = M.limiteFacade(S, f.id);
          mettre(l.num, nb(n)); mettre(l.p, f.texte + (lim < Infinity ? ` Peut grandir jusqu'au niveau ${lim}, où sa capacité gagne 25 %.` : '') + (M.ouvert(S, 'carte') ? ` À ${M.gestion.nomLieu(S, f.id)}. ${effetLieu(f.id)}` : ''));
          ac.maj(arg(lot.cout), S.sale >= lot.cout, 'Agrandir de ' + lot.k); });
        bloc.append(l.e);
      });
      const mises = segment([[0.1, '10 %', 'Mise prudente : un dixième de ta caisse sale.'], [0.25, '25 %', 'Un quart de ta caisse sale.'], [0.5, '50 %', 'La moitié de ta caisse sale.'], [1, 'Tout', 'Toute ta caisse sale. Tu ne pourras plus rien acheter avant d\'avoir regagné.']], () => mise, (v) => { mise = v; }, 'Part de l\'argent sale à miser');
      const pl = el('section', { className: 'bloc', 'data-aide': 'placements', style: 'margin-top:2rem' }, el('h2', { className: 'titre' }, 'Les placements'), el('p', { className: 'intro doux' }, 'Mise ton argent sale sur une activité : il ressort propre. Un carton le multiplie, un bide l\'avale et laisse une trace dans ton dossier.'),
        el('div', { className: 'tete' }, el('p', {}, 'Part de ta caisse à miser'), mises.e));
      majs.push(mises.maj);
      D.PLACEMENTS.filter((x) => x.rang <= S.rang).reverse().forEach((x) => {
        const b = bouton('Investir', agir(() => { M.placer(S, x.id, mise); sauver(); })), l = ligne('', M.nomPlacement(S, x.id), b.b), f = (v) => '×' + v.toLocaleString('fr-FR');
        B.sur(b.b, () => { const m = S.sale * mise, en = S.placements.find((p) => p.id === x.id); return en ? 'Déjà lancé. L\'argent revient tout seul à la fin, même en ton absence.' : `Mise ${arg(m)} d'argent sale pendant ${duree(x.duree)}. Tu récupères en propre :\ncarton ${arg(m * x.carton[1])}, correct ${arg(m * x.correct[1])}, bide ${arg(m * x.bide)} et +${Math.round(x.trace * M.mods(S).preuve)} au dossier.`; });
        l.p.textContent = `Carton ${pct(x.carton[0])} (${f(x.carton[1])}), correct ${pct(x.correct[0])} (${f(x.correct[1])}), bide ${pct(1 - x.carton[0] - x.correct[0])} (${f(x.bide)})`;
        majs.push(() => { const en = S.placements.find((p) => p.id === x.id);
          b.maj(en ? `${arg(en.mise)}, ${duree(en.fin - S.t)}` : `${arg(S.sale * mise)}, ${duree(x.duree)}`, !en && S.sale * mise >= 1, en ? 'En cours' : 'Investir'); });
        pl.append(l.e);
      });
      if (M.ouvert(S, 'placements') || S.placements.length) e.append(pl); e.append(bloc); return { e, maj: () => majs.forEach((f) => f()) };
    } },

    equipe: { nom: 'Équipe', cle: () => S.rang + Object.keys(S.hommes).join() + S.coups.map((c) => c.id) + JSON.stringify([S.offres, S.contrat && S.contrat.id]), faire() {
      const majs = [], e = el('div'); if (M.ouvert(S, 'contrats')) e.append(contrats(majs));
      const coups = el('section', { className: 'bloc', 'data-aide': 'coups' }, el('h2', { className: 'titre' }, 'Les coups'), el('p', { className: 'intro doux' }, 'Un lieutenant fidèle améliore les chances de son milieu. Un coup raté laisse des traces dans ton dossier. Ils continuent en ton absence.'));
      D.COUPS.filter((c) => M.rangCoup(c.id) <= S.rang).reverse().forEach((c) => {
        const b = bouton('Lancer', agir(() => M.lancerCoup(S, c.id))), l = ligne('', c.nom, b.b);
        B.sur(b.b, () => S.coups.some((x) => x.id === c.id) ? 'Le coup est en cours. Il se termine tout seul, même en ton absence.' : `Gratuit à lancer. Réussi, il rapporte ${arg(M.gainCoup(S, c.id))} d'argent sale. Raté, il ajoute ${Math.round(c.chaleur / 2 * M.mods(S).preuve)} au dossier.${S.coups.length >= M.maxCoups(S) ? '\nTon équipe est déjà prise : attends la fin du coup en cours.' : ''}`);
        majs.push(() => { const en = S.coups.find((x) => x.id === c.id);
          mettre(l.p, `${arg(M.gainCoup(S, c.id))}, ${Math.round(M.chanceCoup(S, c.id) * 100)} % de réussite, chaleur +${nb(c.chaleur / 2)} si ça passe, +${c.chaleur} sinon`);
          b.maj(en ? duree(en.fin - S.t) : duree(c.duree), !en && S.coups.length < M.maxCoups(S), en ? 'En cours' : 'Lancer'); });
        coups.append(l.e);
      });
      const h = el('section', { className: 'bloc', 'data-aide': 'hommes' }, el('h2', { className: 'titre' }, 'Les lieutenants'), el('p', { className: 'intro doux' }, 'Chacun multiplie les revenus de son milieu selon sa loyauté, qui s\'use avec le temps. Sous 25, il écoute d\'autres offres. À 50 ou plus, il t\'attendra si tu vas en prison.'));
      D.HOMMES.forEach((x) => {
        const la = S.hommes[x.id], r = M.rangHomme(x.id);
        if (r > S.rang + 1 && !la) return;
        const b = la ? bouton('Verser une prime', agir(() => M.prime(S, x.id)), true) : bouton('Recruter', agir(() => M.recruter(S, x.id)));
        const l = ligne('', x.nom, b.b);
        B.sur(b.b, () => S.hommes[x.id] ? 'Loyauté +10. Plus il est loyal, plus son milieu rapporte et plus ses coups réussissent. Elle baisse d\'environ 12 points par heure.' + (S.hommes[x.id].loyaute >= 100 ? '\nIl est déjà au maximum.' : manque(M.coutPrime(S), 'propre')) : `Ajoute tout de suite 25 % aux revenus du milieu « ${M.M[x.milieu].nom.toLowerCase()} », et améliore les chances de ses coups.` + (r > S.rang ? rang(r) : manque(M.coutHomme(S, x.id), 'propre')));
        majs.push(() => { const o = S.hommes[x.id];
          if (o) { l.e.classList.remove('sans'); mettre(l.num, String(Math.round(o.loyaute))); l.num.className = 'n' + (o.loyaute < 25 ? ' mauvais' : ''); mettre(l.p, `${M.M[x.milieu].nom} +${Math.round(o.loyaute / 2)} %. ${x.texte}`); b.maj(arg(M.coutPrime(S)) + ' propres', S.propre >= M.coutPrime(S) && o.loyaute < 100); }
          else { mettre(l.p, `${M.M[x.milieu].nom}. ${x.texte}`); b.maj(r > S.rang ? 'au rang ' + D.RANGS[r].nom.toLowerCase() : arg(M.coutHomme(S, x.id)) + ' propres', r <= S.rang && S.propre >= M.coutHomme(S, x.id)); } });
        h.append(l.e);
      });
      e.append(coups, h); return { e, maj: () => majs.forEach((f) => f()) };
    } },

    arsenal: { nom: 'Arsenal', cle: () => S.rang + S.ville, faire() {
      const majs = [], R = M.arsenal, etat = el('p', { className: 'intro' }), e = el('div', { 'data-aide': 'arsenal' }, el('h2', { className: 'titre' }, 'Les armes'), etat);
      majs.push(() => { const h = Math.round(Z.effectif(S)), n = R.armes(S);
        mettre(etat, `${Math.min(n, h)} de tes ${h} hommes sont armés. Chacun se bat comme ${R.puissance(S).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} homme à mains nues, en attaque et en défense.${n > h ? ` ${n - h} armes attendent des bras.` : ''} Une descente de police en saisit une sur cinq, et les plus lourdes chargent ton dossier.`); });
      const montre = (l) => l.filter((x) => x.rang <= S.rang + 1);
      const armes = el('section', { className: 'bloc' });
      montre(M.R.ARMES).reverse().forEach((x) => {
        const bs = [1, 10].map((q) => { const b = bouton('Acheter ' + q, agir(() => { R.acheter(S, x.id, q); sauver(); }), q === 1);
          B.sur(b.b, () => `Arme ${q} homme${q > 1 ? 's' : ''} : chacun gagne ${pct(x.force)} de force. Les meilleures armes servent en premier.${x.trace ? ` Trouvées pendant une descente : +${x.trace} au dossier.` : ''}` + (x.rang > S.rang ? rang(x.rang) : manque(R.cout(S, x.id, q), 'sale')));
          majs.push(() => b.maj(x.rang > S.rang ? 'au rang ' + D.RANGS[x.rang].nom.toLowerCase() : arg(R.cout(S, x.id, q)), x.rang <= S.rang && S.sale >= R.cout(S, x.id, q))); return b; });
        const l = ligne('0', x.nom, ...(x.rang > S.rang ? [bs[1].b] : bs.map((b) => b.b))); l.p.textContent = `${x.texte} Force +${pct(x.force)} par homme.`;
        majs.push(() => { mettre(l.num, nb(R.n(S, x.id))); l.e.classList.toggle('zero', !R.n(S, x.id)); }); armes.append(l.e);
      });
      const garage = el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'Le garage'), el('p', { className: 'intro doux' }, 'Immatriculés, assurés, payés en argent propre. La police n\'a rien à saisir.'));
      montre(M.R.VEHICULES).forEach((x) => {
        const b = bouton('Acheter', agir(() => { R.acheter(S, x.id, 1); sauver(); })), l = ligne('0', R.nom(S, x), b.b);
        l.p.textContent = x.texte + (x.max > 1 ? ` Jusqu'à ${x.max}, les effets s'ajoutent.` : '');
        B.sur(b.b, () => x.texte + (x.rang > S.rang ? rang(x.rang) : R.n(S, x.id) >= x.max ? '\nTu as déjà tout ce qu\'il faut.' : manque(R.cout(S, x.id, 1), 'propre')));
        majs.push(() => { const n = R.n(S, x.id), c = R.cout(S, x.id, 1); mettre(l.num, String(n)); l.e.classList.toggle('zero', !n); b.maj(x.rang > S.rang ? 'au rang ' + D.RANGS[x.rang].nom.toLowerCase() : n >= x.max ? 'Au maximum' : arg(c) + ' propres', x.rang <= S.rang && n < x.max && S.propre >= c); });
        garage.append(l.e);
      });
      e.append(armes, garage); return { e, maj: () => majs.forEach((f) => f()) };
    } },

    police: { nom: 'Police', cle: () => String(S.rang), faire() {
      const majs = [], ch = el('p', { className: 'intro' }), dos = el('p', { className: 'intro' });
      const et = bouton('Étouffer l\'affaire', agir(() => M.etouffer(S))), ne = bouton('Faire disparaître des pièces', agir(() => M.nettoyer(S)));
      B.sur(et.b, () => 'Fait tomber la chaleur tout de suite, mais elle remontera vers son niveau naturel. Utile pour éviter une descente imminente.' + manque(M.coutEtouffer(S), 'propre'));
      B.sur(ne.b, () => 'Retire 20 points de ton dossier et t\'éloigne du procès. Chaque usage rend le suivant plus cher.' + manque(M.coutNettoyer(S), 'propre'));
      const e = el('div', {}, el('section', { className: 'bloc', 'data-aide': 'chaleur' }, el('h2', { className: 'titre' }, 'La chaleur'), ch, et.b), el('section', { className: 'bloc', 'data-aide': 'dossier' }, el('h2', { className: 'titre' }, 'Ton dossier'), dos, ne.b));
      majs.push(() => {
        const c = M.cibleChaleur(S);
        mettre(ch, `${Math.round(S.chaleur)} sur 100. Avec tes affaires actuelles, elle se dirige vers ${Math.round(c)}. ${c >= 100 ? 'La descente est certaine : passe des milieux en discret ou paie des gens.' : 'À 100, c\'est la descente : caisse saisie, un milieu fermé, et une pièce de plus au dossier.'}`);
        ch.className = 'intro' + (c >= 100 ? ' mauvais' : '');
        mettre(dos, `${Math.round(S.dossier)} sur 100. Descentes, coups ratés et mauvais choix le remplissent. À 100, c'est le procès, et peut-être la prison : tu y laisserais presque tout. Il maigrit lentement quand la chaleur reste sous 35.`);
        et.maj('−30 de chaleur, ' + arg(M.coutEtouffer(S)) + ' propres', S.chaleur >= 1 && S.propre >= M.coutEtouffer(S));
        ne.maj('−20 au dossier, ' + arg(M.coutNettoyer(S)) + ' propres', S.dossier >= 1 && S.propre >= M.coutNettoyer(S));
      });
      const b = el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'Les contacts'), el('p', { className: 'intro doux' }, 'Chaque niveau abaisse la chaleur de 1,5 point, pour de bon. En prison, tu en gardes au moins la moitié.'));
      M.CONTACTS.filter((c) => c.rang <= S.rang + 1).forEach((c) => {
        const k = bouton('Corrompre', agir(() => M.corrompre(S, c.id))), l = ligne('0', c.nom, k.b); B.sur(k.b, () => 'Baisse pour de bon la chaleur de 1,5 point. Un contact survit en partie à la prison.' + (c.rang > S.rang ? rang(c.rang) : (S.contacts[c.id] || 0) >= M.CONTACT_MAX ? '' : manque(M.coutContact(S, c.id), 'propre')));
        majs.push(() => { const n = S.contacts[c.id] || 0, x = M.coutContact(S, c.id); mettre(l.num, String(n)); mettre(l.p, c.texte); l.e.classList.toggle('zero', !n);
          k.maj(c.rang > S.rang ? 'au rang ' + D.RANGS[c.rang].nom.toLowerCase() : n >= M.CONTACT_MAX ? 'Au maximum' : arg(x) + ' propres', c.rang <= S.rang && n < M.CONTACT_MAX && S.propre >= x); });
        b.append(l.e);
      });
      if (!M.CONTACTS.some((c) => c.rang <= S.rang + 1)) b.append(el('p', {}, 'Personne ne te connaît encore. Monte en grade.'));
      e.append(b); return { e, maj: () => majs.forEach((f) => f()) };
    } },

    dynastie: { nom: 'Dynastie', cle: () => [S.generation, S.rang >= M.EQ.rangHeritage, S.conquises.length].join(), faire() {
      const majs = [], etat = el('p', { className: 'intro', 'data-aide': 'dynastie' }), e = el('div', {}, el('h2', { className: 'titre' }, 'Passer la main'), etat);
      majs.push(() => { const p = M.pointsHeritage(S);
        mettre(etat, `Génération ${S.generation}. ${S.heritageTotal} points d'héritage gagnés : revenus +${Math.round(S.heritageTotal * M.EQ.heritageBonus * 100)} %. ` + (p ? `Si tu passes la main maintenant, ton héritier reçoit ${p} points et recommence dans la ville de ton choix.` : 'Deviens baron pour pouvoir transmettre ton nom.')); });
      const v = el('section', { className: 'bloc' });
      D.VILLES.forEach((x) => {
        const ouverte = x.gen <= S.generation + 1, b = M.pointsHeritage(S) && ouverte ? sur('S\'y installer', 'Confirmer le départ', () => { const N = M.passerLaMain(S, x.id); if (N) { S = N; onglet = 'affaires'; nouvelle('Tout est à refaire, sauf le nom.', 'bon'); sauver(); rafraichir(); } }) : null;
        if (b) B.sur(b, () => `Termine cette génération. Tu perds affaires, argent, grade, contacts et lieutenants, et tu gagnes ${M.pointsHeritage(S)} points d'héritage. Un second clic est demandé.`);
        const l = ligne(S.conquises.includes(x.id) ? '★' : '', `${x.nom}, ${x.annee}`, b);
        l.p.textContent = ouverte ? x.regle + (S.conquises.includes(x.id) ? ' Ville conquise.' : ' La conquérir : revenus +15 % pour toujours.') : `S'ouvre à la génération ${x.gen}.`;
        v.append(l.e);
      });
      const a = el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'Ce qui se transmet')), reste = el('p', { className: 'intro' });
      a.append(reste); majs.push(() => mettre(reste, `${S.heritage} points à dépenser. Les dépenser ne réduit pas ton bonus de revenus.`));
      D.ATOUTS.forEach((t) => { const b = bouton('Transmettre', agir(() => M.acheterAtout(S, t.id))), l = ligne('0', t.nom, b.b); B.sur(b.b, () => 'Bonus permanent, gardé à chaque génération et même en prison.' + (S.heritage >= M.coutAtout(S, t.id) || (S.atouts[t.id] || 0) >= t.max ? '' : '\nIl te manque des points d\'héritage : passe la main pour en gagner.'));
        l.p.textContent = t.texte;
        majs.push(() => { const n = S.atouts[t.id] || 0, c = M.coutAtout(S, t.id); mettre(l.num, String(n)); l.e.classList.toggle('zero', !n); b.maj(n >= t.max ? 'Au maximum' : `${c} point${c > 1 ? 's' : ''}`, n < t.max && S.heritage >= c); });
        a.append(l.e); });
      e.append(v, a); return { e, maj: () => majs.forEach((f) => f()) };
    } },

    carnet: { nom: 'Carnet', cle: () => S.aideCoupee + '|' + Object.keys(S.succes).length + '|' + (S.journal[0] ? S.journal[0].t + S.journal[0].texte : ''), faire() {
      const zone = el('textarea', { id: 'zone', spellcheck: false, 'aria-label': 'Code de sauvegarde' });
      const e = el('div', {}, el('h2', { className: 'titre' }, 'Dernières nouvelles'),
        S.journal.length ? el('ul', { className: 'journal' }, ...S.journal.slice(0, 12).map((j) => el('li', { className: ['bon', 'mauvais'].includes(j.ton) ? j.ton : '' }, j.texte))) : el('p', { className: 'intro doux' }, 'Rien à signaler. Commence par dealer.'),
        el('h2', { className: 'titre', style: 'margin-top:2rem' }, `Succès, ${Object.keys(S.succes).length} sur ${D.SUCCES.length}`), el('p', { className: 'doux intro' }, 'Chacun augmente tes revenus de 2 %.'),
        el('ul', { className: 'grille' }, ...D.SUCCES.map((s) => el('li', { className: S.succes[s.id] ? '' : 'non' }, el('b', {}, (S.succes[s.id] ? '★ ' : '') + s.nom), el('br'), s.texte))),
        el('h2', { className: 'titre', style: 'margin-top:2rem' }, 'Comment ça marche'), el('ul', { className: 'grille' }, ...G.RESUME.filter((r) => r.length < 3 || M.ouvert(S, r[1])).map((r) => [r[0], r[r.length - 1]]).map(([t, x]) => el('li', {}, el('b', {}, t), el('br'), x))),
        el('div', { className: 'actions', style: 'justify-content:start;margin-top:.8rem' }, S.aideCoupee ? simple('Réactiver les conseils', () => { S.aideCoupee = 0; sauver(); rafraichir(); }, 'Remet la barre de conseils en bas de l\'écran.') : simple('Revoir les conseils depuis le début', () => { S.aides = {}; sauver(); rafraichir(); }, 'Repasse les conseils que tu n\'as pas encore appliqués. Ta partie ne change pas.')),
        el('h2', { className: 'titre', style: 'margin-top:2rem' }, 'Sauvegarde'), el('p', { className: 'intro doux' }, 'La partie s\'enregistre seule dans ce navigateur. Pour changer d\'appareil, copie le code et colle-le là-bas.'), zone,
        el('div', { className: 'actions', style: 'justify-content:start;margin-top:.6rem' },
          simple('Afficher mon code', () => { zone.value = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); zone.select(); }, 'Écrit ta partie sous forme de texte dans le cadre, à copier ailleurs.'),
          simple('Charger ce code', () => { let N = null; try { N = M.charger(decodeURIComponent(escape(atob(zone.value.trim())))); } catch { /* code illisible */ }
            if (N) { S = N; nouvelle('Partie chargée.', 'bon'); sauver(); rafraichir(); } else nouvelle('Ce code est incomplet ou abîmé. Recopie-le en entier.', 'mauvais'); }, 'Remplace ta partie actuelle par celle du code collé dans le cadre.'),
          B.sur(sur('Effacer la partie', 'Tout effacer, vraiment', () => { effacer = true; localStorage.removeItem(CLE); location.reload(); }), () => 'Supprime tout, dynastie comprise, et recommence du début. Un second clic est demandé.')));
      return { e, maj() {} };
    } },
  };
  const simple = (t, f, aide) => { const b = bouton(t, f, true); b.maj('', true); return B.sur(b.b, () => aide); };
  // Effets d'une décision passée : ce qui dure encore, puis ce qui a joué sur le moment (sans montants, ils ont changé depuis).
  function effetHistorique(e) {
    const { sale, propre, chaleur, dossier, loyaute, ...dure } = e, l = [];
    if (sale || propre) l.push((sale || propre) > 0 ? 'argent gagné' : 'argent dépensé');
    if (dossier) l.push(dossier > 0 ? 'dossier alourdi' : 'dossier allégé');
    if (chaleur) l.push(chaleur > 0 ? 'chaleur en hausse' : 'chaleur en baisse');
    if (loyaute) l.push(loyaute > 0 ? 'lieutenants plus loyaux' : 'lieutenants moins loyaux');
    return [decrire(dure), l.length ? `Sur le moment : ${l.join(', ')}.` : ''].filter(Boolean).join(' ');
  }

  function promotion(majs) {
    if (S.rang >= 8) return el('div', { className: 'promo' }, el('p', {}, `${M.V[S.ville].nom} t'appartient. Continue à l'enrichir, ou passe la main dans l'onglet Dynastie.`));
    const suiv = D.RANGS[S.rang + 1], mil = D.MILIEUX[S.rang + 1], neuf = S.rang < S.rangMax ? [] : M.OUVERTURES.filter((o) => o.rang === S.rang + 1).map((o) => o.nom), reste = () => M.epreuves(S).find((x) => !x.ok);
    const b = bouton('Monter en grade', agir(() => { const r = reste(); if (r) { aller(r.onglet); return; }
      if (M.monter(S)) { nouvelle(`Te voilà ${suiv.nom.toLowerCase()}.${neuf.length ? ` Nouveau : ${neuf.join(', ')}.` : ''}`, 'bon'); aller('decisions'); sauver(); } }));
    B.sur(b.b, () => { const r = reste(); return r ? `Il te reste à faire : ${r.texte.toLowerCase()}. Ce bouton t'y emmène.` : `Te fait passer ${suiv.nom.toLowerCase()}. Tu gardes tout le reste, et tu devras prendre quelques décisions.${manque(M.coutRang(S), 'propre')}`; });
    const p = el('p', { className: 'doux' }), i = el('i'), liste = el('ul', { className: 'epreuves' }), lignes = M.epreuves(S).map(() => el('li')); liste.append(...lignes);
    majs.push(() => { const c = M.coutRang(S), r = reste(), d = M.debitBlanchi(S, M.revenu(S)) * (1 - M.commission(S));
      M.epreuves(S).forEach((x, k) => { if (!lignes[k]) return; lignes[k].className = x.ok ? 'fait' : ''; mettre(lignes[k], (x.ok ? 'Fait : ' : 'À faire : ') + x.texte.charAt(0).toLowerCase() + x.texte.slice(1) + (!x.ok && x.sur > 1 ? ` (${x.a} sur ${x.sur})` : '')); });
      i.style.width = Math.min(100, S.propre / c * 100) + '%';
      mettre(p, S.propre >= c ? (r ? `Tu as les ${arg(c)} propres. Termine la liste.` : 'Tu peux y aller.') : `Il faut ${arg(c)} propres.` + (d > 0 ? ` Encore ${duree((c - S.propre) / d)} à ce rythme.` : ''));
      if (r) b.maj('', true, 'Voir ce qu\'il reste'); else b.maj(arg(c) + ' propres', S.propre >= c, 'Monter en grade'); });
    return el('div', { className: 'promo', 'data-aide': 'promo' }, el('div', {}, el('h2', {}, `Prochain grade : ${suiv.nom.toLowerCase()}`), el('p', {}, `Ouvre ${[mil ? 'le milieu « ' + mil.nom.toLowerCase() + ' »' : 'le trône de la ville', ...neuf].join(', ')}.`), liste, p), b.b, el('div', { className: 'barre' }, i));
  }

  // ---- Patrons et fournisseurs --------------------------------------------
  function negociation(f, majs) {
    const n = S.facades[f.id] || 0, i = el('i'), etat = el('p', { className: 'doux' }), p0 = M.patron(S, f.id);
    const e = el('div', { className: 'nego', 'data-aide': f.id }, el('h3', {}, `${M.nomFacade(S, f)} ${n ? 'de plus, chez' : 'de'} ${p0.nom}`), el('p', {}, p0.temper.indice + (M.ouvert(S, 'carte') ? ` La boutique est à ${M.gestion.nomLieu(S, f.id)}.` : '')), etat, el('div', { className: 'barre' }, i));
    const actions = el('div', { className: 'actions' });
    M.N.MOYENS.forEach((m) => {
      const b = bouton(m.nom, agir(() => { const r = M.negocier(S, f.id, m.id, rng); if (r) { annoncer(r); sauver(); } }), m.id === 'menacer');
      B.sur(b.b, () => { const p = M.patron(S, f.id); return m.texte + (p.dernier === m.id ? '\nDéjà utilisé la dernière fois : deux fois moins efficace.' : '') + (p.pret > S.t ? `\nLaisse-lui ${duree(p.pret - S.t)} pour réfléchir.` : manque(M.coutNego(S, f.id, m.id), m.bourse)); });
      majs.push(() => { const c = M.coutNego(S, f.id, m.id); b.maj(c ? arg(c) + (m.bourse === 'propre' ? ' propres' : '') : 'gratuit, risqué', M.patron(S, f.id).pret <= S.t && S[m.bourse] >= c); });
      actions.append(b.b);
    });
    majs.push(() => { const p = M.patron(S, f.id); mettre(etat, `Réticence ${Math.max(0, Math.round(p.r))} sur 100.${p.pret > S.t ? ` Réfléchit encore ${duree(p.pret - S.t)}.` : ' À 0, l\'affaire est à toi.'}${n ? ` Tu as déjà ${n} niveaux dans cette activité.` : ''}`); i.style.width = p.r + '%'; });
    e.append(actions); return e;
  }
  function ficheFournisseur(p, majs) {
    const f0 = M.fournisseur(S, p.id), etat = el('p'), i = el('i'), actions = el('div', { className: 'actions' });
    const e = el('div', { className: 'nego' }, el('h3', {}, maj1(M.nomProduit(S, p.id).replace(/^(de la |de l'|du |des )/, '')) + ' : ' + f0.nom), el('p', { className: 'doux' }, maj1(f0.type.nom) + '. ' + f0.type.texte), etat, el('div', { className: 'barre' }, i));
    const f = () => M.fournisseur(S, p.id), attente = () => f().pret > S.t ? `\nIl faut attendre ${duree(f().pret - S.t)}.` : '';
    [['cadeau', 'Offrir un cadeau', () => `Confiance +${Math.round(12 * f().type.cadeau)}. Plus il a confiance, mieux il te sert.` + manque(M.coutFournisseur(S, p.id, 'cadeau'), 'sale')],
      ['negocier', 'Négocier le prix', () => `${Math.round(f().rel)} % de chances (sa confiance) d'obtenir 10 % de revenus en plus sur ce produit. Un refus coûte 15 de confiance.` + attente()],
      ['menacer', 'Le menacer', () => `20 % de revenus en plus d'un coup, mais confiance −20. ${Math.round(f().type.risque * 100)} % de risque que ça tourne mal : confiance −40, chaleur et dossier en hausse.` + attente()],
      ['changer', 'En changer', () => 'Un autre fournisseur, avec un autre caractère. Tu repars à 40 de confiance et tu perds les remises obtenues.' + manque(M.coutFournisseur(S, p.id, 'changer'), 'propre')]].forEach(([g, nom, aide]) => {
      const b = bouton(nom, agir(() => { const r = M.gererFournisseur(S, p.id, g, rng); if (r) { annoncer(r); sauver(); } }), g !== 'cadeau'); B.sur(b.b, aide); actions.append(b.b);
      majs.push(() => { const c = M.coutFournisseur(S, p.id, g), x = f(), libre = x.pret <= S.t && x.marge < M.MARGE_MAX && x.rel >= 15;
        b.maj(g === 'negocier' ? (x.marge >= M.MARGE_MAX ? 'remise maximale' : Math.round(x.rel) + ' % de chances') : g === 'menacer' ? 'risqué' : arg(c) + (g === 'changer' ? ' propres' : ''),
          g === 'cadeau' ? x.rel < 100 && S.sale >= c : g === 'changer' ? S.propre >= c : libre); });
    });
    majs.push(() => { const x = f(), stop = M.coupe(S, p.id); i.style.width = x.rel + '%'; etat.className = stop ? 'mauvais' : '';
      mettre(etat, stop ? 'Il a coupé les livraisons : ce produit ne rapporte plus rien. Offre-lui un cadeau, ou changes-en.' : `Confiance ${Math.round(x.rel)} sur 100, remise ${x.marge * 10} %. Revenus de ce produit ×${M.effetFournisseur(S, p.id).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}.`); });
    e.append(actions); return e;
  }

  // ---- Carte -------------------------------------------------------------
  const D_CLANS = M.G.CLANS, Z = M.Z;
  const occupant = (o) => o === 'moi' ? 'À toi' : o ? Z.clan(o).nom : 'À personne';
  const svg = (tag, attrs, ...enfants) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.append(...enfants); return e; };
  const effetLieu = (f) => ({ 1.25: 'Il blanchit 25 % de plus, car la zone est à toi.', 0.6: 'Il blanchit 40 % de moins : le clan qui tient la zone se sert.', 1: 'Prends la zone et il blanchira 25 % de plus.' })[M.gestion.lieu(S, f)];
  function gererZone(fiche, i, majs) {
    const E = M.gestion, x = S.amenages[i], h = E.chef(S, i), valeur = (id, n) => { const v = E.effetZone(S, i, id, n) * 100; return E.a(id).dit(Math.round(v)); };
    fiche.append(el('h3', { className: 'sous' }, 'Aménagement'), el('p', {}, x ? `${E.a(x.t).nom}, niveau ${x.n} sur ${M.E.NIVEAU_MAX} : ${valeur(x.t, x.n)}.` : 'Rien encore. Choisis ce que cette zone t\'apporte, un seul aménagement à la fois.'));
    const act = el('div', { className: 'actions gauche' });
    M.E.AMENAGEMENTS.forEach((m) => {
      const n = x && x.t === m.id ? x.n : 0, b = bouton(n ? 'Améliorer' : m.nom, agir(() => { E.amenager(S, i, m.id); sauver(); }), !!x && !n);
      if (n >= M.E.NIVEAU_MAX) return;
      B.sur(b.b, () => `${m.nom}, niveau ${n + 1} : ${valeur(m.id, n + 1)}.${E.bonusLieu(i, m.id) > 1 ? ' Quartier idéal : effet +50 %.' : ''}${x && !n ? '\nRemplace l\'aménagement actuel, qui est perdu.' : ''}${manque(E.coutAmenager(S, n), 'propre')}`);
      majs.push(() => { const c = E.coutAmenager(S, n); b.maj(arg(c) + ' propres', S.propre >= c); }); act.append(b.b);
    });
    fiche.append(act, el('h3', { className: 'sous' }, 'Responsable'), el('p', {}, h ? `${M.H[h].nom} tient la zone : défense +40 %, aménagement +50 %.` : Object.keys(S.hommes).length ? 'Personne. Un lieutenant en poste renforce la zone, mais n\'aide plus aux attaques.' : 'Recrute un lieutenant dans Équipe pour lui confier une zone.'));
    const gens = el('div', { className: 'actions gauche' });
    if (h) { const b = bouton('Rappeler ' + M.H[h].nom, agir(() => { E.rappeler(S, h); sauver(); }), true); B.sur(b.b, () => 'Il redevient libre et ajoute 8 % de force à tes attaques.'); gens.append(b.b); }
    else Object.keys(S.hommes).forEach((id) => { const p = E.poste(S, id), b = bouton('Nommer ' + M.H[id].nom, agir(() => { E.nommer(S, id, i); sauver(); }), true); b.maj(p < 0 ? 'libre' : 'tient ' + E.nomZone(S, p), true);
      B.sur(b.b, () => `Défense de la zone +40 %, aménagement +50 %. Libre, il ajoute 8 % de force aux attaques.${p < 0 ? '' : '\nIl quittera ' + E.nomZone(S, p) + '.'} Si la zone tombe, il perd 15 de loyauté.`); gens.append(b.b); });
    fiche.append(gens);
  }
  function contrats(majs) {
    const E = M.gestion, s = el('section', { className: 'bloc', 'data-aide': 'contrats' }, el('h2', { className: 'titre' }, 'Les contrats'), el('p', { className: 'intro doux' }, 'Les clans ont du travail. Un contrat rempli paie et améliore vos relations de 12 points ; un contrat raté les abîme de 8. Un seul à la fois. Le temps s\'arrête en ton absence.'));
    const paie = (g) => g.sale ? arg(g.sale * M.revenuBase(S)) : g.propre ? arg(g.propre * 0.4 * M.revenuBase(S)) + ' propres' : g.hommes ? g.hommes + ' hommes' : `dossier −${g.dossier}`;
    if (S.contrat) { const c = S.contrat, d = E.CONTRATS[c.id], l = ligne('', d.texte(S, c)); majs.push(() => { if (S.contrat) mettre(l.p, `En cours pour ${Z.clan(c.de).nom.replace(/^L/, 'l')}. ${d.tenir ? 'À tenir encore' : 'Il te reste'} ${duree(c.fin - S.t)}. Paie : ${paie(d.gain)}.`); }); s.append(l.e); }
    S.offres.forEach((c, k) => { const d = E.CONTRATS[c.id], b = bouton('Accepter', agir(() => { E.accepter(S, k); sauver(); })), l = ligne('', d.texte(S, c), b.b);
      B.sur(b.b, () => `${d.tenir ? 'Il faut tenir' : 'Tu as'} ${duree(d.duree)}. ${c.id === 'coup' ? 'Vérifie que le coup choisi dure moins longtemps. ' : ''}${S.contrat ? '\nTermine d\'abord le contrat en cours.' : ''}`);
      majs.push(() => { mettre(l.p, `Pour ${Z.clan(c.de).nom.replace(/^L/, 'l')}. Paie : ${paie(d.gain)}.`); b.maj(duree(d.duree), !S.contrat); }); s.append(l.e); });
    const p = el('p', { className: 'doux' }); s.append(p); majs.push(() => mettre(p, `${S.offres.length ? 'D\'autres offres' : 'De nouvelles offres'} dans ${duree(Math.max(0, S.prochainesOffres - S.t))}.`));
    return s;
  }
  function faireCarte() {
    const majs = [], zones = M.G.carte(S.ville), plan = svg('svg', { viewBox: '-6 -6 612 412', role: 'group', 'aria-label': 'Carte de la ville' });
    zones.forEach((z, i) => {
      const o = S.zones[i].o, g = svg('g', { class: `zone ${o || 'libre'}${i === zoneVue ? ' vue' : ''}${S.attaque && S.attaque.zone === i ? ' assiegee' : ''}`, role: 'button', tabindex: 0 });
      const force = svg('text', { x: z.centre[0], y: z.centre[1] + 13, class: 'force' });
      g.append(svg('polygon', { points: z.poly.map((p) => p.map((v) => v.toFixed(1)).join()).join(' ') }), svg('text', { x: z.centre[0], y: z.centre[1] - 6 }, z.nom), force);
      if (o) g.append(svg('text', { x: z.centre[0], y: z.centre[1] + 31, class: 'force' }, o === 'moi' ? 'Toi' + (S.amenages[i] ? ', ' + M.gestion.a(S.amenages[i].t).court : '') : Z.clan(o).court));
      const voir = () => { zoneVue = i; rafraichir(); };
      g.addEventListener('click', voir);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); voir(); $('contenu').querySelector('.zone.vue').focus(); } });
      majs.push(() => { const f = Math.round(S.zones[i].f); mettre(force, f + ' hommes'); g.setAttribute('aria-label', `${z.nom}, ${occupant(S.zones[i].o)}, ${f} hommes`); });
      plan.append(g);
    });
    const etat = el('p', { className: 'intro' }), e = el('div', { 'data-aide': 'carte' }, el('h2', { className: 'titre' }, 'Toute la ville, ou rien'), etat);
    majs.push(() => { const n = Z.controlees(S), a = Z.allie(S), b = M.zonesRequises(S);
      mettre(etat, `Tu contrôles ${n} zone${n > 1 ? 's' : ''} sur 12${a ? `, dont ${Z.zonesDe(S, a.id)} par ton allié` : ''}. ${S.rang >= 8 ? (n < 12 ? 'Tu es parrain, mais des zones t\'échappent.' : 'La ville est à toi. Encore faut-il la garder.') : `Il en faut ${b} pour devenir ${D.RANGS[S.rang + 1].nom.toLowerCase()}, et les 12 pour être parrain.`}`); });
    if (S.attaque) { const al = el('p', { className: 'alerte' }); e.append(al); majs.push(() => { if (S.attaque) mettre(al, `${Z.clan(S.attaque.de).nom} attaquent ${zones[S.attaque.zone].nom} dans ${duree(S.attaque.fin - S.t)} avec ${S.attaque.force} hommes. Chances de tenir : ${pct(Z.chanceTenir(S))}. Envoie des renforts, ou signe une trêve.`); }); }
    e.append(el('div', { className: 'plan' }, plan), el('ul', { className: 'legende' }, ...[['moi', 'Toi'], ...D_CLANS.map((c) => [c.id, c.nom]), ['libre', 'À personne']].map(([c, t]) => el('li', {}, el('i', { className: c }), t))));

    // la zone choisie
    const z = zones[zoneVue], ici = S.zones[zoneVue], q = M.Q[z.type], fiche = el('section', { className: 'bloc fiche', 'data-aide': 'zone' }, el('h2', {}, z.nom), el('p', { className: 'doux' }, `${occupant(ici.o)}. Clientèle : ${q.texte.charAt(0).toLowerCase() + q.texte.slice(1)}`)), info = el('p'), actions = el('div', { className: 'actions' });
    const boutiques = M.gestion.commerces(zoneVue).filter((f) => M.F[f].rang <= S.rang).map((f) => M.nomFacade(S, M.F[f]).toLowerCase());
    if (boutiques.length) fiche.append(el('p', { className: 'doux' }, `Commerce ici : ${boutiques.join(', ')}. ${effetLieu(M.gestion.commerces(zoneVue)[0])}`));
    fiche.append(info, actions);
    if (ici.o === 'moi' && M.ouvert(S, 'zones')) gererZone(fiche, zoneVue, majs);
    const action = (nom, f, aide, creux) => { const b = bouton(nom, agir(() => { f(); sauver(); }), creux); B.sur(b.b, aide); actions.append(b.b); return b; };
    if (ici.o === 'moi') {
      const plus = action('Envoyer 5 hommes', () => Z.deplacer(S, zoneVue, 5), () => 'Fait passer jusqu\'à 5 hommes de ta réserve à la défense de cette zone.'), moins = action('En rappeler 5', () => Z.deplacer(S, zoneVue, -5), () => 'Ramène jusqu\'à 5 hommes en réserve, pour attaquer ailleurs. Il en reste toujours un.', true);
      majs.push(() => { mettre(info, `${Math.round(ici.f)} hommes la défendent. ${S.attaque && S.attaque.zone === zoneVue ? '' : 'Elle ajoute 6 % à tous tes revenus.'}`); plus.maj('', S.troupes >= 1); moins.maj('', ici.f > 1); });
    } else {
      const att = action('Attaquer', () => annoncer(Z.attaquer(S, zoneVue, rng)), () => Z.empeche(S, zoneVue) || `Envoie toute ta réserve (${S.troupes} hommes). Une victoire coûte des hommes, une défaite plus de la moitié. Fait monter la chaleur${ici.o ? ' et fâche le clan' : ''}.${S.troupes < 1 ? '\nTu n\'as personne en réserve.' : S.pretAttaque > S.t ? `\nTes hommes soufflent encore ${duree(S.pretAttaque - S.t)}.` : ''}`);
      majs.push(() => { const r = Z.empeche(S, zoneVue), a = Z.renfortAllie(S, zoneVue); mettre(info, r || `${Math.round(ici.f)} hommes la tiennent. Avec tes ${S.troupes} hommes en réserve${a ? ` et ${Math.round(a)} de ton allié` : ''}, tu as ${pct(Z.chance(S, zoneVue))} de chances de la prendre.`); att.maj(r ? '' : pct(Z.chance(S, zoneVue)) + ' de chances', !r && S.troupes >= 1 && S.pretAttaque <= S.t); });
      if (!ici.o) { const ra = action('Acheter la zone', () => annoncer(Z.racheter(S, zoneVue)), () => 'Paie les commerçants et les gardiens : pas de bagarre, pas de police.' + (Z.aPortee(S, zoneVue) ? manque(Z.coutZone(S), 'sale') : '\nTrop loin : il faut tenir une zone voisine.'), true); majs.push(() => ra.maj(arg(Z.coutZone(S)), Z.aPortee(S, zoneVue) && S.sale >= Z.coutZone(S))); }
    }
    // les hommes
    const armee = el('p', { className: 'intro doux' }), recrue = el('div', { className: 'actions gauche' });
    [1, 5, 20].forEach((n) => { const b = bouton(`Engager ${n}`, agir(() => { Z.engager(S, n); sauver(); }), n > 1); B.sur(b.b, () => `${n} homme${n > 1 ? 's' : ''} de plus en réserve, prêts à attaquer ou à défendre. Au-delà des dix premiers, chaque homme coûte aussi 0,2 % de tes revenus.${manque(Z.coutHommes(S, n), 'sale')}`); recrue.append(b.b); majs.push(() => b.maj(arg(Z.coutHommes(S, n)), S.sale >= Z.coutHommes(S, n))); });
    majs.push(() => mettre(armee, `${S.troupes} en réserve, ${Math.round(Z.effectif(S) - S.troupes)} en défense. Leur solde te coûte ${parJour(M.revenuBase(S) * Z.solde(S) / (1 - Z.solde(S)))}.`));
    e.append(fiche, el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'Tes hommes de main'), armee, recrue));
    // les clans
    const dip = el('section', { className: 'bloc', 'data-aide': 'clans' }, el('h2', { className: 'titre' }, 'Les autres clans'));
    D_CLANS.forEach((c) => {
      const p = el('p'), i = el('i'), act = el('div', { className: 'actions' });
      if (!Z.zonesDe(S, c.id)) { dip.append(el('div', { className: 'nego' }, el('h3', {}, c.nom), el('p', { className: 'doux' }, 'Ils ne tiennent plus rien en ville.'))); return; }
      const lie = S.clans[c.id].allie;
      [['cadeau', 'Faire un cadeau', () => `Améliore vos relations de ${c.id === 'anciens' ? 18 : 12} points.`], ['treve', 'Signer une trêve', () => 'Personne n\'attaque l\'autre pendant huit minutes. Annule aussi l\'attaque en cours.'],
        lie ? ['absorber', 'Absorber le clan', () => 'Toutes leurs zones deviennent les tiennes, sans combat.'] : ['alliance', 'S\'allier', () => 'Leurs zones comptent avec les tiennes, tes revenus gagnent 10 % et ils t\'aident à attaquer leurs voisins.'],
        ['rompre', lie ? 'Rompre l\'alliance' : 'Rompre la trêve', () => 'Te rend libre d\'attaquer, mais vos relations s\'effondrent.']].forEach(([g, nom, aide]) => {
        const b = bouton(nom, agir(() => { annoncer(Z.negocierClan(S, c.id, g)); sauver(); }), g !== 'cadeau'); act.append(b.b);
        B.sur(b.b, () => { const r = Z.refusDiplo(S, c.id, g); return aide() + (r ? '\n' + r : g === 'rompre' ? '' : manque(Z.coutDiplo(S, g), 'sale')); });
        majs.push(() => { const r = Z.refusDiplo(S, c.id, g), k = Z.coutDiplo(S, g); if (g === 'rompre') b.b.hidden = !!r; b.maj(g === 'rompre' ? '' : arg(k), !r && S.sale >= k); });
      });
      majs.push(() => { const x = S.clans[c.id], n = Z.zonesDe(S, c.id); i.style.width = (x.rel + 100) / 2 + '%';
        mettre(p, `${n} zone${n > 1 ? 's' : ''}. Relations ${String(Math.round(x.rel)).replace('-', '−')} (de −100 à 100), ${x.allie ? 'alliés' : Z.enTreve(S, c.id) ? 'trêve encore ' + duree(x.treve - S.t) : x.rel >= 30 ? 'en paix' : x.rel >= 0 ? 'méfiants' : 'hostiles'}.`); });
      dip.append(el('div', { className: 'nego' }, el('h3', {}, el('i', { className: 'pastille ' + c.id }), c.nom), el('p', { className: 'doux' }, c.texte), p, el('div', { className: 'barre' }, i), act));
    });
    if (M.ouvert(S, 'clans')) e.append(dip); return { e, maj: () => majs.forEach((f) => f()) };
  }

  // ---- Procès et cellule -------------------------------------------------
  const JUSTICE = {
    proces: () => el('div', { className: 'verdict' }, el('h2', { className: 'titre' }, 'La cour, levez-vous'), el('p', { className: 'intro' }, 'Ton dossier est complet. Trois cents pages, avec ta photo sur la première. Il te reste une chose à décider.'),
      el('div', { className: 'choix' }, ...X.PROCES.map((c) => { const p = M.chanceProces(S, c.id), imp = c.id === 'livrer' && !M.moinsFidele(S), h = c.id === 'livrer' && !imp ? ` Ce serait ${M.H[M.moinsFidele(S)].nom}.` : '';
        const b = el('button', { type: 'button', clic: agir(() => { const r = M.plaider(S, c.id, rng); if (r) nouvelle(r.libre ? 'Relaxé. Ton dossier retombe à 40.' : 'Condamné.', r.libre ? 'bon' : 'mauvais'); sauver(); }) }, el('b', {}, c.nom), el('span', {}, imp ? 'Tu n\'as personne à livrer.' : (p ? `${Math.round(p * 100)} % de chances d'être relaxé. ` : '') + c.texte + h));
        pouvoir(b, !imp); return b; }))),
    cellule() {
      const R = M.restes(S), noms = R.fideles.map((h) => M.H[h].nom), k = Object.keys(R.contacts).length;
      return el('div', { className: 'verdict' }, el('h2', { className: 'titre' }, 'Neuf mètres carrés'), el('p', { className: 'intro' }, 'Tes affaires, tes façades, tes zones, ton argent et ton grade sont perdus. ' +
        (noms.length ? `Dehors, ${noms.join(', ')} ${noms.length > 1 ? 't\'attendent, et chacun t\'a gardé une zone' : 't\'attend, et t\'a gardé une zone'}. ` : 'Dehors, personne ne t\'attend. ') +
        (k ? `${k} de tes contacts ${k > 1 ? 'décrochent' : 'décroche'} encore. ` : '') + (R.heritage ? `Ta famille gagne ${R.heritage} points d'héritage. ` : '') + 'Et la ville se souvient de toi : revenus ×2 jusqu\'à retrouver ton ancien grade.'),
        el('h2', { style: 'margin-bottom:.7rem' }, 'Comment passes-tu ta peine ?'), el('div', { className: 'choix' }, ...X.CELLULE.map((c) => el('button', { type: 'button', clic: agir(() => { const N = M.purger(S, c.id, rng); if (N) { S = N; onglet = 'affaires'; nouvelle(S.journal[0].texte, S.journal[0].ton); sauver(); } }) }, el('b', {}, c.nom), el('span', {}, (c.p ? chances(c.p) + '. ' : '') + c.texte)))));
    },
  };

  // ---- Boucle d'affichage ------------------------------------------------
  function aller(id) { onglet = id; rafraichir(); $('contenu').scrollTop = 0; }
  const boutonsOnglets = {};
  const AIDE_ONGLETS = {
    affaires: 'Achète et améliore ce qui te rapporte de l\'argent sale, et monte en grade.',
    carte: 'Conquiers la ville zone par zone, défends-la et négocie avec les autres clans.',
    produits: 'Choisis quoi vendre dans chaque quartier, selon ses clients.',
    decisions: 'Les choix imposés par chaque grade. Le chiffre indique combien t\'attendent.',
    facades: 'Transforme ton argent sale en argent propre, avec des commerces ou des placements.',
    equipe: 'Lance des coups et recrute des lieutenants.',
    arsenal: 'Arme tes hommes et achète des véhicules pour la guerre, les coups et la contrebande.',
    police: 'Fais baisser la chaleur et ton dossier, et achète des contacts.',
    dynastie: 'Passe la main à un héritier, change de ville et dépense tes points d\'héritage.',
    carnet: 'Dernières nouvelles, succès, règles du jeu et sauvegarde.',
  };
  function preparer() {
    const nav = $('onglets');
    for (const [id, v] of Object.entries(VUES)) {
      const sup = el('sup'), b = el('button', { type: 'button', role: 'tab', id: 'o-' + id, 'aria-controls': 'contenu', clic: () => aller(id) }, v.nom, sup);
      B.sur(b, () => AIDE_ONGLETS[id]); boutonsOnglets[id] = { b, sup }; nav.append(b);
    }
    nav.addEventListener('keydown', (e) => {
      const ids = Object.keys(VUES).filter((x) => G.ongletVisible(S, x)), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return; e.preventDefault(); aller(ids[(ids.indexOf(onglet) + d + ids.length) % ids.length]); boutonsOnglets[onglet].b.focus();
    });
    B.sur($('deal'), () => `Chaque clic rapporte ${arg(M.gainDeal(S))} d'argent sale. Ce montant grandit avec tes revenus et ce que tu vends dans ton premier quartier. Cliquer sur la ville marche aussi.`);
    B.sur($('sale'), () => 'Argent sale : ce que tes affaires et tes deals rapportent. Il achète des affaires et des commerces.');
    B.sur($('debit'), () => { const rev = M.revenu(S); return `Ce qui entre vraiment dans ta caisse sale chaque jour : ${arg(rev * M.ECO.JOUR)} de revenus, moins ${arg(M.debitBlanchi(S, rev) * M.ECO.JOUR)} envoyés au blanchiment. Un jour de jeu dure ${M.ECO.JOUR} secondes.`; });
    B.sur($('propre'), () => { const l = M.debitBlanchi(S, M.revenu(S)) * (1 - M.commission(S)); return `Argent propre : il paie les grades, les améliorations, les lieutenants et la police. ${l > 0 ? `Tu en gagnes ${parJour(l)}.` : 'Il te faut un commerce pour en gagner.'}`; });
    B.sur($('j-chaleur'), () => `L'attention de la police. Elle se dirige vers ${Math.round(M.cibleChaleur(S))}. À 100, descente : une part de ta caisse saisie, un milieu fermé deux minutes et ton dossier qui grossit.\nPour la baisser : style discret, contacts, marchandise plus douce.`);
    B.sur($('j-dossier'), () => 'Les preuves contre toi. Descentes, échecs et mauvais choix le remplissent. À 100, procès, et peut-être la prison.\nPour le baisser : garde la chaleur sous 35, ou fais disparaître des pièces dans l\'onglet Police.');
    const deal = (ev) => { if (S.justice) return; const g = M.dealer(S), r = $('scene').getBoundingClientRect(), f = el('span', {}, '+' + arg(g));
      const cx = ev.clientX ? ev.clientX - r.left : r.width / 2, cy = ev.clientY ? ev.clientY - r.top : r.height * 0.75;
      f.style.left = Math.min(r.width - 90, Math.max(8, cx - 20)) + 'px'; f.style.top = cy - 40 + 'px';
      if ($('flottants').childElementCount < 25) { $('flottants').append(f); setTimeout(() => f.remove(), 900); } rafraichir(); };
    $('deal').addEventListener('click', deal); $('ville').addEventListener('click', deal);
  }
  // ---- Conseil -----------------------------------------------------------
  let cleGuide = '';
  function montrer(c) {
    if (c.onglet && onglet !== c.onglet) aller(c.onglet);
    const e = ['deal', 'appel', 'j-chaleur', 'j-dossier'].includes(c.cible) ? $(c.cible) : $('contenu').querySelector(`[data-aide=${c.cible}]`);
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
  let cleAppel = '';
  function majAppel() {
    const v = S.justice ? null : S.evenement, cle = v ? v.id + v.homme + S.prochainEvt : '';
    if (cle === cleAppel) return; cleAppel = cle;
    if (!v) { $('appel').replaceChildren(); return; }
    const d = M.defEvt(v.id);
    $('appel').replaceChildren(el('div', { className: 'appel' }, el('h2', {}, M.texteEvt(S, d.qui)), el('p', {}, M.texteEvt(S, d.texte)),
      el('div', { className: 'choix' }, ...d.choix.map((c, i) => B.sur(el('button', { type: 'button', clic: agir(() => { annoncer(M.choisir(S, i, rng)); sauver(); }) }, el('b', {}, c.nom), c.p ? el('span', {}, chances(c.p) + ', un échec alourdit ton dossier') : null), () => consequences(c))))));
  }
  function jauge(id, v, seuil) { const j = $(id); mettre(j.querySelector('b'), Math.round(v) + ' / 100'); j.querySelector('u').style.width = v + '%'; j.classList.toggle('danger', v >= seuil); }
  function rafraichir() {
    const doc = document.documentElement; if (doc.dataset.ville !== S.ville) doc.dataset.ville = S.ville;
    const rev = M.revenu(S), lav = M.debitBlanchi(S, rev), v = M.V[S.ville], mult = M.multEffets(S);
    mettre($('rang'), S.justice === 'cellule' ? 'Détenu' : S.justice ? 'Accusé' : D.RANGS[S.rang].nom);
    mettre($('lieu'), `${v.nom}, ${v.annee}, jour ${1 + Math.floor(S.t / M.ECO.JOUR)}` + (S.generation > 1 ? `, génération ${S.generation}` : ''));
    mettre($('sale'), arg(S.sale));
    mettre($('debit'), `+${parJour(rev - lav)}` + (mult !== 1 ? ` (×${mult.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} en ce moment)` : '') + (M.retour(S) > 1 ? ', retour en ville ×2' : ''));
    mettre($('propre'), `${arg(S.propre)} propres`);
    mettre($('deal'), S.justice ? 'Tu ne deales plus rien ici' : `Dealer ${M.nomProduit(S, M.vendu(S, M.quartiers(S)[0].id))}, +${arg(M.gainDeal(S))}`); $('deal').disabled = !!S.justice;
    for (const [id, quoi] of [['j-chaleur', 'chaleur'], ['j-dossier', 'dossier'], ['propre', 'propre'], ['debit', 'debit']]) $(id).style.display = G.visible(S, quoi) ? '' : 'none';
    jauge('j-chaleur', S.chaleur, 75); jauge('j-dossier', S.dossier, 60);
    document.title = `${arg(S.sale)} | Empire du crime`;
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
    vue.maj(); majAppel(); majGuide(); B.rafraichir();
  }

  // ---- Temps et sauvegarde -----------------------------------------------
  function sauver() { if (effacer) return; try { localStorage.setItem(CLE, JSON.stringify({ ...S, quand: Date.now() })); } catch { nouvelle('Ce navigateur refuse d\'enregistrer la partie. Copie ton code dans le carnet avant de fermer.', 'mauvais'); } }
  function retourAbsence(dt) {
    const g = M.absence(S, dt, rng);
    if (g && g.sale > 0) nouvelle(`Absent ${duree(dt)} : ${arg(g.sale)} sales et ${arg(g.propre)} propres t'attendaient.`, 'bon');
  }
  function avancer() {
    const t = Date.now(); let dt = Math.max(0, (t - dernier) / 1000); dernier = t;
    if (dt > 300) retourAbsence(dt);
    else while (dt > 0) { const pas = Math.min(1, dt); dt -= pas; const tete = S.journal[0], r = M.tick(S, pas, rng);
      if (S.journal[0] !== tete) nouvelle(S.journal[0].texte, S.journal[0].ton); if (S.justice || r.descente) sauver(); }
    rafraichir();
  }
  function demarrer() {
    let brut = null; try { brut = localStorage.getItem(CLE); } catch { /* stockage interdit */ }
    S = (brut && M.charger(brut)) || M.nouveau();
    nouvelle(brut ? 'Content de te revoir.' : 'Bienvenue. Tout le monde commence en bas.');
    if (brut) { try { const q = JSON.parse(brut).quand, dt = (Date.now() - q) / 1000; if (dt > 30) retourAbsence(dt); } catch { /* sauvegarde illisible */ } }
    B.init(() => { if (S.aides.bulles !== 2) G.passer(S, 'bulles'); }); preparer(); document.documentElement.dataset.ville = S.ville; window.Scene.init($('ville')); rafraichir();
    dernier = Date.now(); setInterval(avancer, 200); setInterval(sauver, 10000);
    addEventListener('pagehide', sauver); document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); });
    let prec = 0; const image = (t) => { if (t - prec > 90) { prec = t; window.Scene.dessiner(S, t); } requestAnimationFrame(image); }; requestAnimationFrame(image);
  }
  demarrer();
})();
