import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { webkit, chromium } from 'playwright-core';
const docs = fileURLToPath(new URL('../../docs/', import.meta.url)); export const captures = fileURLToPath(new URL('../../captures/', import.meta.url));
fs.mkdirSync(captures, { recursive: true });
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json', mp4: 'video/mp4', jpg: 'image/jpeg' };
/** Sert docs/ sous /coach-muscu/, comme GitHub Pages, requêtes par morceaux comprises. `lire` permet de servir une autre version. */
export async function serveur(lire = f => fs.promises.readFile(path.join(docs, f))) {
  const demandes = [];
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!u.startsWith('/coach-muscu/')) { r.writeHead(404); return r.end(); }
    const f = u.slice(13).replace(/(^|\/)$/, '$1index.html'), type = { 'content-type': TYPES[f.split('.').pop()] || 'text/plain' }; demandes.push(f);
    s.lire(f).then(b => {
      const m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''); if (!m) { r.writeHead(200, { ...type, 'accept-ranges': 'bytes' }); return r.end(b); }
      const de = +m[1], a = m[2] ? Math.min(+m[2], b.length - 1) : b.length - 1; r.writeHead(206, { ...type, 'content-range': `bytes ${de}-${a}/${b.length}`, 'content-length': a - de + 1 }); r.end(b.subarray(de, a + 1));
    }).catch(() => { r.writeHead(404); r.end(); });
  });
  s.lire = lire;
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  return { url: process.env.URL_TEST || `http://127.0.0.1:${s.address().port}/coach-muscu/${process.env.SOUS_DOSSIER || ""}`, demandes, servir: l => { s.lire = l; }, fermer: () => { s.closeAllConnections(); s.close(); } };
}
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1';
export async function telephone({ moteur = process.env.MOTEUR || 'edge', installe = true, theme = 'light', hauteur = 844, ua = UA } = {}) {
  const nav = moteur === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' });
  const ctx = await nav.newContext({ viewport: { width: 390, height: hauteur }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: theme, locale: 'fr-FR', timezoneId: 'Europe/Paris', userAgent: ua });
  if (installe) await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  const page = await ctx.newPage(), erreurs = [];
  page.setDefaultTimeout(25000);
  const clic = page.click.bind(page); page.click = async (...a) => { await clic(...a).catch(async e => { e.message += '\nÉcran : ' + await page.evaluate(() => location.hash + ' ' + document.body.innerText.slice(0, 300)).catch(x => x.message) + '\nErreurs : ' + erreurs.join(' | '); throw e; }); await page.waitForTimeout(120); }; // laisse l'écriture se finir
  page.on('pageerror', e => erreurs.push(e.message)); page.on('console', m => m.type() === 'error' && erreurs.push(m.text()));
  const photo = (n, tout) => page.screenshot({ path: path.join(captures, n + '.png'), fullPage: !!tout, animations: 'disabled' });
  /** Ce qui sort de l'écran, hors bandes qui défilent. */
  const deborde = () => page.evaluate(() => { const l = document.documentElement.clientWidth; return [...document.querySelectorAll('#page *, #pied *, #chrono .dessous *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > l + 1 || r.left < -1) && !e.closest('.puces,.series,.plats,.jours,svg,.commandes,.trace,.corps,.barre.cuit,.photo,.cache,.eau,.compare,.scene'); }).map(e => e.className || e.tagName); });
  /** Boutons et liens visibles de moins de 44 px. */
  const petits = () => page.evaluate(() => [...document.querySelectorAll('button, a[href], select, summary, label.coche')].filter(e => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.eau,.avis') && (r.height < 43.5 || r.width < 30); }).map(e => `${e.innerText.slice(0, 20)} ${Math.round(e.getBoundingClientRect().height)}`));
  const vers = async h => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForFunction(x => { const v = decodeURIComponent(location.hash); return v === x || v === decodeURIComponent(x); }, h); await page.waitForTimeout(150); };
  const importer = async R => { await vers('#reglages'); await page.click('[data-a=coller]'); await page.fill('#texte', JSON.stringify(R)); await page.click('[data-a=importer]'); const k = Object.keys(R).at(-1); for (let i = 0; !(await base())[k]; i++) { if (i > 700) throw new Error('import raté'); await page.waitForTimeout(50); } await page.waitForTimeout(150); };
  const texte = async q => (await page.locator(q).first().evaluate(e => e.classList.contains('n') ? e.dataset.t : e.innerText)).replace(/\u00a0|\u202f/g, ' ');
  const base = (nom = process.env.BASE_TEST || 'coach') => page.evaluate(n => new Promise(ok => { const q = indexedDB.open(n); q.onsuccess = () => { const o = q.result.transaction('r').objectStore('r'), k = o.getAllKeys(), w = o.getAll(); w.onsuccess = () => { q.result.close(); ok(Object.fromEntries(k.result.map((c, i) => [c, w.result[i]]))); }; }; }), nom);
  return { nav, ctx, page, erreurs, photo, deborde, petits, vers, importer, texte, base };
}
/** Ancienne sauvegarde fictive : 5 semaines de séances et de pesées. Aucune donnée réelle. */
export function faussesDonnees(P, plan) {
  const R = {}, iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), t0 = new Date(); t0.setHours(12);
  const jour = n => { const d = new Date(t0); d.setDate(d.getDate() - n); return iso(d); };
  for (let n = 33; n > 0; n--) {
    const s = Math.floor((33 - n) / 7), id = ['p1', 'u1', 'l', '', 'p2', 'u2', ''][(33 - n) % 7];
    if (n % 3 === 0) R['w-' + jour(n)] = { v: Math.round((80 + (33 - n) * .035 + (n % 2 ? .2 : -.1)) * 10) / 10, t: 1 };
    if (id) R[`s-${jour(n)}-${id}`] = { d: jour(n), id, wk: s + 1, done: 1, min: 58, t: 1, ex: P[id].exercices.map((e, i) => ({ n: e.nom, s: Array.from({ length: e.series }, (_, j) => ({ w: 10 + i * 5 + s * e.palier, r: e.min + (s + j) % 3, ok: 1 })) })) };
  }
  R.cfg = { start: jour(33), t: 1, ...(plan ? { plan: Array(7).fill(plan) } : {}) }; return R;
}
export const verifier = (c, m) => { if (!c) throw new Error('ÉCHEC : ' + m); console.log('  ok', m); };
