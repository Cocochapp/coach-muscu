// L'aperçu de la refonte : écrans sans défilement, saisie, chrono juste après une absence, et vraies données intactes.
import { serveur, telephone, verifier } from './outils.mjs';
const s = await serveur(), { nav, ctx, page, erreurs, photo } = await telephone({});
await page.goto(s.url); await page.fill('#depart', '80'); await page.click('.fort'); await page.waitForFunction(() => document.querySelector('.reseau.oui'), null, { timeout: 20000 });
const lire = () => page.evaluate(() => new Promise(ok => { const d = indexedDB.open('coach'); d.onsuccess = () => { const b = d.result, t = b.transaction('r').objectStore('r'), k = t.getAllKeys(), v = t.getAll(); v.onsuccess = () => { b.close(); ok(JSON.stringify([k.result, v.result])); }; }; }));
const avant = await lire();
await page.goto(s.url + 'apercu/index.html'); await page.waitForSelector('.jour');
verifier(await page.title() === 'Coach, aperçu', 'l’aperçu s’ouvre malgré l’app installée');
const large = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
verifier(await large() && await page.evaluate(() => { const r = document.querySelector('.jour h1').getBoundingClientRect(); return r.right <= innerWidth && r.width > innerWidth * .8; }), 'titre en grand, sans déborder');
verifier(await page.evaluate(() => document.querySelector('.liste').getBoundingClientRect().bottom <= document.querySelector('.lancer .fort').getBoundingClientRect().top), 'les 5 exercices et « Commencer » visibles sans défiler');
await page.click('[data-va=serie]'); await page.waitForSelector('.serie');
await page.waitForTimeout(400); for (const h of [844, 667, 568]) { await page.setViewportSize({ width: h === 844 ? 390 : h === 667 ? 375 : 320, height: h }); await page.waitForTimeout(150); verifier(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth && document.querySelector('[data-fait]').getBoundingClientRect().bottom <= innerHeight && [...document.querySelectorAll('.regle')].every(r => r.scrollWidth <= r.clientWidth)), `la série tient sur un écran de ${h} px`); }
await page.setViewportSize({ width: 390, height: 844 });
const val = c => page.evaluate(x => { const n = document.querySelector('.valeur .' + x); return n.dataset.t + '|' + [...n.children].map(z => z.lastElementChild.textContent).join(''); }, c);
await page.click('[data-pas="kg,1"]'); await page.click('[data-pas="reps,-1"]'); await page.waitForTimeout(300);
verifier(await val('kg') === '8,75|8,75' && await val('reps') === '14|14', 'charge et répétitions changées, chiffres affichés identiques');
await page.evaluate(() => { const b = document.querySelector('[data-pas="reps,1"]'); for (let i = 0; i < 9; i++) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); dispatchEvent(new PointerEvent('pointerup')); }); await page.waitForTimeout(400);
verifier(await val('reps') === '23|23' && await page.evaluate(() => [...document.querySelectorAll('.valeur .reps span')].every(x => x.children.length === 1)), 'neuf touchers rapides : rien ne reste coincé');
await page.click('[data-fait]'); await page.waitForTimeout(900);
const etat = () => page.evaluate(() => { const y = new DOMMatrix(getComputedStyle(document.querySelector('.eau')).transform).m42, f = document.querySelectorAll('.temps'), r = [...f].map(z => z.getBoundingClientRect()); return { y: y / innerHeight, ecart: Math.hypot(r[0].x - r[1].x, r[0].y - r[1].y), t: [...f].map(z => z.querySelector('.n').dataset.t) }; });
let c = await etat(); verifier(c.y < .02 && c.t[0] === c.t[1], `la couleur remplit l’écran au départ (${c.t[0]})`);
// 25 s d'absence simulées : l'heure de fin commande tout
const absence = ms => page.evaluate(x => { const vrai = Date.now; const d = (window.__d = (window.__d || 0) + x); window.__v ||= vrai; Date.now = () => window.__v.call(Date) + d; document.dispatchEvent(new Event('visibilitychange')); }, ms);
await absence(25000); await page.waitForTimeout(300); c = await etat();
verifier(Math.abs(c.y - 26 / 60) < .05 && +c.t[0] >= 32 && +c.t[0] <= 35 && c.t[0] === c.t[1], `juste après 25 s d’absence : ${c.t[0]} s, niveau à ${Math.round(c.y * 100)} %`);
verifier(c.ecart < 1.5, `les deux couches du chiffre restent superposées (${c.ecart.toFixed(2)} px)`); await photo('apercu-chrono');
await page.click('.dessous [data-plus]'); await page.waitForTimeout(600); c = await etat(); verifier(+c.t[0] >= 60 || c.t[0].startsWith('1:0'), `+30 s : ${c.t[0]}, niveau remonté à ${Math.round(c.y * 100)} %`);
await page.click('.dessous [data-reduire]'); await page.waitForSelector('.lire'); verifier(await page.isVisible('#barre') && !await page.isVisible('#chrono'), 'chrono réduit en barre sur la fiche');
await page.click('[data-agrandir]'); await page.waitForTimeout(300); verifier(await page.isVisible('#chrono') && !await page.isVisible('#barre'), 'chrono rouvert en grand');
await absence(120000); await page.waitForTimeout(700); verifier(!await page.isVisible('#chrono') && (await page.innerText('.info span')) === 'Série 3 sur 4', 'repos fini pendant l’absence : série 3 affichée');
await page.click('[data-fait]'); await page.waitForTimeout(700); await page.click('.dessous [data-passer]'); await page.waitForTimeout(600); verifier((await page.innerText('.info span')) === 'Série 4 sur 4', '« Passer » amène à la série 4');
await page.evaluate(() => { location.hash = 'repas'; }); await page.waitForSelector('.repas'); await page.click('[data-va=cuisine]'); await page.waitForSelector('.cuisine');
await page.click('[data-pas-recette="1"]'); await page.click('[data-min="6"]'); await page.waitForTimeout(1300); verifier(/^5:5\d$/.test(await page.getAttribute('[data-min="6"] .n', 'data-t')), 'minuteur de cuisine');
await page.click('[data-pas-recette="1"]'); await page.click('[data-mange]'); await page.waitForTimeout(2200);
verifier(await page.getAttribute('.jauge .n', 'data-t') === '2 220' && (await page.innerText('.mange')) === 'Annuler' && await page.locator('.vole').count() === 0, '« J’ai mangé » : la jauge passe à 2 220 kcal');
await page.goto(s.url); await page.waitForTimeout(500); verifier(await lire() === avant, 'vraies données identiques avant et après l’aperçu');
verifier(!erreurs.length, 'aucune erreur ' + erreurs.join(' '));
await nav.close(); s.fermer();
