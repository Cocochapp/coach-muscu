// Le chrono de repos en plein écran, les minuteurs de cuisine, et les deux barres du bas.
import * as Min from '../logique/minuteur.js';
import { meta, poserMeta, filet } from '../stockage.js';
import { bip, cloche, preparerSon } from '../appareil.js';
import * as E from './encours.js';
import * as M from '../modele.js';
import { $, $$, calme, SOUPLE, nombre, rouler, esc, kilos, dire, typo } from './base.js';
import { estPoidsDuCorps, estAssiste } from '../logique/progression.js';
import { RESERVES } from '../data/regles.js';

const chrono = $('#chrono'), barres = $('#barres');
let ecran = '', reduit = false, change = () => {}, reste = null, monte = false, question = null;
export const surChangement = f => { change = f; };
const repos = () => meta().minuteur && Min.etat(meta().minuteur, Date.now()) === 'court' ? meta().minuteur : null;

/* ---------- effet réservoir ---------- */
/** Deux couches de même contenu : le niveau descend à vitesse constante, et le contenu de l'eau reçoit le mouvement inverse. */
export const reservoir = (dessous, dessus) => `<div class="dessous">${dessous}</div><div class="eau" aria-hidden="true"><div class="vague"><div class="contre-x"><div class="contre-y">${dessus}</div></div></div></div>`;
const niveaux = new WeakMap();
export function couler(boite, m, saut = false) {
  const H = boite.offsetHeight, L = boite.offsetWidth, A = 16, encore = Math.max(1, m.fin - Date.now()); if (!H) return;
  const y = -A + (1 - Min.part(m, Date.now())) * (H + A), de = saut && niveaux.get(boite) ? niveaux.get(boite)() : y, k = Math.min(.9, 380 / encore), t0 = document.timeline.currentTime, eau = $('.eau', boite);
  const jeu = (el, s) => { el.getAnimations().forEach(a => a.cancel()); el.animate([{ transform: `translateY(${s * de}px)`, easing: SOUPLE }, { transform: `translateY(${s * (y + (H - y) * k)}px)`, offset: k }, { transform: `translateY(${s * H}px)` }], { duration: encore, fill: 'forwards' }).startTime = t0; };
  jeu(eau, 1); jeu($('.contre-y', boite), -1);
  niveaux.set(boite, () => new DOMMatrix(getComputedStyle(eau).transform).m42);
  for (const [s, sens] of [['.vague', -1], ['.contre-x', 1]]) { const el = $(s, boite); el.getAnimations().forEach(z => z.cancel()); if (!calme()) el.animate([{ transform: 'none' }, { transform: `translateX(${sens * L}px)` }], { duration: 3600, iterations: Infinity }).startTime = t0; }
}

/* ---------- chrono ---------- */
function suite() {
  const e = E.enCours(); if (!e) return null;
  const x = e.s.ex[e.i], p = M.prescrit(e.s, e.i), v = E.saisie({ ...e, j: E.prochaine(e.s, e.i) }), kg = estPoidsDuCorps(x.n) || v.w == null ? '' : `${kilos(v.w)} kg${estAssiste(x.n) ? ' d’aide' : ''} · `, reps = p.min === p.max ? `${p.max} reps` : `${p.min}\u00a0à\u00a0${p.max}\u00a0reps`;
  const j = E.prochaine(e.s, e.i);
  return j ? { nom: x.n, titre: x.n, detail: `Série ${j + 1} · ${kg}${reps}` } : { nom: x.n, titre: 'Ensuite', detail: x.n, plus: `${kg}${reps}` };
}
/** Une question facultative, en un geste. Le chrono tourne déjà. */
export const reserves = (cle, i, q, b = 'button') => `<div class="reponses quatre" ${b === 'button' ? 'role="group" aria-label="Répétitions en réserve"' : ''}>${RESERVES.map(([v, t]) => `<${b} ${b === 'button' ? `data-a="reserve" data-k="${cle}" data-i="${i}"` : ''} data-reserve data-v="${v}" aria-pressed="${v === q}">${t}</${b}>`).join('')}</div>`;
function demande(b) { const x = question && E.enCours()?.cle === question.cle && E.enCours().s.ex[question.i]; return x ? `<div class="question"><p>Il t’en restait combien ?</p>${reserves(question.cle, question.i, x.q, b)}</div>` : ''; }
function face(vrai) {
  const x = suite(), b = vrai ? 'button' : 'span', a = t => vrai ? `data-a="${t}"` : '', s = Min.horloge(Min.restant(meta().minuteur, Date.now()));
  return `<div class="face"><div class="haut"><${b} class="fiche" ${a('chrono-fiche')}>Voir la fiche</${b}><${b} class="fiche" ${a('chrono-reduire')}>Réduire</${b}></div><div class="temps">${nombre(s)}</div>${demande(b)}<p class="apres">${esc(x.titre)}<b>${esc(x.detail)}</b>${x.plus ? `<span>${esc(x.plus)}</span>` : ''}</p><div class="deux"><${b} ${a('plus30')}>+30 s</${b}><${b} ${a('passer')}>Passer</${b}></div></div>`;
}
function monter() { chrono.innerHTML = typo(reservoir(face(true), face(false))); reste = Min.restant(meta().minuteur, Date.now()); monte = true; }
/** Montre le chrono en grand ou en barre, selon l'écran. */
export function presenter(vue = ecran) {
  ecran = vue; const m = repos(), grand = !!m && ecran === 'serie' && !reduit && !!E.enCours();
  if (m && grand) { monter(); chrono.hidden = false; couler(chrono, m); $('#page').inert = true; } else { chrono.hidden = true; monte = false; $('#page').inert = false; }
  peindreBarres();
}
export const nomChrono = () => suite()?.nom;
export const reduire = () => { reduit = true; presenter(); };
export const agrandir = () => { reduit = false; presenter(); };
export async function plus30() { preparerSon(); const m = repos(); if (!m) return; await poserMeta({ minuteur: Min.prolonger(m, 30, Date.now()) }); battre(); if (!chrono.hidden) couler(chrono, meta().minuteur, true); }

/** Le bouton touché devient une tache de couleur qui remplit l'écran, puis le chrono. */
export function eclore(r, q = null) {
  reduit = false; question = q;
  if (calme() || !r || !repos()) return presenter('serie');
  const x = r.left + r.width / 2, y = r.top + r.height / 2, T = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4, d = document.createElement('div');
  d.className = 'tache'; d.style.cssText = `width:${2 * T}px;height:${2 * T}px;left:${x - T}px;top:${y - T}px`; document.body.append(d);
  return d.animate([{ transform: `scale(${r.height / 2 / T})` }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished.then(() => {
    presenter(ecran); $$('.temps,.question,.apres,.deux,.haut', chrono).forEach(z => z.animate([{ opacity: 0, transform: z.matches('.temps') ? 'scale(.8)' : 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: SOUPLE })); d.remove();
  });
}
export async function finirRepos(sonner) {
  const grand = !chrono.hidden; reduit = false; reste = null; question = null;
  await poserMeta({ minuteur: null }); const a = meta().actif; if (a) filet(a.cle);
  if (sonner) {
    bip(); dire('Repos terminé');
    if (!calme()) { const f = document.createElement('div'); f.className = 'eclair'; document.body.append(f); f.animate([{ opacity: 0 }, { opacity: .95, offset: .25 }, { opacity: 0 }], { duration: 300 }).finished.then(() => f.remove()); }
  }
  $('#page').inert = false; monte = false;
  if (grand && !calme()) {
    $('#page').firstElementChild?.animate([{ transform: 'scale(.94)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: SOUPLE });
    chrono.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8%)' }], { duration: 300, delay: sonner ? 90 : 0, fill: 'both' }).finished.then(z => { chrono.hidden = true; z.cancel(); if (repos()) presenter(); });
  } else chrono.hidden = true;
  peindreBarres(); change('repos');
}

/* ---------- cuisine ---------- */
export const cuissons = () => (meta().cuissons || []).filter(c => Date.now() - c.fin < 36e5);
export const cuisson = (plat, etape) => cuissons().find(c => c.plat === plat && c.etape === etape);
export async function cuire(c, minutes) { preparerSon(); await poserMeta({ cuissons: [...cuissons().filter(x => x.plat !== c.plat || x.etape !== c.etape), { ...c, ...Min.demarrer(minutes * 60, Date.now()) }] }); peindreBarres(); }
export async function plusCuisson(plat, etape) { await poserMeta({ cuissons: cuissons().map(c => c.plat === plat && c.etape === etape ? Min.prolonger(c, 60, Date.now()) : c) }); }
export async function arreterCuisson(plat, etape) { await poserMeta({ cuissons: cuissons().filter(c => c.plat !== plat || c.etape !== etape) }); peindreBarres(); }

/* ---------- barres du bas ---------- */
export function peindreBarres() {
  const e = E.enCours(), m = repos(), t = Date.now(), l = cuissons(), cache = ecran === 'accueil' || ecran === 'bilan';
  const seance = e && !cache && (ecran === 'serie' ? !!m && reduit : ecran === 'jour' ? !!m : ecran !== 'corriger');
  const c = l.filter(x => !(ecran === 'cuisine' && x.plat === meta().cuisine?.plat && x.etape === meta().cuisine?.etape));
  barres.innerHTML = `${c.length ? `<div class="barre cuit">${c.map(x => `<button data-a="cuisson-voir" data-plat="${x.plat}" data-etape="${x.etape}" class="${x.fin <= t ? 'pret' : ''}"><span>${esc(x.nom)}</span>${x.fin <= t ? '<b>C’est prêt</b>' : nombre(Min.horloge(Min.restant(x, t)))}</button>`).join('')}</div>` : ''}
  ${seance ? `<div class="barre muscu"><i class="fond"></i><button data-a="agrandir"><span><b>${esc(e.s.ex[e.i].n)}</b>${m ? `Repos, ensuite ${E.titreSerie(e)}` : E.titreSerie(e).replace('s', 'S')}</span>${m ? nombre(Min.horloge(Min.restant(m, t))) : '<em>Reprendre</em>'}</button></div>` : ''}`;
  const f = $('.muscu .fond', barres); if (f && m) f.animate([{ transform: `scaleX(${Min.part(m, t)})` }, { transform: 'scaleX(0)' }], { duration: Math.max(1, m.fin - t), fill: 'forwards' });
}

/* ---------- battement ---------- */
let occupe = false;
export async function battre() {
  const t = Date.now(), m = meta().minuteur;
  if (m && !occupe) {
    const etat = Min.etat(m, t), s = Min.restant(m, t);
    if (etat !== 'court') { occupe = true; try { await finirRepos(etat === 'sonne'); } finally { occupe = false; } } else if (s !== reste) {
      const sens = reste != null && s > reste ? 1 : -1; reste = s; const h = Min.horloge(s);
      for (const n of [...(monte ? $$('.temps .n', chrono) : []), ...$$('.muscu .n', barres)]) rouler(n, h, sens, 320);
      if (monte && s <= 3 && !calme()) $$('.temps', chrono).forEach(z => z.animate([{ transform: 'none' }, { transform: `scale(${1.2 - s * .04})`, offset: .22 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' }));
      if (s === 10 || s === 60) dire(`${s} secondes`);
    }
  }
  const l = meta().cuissons; if (!l?.length) return;
  const finis = l.filter(c => !c.signale && c.fin <= t);
  if (finis.length) {
    await poserMeta({ cuissons: l.map(c => c.fin <= t ? { ...c, signale: true } : c) });
    if (finis.some(c => t - c.fin < 3000)) cloche(); dire(`${finis[0].nom} : c’est prêt`); peindreBarres(); change('cuisson'); return;
  }
  const vus = $$('.cuit button', barres); for (const b of vus) { const c = l.find(x => x.plat === b.dataset.plat && x.etape === +b.dataset.etape), n = $('.n', b); if (c && n) rouler(n, Min.horloge(Min.restant(c, t)), -1, 300); }
  const g = $('.cuve[data-plat]'); if (g) { const c = l.find(x => x.plat === g.dataset.plat && x.etape === +g.dataset.etape); if (c && c.fin > t) $$('.n', g).forEach(n => rouler(n, Min.horloge(Min.restant(c, t)), -1, 300)); }
}
export function reveiller() { reste = null; battre().then(() => { if (!chrono.hidden && repos()) couler(chrono, meta().minuteur); const g = $('.cuve[data-plat]'), c = g && cuisson(g.dataset.plat, +g.dataset.etape); if (c && c.fin > Date.now()) couler(g, c); peindreBarres(); }); }
setInterval(battre, 100);
document.addEventListener('visibilitychange', () => { if (!document.hidden) reveiller(); });
addEventListener('resize', reveiller);
