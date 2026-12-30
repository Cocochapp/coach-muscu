// Edge : mise à jour depuis la version publiée sans perte, puis animations en ligne, hors connexion et après une autre mise à jour.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { serveur, telephone, verifier as v } from './outils.mjs'; import { VIDEOS } from '../../docs/js/data/videos.js';
const racine = new URL('../../', import.meta.url), docs = f => fs.promises.readFile(path.join(new URL('docs/', racine).pathname.replace(/^\/(\w:)/, '$1'), f));
const ancienne = async f => execFileSync('git', ['show', '1343e82:docs/' + f], { cwd: racine, maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }); // première version publiée
const s = await serveur(ancienne), { nav, ctx, page, erreurs, photo, deborde } = await telephone({ moteur: 'edge' });
const texte = q => page.innerText(q), sw = () => page.evaluate(async () => { const c = new MessageChannel(); navigator.serviceWorker.controller.postMessage('etat', [c.port2]); return new Promise(ok => { c.port1.onmessage = e => ok(e.data.version); }); });
const donnees = () => page.evaluate(() => new Promise(ok => { const q = indexedDB.open('coach'); q.onsuccess = () => { const o = q.result.transaction('r').objectStore('r'), k = o.getAllKeys(), w = o.getAll(); w.onsuccess = () => ok(JSON.stringify(k.result.map((c, i) => [c, w.result[i]]).filter(x => x[0] !== 'meta'))); }; }));
const installer = async () => { await page.reload(); await page.waitForSelector('[data-a=maj]'); await Promise.all([page.waitForEvent('load'), page.click('[data-a=maj]')]); await page.waitForSelector('.valider, .fiche'); await page.waitForTimeout(400); };
await page.goto(s.url); await page.fill('#depart', '80'); await page.click('.fort'); await page.waitForFunction(() => document.querySelector('.reseau.oui'));
await page.click('.titre'); await page.click('[data-id=p1]'); await page.fill('#kg', '22,5'); await page.click('.valider'); await page.waitForSelector('.series .ok');
const avant = await donnees(), v1 = await sw(); v(avant.includes('22.5'), 'séance notée dans la version déjà publiée (' + v1 + ')');
s.servir(docs); await installer(); const v2 = await sw();
v(v1 !== v2, 'mise à jour installée (' + v2 + ')'); v(await donnees() === avant, 'séance, réglages et poids identiques après la mise à jour'); v((await texte('.series .ok')).includes('22,5'), 'la série s’affiche toujours');
v(!s.demandes.some(f => f.startsWith('videos/')), 'aucune vidéo téléchargée sans demande');

const film = () => page.waitForFunction(() => { const x = document.querySelector('.film video'); return x && x.readyState >= 3 && !x.paused && x.currentTime > .15; });
const ouvrir = n => page.evaluate(x => { location.hash = '#fiche/' + encodeURIComponent(x); }, n);
await page.evaluate(() => { location.hash = '#fiches'; }); await page.waitForSelector('#recherche');
await ctx.setOffline(true); await ouvrir('Hack squat'); await page.waitForSelector('.film.absente .absence', { state: 'visible' }); v((await texte('.consignes')).length > 50, 'sans réseau et sans vidéos : message clair, fiche utilisable'); await photo('10-absente'); await ctx.setOffline(false); erreurs.length = 0;
await page.evaluate(() => { location.hash = '#fiches'; }); await page.waitForSelector('#recherche');
for (const [n, vues] of [['Hack squat', 2], ['Tirage vertical prise neutre', 2], ['Élévation latérale poulie', 2]]) {
  await ouvrir(n); await page.waitForFunction(x => document.querySelector('.film video')?.getAttribute('aria-label')?.includes(x), n); await film();
  v(await page.locator('.film [data-v]').count() === vues && !(await texte('main')).includes('pas encore disponible'), n + ' : lecture automatique'); v(!(await deborde()).length, 'rien ne déborde');
  await page.click('.film [data-v]:nth-of-type(2)'); await page.waitForFunction(() => document.querySelector('.film video').currentSrc.includes('trois-quarts')); await film(); await photo('10-' + n.split(' ')[0]);
}
const att = await page.evaluate(() => { const x = document.querySelector('.film video'); return [x.muted, x.loop, x.playsInline, x.autoplay, x.hasAttribute('webkit-playsinline')]; }); v(att.every(Boolean), 'muette, en boucle, dans la page');
await page.click('[data-a=pause]'); v(await page.evaluate(() => document.querySelector('.film video').paused) && await texte('[data-a=pause]') === 'Lecture', 'pause'); await page.click('[data-a=pause]'); await film(); v(await texte('[data-a=pause]') === 'Pause', 'reprise');
await page.click('[data-a=ralenti]'); v(await page.evaluate(() => document.querySelector('.film video').playbackRate) === .4, 'ralenti'); await page.click('[data-a=ralenti]');
const poids = Object.values(VIDEOS).reduce((a, x) => a + x.o, 0), bouton = await texte('.film [data-a=videos]'); v(bouton.includes((poids / 1e6).toFixed(1).replace('.', ',') + ' Mo'), bouton);
await page.click('.film [data-a=videos]'); await page.waitForFunction(() => document.querySelector('.film .bloc-videos').textContent.includes('lisibles sans réseau')); v(true, 'téléchargement fini : ' + await texte('.film .bloc-videos'));

s.fermer(); await ctx.setOffline(true); await page.evaluate(() => { location.hash = '#fiches'; }); await page.reload(); await page.waitForSelector('#recherche');
for (const n of ['Hack squat', 'Tirage vertical prise neutre', 'Élévation latérale poulie']) { await ouvrir(n); await page.waitForFunction(x => document.querySelector('.film video')?.getAttribute('aria-label')?.includes(x), n); await film(); await page.click('.film [data-v]:nth-of-type(2)'); await film(); }
v(true, 'sans réseau : les 6 vidéos se lisent');
const fin = await page.evaluate(() => new Promise(ok => { const x = document.querySelector('.film video'); x.currentTime = 3.2; let vu = 0; const t = setInterval(() => { if (x.currentTime > 3.2) vu = 1; if (vu && x.currentTime < 1) { clearInterval(t); ok([x.duration, x.seekable.end(0)]); } }, 20); })); v(Math.abs(fin[0] - 3.5) < .05 && fin[1] > 3.4, `sans réseau : avance rapide et boucle, durée ${fin[0].toFixed(2)} s`);
const nom = Object.keys(VIDEOS).find(f => f.endsWith('.mp4')), n = VIDEOS[nom].o, url = `videos/${nom}?v=${VIDEOS[nom].v}`;
const demander = r => page.evaluate(async ([u, h]) => { const x = await fetch(u, h ? { headers: { Range: h } } : {}); return [x.status, x.headers.get('content-range'), x.headers.get('content-type'), x.headers.get('content-length'), [...new Uint8Array(await x.arrayBuffer())]]; }, [url, r]);
const octets = [...await docs('videos/' + nom)];
for (const [r, de, a] of [['bytes=0-1', 0, 1], ['bytes=0-', 0, n - 1], [`bytes=1000-${n + 99}`, 1000, n - 1], ['bytes=-500', n - 500, n - 1], ['bytes=5000-9999', 5000, 9999]]) { const x = await demander(r); v(x[0] === 206 && x[1] === `bytes ${de}-${a}/${n}` && x[2] === 'video/mp4' && +x[3] === a - de + 1 && x[4].length === a - de + 1 && x[4].every((o, i) => o === octets[de + i]), `sans réseau, ${r} : 206, ${x[1]}, octets exacts`); }
v((await demander(`bytes=${n}-`))[0] === 416, 'morceau hors du fichier : 416'); v((await demander(''))[0] === 200, 'fichier entier : 200'); v(await donnees() === avant, 'données intactes');
v(!erreurs.length || erreurs.every(e => /416/.test(e)), 'aucune erreur ' + erreurs.join('|')); await nav.close();

// Autre mise à jour alors que les vidéos sont déjà là : elles restent, sans nouveau téléchargement.
const s2 = await serveur(docs), b = await telephone({ moteur: 'edge' }), P = b.page; await P.goto(s2.url); await P.fill('#depart', '80'); await P.click('.fort'); await P.waitForFunction(() => document.querySelector('.reseau.oui'));
await P.fill('#kg', '30'); await P.click('.valider'); await P.waitForSelector('.series .ok'); await P.evaluate(() => { location.hash = '#suivi/donnees'; }); await P.click('[data-a=videos]'); await P.waitForFunction(() => document.querySelector('.bloc-videos').textContent.includes('lisibles sans réseau')); await b.photo('10-donnees', true);
s2.demandes.length = 0; s2.servir(async f => { const x = await docs(f); return f === 'sw.js' ? Buffer.from(x.toString().replace(/VERSION = '\w+'/, "VERSION = 'suivante'")) : x; });
await P.reload(); await P.waitForSelector('[data-a=maj]'); await Promise.all([P.waitForEvent('load'), P.click('[data-a=maj]')]); await P.waitForFunction(() => document.querySelector('.bloc-videos')?.textContent.includes('lisibles sans réseau'));
const c = await P.evaluate(async () => [await caches.keys(), (await (await caches.open('coach-videos')).keys()).length]); v(c[0].includes('coach-app-suivante') && c[0].length === 2 && c[1] === Object.keys(VIDEOS).length && !s2.demandes.some(f => f.startsWith('videos/')), 'mise à jour suivante : vidéos gardées, rien à retélécharger'); 
await P.evaluate(() => { location.hash = '#seance'; }); await P.waitForSelector('.series .ok'); v((await P.innerText('.series .ok')).includes('30'), 'séance gardée'); v(!b.erreurs.length, 'aucune erreur ' + b.erreurs.join('|')); await b.nav.close(); s2.fermer();
