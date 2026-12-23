/* Les coups : la manière, qui y va, et ce qui tourne autrement que prévu.
   devis() chiffre un plan. Les mêmes nombres servent à prévenir le joueur, puis à régler le coup. */
(function (racine) {
  'use strict';
  // bruit : multiplie la chaleur et le dossier. hommes : pris dans la réserve ; ils reviennent si ça passe.
  const MANIERES = [
    { id: 'douceur', nom: 'En douceur', butin: 0.7, chance: 0.08, bruit: 0.5, duree: 1.25, hommes: 0 },
    { id: 'prevu', nom: 'Comme prévu', butin: 1, chance: 0, bruit: 1, duree: 1, hommes: 0 },
    { id: 'force', nom: 'En force', butin: 1.4, chance: -0.12, bruit: 1.6, duree: 0.8, hommes: 2 },
  ];
  // Ce que chaque lieutenant change quand il y va lui-même. propre : la part du butin déjà lavée. muet : raté, rien au dossier.
  const TALENTS = {
    momo: { bruit: 0.6 }, vera: { butin: 1.15 }, capitaine: { duree: 0.7 }, lola: { chance: 0.06 },
    croupier: { butin: 1.25, chance: -0.04 }, encre: { muet: true }, zero: { chance: 0.09 }, notaire: { propre: 0.3 },
  };
  const REGLES = { maniere: 1, complice: 2, // coups réussis avant de pouvoir choisir la manière, puis qui y va
    doute: 25, vol: 0.25, garde: 0.5 }; // sous 25 de loyauté, une fois sur quatre, le complice garde la moitié
  // [réussi, raté], en rentrant.
  const MOTS = {
    momo: ['Momo la Puce connaissait une autre sortie.', 'Momo la Puce a couru plus vite que les autres.'],
    vera: ['Véra Pied-de-biche trouve la serrure vexante.', 'Véra Pied-de-biche a rencontré une serrure plus têtue qu\'elle.'],
    capitaine: ['Le Capitaine est rentré avant la marée.', 'Le Capitaine parle d\'un courant contraire.'],
    lola: ['Lola Minuit est repartie avec un manteau qui n\'était pas le sien.', 'Lola Minuit avait tout prévu, sauf ça.'],
    croupier: ['Neuf-de-Pique compte les billets d\'une seule main.', 'Neuf-de-Pique a misé sur le mauvais couloir.'],
    encre: ['Madame Encre a laissé un reçu. Très bien imité.', 'Madame Encre a donné les papiers du voisin.'],
    zero: ['Zéro n\'a pas quitté sa chaise.', 'Zéro dit que ce n\'était pas lui.'],
    notaire: ['Le Notaire a déjà classé l\'affaire.', 'Le Notaire conseille de ne rien signer.'],
  };
  /* À mi-chemin, et seulement si tu es là : deux histoires par coup, chacune son tour. sans : si tu ne réponds pas.
     Effets : chance en points ; butin multiplié ; duree en part du coup, en plus ; cout en part du butin, payé tout de suite ; chaleur, dossier tout de suite aussi. */
  const IMPREVUS = {
    recette: [
      { t: 'Le buraliste recompte sa caisse. C\'est la troisième fois.', sans: { chance: -0.08 }, choix: [
        { nom: 'Attendre qu\'il tombe juste', e: { duree: 0.4 }, r: 'Il manquait deux francs. Il les a trouvés sous le comptoir.' },
        { nom: 'Proposer de l\'aider', e: { chaleur: 3, butin: 1.15 }, r: 'Il a trouvé ça louche, puis pratique.' }] },
      { t: 'Douze personnes font la queue. C\'est jour de loto.', sans: { chance: -0.08 }, choix: [
        { nom: 'Faire la queue comme tout le monde', e: { duree: 0.5, chance: 0.05 }, r: 'Ils ont même pris un ticket. Perdant.' },
        { nom: 'Prendre aussi la cagnotte', e: { butin: 1.4, chance: -0.1 }, r: 'Douze témoins, tous très déçus.' }] },
    ],
    fourgon: [
      { t: 'Le fourgon du mardi est là. On est lundi.', sans: { chance: -0.1 }, choix: [
        { nom: 'Revenir demain', e: { duree: 0.35 }, r: 'Ils ont dormi dans la voiture. Personne n\'en parlera.' },
        { nom: 'Faire comme si on était mardi', e: { butin: 1.2, chaleur: 4 }, r: 'Le chauffeur a vérifié sur son agenda.' }] },
      { t: 'Le chauffeur reconnaît quelqu\'un de l\'équipe. Ils étaient au collège ensemble.', sans: { chance: -0.08 }, choix: [
        { nom: 'Lui donner une part', e: { butin: 0.85, chance: 0.08 }, r: 'Il a demandé des nouvelles de tout le monde.' },
        { nom: 'Lui faire jurer de se taire', e: { dossier: 4 }, r: 'Il a juré. Il jurait déjà beaucoup au collège.' }] },
    ],
    container: [
      { t: 'Deux conteneurs portent le même numéro. L\'un des deux miaule.', sans: { chance: -0.1 }, choix: [
        { nom: 'Ouvrir avant de charger', e: { duree: 0.25 }, r: 'Sept chats, et pas un seul passeport.' },
        { nom: 'Prendre les deux', e: { butin: 1.25, chaleur: 5 }, r: 'Le Port compte désormais sept chats de plus.' }] },
      { t: 'La grue est en panne, et le grutier en grève. Dans cet ordre.', sans: { chance: -0.08 }, choix: [
        { nom: 'Payer le grutier', e: { cout: 0.12, chance: 0.04 }, r: 'La panne aussi avait des revendications.' },
        { nom: 'Tout porter à la main', e: { butin: 0.8 }, r: 'Le reste du conteneur est encore fantôme.' }] },
    ],
    gala: [
      { t: 'Deux cents manteaux noirs, tous identiques. L\'élite a froid de la même façon.', sans: { butin: 0.8 }, choix: [
        { nom: 'Fouiller les poches une par une', e: { duree: 0.3 }, r: 'Beaucoup de bonbons à la menthe.' },
        { nom: 'Prendre les deux cents', e: { butin: 1.3, chance: -0.1 }, r: 'Il a fallu tout enfiler. Personne n\'a bougé vite.' }] },
      { t: 'Le préfet confie son manteau à l\'équipe. Il attend un ticket.', sans: { chance: -0.1 }, choix: [
        { nom: 'Lui donner un ticket', e: { butin: 0.9, chance: 0.05 }, r: 'Le numéro 12. Il l\'a rangé avec soin.' },
        { nom: 'Garder le manteau', e: { butin: 1.2, dossier: 4 }, r: 'Il y avait un discours dans la poche. Très long.' }] },
    ],
    coffre: [
      { t: 'La chambre forte est ouverte. Personne dans l\'équipe n\'aime ça.', sans: { chance: -0.1 }, choix: [
        { nom: 'Vérifier chaque mètre', e: { duree: 0.25 }, r: 'Quelqu\'un avait oublié de fermer. C\'est tout.' },
        { nom: 'Entrer, et faire vite', e: { butin: 1.2, chance: -0.06 }, r: 'Ils ont couru avec des sacs. Ça n\'a rien de discret.' }] },
      { t: 'Un joueur les a suivis. Il croit que c\'est la salle des gros paris.', sans: { chance: -0.08 }, choix: [
        { nom: 'Le laisser gagner', e: { cout: 0.1, chance: 0.04 }, r: 'Il reviendra la semaine prochaine. Pas eux.' },
        { nom: 'L\'embaucher pour la soirée', e: { chaleur: 6 }, r: 'Il a porté un sac, et raconté la soirée à tout l\'hôtel.' }] },
    ],
    musee: [
      { t: 'Au mur, c\'est déjà une copie. Quelqu\'un est passé avant.', sans: { butin: 0.7 }, choix: [
        { nom: 'Chercher l\'originale dans la réserve', e: { duree: 0.25, chance: -0.04 }, r: 'Elle calait une étagère.' },
        { nom: 'Prendre la copie, elle est très bonne', e: { butin: 0.8, chance: 0.12 }, r: 'Meilleure que l\'originale, d\'après l\'acheteur.' }] },
      { t: 'Le gardien veut expliquer la toile. Il en a pour une heure.', sans: { chance: -0.08 }, choix: [
        { nom: 'L\'écouter jusqu\'au bout', e: { duree: 0.2, chance: 0.05 }, r: 'L\'équipe a pris des notes. Deux ont pleuré.' },
        { nom: 'Lui faire tenir l\'échelle', e: { butin: 1.15, chaleur: 6 }, r: 'Il l\'a très bien tenue. Il s\'en souvient aussi très bien.' }] },
    ],
    virement: [
      { t: 'La banque pose une question secrète : le nom du premier chien du client.', sans: { chance: -0.1 }, choix: [
        { nom: 'Essayer tous les noms de chien', e: { duree: 0.25 }, r: 'C\'était Médor. Il fallait commencer par Médor.' },
        { nom: 'Appeler le client pour demander', e: { chaleur: 6, chance: 0.05 }, r: 'Il a trouvé la conversation très agréable.' }] },
      { t: 'Il y a un zéro de trop. Personne ne sait de quel côté.', sans: { chance: -0.08 }, choix: [
        { nom: 'L\'enlever', e: { butin: 0.85, chance: 0.08 }, r: 'Le virement a retrouvé une taille humaine.' },
        { nom: 'Le laisser', e: { butin: 1.35, dossier: 6 }, r: 'La banque a cru à une fusion.' }] },
    ],
    opa: [
      { t: 'En face, le président ne dort pas. Il relit les statuts.', sans: { chance: -0.08 }, choix: [
        { nom: 'Lui proposer un poste', e: { cout: 0.1, chance: 0.05 }, r: 'Vice-président des plantes vertes. Il a dit oui.' },
        { nom: 'Signer plus vite que lui', e: { chaleur: 6, butin: 1.1 }, r: 'Il en était à l\'article 9.' }] },
      { t: 'Un journaliste appelle au sujet d\'une rumeur. C\'est la bonne.', sans: { chance: -0.1 }, choix: [
        { nom: 'Lui promettre l\'exclusivité', e: { duree: 0.15 }, r: 'Il aura tout, dès que ce sera trop tard.' },
        { nom: 'Démentir', e: { dossier: 5, chance: 0.04 }, r: 'Le démenti a donné des idées à trois autres journalistes.' }] },
    ],
  };

  function creer({ D, C, H, revenuBase, perk, mods, arsenal, atout, gagner, chauffer, instruire, noter, fidelite, gestion }) {
    const maniere = (id) => MANIERES.find((m) => m.id === id) || MANIERES[1];
    const maxCoups = (S) => 1 + atout(S, 'reseau'), rangCoup = (id) => D.MILIEUX.findIndex((m) => m.id === C[id].milieu);
    const borner = (p) => Math.max(0.05, Math.min(0.97, p));
    // Avant tout plan : la difficulté du coup, le lieutenant du milieu, les voitures.
    const base = (S, id) => { const h = D.HOMMES.find((x) => x.milieu === C[id].milieu).id; return C[id].chance + (S.hommes[h] ? S.hommes[h].loyaute / 500 : 0) + arsenal().coups(S); };
    const chanceCoup = (S, id) => borner(base(S, id));
    const gainCoup = (S, id) => C[id].gain * revenuBase(S) * (1 + 0.1 * perk(S, 'casse')) * mods(S).coup + 200;
    // Plus le coup est long, plus il rapproche ; ou plus il fâche.
    const estime = (id) => Math.min(5, 1 + Math.round(C[id].duree / 900)), rancune = (id) => 2 + 2 * estime(id);

    // ---- Le plan : gardé d'une fois sur l'autre. Un complice parti, ou déjà sur un coup, n'en fait plus partie.
    const refusComplice = (S, h) => (!S.hommes[h] ? 'ne travaille pas pour toi' : gestion().absent(S, h) ? 'déjà sur un coup' : '');
    const choisitManiere = (S) => S.coupsReussis >= REGLES.maniere, choisitComplice = (S) => S.coupsReussis >= REGLES.complice;
    function plan(S, id) { const p = S.plans[id] || {}; return { m: choisitManiere(S) ? maniere(p.m).id : 'prevu', qui: choisitComplice(S) && p.qui && !refusComplice(S, p.qui) ? p.qui : null }; }
    function preparer(S, id, { m, qui }) {
      if (!C[id] || S.justice) return false; const p = plan(S, id);
      if (m !== undefined) { if (!choisitManiere(S) || maniere(m).id !== m) return false; p.m = m; }
      if (qui !== undefined) { if (!choisitComplice(S) || qui && refusComplice(S, qui)) return false; p.qui = qui; }
      S.plans[id] = p; return true;
    }
    // Ce que vaut un plan. x : ce qu'un imprévu y a changé. fixe : le butin compté au départ ; ce qui bouge ensuite en ville n'y change rien.
    function devis(S, id, { m, qui } = plan(S, id), x = {}, fixe = gainCoup(S, id)) {
      const a = maniere(m), t = (qui && S.hommes[qui] && TALENTS[qui]) || {}, bruit = C[id].chaleur * a.bruit * (t.bruit || 1), butin = fixe * a.butin * (t.butin || 1) * (x.butin || 1), avec = !!(qui && S.hommes[qui]);
      return { chance: borner(borner(base(S, id) + a.chance + (t.chance || 0)) + (x.chance || 0)), butin, propre: butin * (t.propre || 0), duree: C[id].duree * a.duree * (t.duree || 1), hommes: a.hommes, vol: avec && S.hommes[qui].loyaute < REGLES.doute,
        ok: { chaleur: bruit / 2, loyaute: avec ? estime(id) : 0 }, ko: { chaleur: bruit, dossier: t.muet ? 0 : bruit / 2, loyaute: avec ? -rancune(id) : 0 } };
    }
    const refus = (S, id, p = plan(S, id)) => (S.coups.some((c) => c.id === id) ? 'il est déjà en cours' : S.coups.length >= maxCoups(S) ? 'ton équipe est déjà prise' : S.troupes < maniere(p.m).hommes ? 'il te faut deux hommes en réserve' : '');
    function lancerCoup(S, id) {
      const p = plan(S, id); if (S.justice || rangCoup(id) > S.rang || refus(S, id, p)) return false;
      const d = devis(S, id, p); S.troupes -= d.hommes; S.coups.push({ id, ...p, debut: S.t, fin: S.t + d.duree, butin: gainCoup(S, id) }); return true;
    }

    // ---- L'imprévu. c.imp : absent tant qu'on n'est pas à mi-chemin, null si tout va bien, sinon { n: l'histoire, r: ta réponse, -1 en attendant }.
    const milieu = (c) => (c.debut + c.fin) / 2, risqueImprevu = (id) => Math.min(0.8, 0.2 + C[id].duree / 5000);
    const histoire = (c) => (c.imp ? IMPREVUS[c.id][c.imp.n] : null), attend = (c) => !!c.imp && c.imp.r < 0;
    const change = (c) => (!c.imp ? {} : attend(c) ? histoire(c).sans : histoire(c).choix[c.imp.r].e);
    const bilan = (S, c, x = change(c)) => devis(S, c.id, c, x, c.butin); // le coup en route, tel qu'il se présente maintenant
    const cout = (S, c, i) => (histoire(c).choix[i].e.cout || 0) * bilan(S, c, {}).butin;
    function surgir(S, rng) {
      S.coups.forEach((c) => {
        if (c.imp !== undefined || S.t < milieu(c) || S.t >= c.fin) return;
        if (!choisitComplice(S) || rng() >= risqueImprevu(c.id)) { c.imp = null; return; }
        const n = S.imprevus[c.id] || 0; S.imprevus[c.id] = n + 1; c.imp = { n: n % IMPREVUS[c.id].length, r: -1 }; noter(S, histoire(c).t, 'mauvais', C[c.id].nom);
      });
    }
    function repondre(S, id, i) {
      const c = S.coups.find((x) => x.id === id); if (!c || S.justice || !attend(c) || !histoire(c).choix[i]) return null;
      const { e, r } = histoire(c).choix[i], prix = cout(S, c, i); if (S.sale < prix) return null;
      S.sale -= prix; if (e.duree) c.fin += e.duree * (c.fin - c.debut); c.imp.r = i; if (e.chaleur) chauffer(S, e.chaleur); if (e.dossier) instruire(S, e.dossier);
      return { reussi: true, texte: r };
    }

    // ---- Le retour
    function finirCoups(S, rng) {
      const finis = S.coups.filter((c) => c.fin <= S.t); if (!finis.length) return;
      S.coups = S.coups.filter((c) => c.fin > S.t);
      finis.forEach((c) => {
        const d = bilan(S, c), ok = rng() < d.chance, qui = S.hommes[c.qui] ? c.qui : null, vole = ok && d.vol && rng() < REGLES.vol, part = vole ? REGLES.garde : 1;
        if (ok) { gagner(S, d.butin * part); S.sale -= d.propre * part; S.propre += d.propre * part; S.troupes += d.hommes; S.coupsReussis++; chauffer(S, d.ok.chaleur); }
        else { chauffer(S, d.ko.chaleur); if (d.ko.dossier) instruire(S, d.ko.dossier); }
        const x = ok ? d.ok : d.ko; if (qui) fidelite(S, qui, x.loyaute);
        S.dernierCoup = { id: c.id, ok, sale: ok ? (d.butin - d.propre) * part : 0, propre: ok ? d.propre * part : 0, chaleur: x.chaleur, dossier: x.dossier || 0, hommes: ok ? 0 : d.hommes, qui, loyaute: x.loyaute, vole };
        noter(S, ok ? `${C[c.id].nom} : réussi. ${vole ? `${H[qui].nom} a compté le butin, et il en manque la moitié.` : qui ? MOTS[qui][0] : 'Le butin est à la planque.'}` : `${C[c.id].nom} : raté. ${qui ? MOTS[qui][1] : d.hommes ? 'Deux hommes ne sont pas rentrés.' : 'Tout le monde est rentré, les mains vides.'}`, ok ? 'bon' : 'mauvais');
      });
    }
    function passer(S, rng) { surgir(S, rng); finirCoups(S, rng); }
    // En ton absence, les coups suivent leur plan : personne ne t'appelle pour un détail.
    function absence(S, rng) { S.coups.forEach((c) => { if (c.imp === undefined && S.t >= milieu(c)) c.imp = null; }); finirCoups(S, rng); }

    const neuf = () => ({ plans: {}, imprevus: {}, dernierCoup: null });
    function valider(S, o) {
      const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), num = Number.isFinite;
      S.plans = Object.fromEntries(Object.entries(objet(o.plans)).filter(([id, p]) => C[id] && p).map(([id, p]) => [id, { m: maniere(p.m).id, qui: H[p.qui] ? p.qui : null }]));
      S.imprevus = Object.fromEntries(Object.entries(objet(o.imprevus)).filter(([id, n]) => C[id] && Number.isInteger(n) && n >= 0));
      // Un coup d'avant les préparatifs suit l'ancien plan, sans imprévu.
      S.coups = S.coups.map((c) => {
        const ancien = !num(c.debut) || c.debut >= c.fin, l = IMPREVUS[c.id], i = c.imp, x = { id: c.id, m: ancien ? 'prevu' : maniere(c.m).id, qui: !ancien && S.hommes[c.qui] ? c.qui : null, debut: ancien ? c.fin - C[c.id].duree : c.debut, fin: c.fin };
        if (num(c.butin) && c.butin >= 0) x.butin = c.butin;
        if (ancien || i === null) x.imp = null; else if (i !== undefined) x.imp = l[i.n] && [-1, 0, 1].includes(i.r) ? { n: i.n, r: i.r } : null;
        return x;
      });
      const d = o.dernierCoup; S.dernierCoup = d && C[d.id] && typeof d.ok === 'boolean' && [d.sale, d.propre, d.chaleur, d.dossier, d.hommes, d.loyaute].every(num) ? { id: d.id, ok: d.ok, sale: d.sale, propre: d.propre, chaleur: d.chaleur, dossier: d.dossier, hommes: d.hommes, qui: H[d.qui] ? d.qui : null, loyaute: d.loyaute, vole: d.vole === true } : null;
    }
    return { maniere, maxCoups, rangCoup, chanceCoup, gainCoup, choisitManiere, choisitComplice, refusComplice, plan, preparer, devis, refus, lancerCoup, risqueImprevu, histoire, attend, bilan, cout, repondre, passer, absence, neuf, valider };
  }
  const X = { MANIERES, TALENTS, REGLES, MOTS, IMPREVUS, creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Coups = X;
})(typeof window !== 'undefined' ? window : globalThis);
