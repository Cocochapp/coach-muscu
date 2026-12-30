// L'échauffement guidé : une étape par écran, avec le réservoir. Rien n'entre dans la séance.
import * as Min from '../logique/minuteur.js';
import { etapes, montee } from '../logique/echauffement.js';
import { estAssiste, estPoidsDuCorps } from '../logique/progression.js';
import { iso } from '../logique/dates.js';
import { SEANCES } from '../data/programme.js';
import * as M from '../modele.js';
import { meta, poserMeta } from '../stockage.js';
import { bip, preparerSon } from '../appareil.js';
import * as E from './encours.js';
import { reservoir, couler } from './chrono.js';
import { uniteKg } from './seance.js';
import { app, $, $$, esc, kilos, nombre, rouler, calme, SOUPLE, dire } from './base.js';

/** { id, k, debut, fin } du jour, ou null. */
const lu = () => { const e = meta().echauf; return e && e.jour === iso() && SEANCES[e.id] && !E.enCours() ? e : null; };
export const enPause = id => lu()?.id === id && lu().k > 0;
function plan(id) {
  const cle = `s-${iso()}-${id}`, s = M.ouvrirSeance(cle), n = s.ex[0].n, c = M.conseil(cle, s, 0);
  return [...etapes(id), ...montee({ nom: n, charge: c.charge, palier: M.palier(n, M.prescrit(s, 0)), poidsCorps: M.poidsCorps() }).map((x, i) => ({ ...x, monte: i + 1, nom: n }))];
}
const poser = (id, k) => { const z = plan(id)[k]; return poserMeta({ echauf: { jour: iso(), id, k, ...(z.s ? Min.demarrer(z.s, Date.now()) : {}) } }); };

function face(e, l, vrai) {
  const z = l[e.k], b = vrai ? 'button' : 'span', a = t => vrai ? `data-a="${t}"` : '', fin = e.k === l.length - 1;
  const kg = z.monte && z.kg != null, large = z.monte ? kg ? `<div class="monte">${nombre(kilos(z.kg))}<small>${uniteKg(z.nom)}</small></div>` : '<div class="monte mots">Très léger</div>' : nombre(Min.horloge(Min.restant(e, Date.now())));
  const texte = z.monte ? (estPoidsDuCorps(z.nom) ? 'Version facile du mouvement, lente et propre.' : kg ? `${estAssiste(z.nom) ? 'Plus d’aide que pendant la séance' : `Environ ${z.part * 100} % de ta charge prévue`}. Souffle une minute après.` : 'Une charge que tu soulèves sans effort. Souffle une minute après.') : z.texte;
  return `<div class="face"><div class="haut"><${b} class="fiche" ${a('ech-quitter')}>Quitter</${b}><${b} class="fiche" ${a('ech-passer')}>Passer l’échauffement</${b}></div><div class="temps">${large}</div>
    <div class="apres">${z.monte ? `Montée ${z.monte} sur 2, sans la compter` : `Étape ${e.k + 1} sur ${l.length - 2}`}<b>${z.monte ? `${esc(z.nom)} × ${z.reps}` : esc(z.titre)}</b><span class="conseil">${texte}</span></div>
    <div class="deux"><${b} ${a('ech-avant')} ${vrai && !e.k ? 'disabled' : ''}>Précédent</${b}><${b} ${a('ech-suivant')} class="${fin ? 'large' : ''}">${fin ? 'Commencer la séance' : 'Suivant'}</${b}></div></div>`;
}
export function echauffement() {
  const e = lu(); if (!e) return ''; const l = plan(e.id), z = l[e.k]; if (!z) return '';
  return `<section class="echauf ${z.monte ? 'montee' : ''}">${z.monte ? `<div class="dessous">${face(e, l, true)}</div>` : reservoir(face(e, l, true), face(e, l, false))}</section>`;
}
export function apresEchauffement(page) { const e = lu(), b = $('.echauf', page); if (e?.fin && b && !b.matches('.montee')) couler(b, e); }

async function vers(k, sonner) {
  const e = lu(); if (!e) return app.aller('#jour'); const l = plan(e.id); if (k >= l.length) return commencer(e.id);
  await poser(e.id, Math.max(0, k)); if (sonner) bip(); app.rendre(true); const z = l[Math.max(0, k)]; dire(z.titre || `Montée ${z.monte}`);
  if (!calme()) $$('.echauf .temps,.echauf .apres').forEach(x => x.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: SOUPLE }));
}
async function commencer(id) { await poserMeta({ echauf: null }); await E.commencer(id); app.aller('#serie', true); }
export const ACTIONS = {
  echauffer: async d => { preparerSon(); const e = lu(); await poser(d.id, e?.id === d.id ? e.k : 0); app.aller('#echauffement'); },
  'ech-suivant': () => { preparerSon(); return vers(lu()?.k + 1 || 0); }, 'ech-avant': () => vers((lu()?.k || 1) - 1),
  'ech-passer': () => { preparerSon(); const e = lu(); return e ? commencer(e.id) : app.aller('#jour'); },
  'ech-quitter': () => app.aller('#jour'),
};
/** Le temps avance seul d'une étape à l'autre, sur cet écran seulement. */
let occupe = false, reste = null;
setInterval(async () => {
  if (app.ecran !== 'echauffement' || occupe) return; const e = lu(); if (!e?.fin) return;
  if (Date.now() >= e.fin) { occupe = true; try { await vers(e.k + 1, Date.now() - e.fin < 3000); } finally { occupe = false; } return; }
  const s = Min.restant(e, Date.now()); if (s !== reste) { reste = s; for (const n of $$('.echauf .temps .n')) rouler(n, Min.horloge(s), -1, 300); }
}, 100);
const recaler = () => { if (app.ecran === 'echauffement') apresEchauffement($('#page')); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) recaler(); }); addEventListener('resize', recaler);
