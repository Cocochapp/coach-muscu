// Écran allumé, bip, hors connexion, installation.
export const estIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const estInstallee = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/* ---------- écran allumé ---------- */
let verrou = null, voulu = false;
export const veille = { etat: 'inconnu' }; // inconnu, actif, impossible
const versionIOS = () => { const m = navigator.userAgent.match(/OS (\d+)_(\d+)/); return m ? +m[1] + m[2] / 100 : null; };
// Avant iOS 18.4, une app installée croit obtenir le maintien de l'écran, mais il ne marche pas.
const trompeur = () => estIOS && estInstallee() && versionIOS() != null && versionIOS() < 18.04;
async function prendre() {
  if (!voulu || document.hidden || (verrou && !verrou.released)) return;
  try {
    if (!navigator.wakeLock || trompeur()) throw new Error('indisponible');
    verrou = await navigator.wakeLock.request('screen');
    veille.etat = 'actif';
  } catch { veille.etat = 'impossible'; }
}
export async function garderEcran(oui) {
  voulu = oui;
  if (oui) await prendre(); else { await verrou?.release().catch(() => {}); verrou = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) prendre(); });

/* ---------- bip ---------- */
let audio;
/** À appeler pendant un toucher : iOS refuse le son autrement. */
export function preparerSon() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // ne coupe pas la musique
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') audio.resume();
  } catch { /* pas de son : l'affichage suffit */ }
}
export function bip() {
  try {
    if (audio?.state !== 'running') return;
    [0, .25, .5].forEach((d, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
      o.frequency.value = i === 2 ? 1175 : 880; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .2);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .22);
    });
  } catch { /* idem */ }
  navigator.vibrate?.([200, 100, 200]);
}

/* ---------- hors connexion ---------- */
export const horsLigne = { pret: false, attente: null, possible: 'serviceWorker' in navigator };
async function interroger() {
  const sw = navigator.serviceWorker.controller || (await navigator.serviceWorker.ready).active;
  return new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data); setTimeout(() => ok({ pret: false }), 4000); sw.postMessage('etat', [c.port2]); });
}
export async function installerHorsLigne(change) {
  if (!horsLigne.possible) return;
  try {
    const avait = !!navigator.serviceWorker.controller;
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const signaler = () => { if (reg.waiting && navigator.serviceWorker.controller) { horsLigne.attente = reg.waiting; change('maj'); } };
    signaler();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', signaler));
    let recharge = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait && horsLigne.attente && !recharge) { recharge = true; location.reload(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine) reg.update().catch(() => {}); });
    await navigator.serviceWorker.ready;
    horsLigne.pret = (await interroger()).pret;
    change('pret');
  } catch (e) { console.warn('Hors connexion indisponible', e); }
}
export const mettreAJour = () => horsLigne.attente?.postMessage('activer');

/* ---------- fin de cuisson : un son de cloche, bien différent du bip de repos ---------- */
export function cloche() {
  try {
    if (audio?.state !== 'running') return;
    [0, .5, 1].forEach(d => [523, 1046, 1568].forEach((f, k) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.28 / (k + 1), t); g.gain.exponentialRampToValueAtTime(.001, t + .9 / (k + 1));
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 1);
    }));
  } catch { /* idem */ }
  navigator.vibrate?.([500, 150, 500]);
}
