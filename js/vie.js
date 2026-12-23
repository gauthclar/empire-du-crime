/* La vie de la rue : ce que ton personnage peut faire de ses mains, et les gens qu'il croise.
   Aucun dessin ici. Les gains restent petits : c'est du sel, pas une affaire. */
(function (racine) {
  'use strict';
  const A = typeof module !== 'undefined' && module.exports ? require('./allures.js') : racine.Allures;
  const DUREE = 18, AMI = 3; // secondes devant toi ; caresses avant que le chien reste

  function creer({ revenuBase, gainDeal, gagner, chauffer, instruire, noter, prix, fidelite, niv, deVille, flic, surveille }) {
    const debit = (S) => Math.max(revenuBase(S), 0.7 * prix(S)); // une seconde de recettes : l'étalon des petits montants, même au tout début
    const loin = (S) => Math.max(S.rang, S.rangMax);

    // ---- Gestes : repos = secondes avant de pouvoir recommencer. effet suit les mêmes mots que les choix du jeu.
    const GESTES = [
      { id: 'caisse', nom: 'Compter la caisse', pose: 'compte', repos: 600, effet: (S) => ({ argent: 20 * debit(S) }), utile: (S) => Object.keys(S.affaires).length > 0, sinon: 'il te faut une première affaire', dits: ['Il manquait un billet. Plus maintenant.', 'Deux fois. Toujours compter deux fois.', 'Quelqu\'un arrondit. C\'est moi, maintenant.'] },
      { id: 'saluer', nom: 'Saluer le quartier', pose: 'salue', repos: 300, effet: () => ({ clients: 5 }), utile: () => true, dits: ['On me répond. C\'est nouveau.', 'Un sourire coûte moins cher qu\'une affiche.', 'Ça va, la famille ?'] },
      { id: 'discret', nom: 'Faire profil bas', pose: 'profil', repos: 300, effet: () => ({ chaleur: -4 }), utile: (S) => S.chaleur >= 1, sinon: 'personne ne te cherche', dits: ['Moi ? J\'attends le bus.', 'Regarde tes chaussures et respire.', 'Je n\'étais pas là. Je n\'y suis toujours pas.'] },
      { id: 'equipe', nom: 'Prendre des nouvelles de l\'équipe', pose: 'telephone', rang: 2, repos: 900, effet: () => ({ loyaute: 2 }), utile: (S) => Object.keys(S.hommes).length > 0, sinon: 'tu n\'as pas encore de lieutenant', dits: ['Et ta mère, elle va mieux ?', 'Je voulais juste savoir. Non, rien d\'autre.', 'Mange quelque chose, tu as une voix de réverbère.'] },
      { id: 'piece', nom: 'Jouer à pile ou face', pose: 'montre', repos: 20, mise: (S) => Math.min(S.sale, 10 * debit(S)), utile: (S) => S.sale >= 1, sinon: 'tes poches sont vides' },
    ];
    const g = (id) => GESTES.find((x) => x.id === id);
    const gestes = (S) => GESTES.filter((x) => (x.rang || 0) <= loin(S));
    const attente = (S, id) => Math.max(0, (S.gestes[id] || 0) - S.t);
    // Pourquoi un geste est impossible en ce moment ; vide s'il est possible.
    const refus = (S, id) => S.justice ? 'pas ici' : !g(id).utile(S) ? g(id).sinon : '';
    function appliquer(S, e) {
      if (e.argent > 0) gagner(S, e.argent); else if (e.argent) S.sale = Math.max(0, S.sale + e.argent);
      if (e.chaleur) chauffer(S, e.chaleur);
      if (e.dossier) instruire(S, e.dossier);
      if (e.clients) S.clients += e.clients;
      if (e.loyaute) Object.keys(S.hommes).forEach((h) => fidelite(S, h, e.loyaute));
      if (e.vise) flic.apprendre(S); if (e.ruse) flic.retenir(S, '');
    }
    const pioche = (l, rng) => l[Math.min(l.length - 1, Math.floor(rng() * l.length))];
    function faire(S, id, rng) {
      const x = g(id); if (!x || !gestes(S).includes(x) || attente(S, id) > 0 || refus(S, id)) return null;
      S.gestes[id] = S.t + x.repos;
      if (x.mise) { const m = x.mise(S), gagne = rng() < 0.5; appliquer(S, { argent: gagne ? m : -m }); return { reussi: gagne, texte: gagne ? 'Pile. La pièce a bon goût.' : 'Face. Elle est truquée, forcément.', argent: gagne ? m : -m, effet: { argent: gagne ? m : -m } }; }
      const e = x.effet(S); appliquer(S, e); return { reussi: true, texte: pioche(x.dits, rng), argent: e.argent || 0, effet: e };
    }

    // ---- Rencontres : quelqu'un s'arrête à ta hauteur. L'ignorer ne coûte jamais rien.
    // qui : un look d'Allures, 'passant', ou un objet dessiné par la scène (billet, chien). p : chances de réussite.
    const RENCONTRES = [
      { id: 'billet', objet: 'billet', nom: 'Un billet par terre', poids: 3, choix: [{ nom: 'Le ramasser', pose: 'penche', ok: (S) => ({ argent: 2 * gainDeal(S), r: 'Par terre, l\'argent n\'a pas de propriétaire. Juste un pied dessus.' }) }] },
      { id: 'client', qui: 'passant', nom: 'Un client pressé', poids: 3, dit: 'T\'as quelque chose ? Vite, mon train part dans quatre minutes.', ages: [[3, 'J\'ai raté mon train, l\'autre jour. J\'en ai profité pour rester quelques mois.'], [6, 'C\'est moi qui conduis le train, maintenant. Il attendra.']], choix: [
        { nom: 'Le servir tout de suite', pose: 'tend', ok: (S) => ({ argent: 6 * gainDeal(S), r: 'Il n\'a pas recompté. Il n\'a pas eu son train non plus.' }) },
        { nom: 'Doubler le prix', pose: 'pointe', p: 0.5, ok: (S) => ({ argent: 12 * gainDeal(S), r: 'Il a payé. Le manque négocie très mal.' }), ko: () => ({ chaleur: 2, r: 'Il s\'en va en racontant tout, et très fort.' }) }] },
      { id: 'civil', qui: 'civil', nom: 'Un homme et son journal', poids: 2, quand: (S) => S.chaleur >= 15, dit: 'Son journal date de mardi. Ses chaussures sont celles d\'un policier.', ages: [[5, 'Même journal, même mardi. Il a pris du galon, et du ventre.'], [8, 'Il est à la retraite. Il revient par habitude. Il a gardé les chaussures.']], choix: [
        { nom: 'Changer de trottoir', pose: 'profil', ok: () => ({ chaleur: -3, r: 'Il a tourné la page. Toi aussi.' }) },
        { nom: 'Lui offrir un café', pose: 'tend', p: 0.6, ok: () => ({ chaleur: -8, r: 'Deux sucres. Il a oublié pourquoi il était là.' }), ko: () => ({ chaleur: 6, r: 'Il a gardé le gobelet. Pour les empreintes, il a dit.' }) }] },
      { id: 'photographe', qui: 'photographe', nom: 'Un photographe', poids: 2, rang: 1, quand: (S) => S.dossier >= 3, dit: 'Il vise la façade derrière toi. Il a surtout toi dans le cadre.', ages: [[4, 'Il vise la façade. Il te demande quand même de sourire, pour la façade.']], choix: [
        { nom: 'Racheter la pellicule', pose: 'tend', ok: (S) => ({ argent: -Math.min(S.sale, 40 * debit(S)), dossier: -2, r: 'Trente-six poses, dont trente-quatre de toi. Il en vendait à qui ?' }) },
        { nom: 'Prendre la pose', pose: 'croises', ok: () => ({ clients: 8, dossier: 1, r: 'De profil, tu as l\'air de quelqu\'un qu\'on ne vole pas.' }) }] },
      { id: 'dame', qui: 'dame', nom: '{dame} et ses courses', poids: 2, dit: 'Quatre étages, et l\'ascenseur est mort avant mon mari.', ages: [[3, 'Toujours quatre étages. Vous, vous avez pris du galon.'], [5, 'On me dit que l\'immeuble est à vous. Alors, cet ascenseur ?'], [8, 'L\'ascenseur est neuf. Je monte à pied, par respect pour mon mari.']], choix: [
        { nom: 'Porter ses courses', pose: 'penche', ok: (S) => ({ ...(S.chaleur < 3 ? { clients: 4 } : { chaleur: -3 }), r: 'Elle dira à tout l\'immeuble que tu es quelqu\'un de bien.' }) }] },
      { id: 'touriste', qui: 'touriste', nom: 'Quelqu\'un d\'égaré', poids: 2, dit: 'Excuse me, the old town? Le guide dit de ne surtout pas s\'arrêter ici.', ages: [[4, 'Le guide a changé : vous êtes passé de « à éviter » à « incontournable ». Et la vieille ville, c\'est où ?'], [8, 'Je reviens chaque année. La vieille ville a bougé, ou c\'est vous qui l\'avez déplacée ?']], choix: [
        { nom: 'Montrer le chemin', pose: 'pointe', ok: (S) => ({ argent: 3 * gainDeal(S), r: 'Un pourboire, et une photo de toi dans un album très loin d\'ici.' }) },
        { nom: 'Vendre un plan « officiel »', pose: 'tend', p: 0.7, ok: (S) => ({ argent: 9 * gainDeal(S), r: 'Le plan est faux, mais la rue est belle.' }), ko: () => ({ chaleur: 4, r: 'L\'office du tourisme est juste en face.' }) }] },
      { id: 'musicien', qui: 'musicien', nom: 'Un musicien de rue', poids: 2, dit: 'Je joue juste, je joue fort, et je ne vois jamais rien.', ages: [[4, 'J\'ai écrit une chanson sur vous. Elle n\'a pas de paroles, par prudence.'], [7, 'Le Conservatoire m\'a pris. Quelqu\'un avait parlé au directeur. Merci, ou pardon.']], choix: [
        { nom: 'Mettre un billet dans l\'étui', pose: 'tend', ok: (S) => ({ argent: -Math.min(S.sale, 4 * debit(S)), clients: 6, r: 'Les gens s\'arrêtent pour écouter. Certains achètent.' }) },
        { nom: 'Lui demander de jouer plus loin', pose: 'pointe', ok: () => ({ chaleur: -2, r: 'Il a pris la rue d\'à côté. Le silence est revenu, les regards sont partis.' }) }] },
      { id: 'chien', objet: 'chien', nom: 'Un chien sans collier', poids: 3, quand: (S) => S.chien.n < AMI, dit: 'Il te regarde comme si tu étais une saucisse.', choix: [
        { nom: 'Le caresser', pose: 'penche', ok: (S) => ({ chien: 1, r: S.chien.n + 1 >= AMI ? 'Cette fois, il te suit. Tu as un chien.' : 'Il remue la queue, puis repart à ses affaires. Il reviendra.' }) }] },
      // Le commissaire en personne. Il fait un bout de chemin avec toi.
      { id: 'flic', qui: 'flic', nom: '{Flic}', poids: 3, rang: 1, quand: (S) => !!S.flic.vise && (S.chaleur >= 25 || S.dossier >= 10), dit: 'Je ne fais que passer. Je passe souvent, vous avez remarqué ?', ages: [[4, 'Vous me tutoyez toujours ? Moi, je préfère rester poli. C\'est mieux pour le dossier.'], [8, 'Il paraît que tout est à vous, maintenant. Je cherchais justement à qui me plaindre.']], choix: [
        { nom: 'Demander ce qui l\'amène', pose: 'croises', p: 0.6, ok: (S) => (S.contacts.agent ? { chaleur: -6, r: '« La routine. » Vous avez parlé du temps qu\'il fait, un bon quart d\'heure.' } : { vise: 1, r: `« La routine. » Mais tu sais lire à l'envers, et le carnet disait : ${surveille(S)}.` }), ko: () => ({ chaleur: 4, r: '« Vous. » C\'était très clair.' }) },
        { nom: 'Lui offrir un canapé', pose: 'tend', ok: (S) => ({ argent: -Math.min(S.sale, 20 * debit(S)), ...(S.flic.ruse ? { ruse: 1 } : { chaleur: -5 }), r: 'Livré à son bureau. {Ilflic} y réfléchit mieux, et moins souvent.' }) },
        { nom: 'Lui souhaiter une bonne journée', pose: 'salue', ok: () => ({ chaleur: -2, r: '{Ilflic} a noté l\'heure, puis que tu souriais.' }) }] },
      // Ceux qui ne viennent que voir quelqu'un d'important.
      { id: 'civil2', qui: 'civil', nom: 'Le même homme, un autre journal', poids: 2, rang: 4, quand: (S) => S.chaleur >= 35, dit: 'Cette fois, le journal est du jour. Les chaussures, elles, n\'ont pas changé.', choix: [
        { nom: 'Lui offrir des chaussures', pose: 'tend', ok: (S) => ({ argent: -Math.min(S.sale, 12 * debit(S)), chaleur: -9, r: 'Du quarante-trois. Il est parti les essayer, dans l\'autre sens.' }) },
        { nom: 'Lire par-dessus son épaule', pose: 'penche', p: 0.5, ok: () => ({ dossier: -3, r: 'Page 4, ton nom, souligné. Tu as emprunté la page.' }), ko: () => ({ chaleur: 6, r: 'Il a tourné la page lentement. Pour que tu suives.' }) }] },
      { id: 'debutant', qui: 'passant', nom: 'Quelqu\'un en costume trop neuf', poids: 2, rang: 4, dit: 'Je sors d\'une école de commerce. J\'ai une lettre de motivation. C\'est ici, l\'entretien ?', choix: [
        { nom: 'Lire la lettre', pose: 'recoit', ok: () => ({ clients: 8, r: 'Trois fautes, beaucoup d\'ambition. Tes clients sont maintenant dans un tableau.' }) },
        { nom: 'L\'orienter vers une banque', pose: 'pointe', ok: () => ({ chaleur: -4, r: 'Embauché. Il dit que c\'est pareil, en plus chauffé.' }) }] },
      { id: 'page12', qui: 'touriste', nom: 'Quelqu\'un avec un guide', poids: 2, rang: 5, dit: 'You are page twelve! Entre la cathédrale et le marché aux poissons.', choix: [
        { nom: 'Signer la page', pose: 'tend', ok: () => ({ clients: 10, dossier: 1, r: 'Trois étoiles : « mérite le détour, avec prudence ».' }) },
        { nom: 'Arracher la page', pose: 'pointe', ok: (S) => ({ argent: -Math.min(S.sale, 6 * debit(S)), dossier: -2, r: 'Tu lui as payé un guide neuf. Celui des plages.' }) }] },
      { id: 'photo2', qui: 'photographe', nom: 'Un photographe, sans pellicule', poids: 1, rang: 6, quand: (S) => S.dossier >= 20, dit: 'Il ne vend plus de photos de toi. Il voudrait juste en garder une.', choix: [
        { nom: 'Poser une dernière fois', pose: 'croises', ok: () => ({ clients: 10, dossier: 1, r: 'Tu as fermé les yeux. Il a dit que c\'était mieux.' }) },
        { nom: 'Le prendre en photo, lui', pose: 'pointe', ok: () => ({ dossier: -2, r: 'Il n\'aime pas ça. Vous vous comprenez, maintenant.' }) }] },
      { id: 'main', qui: 'passant', nom: 'Quelqu\'un qui baisse la tête', poids: 3, rang: 8, dit: 'On m\'a dit de t\'embrasser la main. Et de ne pas demander pourquoi.', choix: [
        { nom: 'Tendre la main', pose: 'recoit', ok: () => ({ clients: 12, r: 'Il a compté tes doigts au passage. Tout le monde le fait.' }) },
        { nom: 'Lui trouver du travail', pose: 'pointe', ok: () => ({ chaleur: -5, r: 'Il commence lundi. Il ne sait pas quoi. Toi non plus.' }) }] },
    ];
    // Les mêmes gens vieillissent avec toi : ce qu'ils disent suit ton grade.
    const dire = (S, d) => deVille(S, (d.ages || []).filter(([r]) => S.rang >= r).pop()?.[1] || d.dit || '');
    const titre = (S, d) => deVille(S, d.nom);
    const def = (id) => RENCONTRES.find((x) => x.id === id);
    const possibles = (S) => RENCONTRES.filter((x) => (x.rang || 0) <= loin(S) && (!x.quand || x.quand(S)) && x.id !== S.derniereRencontre);
    function croiser(S, rng) {
      const l = possibles(S); let x = rng() * l.reduce((s, r) => s + r.poids, 0), r = l[l.length - 1];
      for (const y of l) { x -= y.poids; if (x < 0) { r = y; break; } }
      if (!S.croises && !S.derniereRencontre) r = def('dame'); // la toute première : elle donne le ton de la rue
      S.rencontre = { id: r.id, fin: S.t + DUREE, cle: Math.floor(rng() * 1e6) }; S.derniereRencontre = r.id;
    }
    const suivante = (S, rng) => { S.rencontre = null; S.prochaineRencontre = S.t + 100 + rng() * 100; };
    // Ce que ferait un choix en ce moment : pour l'écrire sous le bouton avant de cliquer.
    const issue = (S, c, reussi) => { const e = reussi ? c.ok(S) : c.ko(S); return { ...e, r: deVille(S, e.r) }; };
    function repondre(S, i, rng) {
      const r = S.rencontre, c = r && !S.justice && def(r.id).choix[i]; if (!c) return null;
      const reussi = c.p === undefined || rng() < c.p, e = issue(S, c, reussi);
      appliquer(S, e); let adopte = false;
      if (e.chien) { S.chien.n += e.chien; adopte = S.chien.n === AMI; if (adopte) noter(S, 'Un chien des rues t\'a choisi. Il ne demande ni part, ni papiers.', 'bon'); }
      S.croises++; suivante(S, rng);
      return { reussi, texte: e.r, argent: e.argent || 0, adopte, effet: e };
    }

    // On lui parle : il attend que tu aies fini de lire.
    const retenir = (S) => { if (S.rencontre) S.rencontre.fin = Math.max(S.rencontre.fin, S.t + 25); };

    // ---- Le chien, une fois adopté : une caresse de temps en temps, et parfois il rapporte quelque chose.
    const aChien = (S) => S.chien.n >= AMI;
    function caresser(S, rng) {
      if (!aChien(S) || S.justice) return null;
      if (attente(S, 'chien') > 0) return { texte: '', argent: 0 };
      S.gestes.chien = S.t + 240;
      if (rng() < 0.6) { const a = 3 * gainDeal(S); gagner(S, a); return { texte: pioche(['a trouvé un billet. On ne demande pas où.', 'rapporte un portefeuille. Vide, ou presque.', 'a creusé au bon endroit.'], rng), argent: a }; }
      chauffer(S, -2); return { texte: pioche(['fait les yeux doux à la patrouille.', 'grogne sur un imperméable. Il a du flair.', 'se roule par terre. Plus personne ne te regarde.'], rng), argent: 0, chaleur: -2 };
    }

    // ---- L'allure : ce que tu portes fait monter ce qu'on te donne de la main à la main.
    const PAR_POINT = 0.02;
    const style = (S) => 1 + PAR_POINT * A.allure(S.look);

    const coutObjet = (S, id) => A.objet(id).prix * prix(S);
    // Acheter, puis porter ; recliquer sur ce qu'on porte l'enlève.
    function acheterObjet(S, id) {
      const x = A.objet(id); if (!x || S.look.achats[id] || S.justice || !(S.sale >= coutObjet(S, id))) return false;
      S.sale -= coutObjet(S, id); S.look.achats[id] = 1; S.look.porte[x.place] = id; return true;
    }
    function porter(S, place, id) {
      if (id && id !== 'rien') { const x = A.objet(id); if (!x || x.place !== place || !S.look.achats[id]) return false; S.look.porte[place] = id; }
      else if (id === 'rien') S.look.porte[place] = 'rien'; else delete S.look.porte[place];
      return true;
    }

    // ---- Ce qu'il a dans la tête quand on lui parle -------------------------
    const HUMEURS = [
      [(S) => S.justice === 'cellule', ['Neuf mètres carrés, vue sur un mur. Le mur est bien.', 'Je compte les jours. J\'ai perdu le compte mardi.'], 'triste'],
      [(S) => S.justice === 'proces', ['Tiens-toi droit. Les jurés regardent les épaules.', 'Je n\'ai rien fait. Pas tout ça, en tout cas.'], 'inquiet'],
      [(S) => S.attaque, ['Ils arrivent. J\'ai compté leurs portières.', 'Que tout le monde rentre. Sauf ceux qui sont armés.'], 'colere'],
      [(S) => S.chaleur >= 80, ['Ça sent le gyrophare.', 'Deux camionnettes de fleuriste, et pas une fleur.', 'Si on frappe à six heures, je dors.'], 'inquiet'],
      [(S) => S.dossier >= 60, ['Quelqu\'un écrit un livre sur moi. Il sera très long.', 'Même le facteur me demande un autographe.'], 'inquiet'],
      [(S) => S.chaleur >= 50, ['On me regarde beaucoup, ce matin.', 'Ralentis. Les gens pressés se font arrêter.'], 'inquiet'],
      [(S) => !Object.keys(S.affaires).length, ['Il fait froid, et ce blouson est trop fin.', 'Un sachet, un coin de rue. Tout le monde commence quelque part.'], 'calme'],
      [(S) => S.rang === 0, ['Un jour, ce sera ma rue.', 'La laverie ne lave pas que le linge. Enfin, bientôt.', 'Je ne deale pas. Je distribue.'], 'calme'],
      [(S) => S.rang <= 2, ['Ils sont quatre à m\'écouter. Hier, ils étaient deux.', 'J\'ai une équipe. J\'ai donc des problèmes.', 'On me tient la porte. C\'est la mienne.'], 'fier'],
      [(S) => S.rang <= 4, ['On baisse la voix quand je passe. J\'aimais bien leurs voix.', 'Je ne porte plus rien sur moi. À part le costume.', 'Un café, et la moitié de la rue.'], 'fier'],
      [(S) => S.rang <= 6, ['Des gens que je n\'ai jamais vus travaillent pour moi. J\'espère qu\'ils vont bien.', 'Je signe peu. Je hoche la tête.', 'On m\'invite partout. On vérifie juste où je m\'assieds.'], 'fier'],
      [(S) => S.rang === 7, ['Le vieux m\'a demandé mon avis. Il l\'avait déjà suivi.', 'Une marche. Elle est haute, et elle est cirée.'], 'fier'],
      [() => true, ['Cette ville était à eux. Ils l\'ont gardée propre pour moi.', 'On m\'embrasse la main. Je compte les doigts, moi aussi.', 'Tout ce que tu vois. Et un peu derrière.'], 'fier'],
    ];
    function pensee(S, rng) { const [, dits, humeur] = HUMEURS.find(([t]) => t(S)); return { texte: pioche(dits, rng), humeur }; }
    // Un lieutenant dans la rue : ce qu'il répond selon sa loyauté.
    function parole(S, h, rng) {
      const l = S.hommes[h].loyaute;
      return pioche(l >= 80 ? ['Dis-moi qui, je ne demanderai pas pourquoi.', 'Avec toi, patron, jusqu\'au bout de la rue. Et la suivante.'] : l >= 50 ? ['Ça tourne. On pourrait mieux dormir, mais ça tourne.', 'Rien à signaler. C\'est bon signe, non ?'] : l >= 25 ? ['On parlait d\'une prime, l\'an dernier.', 'Je reste. Pour l\'instant, je reste.'] : ['On m\'a proposé mieux. Je te le dis parce que je t\'aime bien.', 'J\'ai déjeuné avec les Casta. C\'était bon.'], rng);
    }

    function passer(S, dt, rng) {

      if (S.rencontre && S.t >= S.rencontre.fin) suivante(S, rng);
      // Personne dans la rue tant qu'on n'est personne ; et on ne te dérange pas pendant un appel ou une attaque.
      if (!S.rencontre && S.t >= S.prochaineRencontre) { if (!niv(S, 'rue0') && !loin(S) || S.evenement || S.attaque) S.prochaineRencontre = S.t + 10; else croiser(S, rng); }
    }
    const neuf = () => ({ look: A.depart(), chien: { n: 0, nom: '' }, gestes: {}, rencontre: null, derniereRencontre: '', prochaineRencontre: 20, croises: 0 });
    // Ce qui vient d'une sauvegarde : on ne garde que ce qui a un sens.
    function valider(S, o) {
      const num = (x) => Number.isFinite(x) && x >= 0, c = o.chien && typeof o.chien === 'object' ? o.chien : {};
      S.look = A.valider(o.look, S.rangMax);
      S.chien = { n: Number.isInteger(c.n) && c.n >= 0 ? Math.min(AMI, c.n) : 0, nom: typeof c.nom === 'string' ? c.nom.replace(/\s+/g, ' ').trim().slice(0, 14) : '' };
      S.gestes = Object.fromEntries(Object.entries(S.gestes).filter(([id, t]) => (g(id) || id === 'chien') && num(t) && t <= S.t + 900));
      S.rencontre = null; S.prochaineRencontre = Math.min(S.prochaineRencontre, S.t + 200);
    }
    return { GESTES, RENCONTRES, DUREE, AMI, PAR_POINT, gestes, attente, refus, geste: g, faire, def, dire, titre, issue, croiser, repondre, retenir, aChien, caresser, style, coutObjet, acheterObjet, porter, pensee, parole, passer, neuf, valider };
  }
  const X = { creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Vie = X;
})(typeof window !== 'undefined' ? window : globalThis);
