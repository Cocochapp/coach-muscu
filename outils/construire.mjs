// Écrit docs/sw.js : liste des fichiers à garder hors connexion, et version calculée depuis leur contenu.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const racine = fileURLToPath(new URL('../docs/', import.meta.url));
/** Liste des animations ou des photos : version (pour voir les changements) et poids en octets. */
export function genererVideos(dossier = 'videos', nom = 'VIDEOS', garde = /./) {
  const d = path.join(racine, dossier), l = fs.existsSync(d) ? fs.readdirSync(d).filter(f => /\.(mp4|jpg)$/.test(f) && garde.test(f)).sort() : [];
  const o = Object.fromEntries(l.map(f => { const b = fs.readFileSync(path.join(d, f)); return [f, { v: crypto.createHash('sha256').update(b).digest('hex').slice(0, 8), o: b.length }]; }));
  return `// Généré par outils/construire.mjs.\nexport const ${nom} = ${JSON.stringify(o, null, 2)};\n`;
}
export function generer() {
  const l = fs.readdirSync(racine, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => fs.statSync(path.join(racine, f)).isFile() && f !== 'sw.js' && !f.startsWith('videos/') && !f.startsWith('photos/') && !f.startsWith('apercu/') && !f.startsWith('.')).sort();
  const modele = fs.readFileSync(new URL('./sw.modele.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n'), h = crypto.createHash('sha256').update(modele);
  for (const f of l) { const b = fs.readFileSync(path.join(racine, f)); h.update(f).update(/\.(js|css|html|webmanifest|svg)$/.test(f) ? b.toString('utf8').replaceAll('\r\n', '\n') : b); }
  return modele.replace('__VERSION__', h.digest('hex').slice(0, 10)).replace('__FICHIERS__', JSON.stringify(['./', ...l.filter(f => f !== 'index.html')], null, 2));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(path.join(racine, 'ancienne/js/data/videos.js'), genererVideos('videos', 'VIDEOS', /^(hack_squat|tirage_vertical_neutre|elevation_laterale_poulie)-/)); for (const d of ['', 'precedente/']) if (fs.existsSync(path.join(racine, d + 'js/data'))) { fs.writeFileSync(path.join(racine, d + 'js/data/videos.js'), genererVideos()); fs.writeFileSync(path.join(racine, d + 'js/data/photos.js'), genererVideos('photos', 'PHOTOS')); } fs.writeFileSync(path.join(racine, 'sw.js'), generer()); console.log('docs/sw.js écrit'); }
