// Génère programme.js, technique.js et aliments.js depuis l'ancienne version.
import fs from 'node:fs';
import { lireBase } from './lire-base.mjs';
const b = lireBase(), s = v => JSON.stringify(v), ecrire = (f, t) => fs.writeFileSync(new URL('../docs/js/data/' + f, import.meta.url), t);
const semaines = b.PH.map(([de, a, texte]) => `  { de: ${de}, a: ${a}, texte: ${s(texte)} },`).join('\n');
ecrire('programme.js', `// Les 5 séances. Chaque exercice : nom, alternative, séries, reps min, reps max, repos (s), palier (kg).
const ex = (nom, alternative, series, min, max, repos, palier) => ({ nom, alternative, series, min, max, repos, palier });

export const SEANCES = {
${Object.entries(b.P).map(([id, [nom, but, l]]) => `  ${id}: {
    nom: ${s(nom)}, but: ${s(but)},
    exercices: [
${l.map(e => `      ex(${e.map(s).join(', ')}),`).join('\n')}
    ],
  },`).join('\n')}
};

// Les 12 semaines.
export const SEMAINES = [
${semaines}
];

export const POIDS_DU_CORPS = ${s(b.BW)};
export const ASSISTES = ${s(b.AS)};
// Un seul haltère tenu à deux mains : la charge n'est pas « par haltère ».
export const UN_HALTERE = ["Pull-over haltère", "Pont fessier avec haltère", "Extension triceps haltère au-dessus de la tête"];
export const estHaltere = nom => ${b.HL}.test(nom);
export const parHaltere = nom => estHaltere(nom) && !UN_HALTERE.includes(nom);
`);
ecrire('technique.js', `// Pour chaque exercice : 3 consignes, puis l'erreur à éviter.
export const TECHNIQUE = {
${Object.entries(b.T).map(([n, t]) => { const a = t.split('|'); return `  ${s(n)}: { consignes: ${s(a.slice(0, 3))}, erreur: ${s(a[3])} },`; }).join('\n')}
};
`);
ecrire('aliments.js', `// Valeurs pour 100 g. piece : poids d'une unité en g (0 = au poids).
const al = (nom, kcal, prot, gluc, lip, piece, rayon) => ({ nom, kcal, prot, gluc, lip, piece, rayon });

export const ALIMENTS = {
${Object.entries(b.F).map(([k, v]) => `  ${k}: al(${v.map(s).join(', ')}),`).join('\n')}
};
export const FECULENTS = ${s(b.ST)};
export const RAYONS = ["Fruits et légumes", "Viande", "Frais", "Épicerie"];
`);
