// installation, premier lancement, séance complète, corrections, reprise.
import { serveur, telephone, verifier as v } from './outils.mjs';
const s = await serveur();
{ const { nav, page, photo } = await telephone({ installe: false }); await page.goto(s.url); await page.waitForSelector('.etapes'); await photo('01-installer'); v(await page.locator('.etapes li').count() === 3, 'aide d’installation dans Safari'); await nav.close(); }
const { nav, page, erreurs, photo, deborde } = await telephone(); await page.goto(s.url);
await page.waitForSelector('#depart'); await photo('02-poids'); await page.fill('#depart', '80,5'); await page.click('.fort');
await page.waitForSelector('.valider');
v(await page.locator('.tete h1').innerText() !== '', 'séance du jour ouverte');
await page.click('.titre'); await photo('03-choix'); await page.click('[data-id=p1]'); await photo('04-premiere');
await page.click('.valider'); v(await page.evaluate(() => document.activeElement.id) === 'kg', 'charge vide : le champ est ouvert');
await page.fill('#kg', '20'); await page.click('.regle:last-child [data-s="1"]'); v(await page.inputValue('#rp') === '9', '+1 rep');
await page.click('[data-c=w][data-s="1"]'); v(await page.inputValue('#kg') === '22,5', '+1 palier');
await page.click('.valider'); await page.waitForSelector('#minuteur:not([hidden])'); v(/2:(30|29)/.test(await page.innerText('#temps')), 'repos de 2 min 30 lancé');
v(await page.inputValue('#kg') === '22,5', 'charge gardée pour la série suivante'); await photo('05-repos');
await page.click('[data-a=plus30]'); v(/^(3:00|2:5\d)/.test(await page.innerText('#temps')), '+30 s');
await page.reload(); await page.waitForSelector('#minuteur:not([hidden])'); v(/3:00|2:5\d/.test(await page.innerText('#temps')), 'minuteur juste après fermeture de l’app'); v(await page.locator('.series .ok').count() === 1, 'série gardée après fermeture');
await page.click('[data-a=passer]'); v(await page.isHidden('#minuteur'), 'passer');
await page.click('.series li:first-child button'); await page.fill('#rp', '10'); await page.click('.valider'); v((await page.innerText('.series .ok')).includes('10'), 'série corrigée'); v(await page.isHidden('#minuteur'), 'corriger ne relance pas le repos');
await page.dblclick('.valider'); await page.waitForTimeout(150);
const nom = await page.innerText('.exo h2'); v(nom === 'Développé couché haltères' || await page.locator('.series .ok').count() >= 2, 'suite de la séance'); await page.evaluate(() => { const r = document.documentElement.style; r.setProperty('--haut', '59px'); r.setProperty('--bas', '34px'); }); await page.evaluate(() => dispatchEvent(new Event('hashchange'))); await page.waitForTimeout(600); await page.click('[data-a=exo][data-i="3"]'); await photo('06-suite'); { const [a, b] = await page.evaluate(() => [document.querySelector('.regles').getBoundingClientRect().bottom, document.querySelector('#dock').getBoundingClientRect().top]); v(a <= b + 1, `réglages entièrement visibles pendant le repos, avec l’encoche (${Math.round(b - a)} px de marge)`); }
await page.click('[data-a=exo][data-i="2"]'); await page.click('[data-a=alternative]'); v(await page.innerText('.exo h2') === 'Élévation latérale haltères', 'machine prise : alternative'); await page.click('[data-a=palier]'); await page.fill('#pal', '5'); await page.click('[data-a=palier-ok]'); await page.fill('#kg', '20'); await page.click('[data-c=w][data-s="1"]'); v(await page.inputValue('#kg') === '25', 'palier modifié à 5 kg');
await page.click('.exo-t .bouton'); await page.waitForSelector('.muscles'); v(await page.innerText('h1') === 'Élévation latérale haltères', 'fiche en un geste'); await page.click('[data-a=retour]'); await page.waitForSelector('.valider');
for (let k = 0; k < 30 && !(await page.innerText('.valider')).includes('Terminer'); k++) { if (await page.locator('#kg').count() && !await page.inputValue('#kg')) await page.fill('#kg', '10'); await page.click('.valider'); }
v((await page.innerText('.tete p')).includes('5/5'), 'les 5 exercices terminés'); await page.click('.valider'); await page.waitForSelector('.bilan'); await page.waitForTimeout(500); await photo('07-bilan'); v((await page.innerText('.chiffres')).includes('Volume'), 'bilan'); v(await page.isHidden('#minuteur'), 'minuteur arrêté');
await page.click('[data-a=revoir]'); v(await page.isVisible('.valider'), 'séance corrigeable');
v((await deborde()).length === 0, 'rien ne dépasse à 390 px'); v(!erreurs.length, 'aucune erreur ' + erreurs.join('|')); await nav.close(); s.fermer();
