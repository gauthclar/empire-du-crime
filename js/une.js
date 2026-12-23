/* « La Rumeur » : le journal de la ville. Une page quand une vie se termine, un titre chaque matin, et l'album de famille.
   Que des faits de la partie. Personne n'y est désigné par « il » ni « elle » : c'est le joueur qui a choisi sa tête. */
(function (racine) {
  'use strict';
  const M = racine.Moteur, I = racine.Images, A = racine.Allures, D = M.D;
  const PAPIER = '#efe4c9', ENCRE = '#231c16';
  const LETTRES = ['aucune', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
  const nombre = (n) => LETTRES[n] || n.toLocaleString('fr-FR'), haut = (t) => t[0].toUpperCase() + t.slice(1), pl = (n, mot) => `${nombre(n)} ${mot}${n > 1 ? 's' : ''}`;
  const annees = (n) => (n === 1 ? 'un an' : nombre(n) + ' ans');
  const combien = (v) => `${haut(pl(v.descentes, 'descente'))}${!v.parees ? '' : v.descentes === 1 ? ', pour rien' : `, ${v.parees === v.descentes ? 'toutes' : nombre(v.parees)} pour rien`}.`;

  // ---- Un titre par vrai jour : ce qui a marqué la veille -------------------
  const TITRES = {
    subie: ['Saisie record : une cave, deux balances, aucun nom', 'La police montre son butin. Il en manque déjà', 'Coup de filet : les poissons restent vagues'],
    paree: ['Vaste opération de police : un canapé interpellé', 'Descente surprise : la surprise était pour la police', 'Perquisition : on a retrouvé les clés {duflic}'],
    perdue: ['{zone} : on a changé de guetteurs, pas d\'habitudes', '{zone} : nouveaux voisins, mêmes rideaux tirés'],
    prise: ['{zone} : les habitants découvrent un nouveau calme', '{zone} : on se salue de nouveau, et on se tait mieux'],
    dossier: ['Le juge d\'instruction commande des trombones', 'Palais de justice : un dossier trop lourd pour l\'ascenseur'],
    chaud: ['{Flic} garde confiance, et reprend du café', 'Police : les congés sont reportés, sans dire pourquoi'],
    rien: ['Rien à signaler, signale la police', 'Un chat coincé dans un arbre. Il n\'a rien vu non plus', 'Le maire inaugure un banc. Il tient debout', 'Ouverture d\'une laverie. C\'est la quatrième de la rue', 'Météo : grand calme. Trop calme, disent les anciens'],
  };
  // cle : la date du jour. Rend le titre du matin, ou rien si le journal est déjà passé.
  function manchette(S, cle) {
    const hier = S.matin, z = S.zones.map((x) => (x.o === 'moi' ? 1 : 0)); if (hier.cle === cle) return '';
    S.matin = { cle, p: S.parees, r: S.rafles, z, n: (hier.n || 0) + 1 }; if (!hier.cle) return '';
    const change = (de, a) => z.findIndex((x, i) => x === a && hier.z[i] === de), zone = (i) => M.G.carte(S.ville)[i].nom, memeVille = hier.z.length === z.length;
    const perdue = memeVille ? change(1, 0) : -1, prise = memeVille ? change(0, 1) : -1;
    const quoi = S.rafles > hier.r ? 'subie' : perdue >= 0 ? 'perdue' : S.parees > hier.p ? 'paree' : prise >= 0 ? 'prise' : S.dossier > 55 ? 'dossier' : S.chaleur > 55 ? 'chaud' : 'rien', l = TITRES[quoi];
    return M.deVille(S, l[S.matin.n % l.length]).replace('{zone}', () => zone(quoi === 'perdue' ? perdue : prise));
  }

  // ---- La une ----------------------------------------------------------------
  function sujet(S) {
    const v = S.une === 'main' || S.une === 'evasion' ? S.vies[S.vies.length - 1] : M.vecu(S, ''), ville = M.V[v ? v.ville : S.ville], dame = ville.dame, ans = Math.max(1, v ? v.a - v.de : 1), amis = S.une === 'chute' ? M.restes(S).fideles : [];
    const habit = (rang, justice = null) => A.heros({ ...S, justice, rang, rangMax: Math.max(rang, S.rangMax), look: { ...S.look, tenue: -1, porte: { ...S.look.porte, tenue: undefined } } });
    const police = !v || !v.descentes ? `Aucune descente en ${annees(ans)}. ${M.flic.dire({ ville: ville.id }, '{Flic}')} dit n'avoir rien remarqué.`
      : `${haut(pl(v.descentes, 'descente'))} en ${annees(ans)}. ${v.parees > 1 ? `${v.parees === v.descentes ? 'Toutes' : haut(nombre(v.parees))} n'ont trouvé qu'un canapé, une plante verte et une facture payée.` : 'La police parle d\'une relation suivie.'}`;
    const x = {
      sacre: { titre: '« Je tiens une laverie »', chapo: 'Le nouveau visage de la ville a répondu à nos questions. À une, en fait.', legende: 'Photo prise de loin. De très loin, sur demande.', look: habit(8), humeur: 'fier',
        colonnes: [['Police', police], ['Livres', 'La biographie non autorisée est épuisée. Quelqu\'un a acheté tout le tirage.'], ['Voisinage', `« Toujours un bonjour », se souvient ${dame}. Elle attend encore l'ascenseur.`]] },
      cinq: { titre: 'Cinq villes, un seul nom', chapo: 'On nous a demandé de ne pas l\'imprimer.', legende: 'La photo, en revanche, était fournie.', look: habit(8), humeur: 'content',
        colonnes: [['Tourisme', `${D.VILLES.map((y) => y.nom).join(', ')} : cinq guides, la même photo, page douze.`], ['Histoire', 'Les historiens parlent d\'une famille. La famille n\'a pas souhaité commenter. Les historiens non plus, finalement.'], ['Voisinage', `« Toujours un bonjour », dit ${dame}. Sa grand-mère disait pareil.`]] },
      chute: { titre: '« Je tenais une laverie »', chapo: 'Trois cents pages au dossier, une photo sur la première. Une bonne photo, de l\'avis général.', legende: 'À la sortie du tribunal. Côté fourgon.', look: habit(S.rang), humeur: 'triste', pose: 'menottes',
        colonnes: [['Justice', 'Deux ans ferme. La salle a applaudi, puis s\'est demandé qui paierait les loyers.'], ['Dehors', !amis.length ? 'Personne n\'attend à la sortie. Un taxi a klaxonné, puis il est reparti.' : amis.length === 1 ? `${M.H[amis[0]].nom} attend dehors, et garde une zone au chaud.` : `${haut(pl(amis.length, 'fidèle'))} attendent dehors. Chacun garde une zone. Ils ne se parlent pas.`], ['Voisinage', `« Toujours un bonjour », répète ${dame}. Elle demande si la laverie est à vendre.`]] },
      evasion: { titre: 'La prison cherche une pelle', chapo: 'Elle manquait à l\'atelier jardinage. Quelqu\'un aussi.', legende: 'Si vous croisez cette personne, elle a faim.', look: habit(0), humeur: 'surpris', pose: 'profil',
        colonnes: [['Prison', 'Le tunnel fait quarante mètres, bien étayés. Le directeur salue « un vrai projet de réinsertion ».'], ['Commerce', '« On a cru à une souris », dit la boulangère. Une souris qui a payé ses croissants.'], ['Voisinage', `${dame} n'a rien vu. Elle a mis deux assiettes.`]] },
      main: { titre: '« Je prends ma retraite »', chapo: 'Derrière, une ville, un dossier et beaucoup de cousins.', legende: 'Un au revoir de la main. L\'autre était dans la poche.', look: habit(v ? v.rang : 8), humeur: 'content', pose: 'salue',
        colonnes: [['Bilan', v ? `${ville.nom}, de ${v.de} à ${v.a}. ${D.RANGS[v.rang].nom}. ${combien(v)}` : ''], ['Succession', `Quelqu'un de la famille reprend le nom à ${M.V[S.ville].nom}. Une valise, et aucune question.`], ['Voisinage', `${dame} a reçu un ascenseur en cadeau d'adieu. Elle monte à pied.`]] },
    }[S.une];
    if (S.contacts.journaliste && S.une !== 'evasion') Object.assign(x, { look: A.qui('assureur'), legende: 'Photo : ce n\'est pas la bonne personne. La rédaction le sait.' }); // le rédacteur en chef tient parole
    const jour = S.une === 'main' ? null : M.temps.date(S), date = jour ? new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(jour) : `édition de ${v ? v.a : ville.annee}`;
    return { ...x, ville, journal: `La Rumeur de ${ville.nom}`, date: haut(date).replace(/ 1 /, ' 1er '), prix: `7 ${ville.devise}` };
  }
  // La photo du journal : la ville, quelqu'un devant, et de l'encre noire.
  function photo(d, l, h) {
    const cv = I.toile(l, h, (c) => {
      c.drawImage(I.vue(d.ville.id, l, h * 0.93), 0, 0, l, h * 0.93); c.fillStyle = '#20313a'; c.fillRect(0, h * 0.915, l, h * 0.085); c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(0, 0, l, h);
      const t = h * 1.4; c.drawImage(I.enPied(d.look, t, d.humeur, d.pose), l / 2 - t * 0.3, h * 0.06, t * 0.6, t);
      c.globalCompositeOperation = 'saturation'; c.fillStyle = 'hsl(0,0%,50%)'; c.fillRect(0, 0, l, h); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#f3e6c6'; c.fillRect(0, 0, l, h); }, 'cliche');
    cv.style.width = '100%'; return cv;
  }
  // La même page en image, à garder ou à montrer : 1080 par 1350.
  function image(d) {
    const cv = document.createElement('canvas'), u = cv.getContext('2d'); cv.width = 1080; cv.height = 1350; const poser = (t, x, y, police, ou = 'left') => { u.font = police; u.textAlign = ou; u.fillText(t, x, y); };
    const couper = (t, large, police) => { u.font = police; const l = ['']; for (const mot of t.split(' ')) { const i = l.length - 1, plus = l[i] ? l[i] + ' ' + mot : mot; if (l[i] && u.measureText(plus).width > large) l.push(mot); else l[i] = plus; } return l; };
    const CHAPO = '500 28px Archivo', TEXTE = '500 24px Archivo', chapo = couper(d.chapo, 940, CHAPO), colonnes = d.colonnes.map(([t, texte]) => [t, couper(texte, 300, TEXTE)]);
    const y = 338 + chapo.length * 36, bas = 1290 - 146 - 32 * Math.max(...colonnes.map(([, l]) => l.length)); // la photo prend tout ce que les textes laissent
    u.fillStyle = PAPIER; u.fillRect(0, 0, 1080, 1350); u.fillStyle = ENCRE; poser(d.journal, 540, 112, '78px Shrikhand', 'center'); u.fillRect(60, 140, 960, 4); u.fillRect(60, 186, 960, 2);
    poser(d.date, 64, 174, '500 24px Archivo'); poser(d.prix, 1016, 174, '500 24px Archivo', 'right'); poser('Quotidien fondé sur des sources', 560, 174, '500 24px Archivo', 'center');
    poser(d.titre, 540, 286, '800 76px Archivo', 'center'); chapo.forEach((l, i) => poser(l, 540, 338 + i * 36, CHAPO, 'center')); u.drawImage(photo(d, 960, bas - y), 60, y - 6, 960, bas - y); poser(d.legende, 64, bas + 30, 'italic 500 23px Archivo');
    colonnes.forEach(([t, l], i) => { poser(t, 64 + i * 328, bas + 92, '800 30px Archivo'); l.forEach((x, n) => poser(x, 64 + i * 328, bas + 130 + n * 32, TEXTE)); });
    u.fillRect(60, 1290, 960, 2); poser('Empire du crime. Finis parrain. Ou en prison.', 540, 1328, '600 24px Archivo', 'center'); return cv;
  }

  function creer({ etat, el, lier, bouton, visage, nouvelle }) {
    async function garder(d) {
      const nom = `la-rumeur-de-${d.ville.id}.png`, blob = await new Promise((r) => { image(d).toBlob(r, 'image/png'); }); if (!blob) return;
      const f = new File([blob], nom, { type: 'image/png' }), partage = matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] });
      if (partage) { try { await navigator.share({ files: [f] }); } catch { /* refermé sans envoyer */ } return; }
      const a = el('a', { href: URL.createObjectURL(blob), download: nom }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); nouvelle('La une est dans tes téléchargements.', 'bon');
    }
    const simple = (t, f, discret) => { const b = bouton(t, f, discret); b.maj('', true); return b.b; };
    const tete = (d) => [el('p', { className: 'nom-journal' }, d.journal), el('p', { className: 'bandeau' }, el('span', {}, d.date), el('span', {}, 'Quotidien fondé sur des sources'), el('span', {}, d.prix)), el('h2', {}, lier(d.titre)), el('p', { className: 'chapo' }, lier(d.chapo))];
    // La page entière, puis ce qu'on peut faire. boutons : [texte, action].
    function page(...boutons) {
      const d = sujet(etat());
      return el('section', { className: 'bloc' }, el('article', { className: 'une' }, ...tete(d), el('figure', {}, photo(d, 640, 330), el('figcaption', {}, lier(d.legende))), el('div', { className: 'colonnes' }, ...d.colonnes.map(([t, texte]) => el('div', {}, el('h3', {}, t), el('p', {}, lier(texte)))))),
        el('div', { className: 'actions gauche' }, ...boutons.map(([t, f], i) => simple(t, f, i > 0)), simple('Garder la une', () => garder(d), true)));
    }
    // En cellule, la place manque : le haut de la page, découpé.
    function coupure() { const d = sujet(etat()); return el('div', {}, el('article', { className: 'une coupure' }, ...tete(d)), el('div', { className: 'actions gauche' }, simple('Garder la une', () => garder(d), true))); }

    const FINS = { prison: 'Finie en prison.', main: 'A passé la main.' };
    function album() {
      const S = etat(), l = [...S.vies.slice(-11), { ...M.vecu(S, ''), encours: true }]; if (l.length < 2) return null;
      return el('section', { className: 'bloc' }, el('h2', { className: 'titre' }, 'L\'album de famille'), el('div', { className: 'album' }, ...l.map((v) => el('figure', {}, visage(A.heros({ ...S, justice: null, ville: v.ville, rang: v.rang, rangMax: v.rang, look: { ...S.look, tenue: -1, porte: { ...S.look.porte, tenue: undefined } } }), 92),
        el('figcaption', {}, el('b', {}, `${M.V[v.ville].nom}, ${v.encours ? `depuis ${v.de}` : v.de === v.a ? v.de : `${v.de} à ${v.a}`}`), el('span', {}, `${D.RANGS[v.rang].nom}. ${combien(v)} ${v.encours ? '' : FINS[v.fin] || ''}`))))));
    }
    return { page, coupure, album, manchette: (cle) => manchette(etat(), cle) };
  }
  racine.Une = { creer, manchette, sujet, image, TITRES };
})(window);
