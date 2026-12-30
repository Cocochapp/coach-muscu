// Rend les animations : node outils/animations.mjs [id ...]
// ASSEMBLER=1 : refait les vidéos depuis les images, sans Blender.
// Interruptible : relancer la même commande reprend là où le rendu s'est arrêté.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const R = fileURLToPath(new URL('..', import.meta.url));
const BLENDER = process.env.BLENDER || 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe';
const PARALLELE = Number(process.env.PARALLELE || 3);
const IMAGES = path.join(R, 'rendus', 'images'), VIDEOS = path.join(R, process.env.SORTIE || 'docs/apercu/videos'), PLANCHES = path.join(R, 'planches');
const dispo = readdirSync(path.join(R, 'blender', 'exercices')).filter((f) => f.endsWith('.py') && !f.startsWith('_')).map((f) => f.slice(0, -3));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : dispo;
for (const d of [IMAGES, VIDEOS, PLANCHES]) mkdirSync(d, { recursive: true });

const vues = (id) => {
  const t = readFileSync(path.join(R, 'blender', 'exercices', id + '.py'), 'utf8');
  return [...t.split('VUES =')[1].split('# fin des vues')[0].matchAll(/'([\w-]+)': dict/g)].map((m) => m[1]);
};
const blender = (args) => new Promise((ok, non) => {
  const p = spawn(BLENDER, ['-b', 'rendus/mannequin.blend', '--python-exit-code', '1', '-P', 'blender/animer.py', '--', ...args], { cwd: R });
  let s = '';
  p.stdout.on('data', (d) => { s += d; }); p.stderr.on('data', (d) => { s += d; });
  p.on('close', (c) => { s.split('\n').filter((l) => l.startsWith('OUT') && args[1] === 'rendu').forEach((l) => console.log(l.trim())); c ? non(new Error(`${args.join(' ')}\n${s.slice(-1500)}`)) : ok(); });
});

// 105 images à 30 i/s : effort 1 s, pause 0,3 s, retour 2 s, pause 0,2 s. Même ordre que sequence() dans animer.py.
const ordre = [...Array.from({ length: 30 }, (_, k) => 2 * k), ...Array(9).fill(60), ...Array.from({ length: 60 }, (_, k) => 60 - k), ...Array(6).fill(0)];
const nom = (n) => String(n).padStart(3, '0') + '.png';
const ff = (args, input) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, maxBuffer: 1e9 });

function assembler(id, vue) {
  const d = path.join(IMAGES, id, vue), lire = (n) => readFileSync(path.join(d, nom(n))), flux = ['-f', 'image2pipe', '-c:v', 'png'];
  const mp4 = path.join(VIDEOS, `${id}-${vue}.mp4`);
  ff([...flux, '-framerate', '30', '-i', '-', '-vf', 'scale=720:900:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '19', '-profile:v', 'high', '-level', '4.0', '-g', '30', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', mp4], Buffer.concat(ordre.map(lire)));
  ff([...flux, '-i', '-', '-frames:v', '1', '-q:v', '4', '-update', '1', path.join(VIDEOS, `${id}-${vue}.jpg`)], lire(40));
  ff([...flux, '-framerate', '30', '-i', '-', '-vf', 'tile=4x2:padding=6', '-frames:v', '1', '-q:v', '3', '-update', '1', path.join(PLANCHES, `${id}-${vue}.jpg`)], Buffer.concat([0, 14, 22, 28, 34, 40, 48, 60].map(lire)));
  const ko = statSync(mp4).size / 1000;
  console.log(`${id}-${vue}.mp4 ${ko.toFixed(0)} Ko`);
  if (ko > 1000) throw new Error('Vidéo de plus de 1 Mo');
}

if (!existsSync(path.join(R, 'rendus', 'mannequin.blend'))) throw new Error('Mannequin absent : voir blender/mannequin.py');
const t0 = Date.now(), travaux = ids.flatMap((id) => vues(id).map((v) => [id, v]));
const file = [...travaux];
await Promise.all(Array.from({ length: PARALLELE }, async () => { for (let t; (t = file.shift());) { if (!process.env.ASSEMBLER) await blender([t[0], 'rendu', t[1], IMAGES.replaceAll('\\', '/')]); assembler(...t); } }));
const rendu = (Date.now() - t0) / 1000;
console.log(`Rendu et assemblage ${rendu.toFixed(0)} s, ${travaux.length} vidéos, ${PARALLELE} rendus à la fois`);
writeFileSync(path.join(IMAGES, 'dernier-rendu.json'), JSON.stringify({ rendu, videos: travaux.length, PARALLELE }));
