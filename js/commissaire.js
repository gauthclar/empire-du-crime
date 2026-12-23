/* Le commissaire : une personne par ville, un visage, une mémoire et un carnet.
   Il surveille un de tes milieux à la fois, il s'attend à te voir refaire ce que tu as fait la dernière fois, et il note tout.
   Aucun dessin ici. Il est le seul en ville à te vouvoyer. Le joueur a choisi sa tête : personne ne dit jamais « il » ni « elle » en parlant de lui. */
(function (racine) {
  'use strict';
  // elle : l'accord. mot : ce que cette personne dit quand il ne se passe rien.
  const GENS = {
    marseille: { titre: 'commissaire', nom: 'Bonnefoi', mot: 'Je ne suis pas à une année près. J\'ai vue sur la mer.' },
    chicago: { titre: 'capitaine', nom: 'Drywater', mot: 'Je bois de l\'eau. Toute la ville trouve ça louche.' },
    miami: { titre: 'inspectrice', nom: 'Palmera', elle: 1, mot: 'Il fait trop beau pour travailler. Je travaille quand même.' },
    tokyo: { titre: 'inspecteur', nom: 'Nemurenai', mot: 'Je n\'ai pas dormi depuis 1996. Prenez votre temps.' },
    neoparis: { titre: 'commissaire', nom: 'K-7', elle: 1, mot: 'Je suis la septième version. Les six autres ont démissionné.' },
  };
  const R = {
    avis: [18, 30], // jours pendant lesquels le même milieu reste surveillé
    max: 3, // au-delà de trois fois de suite, il ne s'y attend pas davantage
    caisse: 0.05, chance: 0.1, homme: 1, // ce qu'une ruse déjà vue coûte en plus, à chaque fois
    page: 3, // jours entre deux lignes du carnet, au moins
    indic: 12, // jours pendant lesquels ce qu'on t'a dit dans la rue reste vrai pour toi
  };

  // Sorti de prison dans cette ville-ci : la même personne t'attendait.
  const sorti = (S) => { const v = S.vies[S.vies.length - 1]; return !!v && v.fin === 'prison' && v.ville === S.ville; };
  // Ce qu'il dit en ce moment : la première situation qui convient, une phrase ou l'autre selon la semaine.
  const MOTS = [
    [(S) => S.justice, ['J\'ai mis une cravate. C\'est dire.', 'Je n\'ai apporté que la moitié du dossier. L\'autre n\'entrait pas dans la voiture.']],
    [(S) => S.descente, ['Nous sommes en bas. Prenez votre temps. Enfin, pas trop.', 'Je n\'ai pas sonné. Je voulais que ce soit une surprise.']],
    [(S) => S.dossier >= 80, ['J\'ai encadré votre photo. Elle est à côté de celle de ma mère.', 'Le juge a demandé un chariot pour vous lire.']],
    [(S) => S.dossier >= 55, ['J\'ai une armoire à votre nom. Elle ferme encore.', 'Vos commerces ont de très beaux comptes. J\'ai pris une loupe.']],
    [(S) => S.chaleur >= 70, ['On m\'appelle toutes les heures à votre sujet. Je reconnais les voix, maintenant.', 'Vous faites beaucoup de bruit pour quelqu\'un que personne n\'a vu.']],
    [(S) => S.dossier >= 30, ['La camionnette de fleurs, c\'est nous. Ne cherchez pas le fleuriste.', 'Trente pages sur vous. J\'aime surtout la douzième.']],
    [(S) => S.t < S.calme && S.flic.issue === 'paree', ['Joli, le canapé. On ne m\'a pas deux fois avec le même.', 'Vous rangez mieux que ma mère. J\'ai pris les mesures, pour la prochaine fois.']],
    [(S) => S.t < S.calme && S.flic.issue === 'subie', ['Merci pour les cartons. Nous manquions de cartons.', 'Vous aviez un poisson rouge. Il va bien. Il a un prénom, maintenant.']],
    [(S) => S.t < S.calme && S.flic.issue === 'relaxe', ['La cour a eu un doute. Moi, jamais.', 'J\'ai rangé votre dossier. Tout en haut de la pile.']],
    [(S) => S.chaleur >= 35, ['Je repasse ma chemise. Ce n\'est jamais bon signe pour quelqu\'un.', 'Mes hommes font chauffer les moteurs. C\'est bon pour les moteurs.']],
    [(S) => S.rang >= 8, ['Toute la ville vous salue. Moi aussi, mais avec un stylo.', 'On m\'a proposé une retraite anticipée. J\'ai demandé qui payait.']],
    [(S) => sorti(S), ['La dernière fois, vous aviez pris deux ans. Moi aussi, d\'une certaine façon.', 'J\'ai gardé votre dossier au chaud. Et la cellule, c\'était chauffé ?']],
    [(S) => S.jours >= 30, ['Tout est calme. Je n\'aime pas quand tout est calme.', null]],
    [() => true, ['Je ne vous connais pas encore. C\'est noté.', null]],
  ];

  /* Son carnet : une ligne par chose qu'il découvre, dans l'ordre où il s'y intéresse.
     quand : ce qui doit être vrai ; un texte peut dépendre de la partie. Des phrases sans sujet : on ne sait pas qui écrit, on sait de qui. */
  const a = (id) => (S) => S.facades[id] > 0, avec = (id) => (S) => !!S.hommes[id], poche = (id) => (S) => S.contacts[id] > 0, bati = (id) => (S) => !!S.projets[id];
  // Certains compteurs courent depuis la première génération : seul ce qui s'y est ajouté dans cette vie-ci le regarde.
  const ici = (S, n, cle) => n - (S.debut[cle] || 0), parees = (S) => ici(S, S.parees, 'p'), subies = (S) => ici(S, S.parees + S.rafles, 'n') - parees(S), zones = (S) => S.zones.filter((z) => z.o === 'moi').length;
  const NOTES = [
    { id: 'famille', quand: (S) => S.generation > 1, t: 'Même nom de famille qu\'une vieille affaire, dans une autre ville. J\'ai appelé là-bas. On m\'a raccroché au nez.' },
    { id: 'debut', quand: (S) => S.generation === 1, t: 'Nouvelle tête au coin de la rue. Dit bonjour. Méfiance.' },
    { id: 'retour', quand: sorti, t: 'De retour en ville. Même trottoir, même sourire. J\'avais presque arrêté le café.' },
    { id: 'rafle', quand: (S) => subies(S) > 0, t: 'Première descente. Saisi : des billets, deux balances, un poisson rouge. Rendu le poisson.' },
    { id: 'paree', quand: (S) => parees(S) > 0, t: 'Descente pour rien. Saisi : un canapé. Rendu le canapé.' },
    { id: 'relaxe', t: 'Relaxe. Le juge a félicité la défense. J\'ai félicité le canapé.' },
    { id: 'parrain', quand: (S) => S.rang >= 8, t: 'Parrain. J\'ai demandé une augmentation.' },
    { id: 'dossier80', quand: (S) => S.dossier >= 80, t: 'Le bureau est plein. On m\'a donné la salle de bains.' },
    { id: 'dossier55', quand: (S) => S.dossier >= 55, t: 'L\'armoire est pleine. Demandé un bureau rien que pour ce dossier.' },
    { id: 'dossier30', quand: (S) => S.dossier >= 30, t: 'Demandé une armoire. On m\'a demandé pour qui. J\'ai montré la rue.' },
    { id: 'bus', quand: (S) => S.affaires.rue0 >= 10, t: 'Dix personnes attendent le bus au même coin de rue. Le bus est passé quatre fois.' },
    { id: 'laverie', quand: a('laverie'), t: 'A repris une laverie. Les machines tournent. Les gens ressortent les mains vides.' },
    { id: 'nom', quand: (S) => !!S.look.nom, t: (S) => (S.look.nom ? `Se fait appeler « ${S.look.nom.trim()} ». La boîte aux lettres dit autre chose.` : 'A changé de nom, puis changé d\'avis.') },
    { id: 'salue', quand: (S) => S.gestes.saluer > 0, t: 'Salue tout le monde. Même moi.' },
    { id: 'caisse', quand: (S) => S.gestes.caisse > 0, t: 'Compte l\'argent en pleine rue. Deux fois. Je comptais aussi.' },
    { id: 'chien', quand: (S) => S.chien.n >= 3, t: 'A un chien. Le chien ne m\'aime pas. C\'est réciproque, et c\'est noté.' },
    { id: 'kebab', quand: a('kebab'), t: 'A repris un commerce de bouche. N\'y mange jamais. Se renseigner.' },
    { id: 'zones3', quand: (S) => zones(S) >= 3, t: 'Tient trois quartiers. On y traverse dans les clous, maintenant. Ce n\'est pas normal.' },
    { id: 'battes', quand: (S) => S.arsenal.battes > 0, t: 'A acheté des battes de base-ball. Pas une seule balle.' },
    { id: 'momo', quand: avec('momo'), t: 'Fréquente Momo la Puce. Momo m\'a salué par mon prénom.', elle: 'Fréquente Momo la Puce. Momo m\'a saluée par mon prénom.' },
    { id: 'snack', quand: a('snack'), t: 'Un snack : trois clients, quatre cents additions. J\'étais les trois clients.' },
    { id: 'travaux', quand: (S) => ici(S, S.faits.chantiers, 't') >= 5, t: 'Toujours des travaux, toujours la nuit. Les voisins disent très bien dormir.' },
    { id: 'barber', quand: a('barber'), t: 'Le barbier ferme à quatre heures du matin. Pas un cheveu par terre.' },
    { id: 'vera', quand: avec('vera'), t: 'Fréquente Véra Pied-de-biche. J\'ai changé ma serrure. Elle a laissé un mot gentil.' },
    { id: 'coup', quand: (S) => ici(S, S.coupsReussis, 'k') > 0, t: 'Un coup propre. Pas une trace. J\'ai noté l\'absence de traces.' },
    { id: 'agent', quand: poche('agent'), t: 'Un de mes agents porte une montre neuve. Il arrive toujours en retard.' },
    { id: 'journee', quand: (S) => ici(S, S.journees, 'j') > 0, t: 'Trois choses faites en une seule journée. Quelqu\'un, là-bas, tient une liste.' },
    { id: 'lavage', quand: a('lavage'), t: 'J\'ai fait laver ma voiture. Un lavage, douze reçus. Elle brille.' },
    { id: 'capitaine', quand: avec('capitaine'), t: 'Fréquente un capitaine sans bateau. Ne pas demander où est le bateau.' },
    { id: 'dure', quand: (S, dures) => Object.values(S.ventes).some((id) => dures.has(id)), t: 'Vend autre chose, maintenant. Le quartier rit moins.' },
    { id: 'greffier', quand: poche('greffier'), t: 'Il manque la page 12 du dossier. Le greffier rentre de vacances, très bronzé.' },
    { id: 'carton', quand: (S) => ici(S, S.cartons, 'c') > 0, t: 'Un de ses protégés triomphe partout. Personne ne l\'a jamais vu répéter.' },
    { id: 'zones6', quand: (S) => zones(S) >= 6, t: 'Tient la moitié de la ville. Plus une seule plainte. C\'est bien ce qui m\'inquiète.' },
    { id: 'allie', quand: (S) => Object.values(S.clans).some((c) => c.allie), t: 'Un clan lui fait la bise. Les clans ne font pas la bise.' },
    { id: 'salon', quand: a('salon'), t: 'Je me suis fait couper les cheveux dans son salon. On m\'a rendu plus que je n\'avais payé.' },
    { id: 'lola', quand: avec('lola'), t: 'Fréquente Lola Minuit. Toute ma brigade la connaît. Personne ne dit d\'où.' },
    { id: 'million', quand: (S) => S.gagne >= 1e6, t: 'Paie son café avec un gros billet et n\'attend pas la monnaie. Moi, je l\'ai attendue.' },
    { id: 'chasse', quand: (S) => S.arsenal.fusils > 0 || S.arsenal.rafales > 0, t: 'On me parle d\'un club de chasse. En plein centre-ville.' },
    { id: 'paree5', quand: (S) => parees(S) >= 5, t: 'Cinquième descente pour rien. Le canapé commence à nous reconnaître.' },
    { id: 'chaud', quand: (S) => S.chaleur >= 75, t: 'Trente appels aujourd\'hui, vingt-neuf à son sujet. Le trentième, c\'était pour un chat.' },
    { id: 'adjoint', quand: poche('commissaire'), t: 'Mon adjoint a changé de voiture. Il parle d\'un héritage. Toute sa famille va bien.' },
    { id: 'silence', quand: (S) => S.rang >= 4, t: 'On ne prononce plus son nom. On montre l\'étage.' },
    { id: 'restaurant', quand: a('restaurant'), t: 'Restaurant complet tous les soirs. J\'y ai dîné. J\'étais la salle.' },
    { id: 'croupier', quand: avec('croupier'), t: 'Neuf-de-Pique a joué aux cartes avec mes hommes. Ils sont rentrés à pied.' },
    { id: 'coups10', quand: (S) => ici(S, S.coupsReussis, 'k') >= 10, t: 'Dix coups. Je reconnais le style. Il s\'améliore.' },
    { id: 'encre', quand: avec('encre'), t: 'Reçu une lettre de félicitations, signée de ma main. Voir Madame Encre.' },
    { id: 'journaliste', quand: poche('journaliste'), t: 'Le journal publie un démenti. Personne n\'avait rien dit.' },
    { id: 'galerie', quand: a('galerie'), t: 'A vendu une toile blanche. Deux fois. Je la trouve bien, moi aussi.' },
    { id: 'dore', quand: (S) => S.look.achats.dore > 0, t: 'S\'est offert un survêtement doré. Nos filatures y gagnent beaucoup.' },
    { id: 'fourrure', quand: (S) => S.look.achats.fourrure > 0, t: 'Porte une fourrure. Synthétique, d\'après le laboratoire. Le laboratoire en voudrait une.' },
    { id: 'zero', quand: avec('zero'), t: 'Quelqu\'un répond au téléphone à ma place. Mieux que moi.' },
    { id: 'club', quand: a('club'), t: 'Son avant-centre n\'existe pas. Douze buts cette saison.' },
    { id: 'calme', quand: (S) => ici(S, S.faits.calme, 'f') >= 60 && S.chaleur < 25, t: 'Rien depuis des semaines. Personne n\'est sage aussi longtemps.' },
    { id: 'stade', quand: bati('stade'), t: 'A fait bâtir un stade. Soixante mille billets, quarante mille places. J\'étais debout.' },
    { id: 'port', quand: bati('port'), t: 'A fait bâtir un port. La douane n\'a pas le droit d\'y entrer. C\'est écrit sur la grille.' },
    { id: 'hopital', quand: bati('hopital'), t: 'A fait bâtir une aile à l\'hôpital. On m\'y a trouvé de la tension. J\'ai dit d\'où elle venait.' },
    { id: 'tour', quand: bati('tour'), t: 'A fait bâtir une tour. L\'ascenseur va au vingt-septième, puis au vingt-neuvième.' },
    { id: 'notaire', quand: avec('notaire'), t: 'Le Notaire m\'a démontré que je n\'existais pas. Il avait tous les papiers.' },
    { id: 'juge', quand: poche('juge'), t: 'Le juge me trouve mauvaise mine. Il m\'offre des vacances. Payées par qui ?' },
    { id: 'fondation', quand: a('fondation'), t: 'Fait la charité. J\'ai reçu un calendrier. Il est plutôt réussi.' },
    { id: 'airs', quand: (S) => S.arsenal.helico > 0, t: 'Se déplace par les airs. La brigade a un vélo.' },
    { id: 'zones12', quand: (S) => zones(S) >= 12, t: 'Tient toute la ville. J\'habite dedans.' },
  ];
  const NOTE = Object.fromEntries(NOTES.map((x) => [x.id, x]));

  function creer({ JOUR, D, noter, contact }) {
    const dures = new Set(D.PRODUITS.filter((p) => p.dure).map((p) => p.id));
    const lui = (S) => GENS[S.ville], elle = (S) => !!lui(S).elle, haut = (t) => t[0].toUpperCase() + t.slice(1);
    const voyelle = (t) => /^[aeiouéè]/i.test(t), le = (S) => { const { titre, nom } = lui(S); return `${voyelle(titre) ? 'l\'' : elle(S) ? 'la ' : 'le '}${titre} ${nom}`; };
    const du = (S) => { const { titre, nom } = lui(S); return `${voyelle(titre) ? 'de l\'' : elle(S) ? 'de la ' : 'du '}${titre} ${nom}`; };
    // Les mots qui changent avec la personne : {flic} le commissaire Bonnefoi, {Flic} avec une majuscule, {duflic} du commissaire Bonnefoi, {Ilflic} il ou elle.
    const dire = (S, t) => (t.includes('flic}') || t.includes('Flic}') ? t.replaceAll('{flic}', le(S)).replaceAll('{Flic}', haut(le(S))).replaceAll('{duflic}', du(S)).replaceAll('{ilflic}', elle(S) ? 'elle' : 'il').replaceAll('{Ilflic}', elle(S) ? 'Elle' : 'Il') : t);

    const parole = (S) => { if (S.justice === 'cellule') return ''; const l = MOTS.find(([t]) => t(S))[1]; return l[Math.floor(S.jours / 7) % 2] || lui(S).mot; };

    // ---- Ce qu'il surveille : c'est là que tombera la prochaine descente.
    const libere = (S) => { S.flic.vise = ''; S.flic.fin = 0; };
    // exposes : [milieu, ce qui se voit], pour ceux qui se voient.
    function viser(S, exposes, rng) {
      if (S.flic.vise && S.t < S.flic.fin && exposes.some(([m]) => m === S.flic.vise)) return S.flic.vise;
      if (!exposes.length) { libere(S); return ''; }
      let x = rng() * exposes.reduce((s, [, v]) => s + v, 0), m = exposes[exposes.length - 1][0]; for (const [id, v] of exposes) { x -= v; if (x < 0) { m = id; break; } }
      const avant = S.flic.vise; S.flic.vise = m; S.flic.fin = S.t + (R.avis[0] + (R.avis[1] - R.avis[0]) * rng()) * JOUR;
      if (avant && avant !== m && contact(S, 'agent')) noter(S, dire(S, `Ton agent de quartier prévient : {flic} regarde ailleurs. Milieu surveillé : ${D.MILIEUX.find((y) => y.id === m).nom.toLowerCase()}.`), '');
      return m;
    }
    // Le joueur ne sait où il regarde que si quelqu'un le lui dit.
    const sait = (S, exposes) => !!S.flic.vise && (exposes.length < 2 || contact(S, 'agent') > 0 || S.t < S.flic.su);
    const apprendre = (S) => { S.flic.su = S.t + R.indic * JOUR; };

    // ---- Ce qu'il a compris : la même réponse deux fois de suite marche moins bien.
    const usure = (S, id) => (S.flic.ruse === id ? Math.min(R.max, S.flic.fois) : 0);
    const retenir = (S, id, issue = S.flic.issue) => { S.flic.fois = id && S.flic.ruse === id ? S.flic.fois + 1 : id ? 1 : 0; S.flic.ruse = id; S.flic.issue = issue; };

    // ---- Son carnet
    const ligne = (S, id) => { const x = NOTE[id], t = elle(S) && x.elle ? x.elle : x.t; return typeof t === 'function' ? t(S) : t; };
    const note = (S, id) => S.flic.notes.some(([x]) => x === id);
    function ecrire(S, id) { if (!NOTE[id] || note(S, id)) return false; S.flic.notes.push([id, Math.floor(S.jours)]); S.flic.ecrit = S.jours; return true; }
    // Une découverte à la fois : même quelqu'un qui arrive avec un empire se découvre petit à petit.
    function passer(S) { if (S.flic.notes.length && S.jours - S.flic.ecrit < R.page) return; const x = NOTES.find((n) => n.quand && !note(S, n.id) && n.quand(S, dures)); if (x) ecrire(S, x.id); else S.flic.ecrit = S.jours - R.page + 1; } // rien de neuf : retour demain
    const carnet = (S) => S.flic.notes.map(([id, j]) => ({ id, j, texte: ligne(S, id) }));

    const neuf = () => ({ flic: { vise: '', fin: 0, su: 0, ruse: '', fois: 0, issue: '', notes: [], ecrit: 0 } });
    // En prison ou après, c'est la même personne : elle garde son carnet, mais plus tes habitudes.
    const garder = (S) => ({ ...neuf().flic, notes: S.flic.notes, ecrit: 0 });
    function valider(S, o, ruses) {
      const N = neuf().flic, x = o.flic && typeof o.flic === 'object' ? o.flic : {}, num = (v) => Number.isFinite(v) && v >= 0; S.flic = N;
      if (D.MILIEUX.some((m) => m.id === x.vise) && num(x.fin)) { N.vise = x.vise; N.fin = x.fin; } if (num(x.su)) N.su = x.su; if (num(x.ecrit)) N.ecrit = Math.min(x.ecrit, S.jours);
      if (ruses.includes(x.ruse) && Number.isInteger(x.fois) && x.fois > 0) { N.ruse = x.ruse; N.fois = Math.min(99, x.fois); } if (['paree', 'subie', 'relaxe'].includes(x.issue)) N.issue = x.issue;
      if (Array.isArray(x.notes)) x.notes.forEach((n) => { if (Array.isArray(n) && NOTE[n[0]] && num(n[1]) && !note(S, n[0])) N.notes.push([n[0], Math.min(Math.floor(n[1]), Math.floor(S.jours))]); });
    }
    return { lui, elle, le, du, dire, parole, viser, libere, sait, apprendre, usure, retenir, ecrire, passer, carnet, neuf, garder, valider };
  }
  const X = { GENS, REGLES: R, MOTS, NOTES, creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Commissaire = X;
})(typeof window !== 'undefined' ? window : globalThis);
