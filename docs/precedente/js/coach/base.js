// Outils communs à tous les écrans : texte, chiffres qui roulent, mannequin, demande de confirmation.
import { ANIMATIONS, FICHES } from '../data/fiches.js';
import { VIDEOS } from '../data/videos.js';
import { muscles } from '../logique/programme.js';
import { fr } from '../logique/nombres.js';
import { corps } from '../dessin.js';

/** L'aperçu est servi depuis un sous-dossier, mais partage les images et les vidéos. */
export const RACINE = globalThis.COACH_RACINE || new URL('../../', import.meta.url).href;
export const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
export const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const SOUPLE = 'cubic-bezier(.25,.9,.3,1)';
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const lien = (v, a) => `#${v}/${encodeURIComponent(a)}`;
export const gros = v => Math.round(v).toLocaleString('fr-FR').replace(/\s/g, ' ');
export const kilos = v => fr(v);
/** « 26 déc. » en fin de phrase ne prend pas un deuxième point. Espaces insécables : un « ? » ou une unité ne passe jamais seul à la ligne. */
export const typo = h => h.replace(/(\p{L}\.)\.(?!\.)/gu, '$1').replace(/ ([?!:;»%])(?=[\s<"&]|$)/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (kg|g|ml|min|reps|kcal|s|séries?|sur \d+)(?=[\s<.,)&]|$)/g, '$1\u00a0$2');
export const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
export const dire = t => { $('#dit').textContent = ''; $('#dit').textContent = t; };
export const COULEURS = { p: '#ff9a2e', u: '#5b8cff', l: '#d8ec4a' }, REPOS = '#f4f3ef';
export const couleur = id => id ? COULEURS[id[0]] : REPOS;
/** Un nom avec un tiret ne se coupe pas au milieu du mot. */
export const nom = n => esc(n).replace(/\S+-\S+/g, '<em>$&</em>');

/* ---------- chiffres qui roulent ---------- */
const lettre = c => `<span${c === ' ' ? ' class="esp"' : ''}><i>${c === ' ' ? '&nbsp;' : c}</i></span>`;
export const nombre = (t, classe = '') => `<span class="n ${classe}" data-t="${t}" data-l="${t.length}" role="text" aria-label="${t}">${[...t].map(lettre).join('')}</span>`;
export function rouler(el, texte, sens = 1, duree = 260) {
  const avant = el.dataset.t; if (avant === texte) return;
  el.dataset.t = texte; el.dataset.l = texte.length; el.setAttribute('aria-label', texte);
  if (avant == null || avant.length !== texte.length || calme()) {
    el.innerHTML = [...texte].map(lettre).join('');
    if (avant != null && !calme()) el.animate([{ transform: 'scale(.86)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: SOUPLE });
    return;
  }
  [...texte].forEach((c, k) => {
    if (c === avant[k]) return;
    const s = el.children[k]; s.replaceChildren(s.lastElementChild); // un toucher rapide finit l'animation précédente
    const vieux = s.firstElementChild, neuf = document.createElement('i'); vieux.getAnimations().forEach(a => a.cancel()); neuf.textContent = c; s.append(neuf);
    vieux.animate([{ transform: 'none' }, { transform: `translateY(${-sens * 100}%)` }], { duration: duree, easing: SOUPLE, fill: 'forwards' });
    neuf.animate([{ transform: `translateY(${sens * 100}%)` }, { transform: 'none' }], { duration: duree, easing: SOUPLE }).finished.then(() => { if (neuf.isConnected && neuf !== s.firstElementChild) vieux.remove(); }, () => {});
  });
}

/* ---------- mannequin ---------- */
export const fichier = f => `${RACINE}videos/${f}?v=${VIDEOS[f]?.v || 0}`;
export const animation = n => { const a = ANIMATIONS[n], v = a?.vues.filter(x => VIDEOS[`${a.id}-${x}.mp4`]); return v?.length ? { id: a.id, vues: v } : null; };
export const VUES = { face: 'De face', dos: 'De dos', profil: 'De profil', 'trois-quarts': 'De trois quarts' };
export const schema = n => { const m = FICHES[n] || muscles(n); return `<div class="schema" role="img" aria-label="Muscles travaillés">${m ? corps(m.principaux, m.secondaires) : ''}</div>`; };
/** La vidéo si elle existe, sinon le schéma des muscles. */
export function mannequin(n, vue = 0) {
  const a = animation(n); if (!a) return `<div class="corps sans">${schema(n)}</div>`;
  const f = `${a.id}-${a.vues[vue]}`;
  return `<div class="corps" data-nom="${esc(n)}"><video src="${fichier(f + '.mp4')}" poster="${fichier(f + '.jpg')}" muted loop autoplay playsinline disablepictureinpicture disableremoteplayback aria-label="Animation : ${esc(n)}"></video></div>`;
}
export function brancher(page) {
  for (const v of $$('video', page)) {
    v.muted = true;
    v.addEventListener('error', () => { const c = v.closest('.corps'); if (c) { c.classList.add('sans'); c.innerHTML = schema(c.dataset.nom); c.closest('section')?.classList.add('absente'); } });
    if (calme()) { v.autoplay = false; v.pause(); v.currentTime = 1; } else v.play().catch(() => {});
  }
}

/* ---------- confirmation ---------- */
/** Demande une réponse. boutons : [[valeur, texte, 'fort'?]]. Toucher à côté répond null. */
export function demander(titre, texte, boutons) {
  return new Promise(ok => {
    const d = document.createElement('dialog'); d.className = 'demande';
    d.innerHTML = `<h2>${typo(titre)}</h2>${texte ? `<p>${typo(texte)}</p>` : ''}${boutons.map(([v, t, c = '']) => `<button value="${v}" class="${c || 'simple'}">${t}</button>`).join('')}`;
    const fin = v => { d.close(); d.remove(); ok(v); };
    d.addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('button'); if (b) fin(b.value); else if (ev.target === d) fin(null); });
    d.addEventListener('cancel', ev => { ev.preventDefault(); fin(null); });
    document.body.append(d); d.showModal();
    if (!calme()) d.animate([{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: SOUPLE });
  });
}
let T;
export function annoncer(t, bouton = '') {
  const a = $('#annonce'); a.innerHTML = `<span></span>${bouton}`; a.firstChild.textContent = t; a.hidden = false; clearTimeout(T); if (!bouton) T = setTimeout(() => { a.hidden = true; }, 3800);
}

/* ---------- liens entre les écrans ---------- */
/** Rempli par app.js : rendre(), aller(adresse), retour(). */
export const app = {};
export const etiquette = (t, a, extra = '', c = 'lien') => `<button class="${c}" data-a="${a}" ${extra}>${t}</button>`;
export const tete = (titre, sous = '', c = '') => `<header class="tete ${c}"><button class="retour" data-a="retour">Retour</button><h1>${titre}</h1>${sous ? `<p>${sous}</p>` : ''}</header>`;
/** Une ligne de menu : un nom, une valeur, et on y va. */
export const rang = (href, titre, valeur = '', sous = '') => `<li><a href="${href}"><span>${titre}${sous ? `<small>${sous}</small>` : ''}</span>${valeur ? `<b>${valeur}</b>` : ''}</a></li>`;
export const puces = (l, actif, a, d) => `<div class="puces">${l.map(([k, n]) => `<button data-a="${a}" data-${d}="${k}" aria-pressed="${k === actif}">${n}</button>`).join('')}</div>`;
/** Une flèche et un mot, jamais la flèche seule. sens : 1 monte, 0 pareil, -1 baisse. */
export const fleche = (sens, mot) => `<span class="fleche s${sens}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13M10.5 4.5 16 10l-5.5 5.5"/></svg>${mot}</span>`;
export const repos = s => s >= 120 ? `${String(s / 60).replace('.', ',')} min` : `${s} s`;
export const simple = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toLowerCase();
export const mots = q => simple(q).split(/\s+/).filter(Boolean);
