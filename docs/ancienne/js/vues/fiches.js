import { FICHES, MUSCLES, ANIMATIONS } from '../data/fiches.js';
import { TECHNIQUE } from '../data/technique.js';
import { corps, IC } from '../dessin.js';
import { adresse, blocVideos } from '../videos.js';
import { esc, lien, entete } from './commun.js';

export const filtre = { q: '', m: '' };
const simple = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toLowerCase();
export function resultats() {
  const mots = simple(filtre.q).split(/\s+/).filter(Boolean);
  const l = Object.keys(FICHES).filter(n => (!filtre.m || FICHES[n].principaux.includes(filtre.m) || FICHES[n].secondaires.includes(filtre.m)) && mots.every(q => simple(n + ' ' + FICHES[n].principaux.map(m => MUSCLES[m]).join(' ')).includes(q)))
    .sort((a, b) => (filtre.m ? FICHES[b].principaux.includes(filtre.m) - FICHES[a].principaux.includes(filtre.m) : 0) || a.localeCompare(b, 'fr'));
  return l.length ? `<ul class="liens">${l.map(n => `<li><a href="${lien('fiche', n)}"><span>${esc(n)}<small>${FICHES[n].principaux.map(m => MUSCLES[m]).join(', ')}${filtre.m && !FICHES[n].principaux.includes(filtre.m) ? ` · ${MUSCLES[filtre.m]} en second` : ''}</small></span>${IC.suite}</a></li>`).join('')}</ul>` : '<p class="info">Aucun exercice trouvé. Essaie un autre mot, ou choisis « Tous ».</p>';
}
export function bibliotheque() {
  return `${entete('Fiches', 'Technique, réglages et muscles')}<main><input type="search" id="recherche" placeholder="Chercher un exercice" aria-label="Chercher un exercice" value="${esc(filtre.q)}" autocomplete="off">
  <div class="puces">${[['', 'Tous'], ...Object.entries(MUSCLES)].map(([k, n]) => `<button data-a="muscle" data-m="${k}" aria-pressed="${k === filtre.m}">${n}</button>`).join('')}</div><div id="resultats">${resultats()}</div></main>`;
}
export function fiche(n) {
  const f = FICHES[n], t = TECHNIQUE[n], a = ANIMATIONS[n];
  if (!f) return `${entete('Fiche', '', IC.retour)}<main><p class="info">Cet exercice n’existe pas.</p></main>`;
  return `${entete(esc(n), '', IC.retour)}<main class="fiche">
  ${a ? `<div class="film" data-id="${a.id}"><video src="${adresse(`${a.id}-${a.vues[0]}.mp4`)}" poster="${adresse(`${a.id}-${a.vues[0]}.jpg`)}" width="720" height="720" muted loop playsinline webkit-playsinline autoplay preload="auto" disablepictureinpicture disableremoteplayback aria-label="Animation : ${esc(n)}"></video><p class="info absence">Animation indisponible sans réseau. Tu peux la télécharger quand tu as du réseau.</p><div class="puces">${a.vues.map((v, i) => `<button data-a="angle" data-v="${v}" aria-pressed="${!i}">Vue ${v}</button>`).join('')}<button data-a="pause">Pause</button><button data-a="ralenti" aria-pressed="false">Ralenti</button></div><div class="bloc-videos">${blocVideos()}</div></div>` : ''}
  <div class="muscles">${corps(f.principaux, f.secondaires)}<div><h3>Principal</h3><p><i class="rond-m mp"></i>${f.principaux.map(m => MUSCLES[m]).join(', ')}</p>${f.secondaires.length ? `<h3>Secondaires</h3><p><i class="rond-m ms"></i>${f.secondaires.map(m => MUSCLES[m]).join(', ')}</p>` : ''}<h3>Où tu dois le sentir</h3><p>${f.sentir}</p></div></div>
  <section><h3>Réglage</h3><p>${f.reglage}</p></section>
  <section><h3>Les 3 consignes</h3><ol class="consignes">${t.consignes.map(c => `<li>${c}</li>`).join('')}</ol></section>
  <section class="erreur"><h3>À éviter</h3><p>${t.erreur}</p></section>
  <section><h3>Respiration</h3><p>${f.respiration}</p></section>
  ${a ? '' : '<p class="doux">L’animation de cet exercice n’est pas encore disponible.</p>'}</main>`;
}
