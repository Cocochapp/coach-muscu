// Lance les parcours en même temps.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const ici = fileURLToPath(new URL('.', import.meta.url));
const choix = process.argv.slice(2); const r = await Promise.all(fs.readdirSync(ici).filter(f => /^\d/.test(f) && (!choix.length || choix.includes(f[0]))).map(f => new Promise(ok => { let t = ''; const p = spawn(process.execPath, [ici + f]); p.stdout.on('data', d => t += d); p.stderr.on('data', d => t += d); p.on('close', c => { console.log(`${c ? 'ÉCHEC' : 'RÉUSSI'} ${f}\n${t}`); ok(c); }); })));
process.exit(r.some(Boolean) ? 1 : 0);
