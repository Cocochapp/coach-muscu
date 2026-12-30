// Bibliothèque d'exercices et fiche de technique.
import { FICHES, MUSCLES } from '../data/fiches.js';
import { TECHNIQUE } from '../data/technique.js';
import { faites } from '../logique/suivi.js';
import { dateCourte } from '../logique/dates.js';
import * as M from '../modele.js';
import * as E from './encours.js';
import { blocMedias } from './medias.js';
import { app, $, esc, lien, kilos, nom, mannequin, animation, schema, fichier, VUES, etiquette, tete, puces, mots, simple } from './base.js';

export const filtre = { q: '', m: '' };
const noms = l => l.map(m => MUSCLES[m]).join(', ');
export function resultats() {
  const w = mots(filtre.q), m = filtre.m, l = Object.keys(FICHES).filter(n => (!m || FICHES[n].principaux.includes(m) || FICHES[n].secondaires.includes(m)) && w.every(q => simple(n + ' ' + noms(FICHES[n].principaux)).includes(q)))
    .sort((a, b) => (m ? FICHES[b].principaux.includes(m) - FICHES[a].principaux.includes(m) : 0) || a.localeCompare(b, 'fr'));
  return l.length ? `<ul class="rangs">${l.map(n => `<li><a href="${lien('fiche', n)}"><span>${nom(n)}<small>${noms(FICHES[n].principaux)}${m && !FICHES[n].principaux.includes(m) ? `, et ${MUSCLES[m].toLowerCase()} en second` : ''}${animation(n) ? ', avec animation' : ''}</small></span></a></li>`).join('')}</ul>` : '<p>Aucun exercice trouvé. Essaie un autre mot, ou choisis « Tous ».</p>';
}
export const bibliotheque = () => `<section class="page">${tete('Fiches')}<input type="search" id="recherche" placeholder="Chercher un exercice" aria-label="Chercher un exercice" value="${esc(filtre.q)}" autocomplete="off">
  ${puces([['', 'Tous'], ...Object.entries(MUSCLES)], filtre.m, 'filtre-muscle', 'm')}<div id="resultats">${resultats()}</div></section>`;

/** Les dernières séances où l'exercice a été fait, la plus récente d'abord. */
const historique = n => M.seances().flatMap(s => s.ex.filter(x => x.n === n && faites(x).length).map(x => ({ d: s.d, s: faites(x) }))).reverse();
export function fiche(n) {
  const f = FICHES[n], t = TECHNIQUE[n]; if (!f) return `<section class="page">${tete('Fiche')}<p>Cet exercice n’a plus de fiche.</p></section>`;
  const a = animation(n), h = historique(n), e = E.enCours(), dedans = e && e.s.ex[e.i].n === n;
  return `<section class="lire">${etiquette(dedans ? 'Revenir à ma série' : 'Retour', dedans ? 'agrandir' : 'retour', '', 'retour')}${mannequin(n)}
    ${a ? `<div class="commandes">${a.vues.map((v, i) => `<button data-a="angle" data-v="${v}" aria-pressed="${!i}">${VUES[v] || v}</button>`).join('')}<button data-a="pause">Pause</button><button data-a="ralenti" aria-pressed="false">Ralenti</button></div>` : ''}
    <h1>${nom(n)}</h1><div class="muscles"><span class="rouge">${noms(f.principaux)}</span>${f.secondaires.length ? `<span class="orange">${noms(f.secondaires)}</span>` : ''}</div>
    <h2>Où le sentir</h2><p>${f.sentir}</p><h2>Réglage</h2><p>${f.reglage}</p>
    <h2>3 consignes</h2><ol class="consignes">${t.consignes.map(c => `<li>${c}</li>`).join('')}</ol><h2>À éviter</h2><p>${t.erreur}</p><h2>Respiration</h2><p>${f.respiration}</p>
    <h2>Mon historique</h2>${h.length ? `<ul class="historique">${h.slice(0, 5).map(x => `<li><span>${dateCourte(x.d)}</span><b>${E.serieTexte(n, x.s, kilos)}</b></li>`).join('')}</ul><a class="lien" href="${lien('charges', n)}">Voir toutes les semaines</a>` : '<p>Tu ne l’as pas encore fait.</p>'}
    ${a ? `<h2>Muscles</h2>${schema(n)}<div class="bloc-medias">${blocMedias()}</div>` : ''}</section>`;
}
const video = () => $('.lire .corps video');
export const ACTIONS = {
  'filtre-muscle': d => { filtre.m = d.m; app.rendre(); },
  angle: (d, b) => {
    const v = video(), a = animation(app.arg); if (!v || !a) return; const t = v.currentTime, r = v.playbackRate, joue = !v.paused, f = `${a.id}-${d.v}`;
    v.poster = fichier(f + '.jpg'); v.src = fichier(f + '.mp4'); v.onloadedmetadata = () => { v.currentTime = t; v.playbackRate = r; if (joue) v.play().catch(() => {}); };
    b.parentElement.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b));
  },
  pause: (d, b) => { const v = video(); if (!v) return; if (v.paused) { v.play().catch(() => {}); b.textContent = 'Pause'; } else { v.pause(); b.textContent = 'Lecture'; } },
  ralenti: (d, b) => { const v = video(); if (!v) return; const l = v.playbackRate === 1; v.playbackRate = l ? .4 : 1; b.setAttribute('aria-pressed', l); },
};
export function apresFiche(page) { const v = $('.corps video', page), b = $('[data-a=pause]', page); if (v?.paused && b && matchMedia('(prefers-reduced-motion:reduce)').matches) b.textContent = 'Lecture'; }
