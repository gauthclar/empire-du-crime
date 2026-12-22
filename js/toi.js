/* L'onglet « Toi » : ton nom, ton visage, ce que tu portes, et ton chien.
   Les images se redessinent sur place : le bouton qu'on vient de toucher garde le focus. */
(function (racine) {
  'use strict';
  const M = racine.Moteur, V = M.vie, A = racine.Allures, P = racine.Personnages, I = racine.Images;

  function creer({ etat, el, mettre, pouvoir, arg, manque, agir, sauver }) {
    const gain = (n) => Math.round(n * V.PAR_POINT * 100);
    // Ton look avec un seul changement, pour montrer ce que donnerait un choix.
    const essai = (l, sansChapeau) => { const S = etat(), r = A.heros({ ...S, justice: null, look: { ...S.look, ...l } }); return sansChapeau ? { ...r, tete: null, bouche: null } : r; };
    return { nom: 'Toi', cle: () => [etat().ville, etat().rangMax, etat().generation, etat().peines, V.aChien(etat())].join(), faire() {
      const S = etat(), images = [], majs = [], L = () => etat().look;
      const cadre = (dessin, classe = 'cadre') => { const e = el('span', { className: classe }); images.push(() => e.replaceChildren(dessin())); return e; };
      const choix = (contenu, actif, choisir, nom) => { const b = el('button', { type: 'button', 'aria-label': nom || null, clic: agir(() => { choisir(); sauver(); }) }, ...contenu); if (!nom) b.removeAttribute('aria-label'); majs.push(() => { const v = String(actif()); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); }); return b; };
      const rang = (titre, classe, ...boutons) => el('div', { className: 'reglage' }, el('h3', {}, titre), el('div', { className: classe, role: 'group', 'aria-label': titre }, ...boutons));
      const visage = (l) => P.portrait(essai(l, true), 66, 'calme', { cadre: 38, bas: 2.5 });

      const nom = el('input', { type: 'text', id: 'nom', maxLength: A.NOM_MAX, value: S.look.nom, autocomplete: 'off', spellcheck: false, placeholder: 'Personne ne le connaît encore' });
      nom.addEventListener('input', () => { L().nom = nom.value.replace(/\s+/g, ' ').trimStart().slice(0, A.NOM_MAX); }); nom.addEventListener('change', () => { L().nom = L().nom.trim(); sauver(); });
      const allure = el('p', { className: 'doux' }), e = el('div', { 'data-aide': 'toi' }, el('div', { className: 'identite' }, cadre(() => I.enPied(essai({}), 172, 'fier'), 'cadre pied'),
        el('div', {}, el('h2', { className: 'titre' }, 'Comment on te voit'), el('label', { htmlFor: 'nom' }, 'Ton nom'), nom, allure)));
      majs.push(() => { const n = A.allure(L()); mettre(allure, n ? `Allure ${n} : tes deals à la main rapportent ${gain(n)} % de plus.` : 'Allure 0. Les accessoires en donnent, et chaque point ajoute 2 % à tes deals à la main.'); });

      e.append(el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'Ton visage'),
        rang('Teint', 'teintes', ...A.PEAUX.map((k, i) => choix([el('i', { style: 'background:' + k })], () => L().peau === i, () => { L().peau = i; }, `Teint ${i + 1} sur ${A.PEAUX.length}`))),
        rang('Coiffure', 'essais', ...A.COIFFURES.map(([id, t]) => choix([cadre(() => visage({ coiffure: id })), el('small', {}, t)], () => L().coiffure === id, () => { L().coiffure = id; }))),
        rang('Couleur des cheveux', 'teintes', ...A.CHEVEUX.map(([t, k], i) => choix([el('i', { style: 'background:' + k })], () => L().cheveux === i, () => { L().cheveux = i; }, t))),
        rang('Barbe', 'essais', ...A.BARBES.map(([id, t]) => choix([cadre(() => visage({ barbe: id })), el('small', {}, t)], () => L().barbe === id, () => { L().barbe = id; })))));

      // Une tenue par grade déjà atteint. Une tenue de vitrine passe devant.
      const habit = (r) => () => I.enPied(A.heros({ ...etat(), justice: null, look: { ...L(), tenue: r, porte: { ...L().porte, tenue: undefined } } }), 92);
      const tenues = [choix([cadre(habit(-1), 'cadre pied'), el('small', {}, 'Celle de ton grade')], () => L().tenue < 0 && !L().porte.tenue, () => { L().tenue = -1; delete L().porte.tenue; })];
      for (let r = 0; r <= S.rangMax; r++) tenues.push(choix([cadre(habit(r), 'cadre pied'), el('small', {}, A.tenue(S.ville, r).nom)], () => L().tenue === r && !L().porte.tenue, () => { L().tenue = r; delete L().porte.tenue; }));
      e.append(el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'Ta tenue'), el('p', { className: 'intro doux' }, 'Chaque grade en apporte une nouvelle, gratuite. Tu peux remettre les anciennes.'), el('div', { className: 'essais habits', role: 'group', 'aria-label': 'Ta tenue' }, ...tenues)));

      // La garde-robe : toucher achète, puis porte, puis enlève.
      const vitrine = el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'La vitrine'), el('p', { className: 'intro doux' }, 'Payé une fois, en argent sale, gardé pour toujours, même en prison. Touche ce que tu portes pour l\'enlever.'));
      const montrer = (x) => { const l = essai({ porte: { ...L().porte, [x.place]: x.id } }); return ['main', 'doigt'].includes(x.place) ? I.detail(l, 60, x.place) : ['appui', 'tenue'].includes(x.place) ? I.enPied(l, 84) : P.portrait(l, 60, 'fier', x.place === 'cou' ? { cadre: 44, bas: -12 } : { cadre: 48, bas: 5 }); };
      A.PLACES.forEach(([place, titre]) => {
        const l = A.GARDEROBE.filter((x) => x.place === place).map((x) => {
          const prix = el('small'), b = el('button', { type: 'button', clic: agir(() => { if (L().achats[x.id]) V.porter(etat(), place, L().porte[place] === x.id ? null : x.id); else if (V.acheterObjet(etat(), x.id)) b.animate && b.animate([{ transform: 'scale(1.06)' }, { transform: 'none' }], 220); sauver(); }) },
            cadre(() => montrer(x)), el('b', {}, x.nom), el('small', { className: 'gain' }, x.allure ? `allure +${x.allure}, deals +${gain(x.allure)} %` : 'allure +0, pour le plaisir'), prix, x.texte ? el('small', { className: 'doux' }, x.texte) : null);
          let dit = 0; b.refus = () => { dit = Date.now() + 3000; mettre(prix, manque(V.coutObjet(etat(), x.id), 'sale')); };
          majs.push(() => { const a = !!L().achats[x.id], p = L().porte[place] === x.id, c = V.coutObjet(etat(), x.id), ok = a || etat().sale >= c; b.setAttribute('aria-pressed', String(p)); pouvoir(b, ok); if (ok || Date.now() > dit) mettre(prix, p ? 'Porté. Toucher pour l\'enlever' : a ? 'À toi. Toucher pour le porter' : arg(c)); });
          return b;
        });
        vitrine.append(rang(titre, 'objets' + (place === 'tenue' ? ' habits' : ''), ...l));
      });
      // Ce que la tenue apporte d'elle-même, et qu'on peut laisser au vestiaire.
      const retraits = [['tete', 'le chapeau', 'tete'], ['yeux', 'les lunettes', 'lunettes'], ['cou', 'le bijou', 'chaine'], ['bouche', 'le cigare', 'bouche'], ['appui', 'la canne', 'canne']].map(([place, quoi, cle]) => {
        const b = el('button', { type: 'button', className: 'b creux', clic: agir(() => { V.porter(etat(), place, L().porte[place] === 'rien' ? null : 'rien'); sauver(); }) });
        majs.push(() => { const p = L().porte[place], ote = p === 'rien', dedans = !p && essai({})[cle]; b.hidden = !ote && !dedans; mettre(b, ote ? 'Remettre ' + quoi : 'Enlever ' + quoi); }); return b;
      });
      e.append(el('div', { className: 'actions gauche retraits' }, ...retraits), vitrine);

      const niche = el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'Ton chien'));
      if (V.aChien(S)) {
        const n = el('input', { type: 'text', id: 'chien', maxLength: 14, value: S.chien.nom, autocomplete: 'off', spellcheck: false, placeholder: 'Le chien' });
        n.addEventListener('input', () => { etat().chien.nom = n.value.replace(/\s+/g, ' ').trimStart().slice(0, 14); }); n.addEventListener('change', () => { etat().chien.nom = etat().chien.nom.trim(); sauver(); });
        niche.append(el('div', { className: 'identite' }, I.toile(92, 84, (c) => { c.scale(1.75, 1.75); P.chien(c, 25, 45, 1, { assis: 1, joie: 1, collier: 1, fixe: true }); }, 'cadre'), el('div', {}, el('label', { htmlFor: 'chien' }, 'Son nom'), n, el('p', { className: 'doux' }, 'Touche-le dans la rue pour le caresser. Il lui arrive de rapporter un billet, ou d\'amadouer une patrouille.'))));
      } else { const p = el('p', { className: 'intro doux' }); majs.push(() => mettre(p, `Un chien sans collier traîne parfois dans la rue. Caresse-le trois fois et il restera${etat().chien.n ? ` : encore ${V.AMI - etat().chien.n}` : ''}.`)); niche.append(p); }
      e.append(niche);

      let vu = '';
      return { e, maj() { majs.forEach((f) => f()); const cle = JSON.stringify([{ ...L(), nom: '' }, etat().rang]); if (cle !== vu) { vu = cle; images.forEach((f) => f()); } } };
    } };
  }
  racine.Toi = { creer };
})(window);
