// Prépare docs/apercu/ : une copie de l'app avec sa propre base, sans mode hors connexion. « fin » remet la redirection.
import fs from 'node:fs'; import { fichier } from './exemple.mjs';
const d = 'docs/apercu/';
for (const x of fs.readdirSync(d)) if (['js', 'css', 'polices', 'index.html', 'exemple.js'].includes(x)) fs.rmSync(d + x, { recursive: true });
if (process.argv[2] === 'fin') fs.writeFileSync(d + 'index.html', '<!doctype html>\n<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Coach</title><meta http-equiv="refresh" content="0;url=../"><meta name="robots" content="noindex"></head>\n<body><p>L’aperçu est devenu l’application. <a href="../">Ouvrir Coach</a></p></body></html>\n');
else {
  for (const x of ['js', 'css', 'polices']) fs.cpSync('docs/' + x, d + x, { recursive: true });
  fs.writeFileSync(d + 'index.html', fs.readFileSync('docs/index.html', 'utf8').replace('<title>Coach', '<title>Coach, aperçu').replace(/<link rel="manifest".*\n/, '').replaceAll('href="icones/', 'href="../icones/').replace('<script type="module"', "<script>globalThis.COACH_BASE = 'coach-exemple'; globalThis.COACH_RACINE = new URL('../', location.href.split(/[?#]/)[0]).href;</script>\n<script type=\"module\"").replace('src="js/coach/app.js"', 'src="exemple.js"'));
  fs.writeFileSync(d + 'exemple.js', fichier());
}
console.log('docs/apercu/ prêt');
