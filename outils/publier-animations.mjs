// Publie les animations contrôlées : node outils/publier-animations.mjs id… (elles s'ajoutent à celles déjà en ligne).
import fs from 'node:fs';
const NOMS = {
  developpe_incline_machine: 'Développé incliné machine', developpe_couche_halteres: 'Développé couché haltères', elevation_laterale_poulie: 'Élévation latérale poulie', extension_triceps_dessus: 'Extension triceps au-dessus de la tête, poulie', releve_genoux_suspendu: 'Relevé de genoux suspendu',
  tirage_vertical_neutre: 'Tirage vertical prise neutre', rowing_appui_poitrine: 'Rowing appui poitrine', pullover_poulie_haute: 'Pull-over poulie haute', face_pull: 'Face pull', curl_poulie_basse: 'Curl poulie basse',
  hack_squat: 'Hack squat', souleve_terre_roumain: 'Soulevé de terre roumain haltères', leg_curl_assis: 'Leg curl assis', leg_extension: 'Leg extension', mollets_debout: 'Mollets debout',
  developpe_epaules_halteres: 'Développé épaules haltères', developpe_incline_halteres: 'Développé incliné haltères', elevation_laterale_machine: 'Élévation latérale machine', extension_triceps_corde: 'Extension triceps corde', crunch_poulie_haute: 'Crunch poulie haute',
  tractions_assistees: 'Tractions assistées', rowing_assis_poulie: 'Rowing assis poulie', reverse_pec_deck: 'Reverse pec deck', curl_incline_halteres: 'Curl incliné haltères',
};
const vues = id => [...fs.readFileSync(`blender/exercices/${id}.py`, 'utf8').matchAll(/^ +'(face|dos|profil|trois-quarts)': dict/gm)].map(m => m[1]);
for (const id of process.argv.slice(2)) { if (!NOMS[id]) throw new Error('Inconnu : ' + id); for (const v of vues(id)) for (const x of ['mp4', 'jpg']) fs.copyFileSync(`rendus/videos/${id}-${v}.${x}`, `docs/videos/${id}-${v}.${x}`); }
const la = Object.entries(NOMS).filter(([id]) => vues(id).every(v => fs.existsSync(`docs/videos/${id}-${v}.mp4`))), f = 'docs/js/data/fiches.js', s = fs.readFileSync(f, 'utf8');
fs.writeFileSync(f, s.replace(/export const ANIMATIONS = \{[\s\S]*?\n\};/, `export const ANIMATIONS = {\n${la.map(([id, n]) => `  '${n}': { id: '${id}', vues: [${vues(id).map(v => `'${v}'`).join(', ')}] },`).join('\n')}\n};`));
console.log(`${la.length} exercices animés sur ${Object.keys(NOMS).length}. Manquent : ${Object.keys(NOMS).filter(id => !la.some(l => l[0] === id)).map(id => NOMS[id]).join(', ') || 'aucun'}`);
