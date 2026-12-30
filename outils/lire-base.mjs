// Lit les données de l'ancienne version (fichier local, jamais publié).
import fs from 'node:fs';
export const CHEMIN = new URL('../coach-muscu-base.html', import.meta.url);
export const basePresente = () => fs.existsSync(CHEMIN);
export function lireBase() {
  const txt = fs.readFileSync(CHEMIN, 'utf8');
  const code = txt.slice(txt.indexOf('const P={'), txt.indexOf('/* ---------- ÉTAT'));
  const ph = txt.match(/const PH=\[\[.*?\]\];/)[0];
  return new Function(`${code};${ph};return{P,T,F,M,ST,SL,BW,AS,HL,PH}`)();
}
