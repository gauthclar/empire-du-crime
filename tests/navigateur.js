/* Un navigateur de carton : juste assez pour charger la vraie page sous Node, l'horloge en main.
   Aucune dependance. Rien n'est dessine : le canevas accepte tout et n'affiche rien. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const RACINE = process.env.JEU || path.join(__dirname, '..');
const VIDES = new Set(['meta', 'link', 'br', 'img', 'input', 'hr']);

class Texte { constructor(t) { this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } remove() { retirer(this); } }
const retirer = (n) => { const p = n.parentNode; if (p) { p.childNodes.splice(p.childNodes.indexOf(n), 1); n.parentNode = null; } };
class Element {
  constructor(tag, page) {
    Object.assign(this, { tagName: tag.toUpperCase(), page, childNodes: [], parentNode: null, attrs: {}, ecoute: {}, className: '', id: '', type: '', value: '', title: '', href: '', download: '', disabled: false, hidden: false, tabIndex: 0, scrollTop: 0, width: 0, height: 0 });
    this.style = { setProperty(k, v) { this[k] = v; } }; const attrs = this.attrs, nom = (k) => 'data-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
    this.dataset = new Proxy({}, { get: (_, k) => attrs[nom(k)], set: (_, k, v) => { attrs[nom(k)] = String(v); return true; } });
    const mots = () => this.className.split(/\s+/).filter(Boolean), poser = (l) => { this.className = [...new Set(l)].join(' '); };
    this.classList = { contains: (c) => mots().includes(c), add: (...c) => poser([...mots(), ...c]), remove: (...c) => poser(mots().filter((x) => !c.includes(x))), toggle: (c, o = !mots().includes(c)) => { poser(o ? [...mots(), c] : mots().filter((x) => x !== c)); return o; } };
  }
  get children() { return this.childNodes.filter((n) => n instanceof Element); } get childElementCount() { return this.children.length; } get firstChild() { return this.childNodes[0] || null; }
  get textContent() { return this.childNodes.map((n) => n.textContent).join(''); } set textContent(t) { this.replaceChildren(String(t)); }
  mettre(l, ou) { const n = l.map((x) => x instanceof Element || x instanceof Texte ? x : new Texte(x)); n.forEach((x) => { retirer(x); x.parentNode = this; }); this.childNodes.splice(ou, 0, ...n); }
  append(...l) { this.mettre(l, this.childNodes.length); } prepend(...l) { this.mettre(l, 0); } replaceChildren(...l) { [...this.childNodes].forEach(retirer); this.append(...l); }
  replaceWith(...l) { const p = this.parentNode, i = p.childNodes.indexOf(this); retirer(this); p.mettre(l, i); } before(...l) { this.parentNode.mettre(l, this.parentNode.childNodes.indexOf(this)); } remove() { retirer(this); }
  setAttribute(k, v) { if (k === 'class') this.className = String(v); else if (k === 'id' || k === 'hidden') this[k] = k === 'hidden' ? true : String(v); else this.attrs[k] = String(v); }
  getAttribute(k) { return k === 'class' ? this.className : k === 'id' ? this.id : this.attrs[k] ?? null; } hasAttribute(k) { return k in this.attrs; } removeAttribute(k) { delete this.attrs[k]; }
  matches(s) { return !s.includes(':') && [...s.matchAll(/([.#]?)([\w-]+)|\[([\w-]+)=["']?([^\]"']+)["']?\]/g)].every(([, sorte, mot, attr, v]) => attr ? this.getAttribute(attr) === v : sorte === '.' ? this.classList.contains(mot) : sorte === '#' ? this.id === mot : this.tagName === mot.toUpperCase()); }
  tous() { return this.children.flatMap((e) => [e, ...e.tous()]); } querySelectorAll(s) { return this.tous().filter((e) => e.matches(s)); } querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  closest(s) { for (let e = this; e; e = e.parentNode) if (e.matches(s)) return e; return null; } contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  get visible() { for (let e = this; e; e = e.parentNode) if (e.hidden || e.style.display === 'none') return false; return true; } get offsetParent() { return this.visible ? this.parentNode : null; }
  addEventListener(t, f) { (this.ecoute[t] = this.ecoute[t] || []).push(f); } removeEventListener() {}
  dispatchEvent(ev) { ev.target = ev.target || this; ev.preventDefault = ev.stopPropagation = () => {}; for (let e = this; e; e = e.parentNode) (e.ecoute[ev.type] || []).forEach((f) => f(ev)); return true; } click() { if (!this.disabled) this.dispatchEvent({ type: 'click' }); }
  focus() { this.page.document.activeElement = this; } blur() {} select() {} scrollIntoView() {} animate() { return { finished: Promise.resolve(), cancel() {} }; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 590, bottom: 900, width: 590, height: 900 }; } get clientWidth() { return 590; } get clientHeight() { return 900; } get offsetWidth() { return 240; } get offsetHeight() { return 120; }
  getContext() { const c = this; return this.pinceau || (this.pinceau = new Proxy({ canvas: c, globalAlpha: 1, measureText: () => ({ width: 10 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } })); }
}

// Lit index.html : balises, attributs, textes. Rend le corps et la liste des scripts, dans l'ordre de la page.
function lireHtml(page) {
  const html = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, ''), racine = new Element('html', page), pile = [racine], scripts = [];
  for (const [, fin, tag, attrs, texte] of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/g)) {
    const haut = pile[pile.length - 1]; if (texte !== undefined) { if (texte.trim()) haut.append(texte.trim()); continue; } if (fin) { pile.pop(); continue; }
    const e = new Element(tag, page); for (const [, k, v] of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) e.setAttribute(k, v || ''); haut.append(e); if (tag === 'script') scripts.push(e.getAttribute('src').replace(/\?.*/, '')); if (!VIDES.has(tag)) pile.push(e);
  }
  return { racine, scripts };
}

/* Ouvre la page. stock : le stockage, partage entre plusieurs pages du meme navigateur ; heure : { t } en millisecondes, partagee aussi ; telephone : un ecran etroit. */
function ouvrir({ stock = { l: new Map(), pages: [] }, heure = { t: Date.UTC(2026, 11, 22, 12) }, telephone = false } = {}) {
  const page = { stock, heure, minuteries: [], images: [], ecoute: {}, relue: 0, defile: [] }, { racine, scripts } = lireHtml(page), parId = new Map(), $ = (id) => { let e = parId.get(id); if (!e || !racine.contains(e)) { e = racine.tous().find((x) => x.id === id) || null; parId.set(id, e); } return e; };
  const envoyer = (cible, ev) => (cible.ecoute[ev.type] || []).forEach((f) => f(ev)), ecouter = (o) => (t, f) => { (o.ecoute[t] = o.ecoute[t] || []).push(f); };
  const document = page.document = { ecoute: {}, documentElement: racine, body: racine.querySelector('body'), hidden: false, activeElement: null, title: '', fonts: { ready: Promise.resolve(), status: 'loaded', load: () => Promise.resolve([]) }, createElement: (t) => new Element(t, page), createElementNS: (_, t) => new Element(t, page), getElementById: $, querySelector: (s) => racine.querySelector(s), querySelectorAll: (s) => racine.querySelectorAll(s) }; document.addEventListener = ecouter(document);
  class LaDate extends Date { constructor(...a) { if (a.length) super(...a); else super(heure.t); } static now() { return heure.t; } }
  const minuterie = (repete) => (f, ms = 0) => { page.minuteries.push({ f, ms, a: heure.t + ms, repete, id: page.minuteries.length + 1 }); return page.minuteries.length; };
  const arreter = (id) => { const m = page.minuteries.find((x) => x.id === id); if (m) m.morte = true; };
  const w = { document, console, Date: LaDate, localStorage: { getItem: (k) => stock.l.has(k) ? stock.l.get(k) : null, setItem: (k, v) => { stock.l.set(k, String(v)); stock.pages.filter((p) => p !== page && !p.fermee).forEach((p) => envoyer(p, { type: 'storage', key: k })); }, removeItem: (k) => { stock.l.delete(k); } },
    addEventListener: ecouter(page), removeEventListener() {}, matchMedia: (q) => ({ matches: (telephone ? /max-width/ : /min-width/).test(q), addEventListener() {} }), getComputedStyle: () => ({ position: 'absolute', getPropertyValue: () => '#335577' }), performance: { now: () => heure.t - Date.UTC(2026, 11, 22) }, devicePixelRatio: 1, innerWidth: 1440, innerHeight: 900,
    setInterval: minuterie(true), setTimeout: minuterie(false), clearTimeout: arreter, clearInterval: arreter, scrollTo() {}, scrollBy: (o) => page.defile.push(o.top), scrollY: 0, requestAnimationFrame: (f) => { page.images.push(f); }, ResizeObserver: class { observe() {} }, IntersectionObserver: class { observe() {} }, Path2D: class {}, Blob: class {}, URL: { createObjectURL: () => 'blob:', revokeObjectURL() {} }, atob, btoa, escape, unescape, location: { reload() { page.relue++; } } };
  w.window = w; vm.createContext(w); stock.pages.push(page);
  scripts.forEach((s) => vm.runInContext(fs.readFileSync(path.join(RACINE, s), 'utf8'), w, { filename: s }));
  return Object.assign(page, {
    $, w, lire: () => JSON.parse(stock.l.get('empire-du-crime') || 'null'),
    // Le temps passe : les minuteries dues sonnent, et l'image est dessinee deux fois par seconde.
    avancer(secondes, present = true) { for (let i = 0; i < secondes * 5; i++) { heure.t += 200; if (present && i % 50 === 0) this.toucher(); for (const m of [...page.minuteries]) if (m.a <= heure.t && !m.morte) { if (m.repete) m.a = heure.t + m.ms; else m.morte = true; m.f(); } if (i % 3 === 0) page.images.splice(0).forEach((f) => f(w.performance.now())); } },
    toucher() { envoyer(page, { type: 'pointermove' }); }, toucherFort() { envoyer(page, { type: 'pointerdown' }); }, cacher(oui) { document.hidden = oui; envoyer(document, { type: 'visibilitychange' }); }, fermer() { envoyer(page, { type: 'pagehide' }); page.fermee = true; },
    onglets: () => $('onglets').children.filter((b) => b.visible), boutons: (ou = 'contenu') => $(ou).querySelectorAll('button').filter((b) => b.visible), texte: (id) => $(id).textContent,
  });
}
module.exports = { ouvrir, Element };
