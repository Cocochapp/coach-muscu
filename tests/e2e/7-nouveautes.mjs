// Bilan de la semaine, échauffement guidé, photos de progression. Aucune donnée réelle : la photo est une image dessinée.
import fs from 'node:fs'; import { serveur, telephone, faussesDonnees, verifier as v } from './outils.mjs'; import { SEANCES } from '../../docs/js/data/programme.js';
const s = await serveur(), PH = (process.env.BASE_TEST || 'coach') + '-photos-corps';
/** Une image de test, de la taille d'une photo de téléphone. */
const dessin = (t, teinte) => t.page.evaluate(async c => { const k = document.createElement('canvas'); k.width = 900; k.height = 1300; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 900, 1300); x.fillStyle = '#ccc'; x.beginPath(); x.arc(450, 260, 90, 0, 7); x.fill(); x.fillRect(330, 360, 240, 420); x.fillRect(340, 780, 90, 420); x.fillRect(470, 780, 90, 420); return k.toDataURL('image/jpeg', .9).split(',')[1]; }, teinte).then(b => ({ name: 'p.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b, 'base64') }));

/* ---------- échauffement ---------- */
async function echauffement() {
  const t = await telephone(); await t.page.clock.install(); await t.page.goto(s.url); await t.importer(faussesDonnees(SEANCES, 'l')); await t.vers('#jour'); await t.photo('70-jour');
  const avant = Object.keys(await t.base()).filter(k => k.startsWith('s-')).length;
  await t.page.click('[data-a=echauffer]'); await t.page.waitForSelector('.echauf'); await t.page.waitForTimeout(400); await t.photo('70-etape'); v((await t.texte('.dessous .apres')).includes('Étape 1 sur 7'), 'Legs : étape 1 sur 7'); v(!(await t.deborde()).length, 'rien ne déborde');
  await t.page.clock.runFor(46000); await t.page.waitForTimeout(300); v((await t.texte('.dessous .apres')).includes('Étape 2 sur 7'), 'étape suivante toute seule à la fin du temps');
  await t.page.click('.dessous [data-a=ech-suivant]'); await t.page.reload(); await t.page.waitForSelector('html[data-pret]'); await t.vers('#jour'); v((await t.texte('[data-a=echauffer]')).includes('Reprendre'), 'app fermée : l’échauffement se reprend');
  await t.page.click('[data-a=echauffer]'); v((await t.texte('.dessous .apres')).includes('Étape 3 sur 7'), 'reprise à la même étape');
  for (let i = 0; i < 5; i++) await t.page.click('.dessous [data-a=ech-suivant]');
  const m1 = await t.texte('.dessous'); v(m1.includes('Montée 1 sur 2') && m1.includes('× 8') && m1.includes('50 %'), 'montée 50 % × 8'); await t.photo('70-montee'); const k1 = +(await t.texte('.monte .n')).replace(',', '.');
  await t.page.click('.dessous [data-a=ech-suivant]'); const k2 = +(await t.texte('.monte .n')).replace(',', '.'); v((await t.texte('.dessous')).includes('× 4') && k2 > k1, `montée 75 % × 4 (${k1} puis ${k2} kg)`); await t.photo('70-montee2');
  v(Object.keys(await t.base()).filter(k => k.startsWith('s-')).length === avant, 'rien d’écrit dans les séances');
  await t.page.click('.dessous [data-a=ech-suivant]'); await t.page.waitForSelector('.serie'); const b = await t.base(), c = Object.entries(b).find(([, x]) => x.cours)[1]; v(c.ex.every(x => !x.s.some(y => y.ok)) && b.meta.echauf === null, 'séance commencée sans aucune série comptée');
  await t.vers('#jour'); v(!await t.page.isVisible('[data-a=echauffer]'), 'plus proposé pendant la séance'); v(!t.erreurs.length, 'aucune erreur ' + t.erreurs.join('|')); await t.nav.close();
}
async function echauffementVide() {
  const t = await telephone({ hauteur: 667 }); await t.page.goto(s.url); await t.importer({ cfg: { plan: Array(7).fill('u2'), t: 1 }, 'w-2026-01-01': { v: 80, t: 1 } }); await t.vers('#jour'); await t.page.click('[data-a=echauffer]'); await t.photo('71-etape-667'); v(!(await t.petits()).length, 'boutons assez grands');
  for (let i = 0; i < 6; i++) await t.page.click('.dessous [data-a=ech-suivant]'); v((await t.texte('.dessous')).includes('Très léger'), 'sans historique : très léger'); await t.photo('71-leger-667');
  await t.page.click('.dessous [data-a=ech-passer]'); await t.page.waitForSelector('.serie'); v(true, '« Passer l’échauffement » ouvre la séance'); v(!t.erreurs.length, 'aucune erreur ' + t.erreurs.join('|')); await t.nav.close();
}
/* ---------- bilan ---------- */
async function bilan() {
  const t = await telephone(); await t.ctx.grantPermissions(['clipboard-read', 'clipboard-write']); await t.page.goto(s.url); const D = faussesDonnees(SEANCES), [lundi, dimanche] = await t.page.evaluate(async () => { const m = await import('./js/logique/dates.js'), l = m.decaler(m.lundi(m.iso()), -7); return [l, m.decaler(l, 6)]; }), hier = Object.keys(D).filter(k => k.startsWith('s-') && k.slice(2, 12) <= dimanche).at(-1);
  D['f-' + hier.slice(2, 12)] = { e: { 0: 1, 1: 1, 2: 1, 3: 1 }, p: {}, t: 1 }; D['p-' + lundi] = { plan: ['p1', 'u1', 'l', '', 'p2', 'u2', ''], ping: [0, 0, 1, 0, 0, 3, 0], t: 1 }; await t.importer(D);
  await t.vers('#progres'); await t.page.click('.rangs a[href="#dimanche"]'); if (!(await t.texte('.tete p')).includes(+lundi.slice(8))) await t.page.click('[data-a=bilan-semaine]');
  for (const g of ['exos', 'reste']) if (await t.page.isVisible(`details[data-range=${g}]`)) await t.page.click(`details[data-range=${g}] summary`);
  const x = await t.texte('.semaine-bilan'); v(['kcal', 'de protéines par jour', 'Tendance', 'Ton énergie', 'match', 'Prochaine'].every(m => x.includes(m)), 'séances, repas, poids, ping, questions'); await t.photo('72-bilan', true); v(!(await t.deborde()).length && !(await t.petits()).length, 'rien ne déborde, boutons assez grands');
  await t.page.click('[data-c=e][data-v="4"]'); await t.page.click('[data-c=z][data-v=genou]'); await t.page.click('[data-c=n][data-v="2"]'); const b = (await t.base())['b-' + lundi]; v(b.e === 4 && b.z === 'genou' && b.n === 2, 'réponses gardées');
  const dehors = []; t.page.on('request', q => dehors.push(q.url())); await t.page.click('[data-a=copier-bilan]'); const c = await t.page.evaluate(() => navigator.clipboard.readText()); v(!dehors.length, 'aucune requête en copiant'); fs.writeFileSync('captures/bilan.txt', c);
  const n = Object.values(D).filter(y => y.ex && y.d >= lundi && y.d <= dimanche).flatMap(y => y.ex.flatMap(z => z.s)).length, lignes = c.split('\n').filter(l => l.includes(', prévu ') && !l.includes(' : pas fait')).reduce((a, l) => a + l.split(' : ')[1].split(' ; ').length, 0); v(n === lignes && c.includes('Énergie : 4 sur 5') && c.includes('genou, 2 sur 10'), `texte complet : ${lignes} séries sur ${n}`);
  v(!t.erreurs.length, 'aucune erreur ' + t.erreurs.join('|')); await t.nav.close();
}
/* ---------- photos ---------- */
async function photos() {
  const t = await telephone(); await t.page.goto(s.url); const D = faussesDonnees(SEANCES); await t.importer(D); await t.vers('#progres'); await t.page.click('.rangs a[href="#photos"]'); await t.photo('73-vide', true); const demandes = []; t.page.on('request', q => { if (!q.url().startsWith('blob:') && !q.url().startsWith('data:')) demandes.push(q.method() + ' ' + q.url()); });
  await t.page.click('.photos .fort'); await t.page.waitForSelector('.pose-ecran'); await t.page.waitForTimeout(500); await t.photo('73-pose'); const vieille = Object.keys(D).filter(k => k.startsWith('w-'))[1].slice(2);
  await t.page.setInputFiles('#fichier-photo', await dessin(t, '#345')); await t.page.waitForSelector('.cadre'); await t.page.waitForTimeout(150); v(await t.page.evaluate(() => { const a = document.querySelector('.scene').getBoundingClientRect(), b = document.querySelector('.scene img').getBoundingClientRect(); return b.left <= a.left + 1 && b.right >= a.right - 1 && b.top <= a.top + 1 && b.bottom >= a.bottom - 1; }), 'la photo remplit le cadre'); await t.photo('73-cadre'); v(!(await t.deborde()).length && !(await t.petits()).length, 'cadrage : rien ne déborde, boutons assez grands');
  await t.page.click('[data-a=photo-zoom][data-s="1"]'); await t.page.fill('#datephoto', vieille); await t.page.click('[data-a=photo-garder]'); await t.page.waitForSelector('.photos'); v((await t.base(PH))[`${vieille}-face`]?.type === 'image/jpeg', 'première photo gardée');
  await t.vers('#jour'); v((await t.texte('.jour')).includes('Ta dernière photo a un mois') === (await t.page.evaluate(async d => { const m = await import('./js/logique/dates.js'); return m.ecart(d, m.iso()) >= 30; }, vieille)), 'rappel du mois');
  await t.vers('#pose/face'); await t.page.setInputFiles('#fichier-photo', await dessin(t, '#543')); await t.page.waitForSelector('.cadre'); await t.page.click('[data-a=photo-garder]'); await t.page.click('dialog .simple'); await t.page.waitForSelector('.compare[role]'); await t.page.waitForFunction(() => [...document.querySelectorAll('.compare img')].every(i => i.naturalWidth === 1080)); const q = await t.texte('#avant'); v(/kg/.test(q), 'date et poids affichés');
  const r = await t.page.locator('.compare').boundingBox(); await t.page.mouse.move(r.x + 195, r.y + 200); await t.page.mouse.down(); await t.page.mouse.move(r.x + 98, r.y + 200, { steps: 4 }); await t.page.mouse.up(); v(await t.page.getAttribute('.compare', 'aria-valuenow') === '25', 'le trait suit le doigt'); await t.photo('73-compare', true); v(!(await t.deborde()).length && !(await t.petits()).length, 'comparaison : rien ne déborde, boutons assez grands');
  v(!demandes.some(x => !x.startsWith('GET') || !x.includes('/coach-muscu/')), 'aucune photo envoyée'); v(!JSON.stringify(await t.base()).includes('jpeg'), 'aucune photo dans la base des séances');
  await t.vers('#reglages'); await t.page.evaluate(() => { navigator.canShare = undefined; }); const sauver = async b => { await t.page.click('[data-a=exporter]'); const [d] = await Promise.all([t.page.waitForEvent('download'), t.page.click(b)]); return JSON.parse(fs.readFileSync(await d.path(), 'utf8')); };
  await t.page.click('[data-a=exporter]'); await t.photo('73-sauvegarde'); await t.page.keyboard.press('Escape'); const sans = await sauver('dialog [value=non]'), avec = await sauver('dialog [value=oui]'); v(!sans.photos && avec.photos.length === 2, 'photos dans la sauvegarde seulement si demandé');
  await t.vers('#photos'); await t.page.click('[data-a=photo-supprimer]'); await t.page.click('dialog .fort'); await t.page.waitForTimeout(150); v(Object.keys(await t.base(PH)).length === 1, 'une photo supprimée');
  await t.vers('#reglages'); await t.page.setInputFiles('#fichier', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(avec)) }); await t.page.waitForTimeout(500); v(Object.keys(await t.base(PH)).length === 2, 'photos récupérées depuis la sauvegarde');
  await t.vers('#photos'); await t.page.click('[data-a=photos-tout-supprimer]'); await t.page.click('dialog .fort'); await t.page.waitForTimeout(200); v(!Object.keys(await t.base(PH)).length && Object.keys(await t.base()).length > 20, 'tout supprimer n’efface que les photos');
  const e = t.erreurs.filter(x => !/getUserMedia|NotFound/.test(x)); v(!e.length, 'aucune erreur ' + e.join('|')); await t.nav.close();
}
const r = await Promise.allSettled([echauffement(), echauffementVide(), bilan(), photos()]); s.fermer(); for (const x of r) if (x.status === 'rejected') console.error(x.reason.message.slice(0, 600)); if (r.some(x => x.status === 'rejected')) process.exit(1);
