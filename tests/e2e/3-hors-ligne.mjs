// Edge : coupure du réseau, sauvegarde relue, écran non maintenu, minuteur qui sonne.
import fs from 'node:fs'; import { serveur, telephone, verifier as v } from './outils.mjs';
const s = await serveur();
const { nav, ctx, page, erreurs, photo } = await telephone({ moteur: 'edge' }); await page.goto(s.url);
await page.fill('#depart', '80'); await page.click('.fort'); await page.waitForFunction(() => document.querySelector('.reseau.oui')); v(true, '« Tout est téléchargé » affiché');
s.fermer(); await ctx.setOffline(true); await page.reload(); await page.waitForSelector('.valider'); v(true, 'l’app se rouvre sans réseau');
v(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px Archivo'))), 'police disponible sans réseau');
for (const h of ['#fiches', '#repas', '#suivi', '#semaine', '#seance']) { await page.evaluate(x => { location.hash = x; }, h); await page.waitForSelector('main'); }
await page.click('.titre'); await page.click('[data-id=p1]'); await page.fill('#kg', '20'); await page.click('.valider'); await page.reload(); await page.waitForSelector('.series .ok'); v(true, 'série notée sans réseau et gardée');
v(await page.evaluate(() => navigator.wakeLock.request('screen').then(w => w.type)) === 'screen', 'maintien de l’écran accepté par Edge');
await page.evaluate(() => new Promise(ok => { const q = indexedDB.open('coach'); q.onsuccess = () => { const t = q.result.transaction('r', 'readwrite'), o = t.objectStore('r'), g = o.get('meta'); g.onsuccess = () => o.put({ ...g.result, minuteur: { debut: Date.now() - 6e4, fin: Date.now() + 3500, signale: false } }, 'meta'); t.oncomplete = ok; }; }));
await page.reload(); await page.waitForSelector('#minuteur.fini', { timeout: 9000 }); v((await page.innerText('#temps')).includes('reparti'), 'fin du repos signalée'); await photo('08-fini');
await page.evaluate(() => { location.hash = '#suivi/donnees'; }); await page.evaluate(() => { navigator.canShare = undefined; });
const [d] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=exporter]')]), txt = fs.readFileSync(await d.path(), 'utf8'); v(JSON.parse(txt).format === 'coach-2' && !txt.includes('"meta"'), 'sauvegarde créée : ' + d.suggestedFilename());
v(!erreurs.length, 'aucune erreur ' + erreurs.join('|')); await nav.close();
const s2 = await serveur(), b = await telephone({ moteur: 'edge', ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148' }); await b.page.goto(s2.url);
await b.page.click('[data-a=recuperer]'); await b.page.setInputFiles('#fichier', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(txt) }); await b.page.waitForFunction(() => document.querySelector('#annonce').textContent.includes('récupérés')); await b.page.evaluate(() => { location.hash = '#seance'; }); await b.page.click('.titre'); await b.page.click('[data-id=p1]'); v((await b.page.innerText('.series .ok')).includes('20'), 'sauvegarde relue sur un autre appareil');
await b.page.click('.valider'); await b.page.waitForSelector('[data-a=veille-vue]'); v(true, 'iOS 17 installé : aide au verrouillage automatique affichée'); await b.photo('09-veille'); await b.nav.close(); s2.fermer();
