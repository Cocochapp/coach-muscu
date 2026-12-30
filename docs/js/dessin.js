// Dessins SVG : barre chargée, corps, icônes, courbe.
import { fr } from './logique/nombres.js';
import { ecart, decaler, jourMois } from './logique/dates.js';

const DISQUES = [['#d7263d', '#a3142a'], ['#2563d9', '#1544a0'], ['#ffc61a', '#c99400'], ['#1f9d55', '#12703a'], ['#f1f1ec', '#b9b9b1'], ['#d7263d', '#a3142a'], ['#2563d9', '#1544a0']];
export const couleurDisque = i => DISQUES[i % DISQUES.length][0];

/** etats : tableau de 'fait' | 'cours' | '' ; nouveau : index du disque qui vient d'être chargé. */
export function barre(etats, nouveau = -1) {
  const n = etats.length, faits = etats.filter(e => e === 'fait').length;
  let s = `<rect x="0" y="54" width="390" height="8" fill="#8e959e"/><rect x="0" y="54" width="390" height="2.5" fill="#e2e6ea"/>
  <rect x="163" y="55.5" width="64" height="5" fill="#6f757e"/><path d="M165 55.5v5M169 55.5v5M173 55.5v5M177 55.5v5M181 55.5v5M185 55.5v5M205 55.5v5M209 55.5v5M213 55.5v5M217 55.5v5M221 55.5v5M225 55.5v5" stroke="#a9b0b9" stroke-width="1"/>`;
  for (const c of [152, 230]) s += `<rect x="${c}" y="47" width="8" height="22" rx="2" fill="#c4cad1"/><rect x="${c}" y="47" width="3" height="22" rx="1.5" fill="#eef1f4"/>`;
  etats.forEach((e, i) => {
    const h = 78 - i * 6.5, [c, o] = DISQUES[i % DISQUES.length];
    for (const cote of [0, 1]) {
      const x = cote ? 240 + i * 20 : 133 - i * 20;
      s += e === 'fait'
        ? `<g class="${i === nouveau ? 'charge ' + (cote ? 'd' : 'g') : ''}"><rect x="${x}" y="${58 - h / 2}" width="17" height="${h}" rx="4" fill="${c}"/><rect x="${x + 12}" y="${58 - h / 2}" width="5" height="${h}" rx="3" fill="${o}"/><rect x="${x + 3}" y="${63 - h / 2}" width="2.5" height="${h - 10}" rx="1.2" fill="#fff" opacity=".45"/></g>`
        : `<rect x="${x + 1}" y="${59 - h / 2}" width="15" height="${h - 2}" rx="4" fill="#fff" fill-opacity="${e === 'cours' ? .16 : .05}" stroke="#fff" stroke-opacity="${e === 'cours' ? .95 : .28}" stroke-width="${e === 'cours' ? 2 : 1.2}"/>`;
    }
  });
  return `<svg class="barre" viewBox="0 16 390 84" role="img" aria-label="${faits} exercice${faits > 1 ? 's' : ''} terminé${faits > 1 ? 's' : ''} sur ${n}">${s}</svg>`;
}

/* Corps de face et de dos. Une moitié est dessinée, l'autre est son miroir. */
const FACE = {
  hauttrap: 'M5 28q1 6 14 9q-6 3-14 2z',
  epaules: 'M15 40q8-3 11 4q1 7-3 11q-5-2-7-8z', cote: 'M26 42q6 2 6 10q0 6-3 9q-5-4-4-11z',
  pecs: 'M1 42q8-4 14-1q6 5 6 11q-4 8-12 7q-6 0-8-3z', biceps: 'M23 60q5 0 7 4q2 10-1 17q-4 2-6-1q-3-10 0-20z',
  avantbras: 'M24 85q5-3 8 1q4 11 3 24q-3 2-5 0q-6-12-6-25z',
  abdos: 'M1 63h7q2 0 2 2v6H1zM1 74h9v8H1zM1 85h9q0 8-3 14q-3 4-6 5z',
  quadriceps: 'M3 113q7-7 15-4q4 20-2 46q-4 6-9 1q-6-20-4-43z',
};
const DOS = {
  hauttrap: 'M0 24h4v4q2 6 15 9q-3 4-7 4q-5-2-7-3l-5-6z', trapezes: 'M0 32l5 6q6 3 10 5q-2 14-8 22l-7 9z', arriere: 'M16 42q8-2 10 4q0 6-4 9q-6-2-8-6z', cote: 'M27 43q5 3 5 10q0 5-3 8q-5-4-4-10z',
  dorsaux: 'M16 54q5 2 5 6q-1 16-8 27l-12-1V77q8-9 13-22z', lombaires: 'M1 89h11q-1 8-2 11q-5 3-9 4z',
  triceps: 'M23 60q5 0 7 4q2 10-1 17q-4 2-6-1q-3-10 0-20z', avantbras: 'M24 85q5-3 8 1q4 11 3 24q-3 2-5 0q-6-12-6-25z',
  fessiers: 'M1 106q9-7 16-1q4 10 0 18q-8 6-16 1z', ischios: 'M3 129q8 3 14-1q2 16-3 31q-4 4-8 1q-4-15-3-31z',
  mollets: 'M5 168q6-6 11 0q3 14-3 28q-3 2-5 0q-5-14-3-28z',
};
const SILHOUETTE = 'M0 30V4q9 0 9 11q0 9-4 13v6q5 3 13 5q12 1 15 12q1 12 1 24q5 16 4 34q3 10 0 16q-4 3-6-3q-1-8-2-13q-6-14-7-27l-2-18q-1 12-4 22q-1 8 1 15q4 22 0 48q1 24-3 48l1 9q4 5 3 7H6q-2-3-1-9q-4-24-2-46L0 121z';
export function corps(principaux, secondaires) {
  const cote = z => Object.entries(z).map(([m, d]) => `<path d="${d}" class="${principaux.includes(m) ? 'mp' : secondaires.includes(m) ? 'ms' : 'mn'}"/>`).join('');
  const fig = (z, x) => { const m = `<path d="${SILHOUETTE}" class="sil"/>${cote(z)}`; return `<g transform="translate(${x} 0)"><g>${m}</g><g transform="scale(-1 1)">${m}</g></g>`; };
  return `<svg class="corps" viewBox="0 0 190 226" aria-hidden="true">${fig(FACE, 48)}${fig(DOS, 142)}<text x="48" y="224">face</text><text x="142" y="224">dos</text></svg>`;
}

/** Contour à suivre pour garder la même pose d'une photo à l'autre. */
const PROFIL = 'M-2 4C-10 4 -11 12 -10 18C-10 23 -6 26 -3 26C-3 32 -13 38 -14 50C-15 62 -9 70 -9 80C-9 92 -11 98 -11 110C-12 130 -8 146 -7 158C-7 176 -6 190 -5 203C-9 207 -15 208 -16 213L8 213C9 207 5 206 5 200C7 190 11 180 8 168C6 160 6 152 9 134C12 122 15 116 14 106C13 96 6 92 7 82C8 70 14 62 13 48C12 38 6 34 6 27C9 23 9 18 9 14C9 8 5 4 -2 4ZM1 46C-4 58 -3 72 0 84C-3 96 -6 104 -5 114';
export function silhouette(vue) {
  const demi = SILHOUETTE.replace('M0 30V4', 'M0 4').replace(/z$/, '');
  return `<svg class="pose" viewBox="-56 -4 112 224" aria-hidden="true">${vue === 'profil' ? `<path d="${PROFIL}"/>` : `<path d="${demi}"/><path d="${demi}" transform="scale(-1 1)"/>`}</svg>`;
}

const T = d => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const IC = {
  seance: T('<path d="M8 12h8M5 6v12M8 4v16M16 4v16M19 6v12M2.5 10v4M21.5 10v4"/>'),
  fiches: T('<circle cx="12" cy="4.5" r="2.5"/><path d="M5 10l7-1 7 1M12 9v6M12 15l-4 6.5M12 15l4 6.5"/>'),
  repas: T('<circle cx="13" cy="12" r="6"/><path d="M3 3v5a2 2 0 0 0 2 2v11M7 3v5a2 2 0 0 1-2 2M22 3c-1.5 2-2 5-1 8v10"/>'),
  suivi: T('<path d="M3 3v18h18M7 15l4-5 3 3 6-8"/>'),
  semaine: T('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 2.5v5M16 2.5v5"/>'),
  retour: T('<path d="M15 4l-8 8 8 8"/>'), suite: T('<path d="M9 4l8 8-8 8"/>'), bas: T('<path d="M5 9l7 7 7-7"/>'),
  ok: T('<path d="M4 13l5 5L20 6"/>'), moins: T('<path d="M5 12h14"/>'), plus: T('<path d="M5 12h14M12 5v14"/>'),
  etoile: T('<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z"/>'),
  partager: T('<path d="M12 15V3M8 6.5L12 3l4 3.5M7 10H5v11h14V10h-2"/>'),
};

/** Courbe d'une seule série. pts : [{ d, v, texte }], du plus ancien au plus récent. */
export function courbe(pts, { titre, objectif, minJours = 28, unite = 'kg', haut = 200 } = {}) {
  if (!pts.length) return '';
  const W = 358, H = haut, G = 40, D = 18, B = 26, x0 = pts[0].d, fin = Math.max(ecart(x0, pts.at(-1).d), minJours);
  const v = pts.map(p => p.v); if (objectif) v.push(objectif(0), objectif(fin));
  let a = Math.min(...v), b = Math.max(...v); if (b - a < 2) { a -= 1; b += 1; }
  const X = j => G + j / fin * (W - G - D), Y = t => 26 + (b - t) / (b - a) * (H - B - 40), P = pts.map(p => [X(ecart(x0, p.d)), Y(p.v)]), z = P.at(-1);
  const larg = Math.max(28, (W - G - D) / pts.length);
  return `<figure class="courbe"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${titre}. Dernière valeur : ${fr(pts.at(-1).v)} ${unite}.">
  ${[a, (a + b) / 2, b].map(t => `<line class="gr" x1="${G}" x2="${W - D}" y1="${Y(t)}" y2="${Y(t)}"/><text x="0" y="${Y(t) + 4}">${fr(Math.round(t * 10) / 10)}</text>`).join('')}
  ${objectif ? `<line class="but" x1="${X(0)}" y1="${Y(objectif(0))}" x2="${X(fin)}" y2="${Y(objectif(fin))}"/><text x="${W - D}" y="${Y(objectif(fin)) - 8}" text-anchor="end">objectif</text>` : ''}
  <polyline class="tr" points="${P.map(p => p.join()).join(' ')}"/>
  ${P.map((p, i) => `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="${i === P.length - 1 ? 5 : pts.length > 20 ? 0 : 4}"/>`).join('')}
  ${objectif ? '' : `<text class="der" x="${Math.min(z[0], W - 40)}" y="${z[1] - 11}" text-anchor="middle">${fr(pts.at(-1).v)}</text>`}
  <text x="${G}" y="${H - 4}">${jourMois(x0)}</text><text x="${W - D}" y="${H - 4}" text-anchor="end">${jourMois(decaler(x0, fin))}</text>
  ${P.map((p, i) => `<rect class="cible" data-a="point" data-t="${pts[i].texte}" x="${p[0] - larg / 2}" y="0" width="${larg}" height="${H - B}"/>`).join('')}</svg>
  <figcaption>Touche un point pour lire sa valeur.</figcaption></figure>`;
}
