// Garde la version en ligne avant une mise à jour dans docs/precedente/ : node outils/precedente.mjs <commit>. Mêmes données, mêmes images, sans son propre mode hors connexion.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const ref = process.argv[2]; if (!ref) throw new Error('Indique le commit de la version en ligne.');
const git = (...a) => execFileSync('git', a, { maxBuffer: 1e8 }), d = 'docs/precedente/'; fs.rmSync(d, { recursive: true, force: true });
const ecrire = (f, t) => { fs.mkdirSync(path.dirname(d + f), { recursive: true }); fs.writeFileSync(d + f, t); }, un = (t, a, b) => { if (t.split(a).length !== 2) throw new Error('Introuvable : ' + a); return t.replace(a, () => b); };
for (const f of git('ls-tree', '-r', '--name-only', ref, '--', 'docs/js', 'docs/css').toString().split('\n').filter(Boolean)) {
  const c = f.slice(5); let t = git('show', `${ref}:${f}`).toString();
  if (c.endsWith('.css')) t = t.replaceAll('../polices/', '../../polices/');
  if (c === 'js/coach/progres.js') t = un(un(t, '<h2>Revenir en arrière</h2><p>La version d’avant reste disponible et utilise les mêmes données. ', '<h2>Version d’avant</h2><p>Tu es dans la version d’avant, avec les mêmes données.</p><a class="fort" href="../">Revenir à la nouvelle version</a><p>'), '<a class="simple" href="${RACINE}precedente/">Ouvrir la version d’avant</a>', '');
  if (c === 'js/stockage.js') t = t.replace(/VERSION_DONNEES = '[^']+'/, fs.readFileSync('docs/js/stockage.js', 'utf8').match(/VERSION_DONNEES = '[^']+'/)[0]); // aller et retour sans refaire la copie ni le message
  if (c === 'js/coach/base.js' && !t.includes('COACH_RACINE')) t = un(t, "new URL('../../', import.meta.url)", "new URL('../../../', import.meta.url)"); // images et vidéos partagées
  ecrire(c, t);
}
let h = git('show', `${ref}:docs/index.html`).toString();
h = h.replace('<title>Coach', '<title>Coach, version d’avant').replaceAll('href="icones/', 'href="../icones/').replaceAll('href="polices/', 'href="../polices/').replaceAll('href="manifest', 'href="../manifest');
h = un(h, '<script type="module"', "<script>globalThis.COACH_BASE = 'coach'; globalThis.COACH_RACINE = new URL('../', location.href.split(/[?#]/)[0]).href;</script>\n<script type=\"module\"");
ecrire('index.html', h); console.log('docs/precedente/ écrit');
