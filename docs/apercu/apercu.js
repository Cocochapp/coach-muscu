// Aperçu de la refonte. Données d'exemple : cette page ne lit et n'écrit jamais les vraies séances.
import { SEANCES } from '../js/data/programme.js';
import { TECHNIQUE } from '../js/data/technique.js';
import { PAR_ID } from '../js/data/plats.js';
import { ALIMENTS } from '../js/data/aliments.js';
import { dureeEstimee } from '../js/logique/programme.js';
import * as M from '../js/logique/minuteur.js';
import { garderEcran, preparerSon, bip } from '../js/appareil.js';

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const page = $('#page'), chrono = $('#chrono'), barre = $('#barre'), nav = $('#nav');
const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const COULEURS = { p: '#ff9a2e', u: '#5b8cff', l: '#d8ec4a' };
const ID = new URLSearchParams(location.search).get('s') in SEANCES ? new URLSearchParams(location.search).get('s') : 'p1';
const SEANCE = SEANCES[ID], NOM = 'Élévation latérale poulie', EX = SEANCES.p1.exercices.find(e => e.nom === NOM);
const PLAT = PAR_ID.bolognaise, KCAL = Math.round(Object.entries(PLAT.ing).reduce((t, [k, g]) => t + g * ALIMENTS[k].kcal / 100, 0) / 10) * 10, OBJECTIF = 3000;
document.documentElement.style.setProperty('--c', COULEURS[ID[0]]);
document.title = 'Coach, aperçu';

const DEPART = { serie: 2, kg: 7.5, reps: EX.max, mange: 1450, avale: false, chrono: null };
let e = { ...DEPART };
try { e = { ...DEPART, ...JSON.parse(localStorage.getItem('apercu')) }; } catch { /* aperçu neuf */ }
const garder = () => { try { localStorage.setItem('apercu', JSON.stringify(e)); } catch { /* sans gravité */ } };
const nb = v => String(v).replace('.', ',');
const gros = v => v.toLocaleString('fr-FR').replace(/\s/g, ' ');
const dire = t => { $('#dit').textContent = t; };
const video = vue => `<div class="corps"><video src="videos/elevation_laterale_poulie-${vue}.mp4" poster="videos/elevation_laterale_poulie-${vue}.jpg" muted loop autoplay playsinline disablepictureinpicture></video></div>`;

/* ---------- chiffres qui roulent ---------- */
const SOUPLE = 'cubic-bezier(.25,.9,.3,1)';
const lettre = c => `<span${c === ' ' ? ' class="esp"' : ''}><i>${c === ' ' ? '&nbsp;' : c}</i></span>`;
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
const nombre = (t, classe = '') => `<span class="n ${classe}" data-t="${t}" data-l="${t.length}" role="text" aria-label="${t}">${[...t].map(lettre).join('')}</span>`;

/* ---------- écrans ---------- */
const ECRANS = {
  jour() {
    const [mot, no] = SEANCE.nom.split(' ');
    return `<section class="jour">${video('trois-quarts')}<h1 class="enorme">${mot}${no ? ' ' + no : ''}</h1>
      <p class="duree">${dureeEstimee(SEANCE.exercices)} min</p>
      <ol class="liste">${SEANCE.exercices.map(x => `<li><span>${x.nom.replace(/\S+-\S+/g, '<em>$&</em>')}</span><span>${x.series} × ${x.min}-${x.max}</span></li>`).join('')}</ol>
      <div class="lancer"><button class="fort" data-va="serie">Commencer</button></div>
      <button class="suite" data-va="repas"><img src="photos/bolognaise.jpg" alt=""><b>${PLAT.nom}</b><span>Ton prochain repas, prêt en ${PLAT.minutes} min</span></button></section>`;
  },
  serie: () => `<section class="serie"><button class="retour" data-va="jour">Quitter</button>${video('trois-quarts')}
      <button class="info" data-va="fiche"><b>${NOM}</b><span>Série ${e.serie} sur ${EX.series}</span></button>
      <div class="regle"><button class="rond" data-pas="kg,-1" aria-label="Moins lourd">−</button><div class="valeur">${nombre(nb(e.kg), 'kg')}<small>kg</small></div><button class="rond" data-pas="kg,1" aria-label="Plus lourd">+</button></div>
      <div class="regle"><button class="rond" data-pas="reps,-1" aria-label="Une répétition de moins">−</button><div class="valeur">${nombre(String(e.reps), 'reps')}<small>reps</small></div><button class="rond" data-pas="reps,1" aria-label="Une répétition de plus">+</button></div>
      <button class="fort" data-fait>Série terminée</button></section>`,
  fiche() {
    const t = TECHNIQUE[NOM];
    return `<section class="lire"><button class="retour" data-retour>Retour</button>${video('face')}<h1>${NOM}</h1>
      <div class="muscles"><span class="rouge">Côté d’épaule</span><span class="orange">Haut du trapèze</span></div>
      <ul>${t.consignes.map(c => `<li>${c}</li>`).join('')}</ul><p>À éviter : ${t.erreur[0].toLowerCase() + t.erreur.slice(1)}.</p></section>`;
  },
  repas: () => `<section class="repas"><img src="photos/bolognaise.jpg" alt="Assiette de pâtes à la viande hachée et au fromage"><h1>${PLAT.nom}</h1>
      <p class="faits">${PLAT.minutes} min, ${KCAL} kcal</p><button class="fort" data-va="cuisine">Cuisiner</button>
      <button class="mange" data-mange>${e.avale ? 'Annuler' : 'J’ai mangé'}</button>
      <div class="jauge"><p>${nombre(gros(e.mange))} sur ${gros(OBJECTIF)} kcal</p><div class="piste"><i style="transform:scaleX(${e.mange / OBJECTIF})"></i></div></div>
      <ul class="ing">${Object.entries(PLAT.ing).map(([k, g]) => `<li><span>${ALIMENTS[k].nom}</span><span>${g} g</span></li>`).join('')}</ul></section>`,
  cuisine() {
    const k = etape, t = PLAT.etapes[k], fin = k === PLAT.etapes.length - 1;
    return `<section class="cuisine"><button class="retour" data-pas-recette="-1">${k ? 'Étape précédente' : 'Quitter'}</button><p class="pas">Étape ${k + 1} sur ${PLAT.etapes.length}</p><h1>${t}</h1>
      <div class="minutes">${[...t.matchAll(/(\d+) min/g)].map(m => `<button data-min="${m[1]}" aria-label="Lancer ${m[1]} minutes"><i class="fond"></i>${nombre(m[1] + ':00')}</button>`).join('')}</div>
      <button class="fort" ${fin ? 'data-mange' : 'data-pas-recette="1"'}>${fin ? 'J’ai mangé' : 'Suivant'}</button></section>`;
  },
  progres: () => '<p class="vide">Cet onglet viendra après ta validation.</p>',
};
const ONGLETS = [['jour', 'Aujourd’hui'], ['repas', 'Repas'], ['progres', 'Progrès']];
let ecran, etape = 0;
function afficher() {
  const v = location.hash.slice(1), avant = ecran; ecran = ECRANS[v] ? v : 'jour';
  const clair = ecran === 'repas' || ecran === 'cuisine';
  document.body.classList.toggle('clair', clair); document.documentElement.classList.toggle('clair', clair);
  $('meta[name=theme-color]').content = clair ? '#fbf2e4' : '#0a0c0e';
  page.innerHTML = ECRANS[ecran]();
  const h = $('.jour h1'); if (h) { const ajuste = () => { h.style.fontSize = '100px'; h.style.fontSize = Math.min(150, 100 * (page.clientWidth - 36) / h.offsetWidth) + 'px'; }; ajuste(); document.fonts?.ready.then(ajuste); }
  if (avant && avant !== ecran) page.firstElementChild.classList.add('entre');
  const onglet = ONGLETS.some(o => o[0] === ecran); nav.hidden = !onglet;
  nav.innerHTML = ONGLETS.map(([id, n]) => `<button data-va="${id}" ${id === ecran ? 'aria-current="page"' : ''}>${n}</button>`).join('');
  scrollTo(0, 0); $$('video').forEach(x => x.play().catch(() => {}));
  garderEcran(ecran === 'serie' || ecran === 'fiche' || ecran === 'cuisine');
  presenter();
}
addEventListener('hashchange', afficher);
const aller = v => { location.hash = v; };

/* ---------- saisie ---------- */
const PAS = { kg: EX.palier, reps: 1 };
function changer(quoi, sens) {
  const v = Math.max(quoi === 'kg' ? 0 : 1, Math.min(quoi === 'kg' ? 300 : 50, e[quoi] + sens * PAS[quoi]));
  if (v === e[quoi]) return; e[quoi] = v; garder(); rouler($('.valeur .' + quoi), nb(v), sens, 200);
}
let appui;
const lacher = () => { clearTimeout(appui); clearInterval(appui); };
addEventListener('pointerdown', ev => {
  const b = ev.target.closest?.('[data-pas]'); if (!b) return;
  const [q, s] = b.dataset.pas.split(','); changer(q, +s); lacher();
  appui = setTimeout(() => { appui = setInterval(() => changer(q, +s), 130); }, 420);
});
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, lacher);

/* ---------- chrono ---------- */
let tic, dernier = null, reduit = false;
const temps = s => (s >= 60 ? M.horloge(s) : String(s));
const suite = () => (e.serie < EX.series ? { titre: `Ensuite, série ${e.serie + 1}`, detail: `${nb(e.kg)} kg × ${EX.max}` } : { titre: 'Ensuite', detail: 'Fin de l’aperçu' });
function face(vrai) {
  const x = suite(), b = vrai ? 'button' : 'span', s = temps(M.restant(e.chrono, Date.now()));
  return `<div class="face"><${b} class="fiche" ${vrai ? 'data-reduire' : ''}>Voir la fiche</${b}><div class="temps">${nombre(s)}</div><p class="apres">${x.titre}<b>${x.detail}</b></p><div class="deux"><${b} ${vrai ? 'data-plus' : ''}>+30 s</${b}><${b} ${vrai ? 'data-passer' : ''}>Passer</${b}></div></div>`;
}
function monter() {
  chrono.innerHTML = `<div class="dessous">${face(true)}</div><div class="eau" aria-hidden="true"><div class="vague"><div class="contre-x"><div class="contre-y">${face(false)}</div></div></div></div>`;
  barre.innerHTML = `<div class="fond"></div><button data-agrandir><span>Repos</span>${nombre(temps(M.restant(e.chrono, Date.now())))}</button>`;
  dernier = M.restant(e.chrono, Date.now()); nappe(); clearInterval(tic); tic = setInterval(battre, 100);
}
/** Le niveau descend à vitesse constante. Le contenu de l'eau reçoit le mouvement inverse : il reste immobile à l'écran. */
let hauteur = null;
function nappe(saut = false) {
  const H = chrono.offsetHeight || innerHeight, L = chrono.offsetWidth || innerWidth, A = 16, reste = Math.max(1, e.chrono.fin - Date.now());
  const y = -A + (1 - M.part(e.chrono, Date.now())) * (H + A), de = saut && hauteur ? hauteur() : y, k = Math.min(.9, 380 / reste);
  const jeu = (el, s) => { el.getAnimations().forEach(a => a.cancel()); return el.animate([{ transform: `translateY(${s * de}px)`, easing: SOUPLE }, { transform: `translateY(${s * (y + (H - y) * k)}px)`, offset: k }, { transform: `translateY(${s * H}px)` }], { duration: reste, fill: 'forwards' }); };
  const eau = $('.eau', chrono), t0 = document.timeline.currentTime; jeu(eau, 1).startTime = t0; jeu($('.contre-y', chrono), -1).startTime = t0; // même départ : les deux couches restent superposées
  hauteur = () => new DOMMatrix(getComputedStyle(eau).transform).m42;
  const onde = calme() ? 0 : L;
  for (const [s, sens] of [['.vague', -1], ['.contre-x', 1]]) { const el = $(s, chrono); el.getAnimations().forEach(z => z.cancel()); if (onde) el.animate([{ transform: 'none' }, { transform: `translateX(${sens * onde}px)` }], { duration: 3600, iterations: Infinity }).startTime = t0; }
  const f = $('.fond', barre); f.getAnimations().forEach(z => z.cancel()); f.animate([{ transform: `scaleX(${M.part(e.chrono, Date.now())})` }, { transform: 'scaleX(0)' }], { duration: reste, fill: 'forwards' });
}
function battre() {
  if (!e.chrono) return clearInterval(tic);
  const t = Date.now(), etat = M.etat(e.chrono, t), s = M.restant(e.chrono, t);
  if (etat !== 'court') return finir(etat === 'sonne');
  if (s === dernier) return;
  const sens = s < dernier ? -1 : 1; dernier = s;
  for (const n of [...$$('.temps .n', chrono), $('.n', barre)]) rouler(n, temps(s), sens, 320);
  if (s <= 3 && !calme()) $$('.temps', chrono).forEach(z => z.animate([{ transform: 'none' }, { transform: `scale(${1.24 - s * .04})`, offset: .22 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' }));
  if (s === 10 || s === 60) dire(`${s} secondes`);
}
function lancer(bouton) {
  preparerSon(); e.chrono = M.demarrer(EX.repos, Date.now()); reduit = false; garder(); monter();
  if (calme()) { presenter(); return; }
  const r = bouton.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4;
  const d = document.createElement('div'); d.className = 'tache'; d.style.cssText = `width:${2 * R}px;height:${2 * R}px;left:${x - R}px;top:${y - R}px`; document.body.append(d);
  d.animate([{ transform: `scale(${r.height / 2 / R})` }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished.then(() => {
    presenter(); $$('.temps,.apres,.deux,.fiche', chrono).forEach(z => z.animate([{ opacity: 0, transform: z.matches('.temps') ? 'scale(.8)' : 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: SOUPLE })); d.remove();
  });
}
/** Montre le chrono en grand ou en barre, selon l'écran. */
function presenter() {
  const la = !!e.chrono; chrono.hidden = !la || reduit || ecran !== 'serie'; barre.hidden = !la || !chrono.hidden || ecran === 'cuisine' || !nav.hidden && ecran !== 'fiche';
}
function finir(sonner) {
  clearInterval(tic); const visible = !chrono.hidden, derniere = e.serie >= EX.series;
  e.chrono = null; reduit = false; if (derniere) e.serie = 1; else e.serie++; e.reps = EX.max; garder();
  if (sonner) { bip(); dire('Repos terminé'); if (!calme()) { const f = document.createElement('div'); f.className = 'eclair'; document.body.append(f); f.animate([{ opacity: 0 }, { opacity: .95, offset: .25 }, { opacity: 0 }], { duration: 300 }).finished.then(() => f.remove()); } }
  barre.hidden = true;
  if (derniere) { chrono.hidden = true; return aller('jour'); }
  if (ecran === 'serie') {
    page.innerHTML = ECRANS.serie(); $$('video').forEach(x => x.play().catch(() => {}));
    if (visible && !calme()) {
      page.firstElementChild.animate([{ transform: 'scale(.94)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: SOUPLE });
      chrono.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8%)' }], { duration: 300, delay: sonner ? 90 : 0, fill: 'both' }).finished.then(a => { chrono.hidden = true; a.cancel(); });
      return;
    }
  } else if (ecran === 'fiche') aller('serie');
  chrono.hidden = true;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && e.chrono) { battre(); if (e.chrono) nappe(); } });
addEventListener('resize', () => { if (e.chrono) nappe(); });

/* ---------- cuisine et repas ---------- */
const cuissons = new Map();
function cuire(b) {
  preparerSon(); clearInterval(cuissons.get(b));
  const s0 = +b.dataset.min * 60, m = M.demarrer(s0, Date.now());
  $('.fond', b).animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: s0 * 1000, fill: 'forwards' });
  cuissons.set(b, setInterval(() => {
    if (!b.isConnected) return clearInterval(cuissons.get(b));
    const s = M.restant(m, Date.now()); rouler($('.n', b), M.horloge(s), -1, 300); if (!s) { clearInterval(cuissons.get(b)); bip(); dire('Cuisson terminée'); }
  }, 200));
}
function manger() {
  if (ecran === 'cuisine') { if (e.avale) return aller('repas'); addEventListener('hashchange', () => setTimeout(manger, 380), { once: true }); return aller('repas'); }
  const plus = !e.avale; e.avale = plus; e.mange += plus ? KCAL : -KCAL; garder(); $('.mange').textContent = plus ? 'Annuler' : 'J’ai mangé';
  const j = $('.jauge'), p = $('.piste i'), de = p.style.transform, a = `scaleX(${e.mange / OBJECTIF})`; p.style.transform = a;
  const remplir = () => { rouler($('.n', j), gros(e.mange), plus ? 1 : -1, 420); if (!calme()) { p.animate([{ transform: de }, { transform: `scaleX(${e.mange / OBJECTIF + (plus ? .025 : 0)})`, offset: .7 }, { transform: a }], { duration: 520, easing: 'ease-out' }); if (plus) j.animate([{ transform: 'none' }, { transform: 'scale(1.03)' }, { transform: 'none' }], { duration: 320 }); } };
  if (!plus || calme()) return remplir();
  j.scrollIntoView({ block: 'nearest' });
  const img = $('.repas>img').getBoundingClientRect(), b = $('.piste').getBoundingClientRect(), T = 230, v = new Image(), x = img.left + img.width / 2, y = Math.max(img.top + img.height / 2, 140);
  v.src = 'photos/bolognaise.jpg'; v.className = 'vole'; v.style.cssText = `width:${T}px;height:${T}px;left:${x - T / 2}px;top:${y - T / 2}px`; document.body.append(v);
  v.animate([{ transform: 'scale(1.15)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .25 }, { transform: `translate(${b.left + b.width * (e.mange - KCAL) / OBJECTIF - x}px,${b.top + 8 - y}px) scale(.06)`, opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' }).finished.then(() => { v.remove(); remplir(); });
}

addEventListener('click', ev => {
  const b = ev.target.closest?.('button'); if (!b) { const v = ev.target.closest?.('video'); if (v) v.paused ? v.play() : v.pause(); return; }
  const d = b.dataset;
  if ('va' in d) { if (d.va === 'cuisine') etape = 0; return aller(d.va); }
  if ('retour' in d) { reduit = false; return aller('serie'); }
  if ('fait' in d) return e.chrono ? null : lancer(b);
  if ('reduire' in d) { reduit = true; return aller('fiche'); }
  if ('agrandir' in d) { reduit = false; if (ecran === 'serie') { nappe(); presenter(); } else aller('serie'); return; }
  if ('plus' in d) { e.chrono = M.prolonger(e.chrono, 30, Date.now()); garder(); battre(); return nappe(true); }
  if ('passer' in d) return finir(false);
  if ('min' in d) return cuire(b);
  if ('mange' in d) return manger();
  if ('pasRecette' in d) { const n = etape + +d.pasRecette; if (n < 0) return aller('repas'); etape = n; page.innerHTML = ECRANS.cuisine(); page.firstElementChild.classList.add('entre'); }
});

afficher();
if (e.chrono) { const t = M.etat(e.chrono, Date.now()); if (t === 'court') { monter(); if (ecran !== 'serie') reduit = false; presenter(); } else finir(false); }
