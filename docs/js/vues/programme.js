// Modifier le programme : une séance à la fois, enregistré à chaque geste.
import { FICHES, MUSCLES } from '../data/fiches.js';
import { fr } from '../logique/nombres.js';
import { MAX_EXERCICES, MAX_REPS, MAX_SERIES, dureeEstimee, musclesProgramme, prescription, propose, totalProgramme } from '../logique/programme.js';
import * as M from '../modele.js';
import { IC, couleurDisque } from '../dessin.js';
import { esc, lien, entete, onglets, repos } from './commun.js';

export const etat = { ouvert: -1, confirme: false, q: '', m: '' };
const simple = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toLowerCase();
const lire = x => { const [id, place] = String(x || '').split('/'), p = M.programme(); return { id: p[id] ? id : 'p1', place, p }; };
const somme = l => l.reduce((t, e) => t + e.series, 0);

const reglage = (i, c, nom, v, min, max) => `<div class="pas"><span>${nom}</span><button data-a="prog-pas" data-i="${i}" data-c="${c}" data-s="-1" aria-label="${nom} : moins" ${v <= min ? 'disabled' : ''}>${IC.moins}</button><b>${v}</b><button data-a="prog-pas" data-i="${i}" data-c="${c}" data-s="1" aria-label="${nom} : plus" ${v >= max ? 'disabled' : ''}>${IC.plus}</button></div>`;
function exercice(e, i, l, id, p) {
  const o = etat.ouvert === i;
  return `<li class="${o ? 'ouvert' : ''}"><button data-a="prog-ouvrir" data-i="${i}" aria-expanded="${o}"><i class="disque ok" style="--c:${couleurDisque(i)}"></i><span>${esc(e.nom)}</span><b>${e.series} × ${e.min}-${e.max}</b></button>${o ? `<div class="detail">
    ${reglage(i, 'series', 'Séries', e.series, 1, MAX_SERIES)}${reglage(i, 'min', 'Reps, minimum', e.min, 1, e.max)}${reglage(i, 'max', 'Reps, maximum', e.max, e.min, MAX_REPS)}
    <p class="doux">Repos ${repos(e.repos)}${e.alternative ? ` · machine prise : ${esc(e.alternative)}${e.alt ? `, ${e.series} × ${e.alt.min}-${e.alt.max}` : ''}` : ''}</p>
    <div class="deux"><button data-a="prog-bouger" data-i="${i}" data-s="-1" ${i ? '' : 'disabled'}>Monter</button><button data-a="prog-bouger" data-i="${i}" data-s="1" ${i < l.length - 1 ? '' : 'disabled'}>Descendre</button>
    <a class="bouton" href="${lien('programme', id + '/' + i)}">Remplacer</a><button data-a="prog-retirer" data-i="${i}" ${l.length > 1 ? '' : 'disabled'}>Retirer</button></div>
    ${l.length > 1 ? `<select data-vers="${i}" aria-label="Déplacer dans une autre séance"><option value="">Déplacer dans une autre séance</option>${Object.entries(p).filter(([k]) => k !== id).map(([k, s]) => { const deja = s.exercices.some(x => x.nom === e.nom), plein = s.exercices.length >= MAX_EXERCICES; return `<option value="${k}" ${deja || plein ? 'disabled' : ''}>${s.nom}${deja ? ' (déjà présent)' : plein ? ' (complète)' : ''}</option>`; }).join('')}</select>` : ''}</div>` : ''}</li>`;
}
const parMuscle = p => Object.entries(musclesProgramme(p)).sort((a, b) => b[1] - a[1]);
export function vue(x) {
  const { id, place, p } = lire(x), l = p[id].exercices;
  if (place) return { html: choisir(id, place, p), dock: '' };
  const t = parMuscle(p), max = Math.max(10, ...t.map(y => y[1])), change = Object.values(p).some(s => s.modifie);
  return {
    html: `${entete('Programme', 'Chaque changement est gardé aussitôt', IC.retour)}<main>${onglets('programme', id, Object.entries(p).map(([k, s]) => [k, s.nom]))}
  <p><b>${l.length} exercice${l.length > 1 ? 's' : ''} · ${somme(l)} séries · environ ${dureeEstimee(l)} min</b></p>
  <ol class="liste prog">${l.map((e, i) => exercice(e, i, l, id, p)).join('')}</ol>
  ${l.length < MAX_EXERCICES ? `<a class="bouton large" href="${lien('programme', id + '/plus')}">Ajouter un exercice</a>` : `<p class="doux">${MAX_EXERCICES} exercices au maximum par séance.</p>`}
  <section><h3>Séries par muscle et par semaine</h3><ul class="barres">${t.map(([m, n]) => `<li><span>${MUSCLES[m]}</span><i><u style="width:${n / max * 100}%"></u></i><b>${fr(n)}</b></li>`).join('')}</ul><p class="doux">Pour les 5 séances, hors semaines 1, 2 et 7. Un muscle secondaire compte pour une demi-série.</p></section>
  <p class="info">Une séance déjà commencée se termine avec le programme qu’elle avait au départ.</p>
  ${change ? `<button class="large" data-a="prog-origine">${etat.confirme ? 'Confirmer : effacer tous mes changements' : 'Revenir au programme d’origine'}</button>` : '<p class="doux">C’est le programme d’origine.</p>'}</main>`,
    dock: `<div class="totaux" role="status"><b>${totalProgramme(p)}<small>séries par semaine</small></b><div class="puces">${t.map(([m, n]) => `<span>${MUSCLES[m]} <b>${fr(n)}</b></span>`).join('')}</div></div>`,
  };
}
function choisir(id, place, p) {
  const l = p[id].exercices, r = place !== 'plus' && l[+place];
  return `${entete(r ? 'Remplacer' : 'Ajouter', r ? esc(r.nom) : p[id].nom, IC.retour)}<main><input type="search" id="prog-cherche" placeholder="Chercher un exercice" aria-label="Chercher un exercice" value="${esc(etat.q)}" autocomplete="off">
  <div class="puces">${[['', 'Tous'], ...Object.entries(MUSCLES)].map(([k, n]) => `<button data-a="prog-muscle" data-m="${k}" aria-pressed="${k === etat.m}">${n}</button>`).join('')}</div><div id="prog-liste">${liste(id)}</div></main>`;
}
export function liste(x) {
  const { id, p } = lire(x), deja = new Set(p[id].exercices.map(e => e.nom)), mots = simple(etat.q).split(/\s+/).filter(Boolean);
  const l = Object.keys(FICHES).filter(n => !deja.has(n) && (!etat.m || FICHES[n].principaux.includes(etat.m) || FICHES[n].secondaires.includes(etat.m)) && mots.every(q => simple(n).includes(q)))
    .sort((a, b) => (etat.m ? FICHES[b].principaux.includes(etat.m) - FICHES[a].principaux.includes(etat.m) : 0) || a.localeCompare(b, 'fr'));
  return l.length ? `<ul class="liste">${l.map(n => { const e = prescription(n); return `<li><button data-a="prog-prendre" data-n="${esc(n)}"><span>${esc(n)}<small class="doux">${FICHES[n].principaux.map(m => MUSCLES[m]).join(', ')}</small></span><b>${e.series} × ${e.min}-${e.max}</b></button></li>`; }).join('')}</ul>` : '<p class="info">Aucun exercice à proposer. Essaie un autre mot, ou choisis « Tous ».</p>';
}

/* ---------- changements ---------- */
const copie = (p, id) => structuredClone(p[id].exercices);
export async function pas(x, i, c, s) {
  const { id, p } = lire(x), l = copie(p, id), e = l[i]; if (!e) return;
  const bornes = { series: [1, MAX_SERIES], min: [1, e.max], max: [e.min, MAX_REPS] }[c];
  e[c] = Math.min(bornes[1], Math.max(bornes[0], e[c] + s)); await M.changerProgramme(id, l);
}
export async function bouger(x, i, s) {
  const { id, p } = lire(x), l = copie(p, id), j = i + s; if (!l[i] || !l[j]) return;
  [l[i], l[j]] = [l[j], l[i]]; etat.ouvert = j; await M.changerProgramme(id, l);
}
export async function retirer(x, i) { const { id, p } = lire(x), l = copie(p, id); if (l.length < 2) return; l.splice(i, 1); etat.ouvert = -1; await M.changerProgramme(id, l); }
export async function prendre(x, nom) {
  const { id, place, p } = lire(x), l = copie(p, id); if (!propose(nom) || l.some(e => e.nom === nom)) return;
  if (place === 'plus') { if (l.length >= MAX_EXERCICES) return; l.push(prescription(nom)); etat.ouvert = l.length - 1; } else if (l[+place]) { l[+place] = { ...prescription(nom), series: l[+place].series }; etat.ouvert = +place; } else return;
  Object.assign(etat, { q: '', m: '' }); await M.changerProgramme(id, l);
}
export async function envoyer(x, i, vers) {
  const { id, p } = lire(x), l = copie(p, id), v = p[vers] && copie(p, vers); if (!v || l.length < 2 || !l[i] || v.length >= MAX_EXERCICES || v.some(e => e.nom === l[i].nom)) return;
  v.push(...l.splice(i, 1)); etat.ouvert = -1; await M.changerProgramme(vers, v); await M.changerProgramme(id, l);
}
