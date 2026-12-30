// import de l'ancienne version, tous les écrans en clair et en sombre.
import { serveur, telephone, faussesDonnees, verifier as v } from './outils.mjs';
import { SEANCES_V1 } from '../../docs/js/data/ancien.js';
const s = await serveur();
await Promise.all(['light', 'dark'].map(async theme => {
  const { nav, page, erreurs, photo, deborde } = await telephone({ theme }), T = theme[0]; await page.goto(s.url);
  await page.click('[data-a=recuperer]'); await page.click('[data-a=coller]'); await page.fill('#texte', JSON.stringify(faussesDonnees(SEANCES_V1))); await page.click('[data-a=importer]');
  await page.waitForFunction(() => document.querySelector('#annonce').textContent.includes('récupérés')); await page.waitForTimeout(3800);
  const voir = async (h, n, tout = true) => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(250); await photo(`${T}-${n}`, tout); const d = await deborde(); v(!d.length, `${T} ${n} tient dans 390 px ${d}`); };
  await voir('#seance', 'seance', false); await page.click('.titre'); await page.click('[data-id=l]'); await page.click('.valider'); await page.waitForTimeout(500); await photo(`${T}-legs`); await photo(`${T}-legs-tout`, true);
  await voir('#fiches', 'fiches', false); await voir('#fiche/' + encodeURIComponent('Hack squat'), 'fiche'); await voir('#fiche/' + encodeURIComponent('Rowing appui poitrine'), 'fiche2');
  await voir('#repas', 'repas'); await voir('#repas/plats', 'plats', false); await voir('#repas/courses', 'courses'); await voir('#plat/porridge', 'plat');
  await voir('#suivi', 'poids'); await voir('#suivi/charges', 'charges'); await voir('#suivi/seances', 'seances'); await voir('#suivi/donnees', 'donnees'); await voir('#semaine', 'semaine');
  if (T === 'l') {
    v(await page.locator('.planning select').count() === 14, '7 jours modifiables');
    await page.selectOption('[data-plan="4"]', 'l'); await page.selectOption('[data-ping="5"]', '3'); v((await page.innerText('.alerte')).includes('match'), 'alerte jambes avant match'); await photo('l-alerte');
    await page.evaluate(() => { location.hash = '#repas'; }); await page.waitForSelector('.repas'); await page.click('[data-a=mange][data-m="0"]'); v((await page.locator('.repas.ok').count()) === 1, 'plat coché'); { const m = await page.locator('.energie dd').allInnerTexts(); v(m.length === 3 && m.every(x => /^[1-9]\d* \/ \d+ g$/.test(x)), 'macros mangé / prévu : ' + m.join(', ')); await photo('l-mange'); }
    const avant = await page.innerText('.repas:nth-of-type(3) h3'); await page.click('.repas:nth-of-type(3) [href^="#remplacer"]'); await page.waitForSelector('[data-a=prendre]'); await page.locator('[data-a=prendre]').last().click(); await page.waitForSelector('.repas'); v(avant !== await page.innerText('.repas:nth-of-type(3) h3'), 'plat remplacé');
    await page.click('.repas .etoile'); await page.evaluate(() => { location.hash = '#repas/plats'; }); await page.click('[data-m=fav]'); v(await page.locator('.liens li').count() === 1, 'favori');
    await page.evaluate(() => { location.hash = '#repas/courses'; }); await page.locator('.courses input').first().check(); await page.waitForTimeout(200); await page.reload(); await page.waitForSelector('.courses'); v(await page.locator('.courses input').first().isChecked(), 'course cochée et gardée');
    await page.evaluate(() => { location.hash = '#suivi/seances'; }); await page.waitForSelector('.hist a'); await page.locator('.hist a').nth(1).click(); await page.waitForSelector('.valider'); await page.click('.series li:first-child button'); await page.fill('#rp', '3'); await page.click('.valider'); v((await page.innerText('.series .ok >> nth=0')).includes('3'), 'historique modifié'); v(await page.isHidden('#minuteur') , 'pas de minuteur dans l’historique');
    await page.evaluate(() => { location.hash = '#fiches'; }); await page.fill('#recherche', 'epaule laterale'); v((await page.innerText('#resultats')).includes('Élévation latérale'), 'recherche sans accents'); 
  }
  v(!erreurs.length, 'aucune erreur ' + erreurs.join('|')); await nav.close();
}));
s.fermer();
