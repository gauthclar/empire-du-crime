/* L'onglet « Équipe » : les coups en route, le travail pour les clans, les coups à préparer, et les lieutenants. */
(function (racine) {
  'use strict';
  const M = racine.Moteur, I = racine.Images, A = racine.Allures, D = M.D, E = M.gestion, O = M.coups, Z = M.Z, REGLES = M.O.REGLES;

  function creer({ etat, el, mettre, pouvoir, arg, duree, pct, manque, agir, bouton, ligne, illustrer, visage, face, vivant, annoncer, nouvelle, sauver }) {
    let ouvert = null; // le coup dont on règle les détails
    const court = (h) => M.H[h].nom.replace(/^Le /, 'le ').replace(/^Madame /, 'madame '), clan = (id) => Z.clan(id).nom.replace(/^L/, 'l'), haut = (t) => t[0].toUpperCase() + t.slice(1);
    const points = (x) => (x > 0 ? '+' : '−') + Math.round(Math.abs(x) * 100), chaud = (x) => `chaleur\u00a0+${Math.max(1, Math.round(M.police.chauffe(etat(), x)))}`, noir = (x) => `dossier\u00a0+${Math.max(1, Math.round(x * M.mods(etat()).preuve))}`;

    // ---- Un plan en quelques mots
    const style = (p) => haut([p.m === 'prevu' && p.qui ? '' : O.maniere(p.m).nom, p.qui ? 'avec ' + court(p.qui) : ''].filter(Boolean).join(', '));
    const chiffres = (d) => `${arg(d.butin)}, ${pct(d.chance)} de réussite`;
    const siOui = (d) => [[chaud(d.ok.chaleur), false], ...(d.propre ? [[`${arg(d.propre)} déjà propres`, true]] : []), ...(d.ok.loyaute ? [[`sa loyauté +${d.ok.loyaute}`, true]] : [])];
    const siNon = (d) => [[chaud(d.ko.chaleur), false], ...(d.ko.dossier ? [[noir(d.ko.dossier), false]] : []), ...(d.hommes ? [[`${d.hommes}\u00a0hommes perdus`, false]] : []), ...(d.ko.loyaute ? [[`sa loyauté −${-d.ko.loyaute}`, false]] : [])];
    const enClair = (l) => l.map(([t]) => t).join(', ');
    function talent(h) {
      const t = M.O.TALENTS[h], l = [];
      if (t.butin) l.push([`butin +${Math.round(100 * t.butin - 100)} %`, true]);
      if (t.chance) l.push([`réussite ${points(t.chance)} points`, t.chance > 0]);
      if (t.bruit) l.push([`chaleur et dossier −${Math.round(100 - 100 * t.bruit)} %`, true]);
      if (t.duree) l.push([`durée −${Math.round(100 - 100 * t.duree)} %`, true]);
      if (t.propre) l.push([`${Math.round(100 * t.propre)} % du butin ressort propre`, true]);
      if (t.muet) l.push(['si ça rate, rien au dossier', true]);
      return l;
    }

    // ---- Un coup en route : où ils en sont, et ce qui ne se passe pas comme prévu.
    // Le complice devant, puis des gens de la bande qu'on préfère ne pas reconnaître.
    const bande = (S, c) => [...(c.qui && S.hommes[c.qui] ? [c.qui] : []), ...Array.from({ length: c.m === 'force' ? 2 : 1 }, (_, k) => ({ ...A.passant(`coup${c.id}${k}`, S.ville), tete: ['bonnet', '#2a2a33'], lunettes: 'soleil' }))];
    function enRoute(c, majs) {
      const S = etat(), gens = el('span', { className: 'bande' }, ...bande(S, c).map((q) => visage(q, 38))), fait = el('i'), p = el('p'), reste = el('p', { className: 'doux' }), attend = O.attend(c), h = O.histoire(c);
      const e = el('section', { className: 'bloc fiche coup', ...(attend ? { 'data-aide': 'imprevu' } : {}) }, face(I.sceau(c.id), el('h2', {}, M.C[c.id].nom), p), el('div', { className: 'parcours', 'aria-hidden': 'true' }, fait, el('b'), I.sceau(c.id), el('b'), gens), reste);
      const la = () => etat().coups.find((x) => x.id === c.id);
      majs.push(() => { const S = etat(), x = la(); if (!x) return; const d = O.bilan(S, x), s = style(x), k = Math.max(0, Math.min(1, (S.t - x.debut) / (x.fin - x.debut)));
        mettre(p, `${s}${s ? '. ' : ''}${chiffres(d)}. Réussi : ${enClair(siOui(d))}. Raté : ${enClair(siNon(d))}.`); mettre(reste, `De retour dans ${duree(x.fin - S.t)}.`); gens.style.left = fait.style.width = (100 * k).toFixed(1) + '%'; });
      if (!h) return e;
      e.append(el('p', { className: 'alerte' }, el('b', {}, 'Un imprévu. '), h.t));
      if (!attend) { const r = h.choix[c.imp.r]; e.append(el('p', { className: 'doux' }, el('b', {}, r.nom + '. '), r.r)); return e; }
      const sans = vivant('p', { className: 'tout' });
      e.append(el('div', { className: 'choix' }, ...h.choix.map(({ nom, e: x }, i) => {
        const suite = vivant('span'), motif = el('span', { className: 'motif' }), b = el('button', { type: 'button', clic: agir(() => { annoncer(O.repondre(etat(), c.id, i)); sauver(); }) }, el('b', {}, nom), suite.e, motif);
        majs.push(() => { const S = etat(), k = la(); if (!k || !O.attend(k)) return; const d = O.bilan(S, k, x), prevu = O.bilan(S, k, {}), cout = O.cout(S, k, i), m = cout ? manque(cout, 'sale') : '', l = [];
          if (x.duree) l.push([`${duree(x.duree * (k.fin - k.debut))} de plus`, false]); if (cout) l.push(['−' + arg(cout), false]); if (x.chaleur) l.push([chaud(x.chaleur), false]); if (x.dossier) l.push([noir(x.dossier), false]);
          if (x.butin) l.push([`butin de ${arg(d.butin)}`, d.butin >= prevu.butin]); l.push([`${pct(d.chance)} de réussite`, d.chance >= prevu.chance]);
          suite.maj('', l); motif.hidden = !m; mettre(motif, m && haut(m) + '.'); pouvoir(b, !m); });
        b.refus = () => nouvelle(motif.textContent, 'mauvais'); return b;
      })), sans.e);
      majs.push(() => { const S = etat(), k = la(); if (!k || !O.attend(k)) return; const d = O.bilan(S, k), prevu = O.bilan(S, k, {}); sans.maj('Sans réponse, ils se débrouillent : ', [...(d.butin < prevu.butin ? [[`butin de ${arg(d.butin)}`, false]] : []), [`${pct(d.chance)} de réussite`, d.chance >= prevu.chance]], '.'); });
      return e;
    }

    // ---- Préparer : la manière, et qui y va. Le choix est gardé pour la fois suivante.
    function preparation(id, majs) {
      const S = etat(), e = el('div', { className: 'prepa' }), regler = (quoi) => agir(() => { if (O.preparer(etat(), id, quoi)) sauver(); }), presse = (b, oui) => b.setAttribute('aria-pressed', oui);
      e.append(el('h4', {}, 'Comment'), el('div', { className: 'choix manieres' }, ...M.O.MANIERES.map((a) => {
        const l = [vivant('span'), vivant('span'), vivant('span')], b = el('button', { type: 'button', clic: regler({ m: a.id }) }, el('b', {}, a.nom), ...l.map((x) => x.e));
        majs.push(() => { const S = etat(), p = O.plan(S, id), d = O.devis(S, id, { m: a.id, qui: p.qui }); presse(b, p.m === a.id); l[0].maj(`${chiffres(d)}, ${duree(d.duree).replace(/ /g, '\u00a0')}`); l[1].maj('Réussi : ', siOui(d)); l[2].maj('Raté : ', siNon(d)); });
        return b;
      })), el('h4', {}, 'Avec qui'));
      const gens = Object.keys(S.hommes);
      if (!O.choisitComplice(S)) { e.append(el('p', { className: 'doux' }, 'Encore un coup réussi, et un de tes lieutenants pourra venir. Chacun a son talent.')); return e; }
      if (!gens.length) { e.append(el('p', { className: 'doux' }, 'Tu n\'as pas encore de lieutenant. Chacun apporte un talent différent.')); return e; }
      const personne = el('button', { type: 'button', clic: regler({ qui: null }) }, el('span', {}, el('b', {}, 'Personne'), 'Tes hommes se débrouillent seuls.')); majs.push(() => presse(personne, !O.plan(etat(), id).qui));
      e.append(el('div', { className: 'choix complices' }, personne, ...gens.map((h) => {
        const t = vivant('span'), note = vivant('span', { className: 'motif' }), b = el('button', { type: 'button', clic: regler({ qui: h }) }, visage(h, 46), el('span', {}, el('b', {}, M.H[h].nom), t.e, note.e));
        t.maj('', talent(h));
        majs.push(() => { const S = etat(), r = O.refusComplice(S, h), zone = E.poste(S, h); if (!S.hommes[h]) return; presse(b, O.plan(S, id).qui === h); pouvoir(b, !r); note.e.hidden = !(r || zone >= 0 || S.hommes[h].loyaute < REGLES.doute);
          note.maj(r ? haut(r) + '.' : S.hommes[h].loyaute < REGLES.doute ? 'Loyauté basse : une fois sur quatre, la moitié du butin disparaît.' : zone >= 0 ? `${E.nomZone(S, zone)} n'a plus de responsable pendant ce temps.` : ''); });
        b.refus = () => nouvelle(`${M.H[h].nom} : ${O.refusComplice(etat(), h)}.`, 'mauvais'); return b;
      })));
      return e;
    }
    function coups(majs) {
      const S = etat(), s = el('section', { className: 'bloc', 'data-aide': 'coups' }, el('h2', { className: 'titre' }, 'Les coups'), el('p', { className: 'intro doux' }, 'Un gros gain d\'un seul tenant, après un peu d\'attente. Le lieutenant du milieu améliore les chances, même en restant chez lui. Un coup raté laisse des traces dans ton dossier. Ils continuent en ton absence.'));
      const bilan = vivant('p', { className: 'dernier' }); s.append(bilan.e);
      majs.push(() => { const x = etat().dernierCoup; bilan.e.hidden = !x; if (!x) return;
        const l = x.ok ? [['+' + arg(x.sale), true], ...(x.propre ? [[`+${arg(x.propre)} propres`, true]] : []), [chaud(x.chaleur), false]] : [[chaud(x.chaleur), false], ...(x.dossier ? [[noir(x.dossier), false]] : []), ...(x.hommes ? [[`${x.hommes}\u00a0hommes perdus`, false]] : [])];
        if (x.qui && M.H[x.qui]) l.push([`loyauté ${/^Le /.test(M.H[x.qui].nom) ? '' : 'de '}${court(x.qui).replace(/^le /, 'du ')} ${x.loyaute > 0 ? '+' : '−'}${Math.abs(x.loyaute)}`, x.loyaute > 0]); if (x.vole) l.push(['la moitié du butin a disparu', false]);
        bilan.maj(`Dernier coup, ${M.C[x.id].nom.replace(/^L/, 'l')} : ${x.ok ? 'réussi' : 'raté'}, `, l, '.'); });
      const lignes = [], poser = (id) => { ouvert = id; lignes.forEach((f) => f()); };
      D.COUPS.filter((c) => M.rangCoup(c.id) <= S.rang && !S.coups.some((x) => x.id === c.id)).reverse().forEach((c) => {
        let interne = []; const zone = el('div'), regle = () => ouvert === c.id && O.choisitManiere(etat());
        const partir = () => { if (M.lancerCoup(etat(), c.id)) { ouvert = null; sauver(); } }, motif = () => haut(O.refus(etat(), c.id)), libre = () => !O.refus(etat(), c.id);
        const b = bouton('Lancer', agir(partir)), r = bouton('Préparer', () => { poser(regle() ? null : c.id); interne.forEach((f) => f()); }, true), l = illustrer(ligne('', c.nom, r.b, b.b), I.sceau(c.id)); b.motif = motif;
        const fin = bouton('Lancer', agir(partir)); fin.motif = motif;
        // Le détail s'ouvre sous la ligne, sans rien refaire d'autre : le bouton garde le focus.
        lignes.push(() => { const oui = regle(); interne = []; r.b.setAttribute('aria-expanded', oui); const p = oui && preparation(c.id, interne); if (p) p.append(el('div', { className: 'actions gauche' }, fin.b)); zone.replaceChildren(...(p ? [p] : [])); b.b.hidden = oui; r.maj('', true, oui ? 'Fermer' : 'Préparer'); });
        majs.push(() => { const S = etat(), p = O.plan(S, c.id), d = O.devis(S, c.id, p), s = p.m === 'prevu' && !p.qui ? '' : style(p) + '. '; r.b.hidden = !O.choisitManiere(S);
          mettre(l.p, `${s}${chiffres(d)}. Réussi : ${enClair(siOui(d))}. Raté : ${enClair(siNon(d))}.`); [b, fin].forEach((x) => x.maj(duree(d.duree), libre())); interne.forEach((f) => f()); });
        s.append(el('div', { className: 'ligne-coup' }, l.e, zone));
      });
      lignes.forEach((f) => f()); return s;
    }

    // ---- Le travail pour les clans
    function contrats(majs) {
      const S = etat(), s = el('section', { className: 'bloc', 'data-aide': 'contrats' }, el('h2', { className: 'titre' }, 'Les contrats'), el('p', { className: 'intro doux' }, 'Les clans ont du travail. Un contrat rempli paie et améliore vos relations de 12 points ; un contrat raté les abîme de 8. Un seul à la fois. Le temps s\'arrête en ton absence.'));
      const paie = (g) => g.sale ? arg(g.sale * M.revenuBase(etat())) : g.propre ? arg(g.propre * 0.4 * M.revenuBase(etat())) + ' propres' : g.hommes ? g.hommes + ' hommes' : `dossier −${g.dossier}`;
      if (S.contrat) { const c = S.contrat, d = E.CONTRATS[c.id], l = illustrer(ligne('', d.texte(S, c)), visage(c.de)); majs.push(() => { const S = etat(); if (S.contrat) mettre(l.p, `En cours pour ${clan(c.de)}. ${d.tenir ? 'À tenir encore' : 'Il te reste'} ${duree(c.fin - S.t)}. Paie : ${paie(d.gain)}.`); }); s.append(l.e); }
      S.offres.forEach((c, k) => { const d = E.CONTRATS[c.id], b = bouton('Accepter', agir(() => { E.accepter(etat(), k); sauver(); })), l = illustrer(ligne('', d.texte(S, c), b.b), visage(c.de));
        b.motif = () => 'termine d\'abord l\'autre contrat';
        majs.push(() => { mettre(l.p, `Pour ${clan(c.de)}. Paie : ${paie(d.gain)}.`); b.maj(duree(d.duree), !etat().contrat); }); s.append(l.e); });
      const p = el('p', { className: 'doux' }); s.append(p); majs.push(() => { const S = etat(); mettre(p, `${S.offres.length ? 'D\'autres offres' : 'De nouvelles offres'} dans ${duree(Math.max(0, S.prochainesOffres - S.t))}.`); });
      return s;
    }

    // ---- Les lieutenants
    function lieutenants(majs) {
      const S = etat(), h = el('section', { className: 'bloc', 'data-aide': 'hommes' }, el('h2', { className: 'titre' }, 'Les lieutenants'), el('p', { className: 'intro doux' }, 'Chacun multiplie les revenus de son milieu selon sa loyauté, qui s\'use avec le temps. Sous 25, il écoute d\'autres offres. À 50 ou plus, il t\'attendra si tu vas en prison.'));
      D.HOMMES.forEach((x) => {
        const la = S.hommes[x.id], r = M.rangHomme(x.id);
        if (r > S.rang + 1 && !la) return;
        const b = la ? bouton('Verser une prime', agir(() => M.prime(etat(), x.id)), true) : bouton('Recruter', agir(() => M.recruter(etat(), x.id)));
        const l = illustrer(ligne('', x.nom, b.b), visage(x.id)); l.e.classList.toggle('inconnu', !la);
        b.motif = () => { const S = etat(); return S.hommes[x.id] ? (S.hommes[x.id].loyaute >= 100 ? 'sa loyauté est déjà au maximum' : manque(M.coutPrime(S), 'propre')) : r > S.rang ? '' : manque(M.coutHomme(S, x.id), 'propre'); };
        const don = () => (O.choisitComplice(etat()) ? ` Son talent sur un coup : ${enClair(talent(x.id))}.` : '');
        const ou = (S) => { const c = S.coups.find((k) => k.qui === x.id), z = E.poste(S, x.id); return c ? ` Sur un coup, de retour dans ${duree(c.fin - S.t)}.` : z >= 0 ? ` Tient ${E.nomZone(S, z).replace(/^Le /, 'le ').replace(/^La /, 'la ').replace(/^Les /, 'les ')}.` : ''; };
        majs.push(() => { const S = etat(), o = S.hommes[x.id];
          if (o) { l.e.classList.remove('sans'); mettre(l.num, String(Math.round(o.loyaute))); l.num.className = 'n' + (o.loyaute < 25 ? ' mauvais' : ''); mettre(l.p, `${M.M[x.milieu].nom} +${Math.round(o.loyaute / 2)} %, loyauté ${Math.round(o.loyaute)} sur 100.${ou(S)} ${x.texte}${don()}`); b.maj('loyauté +10, ' + arg(M.coutPrime(S)) + ' propres', S.propre >= M.coutPrime(S) && o.loyaute < 100); }
          else { mettre(l.p, `${M.M[x.milieu].nom} : +${Math.round(M.LOYAUTE / 2)} % de revenus dès son arrivée. ${x.texte}${don()}`); b.maj(r > S.rang ? M.auGrade(r) : arg(M.coutHomme(S, x.id)) + ' propres', r <= S.rang && S.propre >= M.coutHomme(S, x.id)); } });
        h.append(l.e);
      });
      return h;
    }

    function faire() {
      const S = etat(), majs = [], e = el('div', {}, ...S.coups.map((c) => enRoute(c, majs)));
      if (M.ouvert(S, 'contrats')) e.append(contrats(majs));
      e.append(coups(majs), lieutenants(majs)); return { e, maj: () => majs.forEach((f) => f()) };
    }
    // Un imprévu attend une réponse : une pastille, et rien d'autre.
    const badge = () => etat().coups.filter(O.attend).length;
    const cle = () => { const S = etat(); return S.rang + S.ville + Object.keys(S.hommes).join() + JSON.stringify([S.coups.map((c) => [c.id, c.qui, c.imp && c.imp.r]), O.choisitManiere(S), O.choisitComplice(S), S.offres, S.contrat && S.contrat.id]); };
    return { nom: 'Équipe', badge, cle, faire };
  }
  racine.Equipe = { creer };
})(window);
