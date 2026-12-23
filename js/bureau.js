/* Ce qui occupe tes journées : l'air du temps, les trois choses du vrai jour, les travaux, les grands projets,
   et la police, de la jauge qui monte jusqu'aux camionnettes devant la porte. */
(function (racine) {
  'use strict';
  const M = racine.Moteur, I = racine.Images, B = M.police, L = M.chantiers, J = M.temps, D = M.D, R = M.B.REGLES, JOUR = M.ECO.JOUR, rng = Math.random;

  function creer({ etat, el, lier, mettre, pouvoir, arg, duree, fini, manque, agir, bouton, ligne, illustrer, visage, face, segment, compter, vivant, decrire, annoncer, nouvelle, journal, sauver }) {
    const dec = (x, n) => x.toLocaleString('fr-FR', { maximumFractionDigits: n }), signe = (x) => (x > 0 ? '+' : '−') + Math.max(1, Math.abs(Math.round(x))), plus = (x) => signe((x - 1) * 100) + ' %';
    const jours = (n) => { const k = Math.max(1, Math.round(n)); return `${k.toLocaleString('fr-FR')} jour${k > 1 ? 's' : ''}`; };
    const bas = (t) => t[0].toLowerCase() + t.slice(1), haut = (t) => t[0].toUpperCase() + t.slice(1), milieu = (m) => bas(M.M[m].nom);

    // ---- Aujourd'hui -------------------------------------------------------
    function effetsAir(a) {
      const l = Object.keys(a.m).map((m) => [`${milieu(m)} ${plus(a.m[m])}`, a.m[m] > 1]);
      if (a.clients !== 1) l.push(['clients dans la rue ' + plus(a.clients), a.clients > 1]);
      if (a.cap !== 1) l.push(['blanchiment ' + plus(a.cap), a.cap > 1]);
      if (a.expo !== 1) l.push(['chaleur ' + plus(a.expo), a.expo < 1]);
      if (a.risque !== 1) l.push(['descentes ' + plus(a.risque), a.risque < 1]);
      if (a.pots !== 1) l.push(['pots-de-vin ' + plus(a.pots), a.pots < 1]);
      return l;
    }
    function jour(majs) {
      const S = etat(), a = S.air && J.air(S), liste = S.taches.liste; if (!a && !liste.length) return null;
      const s = el('section', { className: 'bloc' });
      if (a) {
        const p = vivant('p'); s.append(el('div', { className: 'air', 'data-aide': 'air' }, el('p', {}, el('b', {}, a.nom + '. '), a.texte), p.e));
        majs.push(() => { if (S.air) p.maj('', effetsAir(a), `, encore ${jours(S.air.fin - S.jours)}.`); });
      }
      if (!liste.length) return s;
      const fin = el('p', { className: 'doux' });
      s.append(el('div', { 'data-aide': 'jour' }, el('h2', { className: 'titre' }, 'Trois choses à faire aujourd\'hui'), el('ul', { className: 'taches' }, ...liste.map((x, i) => {
        const u = el('u'), n = el('small'), b = bouton('Encaisser', agir(() => { const r = J.encaisser(S, i); if (r) { nouvelle(r.tout ? `Tout est fait. Ton dossier maigrit de ${J.REPOS} points.` : `${J.tache(x.id).texte(x.sur)} : payé.`, 'bon'); sauver(); } }));
        const li = el('li', {}, el('span', {}, J.tache(x.id).texte(x.sur)), el('i', {}, u), n, b.b);
        majs.push(() => { const v = J.avance(S, x), ok = v >= x.sur && !x.pris; li.className = x.pris ? 'fait' : ''; mettre(n, x.pris ? 'Payé' : `${Math.floor(v)} sur ${x.sur}`); n.hidden = ok; u.style.width = 100 * v / x.sur + '%'; b.b.hidden = !ok; b.maj(`+${arg(J.paie(S))} propres`, true); });
        return li;
      })), fin));
      majs.push(() => mettre(fin, liste.every((x) => x.pris) ? 'Tout est fait. Trois autres t\'attendront après minuit, à ta montre.' : `${arg(J.paie(S))} propres chacune, et dossier −${J.REPOS} si tu fais les trois. Elles changent à minuit, à ta montre.`));
      return s;
    }

    // ---- De retour : ce qui s'est passé sans toi ----------------------------
    function retour(r, titre, fermer) {
      const b = bouton('C\'est noté', agir(fermer), true); b.maj('', true);
      return el('section', { className: 'bloc fiche retour' }, el('h2', { className: 'titre' }, 'Pendant ton absence'),
        el('p', {}, `${duree(r.dt - r.dt % 60 || r.dt)} pour toi, ${r.jours < 1.5 ? 'un jour à peine' : jours(r.jours)} en ville : ${arg(r.sale)} sales et ${arg(r.propre)} propres t'attendaient.`),
        titre ? el('p', {}, `La Rumeur de ce matin : `, el('b', {}, lier(`« ${titre}. »`))) : null,
        r.notes.length ? journal(r.notes) : null, el('div', { className: 'actions gauche' }, b.b));
    }

    // ---- Travaux et grands projets -----------------------------------------
    const nomChantier = (S, c) => c.quoi === 'amelio' ? M.nomAffaire(S, M.AFFAIRES.find((a) => a.id === c.id)) : c.quoi === 'zone' ? `${bas(M.gestion.a(c.t).nom)}, ${M.gestion.nomZone(S, +c.id)}` : M.L.projet(c.id).nom;
    // Qui travaille, sur quoi, et pour combien de temps encore.
    function travaux(majs) {
      const p = el('p', { className: 'doux' });
      majs.push(() => { const S = etat(), l = L.enCours(S), n = L.equipes(S), libres = n - l.length;
        mettre(p, (l.length ? `En travaux : ${l.map((c) => `${nomChantier(S, c)} (${fini(c.fin - S.t)})`).join(', ')}. ` : '') + (libres > 0 ? (n > 1 ? `${libres} équipe${libres > 1 ? 's' : ''} de travaux sur ${n} attend${libres > 1 ? 'ent' : ''} tes ordres.` : 'Ton équipe de travaux attend tes ordres.') : 'Pour lancer autre chose, il faut qu\'une équipe se libère.')); });
      return p;
    }
    // Le bouton « Améliorer » d'une affaire : prix, durée, et ce qui manque.
    function ameliorer(a, majs) {
      const am = bouton('Améliorer +25 %', agir(() => { if (L.ameliorer(etat(), a.id)) sauver(); }), true), k = () => etat().amelio[a.id] || 0, cout = () => M.coutAmelio(etat(), a.id), niveau = () => M.EQ.paliers[k()];
      am.motif = () => { const S = etat(); return L.trouver(S, 'amelio', a.id) ? 'l\'affaire tourne pendant les travaux' : !L.pretAmelio(S, a.id) ? `il te faut le niveau ${niveau()}` : S.propre < cout() ? manque(cout(), 'propre') : `équipe libre dans ${duree(L.attente(S))}`; };
      majs.push(() => { const S = etat(), en = L.trouver(S, 'amelio', a.id); am.b.hidden = !M.niv(S, a.id) || !Object.keys(S.facades).length || k() >= M.AMELIO_MAX; if (am.b.hidden) return;
        if (en) am.maj(fini(en.fin - S.t), false, 'En travaux'); else if (!L.pretAmelio(S, a.id)) am.maj(`au niveau ${niveau()}`, false, 'Améliorer +25 %');
        else am.maj(`${arg(cout())} propres, ${duree(L.minutesAmelio(S, a.id) * 60)} de travaux`, S.propre >= cout() && !L.attente(S), 'Améliorer +25 %'); });
      return am.b;
    }
    const enProjet = () => etat().chantiers.some((c) => c.quoi === 'projet');
    const projets = { nom: 'Projets', cle: () => String(etat().rang), badge: () => !enProjet() && M.L.PROJETS.some((x) => !etat().projets[x.id] && etat().propre >= L.coutProjet(etat(), x.id)) ? 1 : 0, faire() {
      const majs = [], s = el('section', { className: 'bloc', 'data-aide': 'projets' }, el('h2', { className: 'titre' }, 'Les grands projets'), el('p', { className: 'intro doux' }, 'Un seul à la fois. Ils avancent en temps réel, même quand tu n\'es pas là, et leur effet dure jusqu\'à la prison ou jusqu\'à ce que tu passes la main.'));
      M.L.PROJETS.forEach((x) => {
        const b = bouton('Bâtir', agir(() => { if (L.batir(etat(), x.id)) sauver(); })), sceau = I.sceau(x.id, true), l = illustrer(ligne('', x.nom, b.b), sceau);
        mettre(l.p, `${x.texte} ${decrire(x.effet)}`); b.motif = () => etat().projets[x.id] ? '' : L.trouver(etat(), 'projet', x.id) ? 'il avance aussi en ton absence' : enProjet() ? 'un seul grand projet à la fois' : manque(L.coutProjet(etat(), x.id), 'propre');
        majs.push(() => { const S = etat(), en = L.trouver(S, 'projet', x.id), c = L.coutProjet(S, x.id), fait = !!S.projets[x.id]; l.e.classList.toggle('zero', !fait && !en); sceau.style.setProperty('--p', String(fait ? 1 : en ? Math.round(100 - 100 * (en.fin - S.t) / en.duree) / 100 : 0));
          if (fait) b.maj('effet acquis', false, 'Terminé'); else if (en) b.maj(fini(en.fin - S.t), false, 'En chantier'); else b.maj(`${arg(c)} propres, ${x.heures} h`, !enProjet() && S.propre >= c, 'Bâtir'); });
        s.append(l.e);
      });
      return { e: s, maj: () => majs.forEach((f) => f()) };
    } };

    // ---- La descente -------------------------------------------------------
    // Ce qu'elle prend, en quelques mots : les montants viennent tout droit des règles.
    function effetsRafle(e, m) {
      const S = etat(), l = [];
      if (e.sale) l.push(['−' + arg(-e.sale), false]);
      if (e.niveaux) l.push([`${M.nomAffaire(S, M.AFFAIRES.find((a) => a.id === e.niveaux[0]))} −${e.niveaux[1]} niveau${e.niveaux[1] > 1 ? 'x' : ''}`, false]);
      if (e.ferme) { const p = M.ferme(S, m) ? 0 : M.revenuMilieu(S, m) * e.ferme * JOUR; l.push([`${milieu(m)} à l'arrêt ${duree(e.ferme * JOUR)}${p >= 1 ? ` (−${arg(p)} environ)` : ''}`, false]); }
      if (e.hommes) l.push([`−${-e.hommes} homme${e.hommes < -1 ? 's' : ''}`, false]);
      if (e.loyaute) l.push([`loyauté de tous −${-e.loyaute}`, false]);
      if (e.armes && M.arsenal.armes(S)) l.push(['une arme sur cinq saisie', false]);
      if (e.dossier) l.push(['dossier\u00a0' + signe(e.dossier * M.mods(S).preuve), false]);
      if (e.chaleur) l.push(['chaleur\u00a0' + signe(e.chaleur), e.chaleur < 0]);
      return l;
    }
    const cleDescente = () => { const S = etat(), d = S.descente; return d && !S.justice ? ['descente', d.m, d.fin, !!S.contacts.commissaire].join() : ''; };
    function descente() {
      const { m, fin, agressif } = etat().descente, duree0 = Math.max(1, fin - etat().t), reste = el('span', { 'aria-live': 'off' }), barre = el('i'), tout = vivant('p', { className: 'tout', 'aria-live': 'off' }), majs = [];
      const boutons = B.parades(etat()).map(({ id, nom, ko, attendu }) => {
        const ok = vivant('span'), use = attendu ? el('span', {}, el('em', { className: 'mauvais' }, attendu)) : null, motif = el('span', { className: 'motif' }), rate = ko ? el('span', {}, 'Si ça rate, ', el('em', { className: 'mauvais' }, 'ils trouvent tout')) : null;
        const b = el('button', { type: 'button', clic: agir(() => { const r = B.parer(etat(), id, rng); if (r) { annoncer(r); sauver(); } }) }, el('b', {}, nom), ok.e, rate, use, motif);
        majs.push(() => { const S = etat(), c = B.parades(S).find((x) => x.id === id); if (!c) return; const refus = c.refus || (c.cout ? manque(c.cout, 'propre') : '');
          ok.maj((c.cout ? `${arg(c.cout)} propres. ` : '') + (c.p ? `${Math.round(c.p * 100)} % de chances : ` : ''), effetsRafle(c.ok, m)); pouvoir(b, !refus); motif.hidden = !refus; mettre(motif, refus && haut(refus) + '.'); });
        return b;
      });
      majs.push(() => { const S = etat(), r = Math.max(0, fin - S.t); mettre(reste, duree(r)); barre.style.width = 100 * r / duree0 + '%'; tout.maj('Sans réponse, ils trouvent tout : ', effetsRafle(B.pleine(S, m), m), '.'); });
      return { e: el('div', { className: 'appel descente' }, face(visage('flic', 48), el('h2', {}, 'Descente dans ', reste), el('p', {}, `${haut(F.le(etat()))} vise ${milieu(m)}. ${agressif ? 'Le style agressif a laissé des traces : le dossier va grossir davantage. ' : ''}Choisis ce que tu perds.`)),
        el('div', { className: 'barre' }, barre), el('div', { className: 'choix', 'aria-live': 'off' }, ...boutons), tout.e), maj: () => majs.forEach((f) => f()) };
    }

    // ---- Un clan marche sur une zone : la même fiche, avec d'autres pertes. Au téléphone, une ligne qui s'ouvre au toucher.
    const Z = M.Z, cleAttaque = () => { const S = etat(), a = S.attaque; return Z.ripostes(S).length ? ['attaque', a.de, a.fin].join() : ''; };
    function attaque() {
      const a = etat().attaque, nom = M.G.carte(etat().ville)[a.zone].nom, duree0 = Math.max(1, a.fin - etat().t), reste = el('span', { 'aria-live': 'off' }), barre = el('i'), seul = vivant('p', { className: 'tout', 'aria-live': 'off' }), forces = el('p', {}), majs = [];
      const pc = (p) => Math.round(100 * p) + ' %', hommes = (n) => `${Math.round(n)} homme${Math.round(n) > 1 ? 's' : ''}`;
      // Pour chaque réponse : ce qui arrive à coup sûr ou si ça passe, puis si ça rate.
      const dire = {
        renfort: (c) => [[`${hommes(c.hommes)} de plus, ${pc(c.p)} de chances de tenir`, []], ['Si ça rate : ', [['zone, hommes et caisse perdus', false]]]],
        treve: (c) => [[`${arg(c.cout)}. `, [[`${Z.TREVE} minutes de paix`, true]]]],
        ceder: (c) => [['', [['zone perdue', false], [`${hommes(c.hommes)} rendu${Math.round(c.hommes) > 1 ? 's' : ''}`, true], [`relations +${c.rel}`, true]]]],
        denoncer: (c) => [[`${pc(c.p)} de chances : `, [['ils repartent', true], [`chaleur +${c.chaleur}`, false], [`dossier +${c.dossier}`, false]]], ['Si ça rate : ', [['ils attaquent', false], [`relations −${c.rel}`, false]]]],
      };
      const boutons = Z.ripostes(etat()).map(({ id, nom: quoi }) => {
        const l = [vivant('span'), vivant('span')], motif = el('span', { className: 'motif' }), b = el('button', { type: 'button', clic: agir(() => { const r = Z.riposter(etat(), id, rng); if (r) { annoncer(r); sauver(); } }) }, el('b', {}, quoi), l[0].e, l[1].e, motif);
        majs.push(() => { const c = Z.ripostes(etat()).find((x) => x.id === id); if (!c) return; const refus = c.refus || (c.cout ? manque(c.cout, 'sale') : ''), t = dire[id](c);
          l.forEach((x, i) => { x.e.hidden = !t[i] || !!c.refus; if (t[i]) x.maj(...t[i]); }); pouvoir(b, !refus); motif.hidden = !refus; mettre(motif, refus && haut(refus).replace(/\.?$/, '.')); });
        return b;
      });
      majs.push(() => { const S = etat(); if (!S.attaque) return; const r = Math.max(0, a.fin - S.t); mettre(reste, duree(r)); barre.style.width = 100 * r / duree0 + '%'; const c = Z.caisse(S); mettre(forces, `${Z.clan(a.de).nom} arrivent à ${a.force}, contre ${Math.round(S.zones[a.zone].f)}. Choisis ce que tu perds.`); seul.maj(`Sans réponse, ${pc(Z.chanceTenir(S))} de chances de tenir. Sinon : `, [['zone perdue', false], ...(c >= 1 ? [[arg(c) + ' de caisse', false]] : [])], '. Combat : chaleur\u00a0+4.'); });
      const fiche = el('div', { className: `appel descente siege ${a.de}` }), ouvre = el('button', { type: 'button', className: 'repondre', clic: () => { fiche.classList.add('ouverte'); boutons[0].focus(); } }, 'Répondre');
      fiche.append(face(visage(a.de, 48), el('h2', {}, `${nom} : attaque dans `, reste), forces), ouvre, el('div', { className: 'barre' }, barre), el('div', { className: 'choix', 'aria-live': 'off' }, ...boutons), seul.e);
      return { e: fiche, maj: () => majs.forEach((f) => f()) };
    }

    // ---- L'onglet Police ---------------------------------------------------
    // Celui ou celle qui te court après : ce qu'on en sait, et ce qu'on lit dans son carnet.
    const F = B.flic, Lui = () => (F.elle(etat()) ? 'Elle' : 'Il'), ENCORE = { vider: 'que tu déménages encore', nier: 'que tu fasses encore comme si de rien n\'était', tomber: 'que tu laisses encore des hommes tomber', commissaire: 'que tu appelles encore son adjoint' };
    const surveillance = (m) => `${haut(F.le(etat()))} surveille ce milieu : c'est ici que tomberait la prochaine descente.${etat().modes[m] === 2 ? ' Ton style agressif y laisserait des traces.' : ''}`;
    function leFlic(majs) {
      const mot = el('p', { className: 'mot-flic' }), oeil = el('p'), ruse = el('p');
      majs.push(() => { const S = etat(), m = B.surveille(S), su = S.flic.su - S.t; mettre(mot, `« ${F.parole(S)} »`);
        mettre(oeil, m ? `${Lui()} surveille ${milieu(m)} : c'est là que tomberait la prochaine descente.${S.modes[m] === 2 ? ' Ton style agressif y laisserait des traces.' : ''}` : S.flic.vise ? `${Lui()} surveille un de tes milieux. Un agent de quartier te dirait lequel.` : 'Rien de ce que tu fais ne se voit assez pour l\'intéresser.');
        ruse.hidden = !S.flic.ruse; if (S.flic.ruse) mettre(ruse, `${Lui()} s'attend à ce ${ENCORE[S.flic.ruse]}. Fais autre chose à la prochaine descente : la même réponse, deux fois de suite, marche moins bien.`); });
      return el('section', { className: 'bloc flic', 'data-aide': 'flic' }, face(visage('flic', 84), el('h2', { className: 'titre' }, haut(F.le(etat()))), mot, oeil, ruse));
    }
    let relire = false; // le carnet ouvert depuis la première page
    const COURT = 4, DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });
    function sonCarnet(majs) {
      const l = el('ol', { className: 'lignes' }), tout = bouton('', agir(() => { relire = !relire; vu = ''; }), true); let vu = '';
      majs.push(() => { const S = etat(), n = F.carnet(S), cle = [n.length, relire].join(); if (cle === vu) return; vu = cle;
        l.replaceChildren(...(relire ? n : n.slice(-COURT)).map((x) => el('li', {}, el('small', {}, DATE.format(J.date({ ville: S.ville, jours: x.j })).replace(/^1 /, '1er ')), el('span', {}, lier(x.texte)))));
        tout.b.hidden = n.length <= COURT; tout.maj(relire ? '' : `${n.length} lignes`, true, relire ? 'Ne garder que les dernières' : 'Relire depuis le début'); });
      const s = el('section', { className: 'bloc', 'data-aide': 'carnet-flic' }, el('h2', { className: 'titre' }, 'Son carnet'), el('p', { className: 'intro doux' }, `${Lui()} l'oublie au café tous les soirs. Tout le quartier l'a lu.`), el('div', { className: 'carnet-flic' }, l), el('div', { className: 'actions gauche' }, tout.b));
      majs.push(() => { s.hidden = !etat().flic.notes.length; }); return s;
    }
    // Au procès, la ligne la plus récente est lue à voix haute.
    function temoin() { const S = etat(), n = F.carnet(S).pop(); return n ? el('div', { className: 'temoin' }, face(visage('flic', 56), el('p', {}, lier(`${haut(F.le(S))} lit son carnet à la cour : « ${n.texte} » Quelqu'un rit, au fond.`)))) : null; }
    const styles = () => M.MODES.filter((x) => x.rev !== 1).map((x) => `${x.nom} : revenus ×${dec(x.rev, 2)}, chaleur ×${dec(x.expo, 2)}${x.rev > 1 ? `, et ${R.traces} points de dossier en plus à chaque descente` : ''}.`).join(' ');
    const actifs = (S) => D.MILIEUX.filter((m) => M.niveauMilieu(S, m.id) > 0);
    function laChaleur(majs) {
      const S = etat(), ou = el('p', { className: 'intro' }), risque = el('p'), prise = vivant('p', { className: 'doux' }), cache = el('p', { className: 'doux' }), et = bouton('Étouffer l\'affaire', agir(() => { if (B.etouffer(etat())) sauver(); }));
      et.motif = () => B.attenteEtouffer(etat()) ? `on ne peut pas le redemander avant ${duree(B.attenteEtouffer(etat()))}` : manque(B.coutEtouffer(etat()), 'propre');
      const parts = el('div', { className: 'parts' }, ...actifs(S).map((m) => {
        const u = el('u'), n = el('b'), modes = segment(M.MODES.map((x, i) => [i, x.nom]), () => etat().modes[m.id] ?? 1, (v) => { etat().modes[m.id] = v; }, 'Style : ' + m.nom);
        majs.push(modes.maj, () => { const p = B.part(etat(), m.id); mettre(n, M.ferme(etat(), m.id) ? 'fermé' : dec(p, 0)); u.style.width = Math.min(100, p) + '%'; });
        return el('div', {}, el('span', {}, m.nom), n, el('i', {}, u), S.rang || S.peines ? modes.e : null);
      }));
      majs.push(() => { const S = etat(), c = B.cible(S), r = B.risque(S), souffle = S.calme - S.t, vu = 1 - B.couverture(S);
        mettre(ou, `${Math.round(S.chaleur)} sur 100, et elle ${Math.abs(c - S.chaleur) < 1 ? 'n\'en bouge plus' : (c > S.chaleur ? 'monte vers ' : 'redescend vers ') + Math.round(c)}.`);
        mettre(risque, S.descente ? 'Une descente se prépare. Réponds avant la fin du compte à rebours.' : !r ? `Sous ${R.seuil}, personne ne débarque. Tu es tranquille.` : (r < 1 / 365 ? 'À ce niveau, compte moins d\'une descente par an.' : r >= 1 ? 'À 100, ils arrivent tout de suite.' : `À ce niveau, compte une descente tous les ${jours(1 / r)} environ.`) + (souffle > 0 && r < 1 ? ` On te laisse souffler encore ${duree(souffle)}.` : ` Sous ${R.seuil}, aucune.`));
        risque.className = r > 0.05 ? 'mauvais' : '';
        const la = B.surveille(S) || actifs(S).map((m) => m.id).sort((x, y) => B.exposition(S, y) - B.exposition(S, x))[0]; if (la) prise.maj('Aujourd\'hui, elle te coûterait : ', effetsRafle(B.pleine(S, la), la).filter(([t]) => !t.startsWith('chaleur')), '. L\'argent déjà dépensé ne se saisit pas.');
        mettre(cache, vu > 0.005 ? `Tes contacts, tes planques et tes choix cachent ${Math.round(vu * 100)} % de ce qui se voit. On ne peut pas en cacher plus des deux tiers.` : vu < -0.005 ? `Tes choix te rendent ${Math.round(-vu * 100)} % plus voyant. Des contacts et des planques aideraient.` : 'Rien ne te cache encore. Des contacts et des planques aideraient.');
        const w = B.attenteEtouffer(S), k = B.coutEtouffer(S); et.maj(w ? `à nouveau dans ${duree(w)}` : `chaleur −${R.etouffe}, ${arg(k)} propres`, !w && S.chaleur >= 1 && S.propre >= k); });
      return el('section', { className: 'bloc', 'data-aide': 'chaleur' }, el('h2', { className: 'titre' }, 'La chaleur'), ou, risque, prise.e, el('h3', { className: 'sous' }, 'D\'où elle vient'), etat().rang || etat().peines ? el('p', { className: 'doux' }, styles()) : null, parts, cache, el('div', { className: 'actions gauche' }, et.b));
    }
    function leDossier(majs) {
      const ou = el('p', { className: 'intro' }), ne = bouton('Faire disparaître des pièces', agir(() => { const r = B.nettoyer(etat(), rng); if (r) { annoncer(r); sauver(); } })), greffier = () => etat().contacts.greffier || 0;
      ne.motif = () => !greffier() ? 'il te faut un greffier dans la poche' : B.attenteNettoyer(etat()) ? `le greffe est surveillé encore ${duree(B.attenteNettoyer(etat()))}` : manque(B.coutNettoyer(etat()), 'propre');
      const marches = [...M.B.SEUILS, { a: 100, nom: 'Procès', texte: 'Relaxé, tu gardes tout. Condamné, c\'est la prison, et tu y laisses presque tout.' }].map((s) => { const li = el('li', {}, el('b', {}, String(s.a)), el('span', {}, el('strong', {}, s.nom + '. '), s.texte)); majs.push(() => li.classList.toggle('atteint', etat().dossier >= s.a)); return li; });
      majs.push(() => { const S = etat(), p = B.pente(S), w = B.attenteNettoyer(S), k = B.coutNettoyer(S);
        mettre(ou, `${Math.round(S.dossier)} sur 100. ` + (p > 0 ? `À cette chaleur, ${p < 0.005 ? 'il ne grossit presque pas' : `il grossit de ${dec(p, 2)} par jour`}. Il s'arrête sous ${R.sursis} de chaleur, et maigrit sous ${R.oubli}.` : p < 0 ? `La chaleur est basse : il maigrit de ${dec(-p, 2)} par jour.` : `Il ne bouge pas. Il grossit au-dessus de ${R.sursis} de chaleur, et maigrit sous ${R.oubli}.`));
        ne.maj(!greffier() ? 'il te faut un greffier' : w ? `à nouveau dans ${duree(w)}` : `dossier −${R.piecesOtees}, ${arg(k)} propres. ${Math.round(B.risqueNettoyer(S) * 100)} % de risque : dossier ${signe(R.pieceRatee * M.mods(S).preuve)}`, !!greffier() && !w && S.dossier >= 1 && S.propre >= k); });
      return el('section', { className: 'bloc', 'data-aide': 'dossier' }, el('h2', { className: 'titre' }, 'Ton dossier'), ou, el('ol', { className: 'marches' }, ...marches), el('div', { className: 'actions gauche' }, ne.b), el('p', { className: 'doux', style: 'margin-top:.6rem' }, 'Un service rendu fait monter le prix du suivant. On t\'oublie en quelques semaines.'));
    }
    function lesContacts(majs) {
      const s = el('section', { className: 'bloc', 'data-aide': 'contacts' }, el('h2', { className: 'titre' }, 'Les contacts'), el('p', { className: 'intro doux' }, `Chaque niveau cache ${dec(R.parContact * 100, 1)} % de ce qui se voit, jusqu'à ${Math.round(R.maxContacts * 100)} %. En prison, tu en gardes au moins la moitié.`)), l = M.CONTACTS.filter((c) => c.rang <= etat().rang + 1);
      l.forEach((c) => {
        const k = bouton('Corrompre', agir(() => { if (M.corrompre(etat(), c.id)) sauver(); })), x = illustrer(ligne('0', M.deVille(etat(), c.nom), k.b), visage(c.id)), plein = () => (etat().contacts[c.id] || 0) >= M.plafondContact(etat(), c.id);
        k.motif = () => c.rang > etat().rang || (etat().contacts[c.id] || 0) >= M.CONTACT_MAX ? '' : plein() ? 'il ne veut pas aller plus vite' : manque(M.coutContact(etat(), c.id), 'propre'); mettre(x.p, `${c.texte} ${M.B.ROLES[c.id]}`);
        majs.push(() => { const S = etat(), n = S.contacts[c.id] || 0, p = M.coutContact(S, c.id); compter(x.num, n); x.e.classList.toggle('zero', !n);
          k.maj(c.rang > S.rang ? M.auGrade(c.rang) : n >= M.CONTACT_MAX ? 'au maximum' : plein() ? 'la suite au prochain grade' : `niveau ${n + 1}, ${arg(p)} propres`, c.rang <= S.rang && !plein() && S.propre >= p); });
        s.append(x.e);
      });
      if (!l.length) s.append(el('p', {}, 'Personne ne te connaît encore. Monte en grade.'));
      return s;
    }
    const police = { nom: 'Police', badge: () => etat().descente ? 1 : 0, cle: () => [etat().rang, actifs(etat()).length].join(), faire() { const majs = []; return { e: el('div', {}, leFlic(majs), laChaleur(majs), leDossier(majs), sonCarnet(majs), lesContacts(majs)), maj: () => majs.forEach((f) => f()) }; } };

    return { surveillance, temoin, jour, retour, travaux, styles, ameliorer, projets, cleDescente, descente, cleAttaque, attaque, police, effetsAir };
  }
  racine.Bureau = { creer };
})(window);
