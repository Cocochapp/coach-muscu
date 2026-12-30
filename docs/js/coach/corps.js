// Photos de progression : comparer, prendre la pose, cadrer. Tout reste sur ce téléphone.
import { photosCorps, lirePhoto, garderPhoto, supprimerPhoto, supprimerPhotos, VUES_CORPS } from '../photosCorps.js';
import { poidsAu, rappelPhotos, cadrer } from '../logique/photosCorps.js';
import { iso, versDate, estDate } from '../logique/dates.js';
import { silhouette } from '../dessin.js';
import { bip, preparerSon } from '../appareil.js';
import { meta, poserMeta } from '../stockage.js';
import * as M from '../modele.js';
import { app, $, $$, lien, kilos, pluriel, demander, annoncer, etiquette, tete, puces, typo } from './base.js';

const etat = { vue: 'face', avant: null, apres: null, part: 50, img: null, x: 0, y: 0, z: 1, importee: false, face: false };
const POSES = { face: 'Face à l’objectif, bras le long du corps', profil: 'Tourné vers la gauche de l’écran, bras relâchés', dos: 'Dos à l’objectif, bras le long du corps' };
const dateLongue = d => versDate(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const legende = d => { const p = poidsAu(M.pesees(), d); return `${dateLongue(d)}${p ? `, ${kilos(p)} kg` : ''}`; };
let adresses = [];
const liberer = () => { adresses.forEach(a => URL.revokeObjectURL(a)); adresses = []; };

/* ---------- comparer ---------- */
export const resume = () => { const l = photosCorps(); return l.length ? `Dernière le ${dateLongue(l.at(-1).d)}` : 'Face, profil et dos, pour voir le changement'; };
export const photosAttendues = () => rappelPhotos(photosCorps().map(p => p.d), meta().photosPlusTard, iso());
export function photos() {
  const v = etat.vue, l = photosCorps(v), toutes = photosCorps(), a = l.find(p => p.cle === etat.avant) || l[0], b = l.find(p => p.cle === etat.apres) || l.at(-1);
  const choix = (id, actif, n) => `<label><span>${n}</span><select id="${id}" data-photo="${id}">${l.map(p => `<option value="${p.cle}" ${p.cle === actif.cle ? 'selected' : ''}>${legende(p.d)}</option>`).join('')}</select></label>`;
  return `<section class="page photos">${tete('Photos', 'Uniquement sur ce téléphone, jamais envoyées')}${puces(Object.entries(VUES_CORPS), v, 'photo-vue', 'v')}
    ${l.length > 1 ? `<div class="compare" role="slider" tabindex="0" aria-label="Comparer avant et après" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${etat.part}"><img data-cle="${b.cle}" alt="Après"><div class="gauche"><img data-cle="${a.cle}" alt="Avant"></div><div class="manche"></div></div><p class="gris">Fais glisser le trait. À gauche avant, à droite après.</p><div class="avantapres">${choix('avant', a, 'Avant')}${choix('apres', b, 'Après')}</div>`
    : l.length ? `<div class="compare seule"><img data-cle="${a.cle}" alt="${VUES_CORPS[v]}"></div><p class="ou">${legende(a.d)}</p><p class="gris">La comparaison apparaît dès la deuxième photo.</p>`
    : `<div class="compare vide">${silhouette(v)}</div><p>Aucune photo ${v === 'profil' ? 'de profil' : `de ${VUES_CORPS[v].toLowerCase()}`}. Garde la même lumière, la même distance et la même tenue à chaque fois.</p>`}
    <a class="fort" href="${lien('pose', v)}">Prendre une photo</a>
    ${l.length ? `<h2>Tes photos</h2><ul class="historique">${l.slice().reverse().map(p => `<li><span>${legende(p.d)}</span>${etiquette('Supprimer', 'photo-supprimer', `data-k="${p.cle}" aria-label="Supprimer la photo du ${dateLongue(p.d)}"`)}</li>`).join('')}</ul>` : ''}
    ${toutes.length > 1 ? etiquette(`Supprimer mes ${toutes.length} photos`, 'photos-tout-supprimer', '', 'simple') : ''}<p class="gris">Coach te le rappelle une fois par mois. Une sauvegarde ne contient tes photos que si tu le demandes.</p></section>`;
}
function glisser(p) { etat.part = Math.min(100, Math.max(0, p)); const c = $('.compare[role]'); if (!c) return; c.setAttribute('aria-valuenow', Math.round(etat.part)); $('.gauche', c).style.transform = `translateX(${etat.part - 100}%)`; $('.gauche img', c).style.transform = `translateX(${100 - etat.part}%)`; $('.manche', c).style.transform = `translateX(${etat.part}%)`; }
export async function apresPhotos(page) {
  liberer(); glisser(etat.part); const c = $('.compare[role]', page);
  if (c) {
    const a = ev => { const r = c.getBoundingClientRect(); glisser((ev.clientX - r.left) / r.width * 100); };
    c.addEventListener('pointerdown', ev => { c.setPointerCapture(ev.pointerId); a(ev); }); c.addEventListener('pointermove', ev => { if (c.hasPointerCapture(ev.pointerId)) a(ev); });
    c.addEventListener('keydown', ev => { const s = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[ev.key]; if (s) { ev.preventDefault(); glisser(etat.part + s); } });
  }
  for (const i of $$('img[data-cle]', page)) { const f = await lirePhoto(i.dataset.cle).catch(() => null); if (!i.isConnected) return; if (f) { const u = URL.createObjectURL(f); adresses.push(u); i.src = u; } }
}

/* ---------- prendre la pose ---------- */
let flux = null, compte = null, demande = 0;
const arreter = () => { demande++; clearInterval(compte); compte = null; flux?.getTracks().forEach(t => t.stop()); flux = null; };
export function quitter() { arreter(); liberer(); etat.img = null; }
export function pose(v) {
  if (!VUES_CORPS[v]) return ''; etat.vue = v; const i = etat.img, deja = photosCorps(v).some(p => p.d === iso());
  if (i) return `<section class="pose-ecran cadre"><div class="scene"><img src="${i.src}" alt="Ta photo" draggable="false">${silhouette(v)}</div><div class="bas-pose"><p>Déplace la photo pour coller au contour.${deja ? ' Elle remplace celle d’aujourd’hui.' : ''}</p>
      ${etat.importee ? `<label class="datephoto"><span>Date de la photo</span><input type="date" id="datephoto" max="${iso()}" value="${iso()}"></label>` : ''}<div class="gestes">${etiquette('Agrandir', 'photo-zoom', 'data-s="1"')}${etiquette('Réduire', 'photo-zoom', 'data-s="-1"')}${etiquette('Recommencer', 'photo-refaire')}</div><button class="fort" data-a="photo-garder">Garder cette photo</button></div></section>`;
  return `<section class="pose-ecran"><div class="scene"><video playsinline muted autoplay></video>${silhouette(v)}<p class="rebours" aria-live="assertive"></p></div><div class="hautserie">${etiquette('Quitter', 'retour')}${etiquette('Changer de caméra', 'photo-camera')}</div>
    <div class="bas-pose"><p class="consigne-pose">${POSES[v]}. Pose le téléphone à hauteur du ventre, à 2 ou 3 mètres.</p><button class="fort" data-a="photo-declencher">Photo dans 10 secondes</button><div class="gestes"><label class="lien" for="fichier-photo">Choisir une photo existante</label><input type="file" id="fichier-photo" class="cache" accept="image/*"></div></div></section>`;
}
export async function apresPose(page) {
  if (etat.img) return cadre(); const v = $('video', page), n = ++demande; if (!v) return;
  try {
    const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: etat.face ? 'user' : 'environment', width: { ideal: 1920 }, height: { ideal: 1440 } } });
    if (n !== demande || !v.isConnected) return f.getTracks().forEach(t => t.stop()); flux = f; v.srcObject = f; await v.play().catch(() => {});
  } catch { if (n !== demande || !v.isConnected) return; $('.consigne-pose', page).textContent = 'L’appareil photo n’est pas disponible ici. Autorise-le dans les réglages de l’iPhone, ou choisis une photo existante.'; $('[data-a=photo-declencher]', page).disabled = true; }
}
async function prendre() {
  const v = $('.pose-ecran video'); if (!v?.videoWidth) return annoncer('L’appareil photo n’est pas prêt. Réessaie.');
  const w = v.videoWidth, h = v.videoHeight, l = Math.min(w, h * .75), c = document.createElement('canvas'); c.width = Math.round(l); c.height = Math.round(l / .75); c.getContext('2d').drawImage(v, (w - l) / 2, (h - l / .75) / 2, l, l / .75, 0, 0, c.width, c.height);
  await montrer(await new Promise(ok => c.toBlob(ok, 'image/jpeg', .92)), false);
}
async function montrer(blob, importee) {
  const i = new Image(); i.src = URL.createObjectURL(blob);
  try { await i.decode(); } catch { URL.revokeObjectURL(i.src); return annoncer('Cette photo est illisible. Choisis-en une autre.'); }
  arreter(); adresses.push(i.src); Object.assign(etat, { img: i, x: 0, y: 0, z: 1, importee }); app.rendre(true);
}
function cadre() {
  const s = $('.scene'), i = $('.scene img'); if (!s || !etat.img) return; const r = cadrer({ iw: etat.img.naturalWidth, ih: etat.img.naturalHeight, W: s.clientWidth, H: s.clientHeight, ...etat }); Object.assign(etat, { x: r.x, y: r.y, z: r.z });
  i.style.width = r.w + 'px'; i.style.height = r.h + 'px'; i.style.transform = `translate(${r.gauche}px,${r.haut}px)`;
  if (s.dataset.pret) return; s.dataset.pret = 1; let p = null;
  s.addEventListener('pointerdown', ev => { s.setPointerCapture(ev.pointerId); p = [ev.clientX, ev.clientY]; });
  s.addEventListener('pointermove', ev => { if (!p || !s.hasPointerCapture(ev.pointerId)) return; etat.x += (ev.clientX - p[0]) / s.clientWidth; etat.y += (ev.clientY - p[1]) / s.clientHeight; p = [ev.clientX, ev.clientY]; cadre(); });
}
document.addEventListener('visibilitychange', () => { if (app.ecran !== 'pose' || etat.img) return; if (document.hidden) arreter(); else app.rendre(); });
addEventListener('resize', () => { if (app.ecran === 'pose' && etat.img) cadre(); });

export const ACTIONS = {
  'photo-vue': d => { Object.assign(etat, { vue: d.v, avant: null, apres: null, part: 50 }); app.rendre(); },
  'photo-supprimer': async d => { if (await demander('Supprimer cette photo ?', 'Elle sera effacée de ce téléphone.', [['oui', 'Supprimer', 'fort'], ['non', 'Garder']]) !== 'oui') return; await supprimerPhoto(d.k); app.rendre(); annoncer('Photo supprimée.'); },
  'photos-tout-supprimer': async () => { if (await demander('Supprimer toutes les photos ?', `${pluriel(photosCorps().length, 'photo')} de face, de profil et de dos. Impossible de revenir en arrière.`, [['oui', 'Tout supprimer', 'fort'], ['non', 'Garder']]) !== 'oui') return; await supprimerPhotos(); app.rendre(true); annoncer('Photos supprimées.'); },
  'photos-tard': async () => { await poserMeta({ photosPlusTard: iso() }); app.rendre(); },
  'photo-camera': () => { etat.face = !etat.face; arreter(); app.rendre(); },
  'photo-declencher': () => {
    preparerSon(); const b = $('[data-a=photo-declencher]'), z = $('.rebours'); if (compte) { clearInterval(compte); compte = null; z.textContent = ''; b.textContent = 'Photo dans 10 secondes'; return; }
    const fin = Date.now() + 1e4; let vu = 10; z.textContent = 10; b.textContent = 'Annuler';
    compte = setInterval(() => { if (!z.isConnected) { clearInterval(compte); compte = null; return; } const s = Math.ceil((fin - Date.now()) / 1000); if (s > 0) { if (s !== vu) { vu = s; z.textContent = s; } return; } clearInterval(compte); compte = null; z.textContent = ''; bip(); prendre(); }, 100);
  },
  'photo-zoom': d => { etat.z *= d.s === '1' ? 1.08 : 1 / 1.08; cadre(); },
  'photo-refaire': () => { etat.img = null; app.rendre(true); },
  'photo-garder': async () => {
    const jour = etat.importee ? $('#datephoto').value : iso(); if (!estDate(jour) || jour > iso()) return annoncer('Choisis une date passée.');
    if (etat.importee && photosCorps(etat.vue).some(p => p.d === jour) && await demander('Remplacer la photo ?', `Il y a déjà une photo du ${dateLongue(jour)}.`, [['oui', 'Remplacer', 'fort'], ['non', 'Annuler']]) !== 'oui') return;
    const c = document.createElement('canvas'), i = etat.img; c.width = 1080; c.height = 1440; const r = cadrer({ iw: i.naturalWidth, ih: i.naturalHeight, W: 1080, H: 1440, x: etat.x, y: etat.y, z: etat.z }); c.getContext('2d').drawImage(i, r.gauche, r.haut, r.w, r.h);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86));
    try { if (!blob) throw new Error('image'); await garderPhoto(jour, etat.vue, blob); } catch { return annoncer('La photo n’a pas pu être gardée. Vérifie l’espace libre.'); }
    const v = etat.vue, suivante = Object.keys(VUES_CORPS).find(k => !photosCorps(k).some(p => p.d === jour)); quitter(); Object.assign(etat, { avant: null, apres: null });
    if (suivante && jour === iso()) { const rep = await demander('Photo gardée', `Continue avec ${{ face: 'la photo de face', profil: 'le profil', dos: 'le dos' }[suivante]}, ou arrête-toi là.`, [['oui', 'Continuer', 'fort'], ['non', 'Voir mes photos']]); if (rep === 'oui') return app.aller(lien('pose', suivante), true); }
    etat.vue = v; app.aller('#photos', true);
  },
};
export const CHANGEMENTS = { photo: (t, d) => { etat[d.photo] = t.value; app.rendre(); } };
export const choisirFichier = f => montrer(f, true);
