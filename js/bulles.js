/* Bulles d'aide. Bulles.sur(element, () => texte) : le texte est relu tant que la bulle est ouverte.
   Souris : survol. Clavier : focus. Tactile : appui long sur un bouton (qui ne le déclenche pas),
   simple toucher sur le reste. */
(function (racine) {
  'use strict';
  const textes = new WeakMap();
  let boite, cible = null, visee = null, attente = 0, avaler = false, depart = null, ouverture = () => {};

  function sur(e, f) {
    textes.set(e, f); e.dataset.bulle = '';
    if (e.tagName !== 'BUTTON' && e.tagName !== 'INPUT') e.tabIndex = 0;
    return e;
  }
  const trouver = (n) => (n && n.closest ? n.closest('[data-bulle]') : null);
  function fermer() {
    clearTimeout(attente); visee = null;
    if (cible) cible.removeAttribute('aria-describedby');
    cible = null; boite.hidden = true;
  }
  function ouvrir(e) {
    if (!e || !e.isConnected || !textes.has(e)) return;
    if (cible !== e) fermer();
    cible = e; e.setAttribute('aria-describedby', 'bulle'); boite.hidden = false; rafraichir(); ouverture();
  }
  function rafraichir() {
    if (!cible) return;
    const t = cible.isConnected && cible.offsetParent !== null ? textes.get(cible)() : '';
    if (!t) { fermer(); return; }
    if (boite.textContent !== t) boite.textContent = t;
    const r = cible.getBoundingClientRect(), b = boite.getBoundingClientRect(), m = 8;
    boite.style.left = Math.max(m, Math.min(innerWidth - b.width - m, r.left + r.width / 2 - b.width / 2)) + 'px';
    boite.style.top = Math.max(m, r.top - b.height - m >= m ? r.top - b.height - m : Math.min(innerHeight - b.height - m, r.bottom + m)) + 'px';
  }
  function init(auPremier) {
    ouverture = auPremier; boite = document.getElementById('bulle');
    // pointermove en plus de pointerover : après un défilement, l'élément sous la souris n'émet plus de pointerover.
    const survoler = (ev) => {
      if (ev.pointerType === 'touch') return;
      const e = trouver(ev.target);
      if (e !== refusee) refusee = null;
      if (e === cible || e === visee || (e && e === refusee)) return;
      fermer(); if (e) { visee = e; attente = setTimeout(() => ouvrir(e), 300); }
    };
    let refusee = null; // fermée avec Échap : ne revient pas tant qu'on n'a pas quitté l'élément
    document.addEventListener('pointerover', survoler); document.addEventListener('pointermove', survoler);
    document.documentElement.addEventListener('pointerleave', (ev) => { if (ev.pointerType !== 'touch') fermer(); });
    document.addEventListener('focusin', (ev) => { const e = trouver(ev.target); if (e && e.matches(':focus-visible')) ouvrir(e); });
    document.addEventListener('focusout', (ev) => { if (ev.target === cible) fermer(); });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { refusee = cible; fermer(); } });
    document.addEventListener('scroll', fermer, true);
    document.addEventListener('pointerdown', (ev) => {
      avaler = false; if (ev.pointerType !== 'touch') return;
      fermer(); const e = trouver(ev.target); if (!e) return;
      if (e.tagName !== 'BUTTON') { attente = setTimeout(() => ouvrir(e), 80); return; }
      depart = [ev.clientX, ev.clientY]; attente = setTimeout(() => { avaler = true; ouvrir(e); }, 450);
    });
    const annuler = () => { if (!cible) clearTimeout(attente); };
    document.addEventListener('pointermove', (ev) => { if (depart && ev.pointerType === 'touch' && Math.hypot(ev.clientX - depart[0], ev.clientY - depart[1]) > 10) annuler(); });
    document.addEventListener('pointerup', (ev) => { if (ev.pointerType === 'touch' && trouver(ev.target) && trouver(ev.target).tagName === 'BUTTON') annuler(); });
    document.addEventListener('pointercancel', annuler);
    document.addEventListener('contextmenu', (ev) => { if (avaler) ev.preventDefault(); });
    document.addEventListener('click', (ev) => { if (avaler) { avaler = false; ev.preventDefault(); ev.stopPropagation(); } }, true);
  }
  racine.Bulles = { init, sur, rafraichir, fermer };
})(window);
