/* Ce qui prend du temps : améliorer une affaire, aménager une zone, bâtir un grand projet.
   Un chantier avance en temps réel, même quand tu n'es pas là. Les équipes sont rares : il faut choisir. */
(function (racine) {
  'use strict';
  const MINUTES = [2, 20, 120, 480]; // une amélioration, de la première à la quatrième ; plus long dans les gros milieux
  /* Les grands projets : un seul à la fois, avec sa propre équipe. prix : en jours de recettes normales, payés en argent propre.
     effet : mêmes mots que les décisions (m, tout, expo, cap), jusqu'à la prison ou l'héritier. */
  const PROJETS = [
    { id: 'stade', nom: 'Le stade', heures: 16, prix: 30, texte: 'Quarante mille places, soixante mille billets vendus.', effet: { cap: 1.25 } },
    { id: 'port', nom: 'Le port franc', heures: 20, prix: 35, texte: 'Un quai où la douane n\'a pas le droit d\'entrer. C\'est écrit sur la grille.', effet: { m: { casse: 1.25, contrebande: 1.25 } } },
    { id: 'hopital', nom: 'L\'aile de l\'hôpital', heures: 24, prix: 40, texte: 'Ton nom est sur la plaque. Les juges y sont très bien soignés.', effet: { expo: 0.85 } },
    { id: 'tour', nom: 'La tour', heures: 30, prix: 50, texte: 'Trente étages. Personne ne sait ce qu\'on fait au vingt-huitième.', effet: { tout: 1.1 } },
  ];
  const projet = (id) => PROJETS.find((x) => x.id === id);

  function creer({ niv, nbPaliers, payer, ref, noter, ouvert, nomAffaire, A, cout, gestion, AMELIO_MAX }) {
    const equipes = (S) => { const r = Math.max(S.rang, S.rangMax); return 1 + (r >= 3) + (r >= 6); };
    const enCours = (S) => S.chantiers.filter((c) => c.quoi !== 'projet');
    const trouver = (S, quoi, id) => S.chantiers.find((c) => c.quoi === quoi && c.id === String(id)) || null;
    // Secondes avant qu'une équipe se libère ; 0 si l'une d'elles attend déjà.
    const attente = (S) => { const l = enCours(S); return l.length < equipes(S) ? 0 : Math.max(0, Math.min(...l.map((c) => c.fin)) - S.t); };
    const lancer = (S, quoi, id, minutes, plus) => { S.chantiers.push({ quoi, id: String(id), fin: S.t + minutes * 60, duree: minutes * 60, ...plus }); return true; };

    // ---- Améliorer une affaire : la première demande le niveau 10, puis 25, 50 et 100.
    const minutesAmelio = (S, id) => MINUTES[S.amelio[id] || 0] * (1 + A[id].rang / 2);
    const pretAmelio = (S, id) => niv(S, id) > 0 && (S.amelio[id] || 0) < Math.min(AMELIO_MAX, nbPaliers(niv(S, id)));
    function ameliorer(S, id) {
      if (S.justice || !pretAmelio(S, id) || trouver(S, 'amelio', id) || attente(S) > 0 || !payer(S, 'propre', cout(S, id))) return false;
      return lancer(S, 'amelio', id, minutesAmelio(S, id));
    }

    // ---- Grands projets
    const coutProjet = (S, id) => projet(id).prix * ref(S);
    function batir(S, id) {
      if (S.justice || !projet(id) || !ouvert(S, 'projets') || S.projets[id] || S.chantiers.some((c) => c.quoi === 'projet') || !payer(S, 'propre', coutProjet(S, id))) return false;
      noter(S, `${projet(id).nom} : première pierre posée. Le maire tenait la truelle.`, 'bon'); return lancer(S, 'projet', id, projet(id).heures * 60);
    }

    // Rend le nom de ce qui vient d'être terminé.
    function passer(S) {
      if (!S.chantiers.length) return [];
      const finis = S.chantiers.filter((c) => c.fin <= S.t); if (!finis.length) return [];
      S.chantiers = S.chantiers.filter((c) => c.fin > S.t);
      return finis.map((c) => {
        let nom; S.faits.chantiers++;
        if (c.quoi === 'amelio') { S.amelio[c.id] = (S.amelio[c.id] || 0) + 1; nom = nomAffaire(S, A[c.id]); noter(S, `Chantier fini : ${nom}, +25 % de revenus.`, 'bon'); }
        else if (c.quoi === 'zone') { nom = gestion().livrer(S, +c.id, c.t); noter(S, `Chantier fini : ${nom}.`, 'bon'); }
        else { S.projets[c.id] = 1; nom = projet(c.id).nom; noter(S, `Inauguration : ${nom[0].toLowerCase() + nom.slice(1)}. Il a fallu trois paires de ciseaux.`, 'bon'); }
        return nom;
      });
    }
    function valider(S, o) {
      const l = Array.isArray(o.chantiers) ? o.chantiers : [], bon = (c) => c && typeof c.id === 'string' && Number.isFinite(c.fin) && Number.isFinite(c.duree) && c.duree > 0
        && (c.quoi === 'amelio' ? !!A[c.id] : c.quoi === 'projet' ? !!projet(c.id) : c.quoi === 'zone' && gestion().a(c.t) && S.zones[+c.id]);
      S.chantiers = l.filter(bon).slice(0, 4).map((c) => ({ quoi: c.quoi, id: c.id, fin: c.fin, duree: c.duree, ...(c.t ? { t: c.t } : {}) }));
      S.projets = Object.fromEntries(PROJETS.filter((p) => o.projets && o.projets[p.id]).map((p) => [p.id, 1]));
    }
    return { equipes, enCours, trouver, attente, lancer, minutesAmelio, pretAmelio, ameliorer, coutProjet, batir, passer, valider };
  }
  const X = { MINUTES, PROJETS, projet, creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else racine.Chantiers = X;
})(typeof window !== 'undefined' ? window : globalThis);
