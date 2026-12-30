// Échauffement : 5 minutes selon la séance, puis deux séries de montée. Rien ici n'est jamais compté.
import { estAssiste, estPoidsDuCorps } from './progression.js';
const e = (titre, texte, s) => ({ titre, texte, s });
const HAUT = [
  e('Cercles de bras', 'Grands cercles lents. Vers l’avant, puis vers l’arrière à mi-temps.', 45),
  e('Omoplates', 'Bras tendus devant toi. Rapproche les omoplates, puis écarte-les.', 45),
];
const ROTATIONS = [
  e('Rotation, bras gauche', 'Élastique ou poulie très légère. Coude collé au corps, ouvre l’avant-bras vers l’extérieur.', 45),
  e('Rotation, bras droit', 'Même geste, lent. Le coude reste collé, l’épaule ne monte pas.', 45),
];
export const ETAPES = {
  p: [...HAUT, e('Bras au mur', 'Dos et avant-bras contre un mur. Monte les bras, puis redescends, sans décoller le dos.', 60), ...ROTATIONS, e('Rotations du buste', 'Pieds fixes, mains sur la poitrine. Tourne le haut du dos à gauche, puis à droite.', 60)],
  u: [...HAUT, e('Rotations du buste', 'Pieds fixes, mains sur la poitrine. Tourne le haut du dos à gauche, puis à droite.', 60), ...ROTATIONS, e('Épaules basses', 'Mains sur une barre haute, pieds au sol. Laisse monter les épaules, puis tire-les vers le bas, bras tendus.', 60)],
  l: [
    e('Cercles de hanches', 'Mains sur les hanches. Grands cercles, puis change de sens à mi-temps.', 45),
    e('Balancer, jambe gauche', 'Tiens-toi à un appui. Balance la jambe d’avant en arrière, buste droit.', 30), e('Balancer, jambe droite', 'Même geste, souple, sans forcer l’amplitude.', 30),
    e('Cheville gauche', 'Pied à plat face à un mur. Avance le genou vers le mur, talon au sol.', 45), e('Cheville droite', 'Même geste. Le genou suit la direction des orteils.', 45),
    e('Genoux et hanches', 'Flexions lentes sans poids. Descends jusqu’où c’est confortable, talons au sol.', 60),
    e('Montées sur pointes', 'Monte haut, redescends doucement. Garde un appui si besoin.', 45),
  ],
};
export const etapes = id => ETAPES[id[0]];

const net = n => Math.round(n * 1000) / 1000;
/**
 * Séries de montée : 50 % × 8 puis 75 % × 4, arrondies au palier.
 * Assisté : on garde 50 % puis 75 % de la charge réellement soulevée (poids du corps moins aide), donc plus d'aide.
 * kg = null : « très léger » (pas d'historique, ou palier trop grand pour alléger).
 */
export function montee({ nom, charge, palier, poidsCorps }) {
  const pdc = estPoidsDuCorps(nom), as = estAssiste(nom), arr = v => net(Math.round(v / palier) * palier);
  const l = [[.5, 8], [.75, 4]].map(([part, reps], i) => {
    if (pdc || charge == null) return { part, reps, kg: null };
    if (as) { const v = poidsCorps > charge ? arr(poidsCorps - (poidsCorps - charge) * part) : net(charge + palier * (2 - i)); return { part, reps, kg: Math.max(v, net(charge + palier)) }; }
    const v = arr(charge * part); return { part, reps, kg: v > 0 && v < charge ? v : null };
  });
  return l;
}
