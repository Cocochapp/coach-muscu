// Cherche les informations personnelles dans tout ce qui serait publié : fichiers, historique et auteurs des commits.
// Les termes sont dans .prive-termes.txt (jamais publié), un par ligne : « nom : expression régulière ».
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e9 });
const termes = fs.readFileSync('.prive-termes.txt', 'utf8').split(/\r?\n/).filter(Boolean).map(l => { const i = l.indexOf(' : '); return [l.slice(0, i), new RegExp(l.slice(i + 3), 'giu')]; });
const fichiers = git('ls-files', '-co', '--exclude-standard').split('\n').filter(Boolean); let n = 0;
for (const interdit of ['coach-muscu-base.html', '.prive-termes.txt']) if (fichiers.includes(interdit)) { n++; console.log(`INTERDIT ${interdit}`); }
const chercher = (ou, txt) => { for (const [nom, re] of termes) for (const m of txt.matchAll(re)) { n++; console.log(`TROUVÉ ${nom} | ${ou} | …${txt.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, ' ')}…`); } };
// Images et vidéos : seulement les textes lisibles (6 caractères ou plus), car les octets compressés forment des mots au hasard.
const textes = f => (fs.readFileSync(f, 'latin1').match(/[\x20-\x7e\xa0-\xff]*[\x20-\x7e]{6,}[\x20-\x7e\xa0-\xff]*/g) || []).join('\n');
for (const f of fichiers) chercher(f, f + '\n' + (/\.(png|woff2|mp4|jpg)$/.test(f) ? textes(f) : fs.readFileSync(f, 'utf8')));
let commits = 0; try { commits = +git('rev-list', '--all', '--count'); } catch { /* aucun commit */ }
if (commits) { chercher('historique', git('log', '--all', '-p', '--no-color', '--format=%an %ae %cn %ce %B').replace(/^@@ -[\d,]+ \+[\d,]+ @@/gm, '@@')); if (git('log', '--all', '--name-only', '--format=').includes('coach-muscu-base.html')) { n++; console.log('INTERDIT ancienne version dans l’historique'); } console.log('Auteurs :', [...new Set(git('log', '--all', '--format=%an <%ae> / %cn <%ce>').trim().split('\n'))].join(' ; ')); }
console.log(`${fichiers.length} fichiers et ${commits} commits contrôlés, ${termes.length} termes : ${termes.map(t => t[0]).join(', ')}. ${n ? n + ' PROBLÈME(S)' : 'Rien trouvé.'}`);
process.exit(n ? 1 : 0);
