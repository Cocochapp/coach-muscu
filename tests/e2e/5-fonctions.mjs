// Inventaire : chaque fonction de l'ancienne version, où elle est, en combien de gestes, et son test. Écrit FONCTIONS.md.
import fs from 'node:fs'; import { serveur, telephone, faussesDonnees, verifier as v } from './outils.mjs'; import { SEANCES } from '../../docs/js/data/programme.js';
const J = 'nav a:nth-child(1)', R = 'nav a:nth-child(2)', P = 'nav a:nth-child(3)', H = x => `.rangs a[href="#${x}"]`, S = '.lancer .fort';
const vu = q => async t => t.page.isVisible(q), dit = (q, ...m) => async t => { const x = await t.texte(q); return m.every(y => x.includes(y)); }, b = f => async t => f(await t.base(), t);
/** [fonction, où, gestes depuis l'ouverture de l'app, contrôle, état de départ] */
const F = [
  ['Choisir une autre séance', 'Aujourd’hui', ['[data-a=choisir]', '[data-id=u2]'], dit('h1', 'Pull 2')],
  ['Durée estimée, semaine du programme', 'Aujourd’hui', [], dit('.duree', 'min', 'Semaine 5 sur 12')],
  ['Exercices, charge prévue, séries et reps', 'Aujourd’hui', [], dit('.liste', 'kg', '4 × 8-10')],
  ['Commencer la séance', 'Aujourd’hui', [S], vu('.serie')],
  ['Consigne de la semaine, échauffement, sécurité', 'Aujourd’hui', ['.jour summary'], dit('details', 'reps en réserve', 'cardio doux', 'Douleur vive')],
  ['Prochain repas', 'Aujourd’hui', ['.suite'], vu('.repas')],
  ['Séance précédente, objectif du jour et raison', 'Série', [S], dit('.info', 'Aujourd’hui', 'vise')],
  ['Charge avec + et −', 'Série', [S, '[data-pas="w,1"]'], dit('.valeur .w', '35')],
  ['Reps avec + et −', 'Série', [S, '[data-pas="r,1"]'], dit('.valeur .r', '11')],
  ['Charge ou reps au clavier', 'Série', [S, '.valeur[data-c=w]'], vu('.tape')],
  ['Valider une série, lancer le repos', 'Série', [S, '.bas .fort'], async t => { await t.page.waitForSelector('#chrono:not([hidden])'); return true; }],
  ['+30 s', 'Chrono', [S, '.bas .fort', '.dessous [data-a=plus30]'], async t => { const m = (await t.base()).meta.minuteur; return m.fin - m.debut === 180e3; }],
  ['Passer le repos', 'Chrono', [S, '.bas .fort', '.dessous [data-a=passer]'], b(x => x.meta.minuteur === null)],
  ['Fiche depuis le chrono', 'Chrono', [S, '.bas .fort', '.dessous [data-a=chrono-fiche]'], vu('.lire')],
  ['Corriger une série faite', 'Série', [S, '.series .ok'], dit('.ou', 'Tu corriges la série 1'), 'cours'],
  ['Effacer une série', 'Série', [S, '.series .ok', '[data-a=effacer-serie]'], b(x => !Object.values(x).some(y => y.cours && y.ex.some(z => z.s.some(w => w.ok)))), 'cours'],
  ['Machine prise, alternative', 'Série', [S, '[data-a=machine]'], dit('.info h1', 'Presse à cuisses')],
  ['Fiche de l’exercice', 'Aujourd’hui', ['.liste a'], dit('.lire h1', 'Hack squat')],
  ['Aller à un autre exercice', 'Toute la séance', [S, '.hautserie a', '.toute li:nth-child(3) .nomex'], dit('.info h1', 'Leg curl assis')],
  ['Ajouter une série en plus', 'Série', [S, '[data-a=fait]'], dit('.bas', 'série en plus'), 'plein'],
  ['Changer l’ordre des exercices', 'Toute la séance', [S, '.hautserie a', '[data-a=mode-ordre]'], vu('[data-a=ordre]')],
  ['Terminer, avec confirmation', 'Aujourd’hui', ['[data-a=finir]', 'dialog .fort'], vu('.bilan'), 'cours'],
  ['Abandonner, avec confirmation', 'Toute la séance', [S, '.hautserie a', '[data-a=abandonner]'], vu('dialog'), 'cours'],
  ['Bilan : durée, séries, total, records', 'Bilan', ['[data-a=finir]', 'dialog .fort'], dit('.bilan', 'Durée', 'Séries', 'Total soulevé', 'La prochaine fois'), 'cours'],
  ['Revoir et corriger la séance finie', 'Bilan', ['[data-a=finir]', 'dialog .fort', '.bilan .lien'], vu('.toute .series .ok'), 'cours'],
  ['Palier de charge par exercice', 'Progrès, Paliers', [P, H('paliers')], async t => { await t.page.fill('.paliers input', '4'); await t.page.keyboard.press('Enter'); await t.page.waitForTimeout(150); return Object.values((await t.base()).cfg.pal || {}).includes(4); }],
  ['Bibliothèque : recherche', 'Progrès, Fiches', [P, H('bibliotheque')], async t => { await t.page.fill('#recherche', 'mollet'); return (await t.texte('#resultats')).includes('Mollets debout'); }],
  ['Bibliothèque : filtre par muscle', 'Progrès, Fiches', [P, H('bibliotheque'), '.puces [data-m=biceps]'], dit('#resultats', 'Curl')],
  ['Fiche : animation, muscles, réglage, consignes, erreur, respiration, historique', 'Aujourd’hui', ['.liste a'], dit('.lire', 'Quadriceps', 'Où le sentir', 'Réglage', '3 consignes', 'À éviter', 'Respiration', 'Mon historique', 'De profil', 'Ralenti')],
  ['Fiche : autre vue', 'Fiche', ['.liste a', '.commandes [data-v]:nth-child(2)'], async t => t.page.evaluate(() => document.querySelector('.commandes [data-v]:nth-child(2)').getAttribute('aria-pressed') === 'true')],
  ['Fiche : pause', 'Fiche', ['.liste a', '[data-a=pause]'], async t => t.page.evaluate(() => document.querySelector('.corps video').paused)],
  ['Fiche : ralenti', 'Fiche', ['.liste a', '[data-a=ralenti]'], async t => t.page.evaluate(() => document.querySelector('.corps video').playbackRate === .4)],
  ['Télécharger photos et animations, avec leur poids', 'Progrès, Réglages', [P, H('reglages')], dit('[data-a=medias]', 'Mo')],
  ['Les 4 repas du jour', 'Repas', [R], async t => await t.page.locator('.plats article').count() === 4],
  ['Autre jour', 'Repas', [R, '.jours [aria-current] + button'], b((x, t) => t.page.evaluate(() => document.querySelectorAll('.jours button')[29].hasAttribute('aria-current')))],
  ['J’ai mangé', 'Repas', [R, 'article[data-m="ICI"] .manger'], async t => { await t.page.waitForTimeout(900); return Object.entries(await t.base()).some(([k, x]) => k.startsWith('f-') && Object.keys(x.e || {}).length === 1); }],
  ['Calories et protéines, mangées sur objectif', 'Repas', [R], dit('.jauges', '3 000 kcal', 'protéines')],
  ['Glucides et lipides', 'Repas', [R, '.jauges'], dit('dialog', 'Glucides', 'Lipides')],
  ['Objectif de calories ±150', 'Repas', [R, '.jauges', 'dialog [data-k="-150"]'], b(x => x.cfg.kcal === 2850)],
  ['Remplacer un plat', 'Repas', [R, 'article[data-m="ICI"] a[href^="#remplacer"]', '.cartes button'], b(x => Object.entries(x).some(([k, y]) => k.startsWith('f-') && Object.keys(y.p || {}).length === 1))],
  ['Favoris', 'Repas, fiche du plat', [R, 'article[data-m="ICI"] > a', '[data-a=favori]'], b(x => x.cfg.fav.length === 1)],
  ['Tous les plats, filtre par moment et favoris', 'Repas', [R, '.repas a[href="#plats"]', '[data-a=filtre-plats][data-m="2"]'], dit('.cartes', 'Bol fromage blanc')],
  ['Recette, ingrédients, valeurs', 'Repas', [R, 'article[data-m="ICI"] > a'], dit('.plat', 'Ingrédients', 'Étapes', 'Glucides')],
  ['Cuisiner', 'Repas', [R, 'article[data-m="ICI"] [data-a=cuisiner]'], vu('.prepare')],
  ['Manger autour de la séance, oméga-3, compléments', 'Repas', [R, '.repas summary'], dit('.repas details', 'Le matin', 'Oméga-3', 'créatine')],
  ['Liste de courses par rayon, à cocher', 'Repas', [R, '.repas a[href="#courses"]', '.coche'], b(x => Object.keys(x).some(k => k.startsWith('c-')))],
  ['Courses d’une autre semaine', 'Repas', [R, '.repas a[href="#courses"]', '[data-a=semaine-courses]'], vu('.coche')],
  ['Peser, enregistrer', 'Progrès, Poids', [P, H('poids')], async t => { await t.page.fill('#kgc', '81,2'); await t.page.click('.pesee .fort'); return Object.values(await t.base()).some(x => x.v === 81.2); }],
  ['Tendance et avis ±150 kcal', 'Progrès, Poids', [P, H('poids')], dit('.page', 'g par semaine', 'Objectif : 200 à 300 g')],
  ['Courbe de poids avec objectif', 'Progrès, Poids', [P, H('poids')], vu('.courbe .but')],
  ['Supprimer une pesée', 'Progrès, Poids', [P, H('poids'), '[data-a=supprimer-pesee]'], vu('dialog')],
  ['Charges : courbe et tableau par semaine', 'Progrès, Charges', [P, H('charges')], async t => await t.page.isVisible('.courbe .tr') && await t.page.locator('tbody tr').count() >= 4],
  ['Choisir l’exercice', 'Progrès, Charges', [P, H('charges')], async t => { await t.page.selectOption('#exo', 'Mollets debout'); await t.page.waitForTimeout(150); return (await t.page.evaluate(() => decodeURIComponent(location.hash))).includes('Mollets debout'); }],
  ['Valeur d’un point de la courbe', 'Progrès', [P], async t => { await t.page.waitForTimeout(1200); await t.page.locator('.cible').first().click(); return (await t.texte('#annonce')).includes(':'); }],
  ['Records', 'Progrès, Records', [P, H('records')], dit('.rangs', 'kg ×')],
  ['Séries par muscle et par semaine', 'Progrès, Séries par muscle', [P, H('muscles'), '[data-a=semaine-muscles]'], vu('.barresm')],
  ['Historique', 'Progrès, Historique', [P, H('historique')], async t => await t.page.locator('.rangs li').count() > 10],
  ['Ouvrir et corriger une ancienne séance', 'Progrès, Historique', [P, H('historique'), '.rangs a'], vu('.toute .series .ok')],
  ['Supprimer une séance, avec confirmation', 'Progrès, Historique', [P, H('historique'), '[data-a=supprimer-seance]'], vu('dialog')],
  ['Ajouter une séance oubliée', 'Progrès, Historique', [P, H('historique'), '.oubli .fort'], vu('.toute')],
  ['Sauvegarder dans un fichier', 'Progrès, Réglages', [P, H('reglages')], async t => { await t.page.evaluate(() => { navigator.canShare = undefined; }); const [d] = await Promise.all([t.page.waitForEvent('download'), t.page.click('[data-a=exporter]')]); const x = JSON.parse(fs.readFileSync(await d.path(), 'utf8')); return x.format === 'coach-2' && !x.R.meta && Object.keys(x.R).length > 20; }],
  ['Importer un fichier', 'Progrès, Réglages', [P, H('reglages')], async t => { await t.page.setInputFiles('#fichier', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ R: { 'w-2020-01-01': { v: 77, t: 9 } } })) }); await t.page.waitForTimeout(300); return !!(await t.base())['w-2020-01-01']; }],
  ['Importer un texte collé', 'Progrès, Réglages', [P, H('reglages'), '[data-a=coller]'], vu('#texte')],
  ['État hors connexion, installation, écran allumé', 'Progrès, Réglages', [P, H('reglages')], dit('.page', 'réseau', 'écran d’accueil', 'Écran')],
  ['Apparence', 'Progrès, Réglages', [P, H('reglages'), '[data-t=clair]'], async t => t.page.evaluate(() => document.body.classList.contains('clair'))],
  ['Séance et ping de chaque jour', 'Progrès, Ma semaine', [P, H('semaine')], async t => { await t.page.selectOption('[data-plan="0"]', 'u2'); await t.page.waitForTimeout(120); await t.page.selectOption('[data-ping="5"]', '3'); await t.page.waitForTimeout(120); const x = Object.entries(await t.base()).find(([k]) => k.startsWith('p-'))[1]; return x.plan[0] === 'u2' && x.ping[5] === 3; }],
  ['Règles autour du ping et des matchs', 'Progrès, Ma semaine', [P, H('semaine')], async t => { await t.page.selectOption('[data-ping="5"]', '3'); await t.page.waitForTimeout(150); return (await t.texte('.avis')).includes('match'); }],
  ['Autre semaine', 'Progrès, Ma semaine', [P, H('semaine'), '[data-a=semaine-plan][data-n="7"]'], dit('.tete', 'Semaine du')],
  ['Semaine type', 'Progrès, Ma semaine', [P, H('semaine'), 'a[href="#semaine/type"]'], dit('h1', 'Semaine type')],
  ['Revenir à la semaine type', 'Progrès, Ma semaine', [P, H('semaine')], async t => { await t.page.selectOption('[data-ping="2"]', '1'); await t.page.waitForTimeout(150); await t.page.click('[data-a=semaine-type]'); return !await t.page.isVisible('[data-a=semaine-type]'); }],
  ['Les 12 semaines', 'Progrès, 12 semaines', [P, H('douze')], dit('.douze [aria-current]', '4 à 6')],
  ['Début du programme', 'Progrès, 12 semaines', [P, H('douze')], vu('#debut')],
  ['Programme : séries et reps', 'Progrès, Programme', [P, H('programme'), '.toute .nomex'], async t => { await t.page.click('[data-c=series][data-s="1"]'); return (await t.base()).cfg.prog.p1[0].series === 5; }],
  ['Programme : ajouter', 'Progrès, Programme', [P, H('programme'), 'a[href="#programme/p1%2Fplus"]'], async t => { await t.page.click('#prog-liste button'); await t.page.waitForTimeout(200); return (await t.base()).cfg.prog.p1.length === 6; }],
  ['Programme : remplacer', 'Progrès, Programme', [P, H('programme'), '.toute .nomex'], async t => { await t.page.click('.toute a.lien'); await t.page.fill('#prog-cherche', 'chest'); await t.page.click('#prog-liste button'); await t.page.waitForTimeout(200); return (await t.base()).cfg.prog.p1[0].nom === 'Chest press machine'; }],
  ['Programme : retirer', 'Progrès, Programme', [P, H('programme'), '.toute .nomex'], async t => { await t.page.click('[data-a=prog-retirer]'); return (await t.base()).cfg.prog.p1.length === 4; }],
  ['Programme : déplacer dans la séance', 'Progrès, Programme', [P, H('programme'), '.toute .nomex'], async t => { await t.page.click('[data-a=prog-bouger][data-s="1"]'); return (await t.base()).cfg.prog.p1[1].nom === 'Développé incliné machine'; }],
  ['Programme : envoyer dans une autre séance', 'Progrès, Programme', [P, H('programme'), '.toute .nomex'], async t => { await t.page.selectOption('[data-vers]', 'l'); await t.page.waitForTimeout(250); const c = (await t.base()).cfg.prog; return c.p1.length === 4 && c.l.length === 6; }],
  ['Programme : total de 84 séries et séries par muscle', 'Progrès, Programme', [P, H('programme')], dit('.page', '84 séries par semaine', 'Pectoraux')],
  ['Programme d’origine', 'Progrès, Programme', [P, H('programme'), '.toute .nomex'], async t => { await t.page.click('[data-c=series][data-s="1"]'); await t.page.click('[data-a=prog-origine]'); await t.page.click('dialog .fort'); await t.page.waitForTimeout(150); return !Object.keys((await t.base()).cfg.prog).length; }],
  ['Ancienne version', 'Progrès, Réglages', [P, H('reglages')], vu('a[href$="/ancienne/"]')],
  ['S’échauffer, une étape par écran', 'Aujourd’hui', ['[data-a=echauffer]'], dit('.echauf .dessous', 'Étape 1 sur 7')],
  ['Passer l’échauffement', 'Échauffement', ['[data-a=echauffer]', '.dessous [data-a=ech-passer]'], vu('.serie')],
  ['Ta semaine : décision, exercices, prochaines charges', 'Progrès', [P, H('dimanche')], dit('.page', 'Ton énergie', 'Prochaine', 'Copier pour mon coach')],
  ['Historique des ajustements du coach', 'Progrès', [P, H('ajustements')], dit('.page', 'avec ton accord')],
  ['Énergie et douleur de la semaine', 'Progrès, Ta semaine', [P, H('dimanche'), '[data-c=e][data-v="3"]'], b(x => Object.entries(x).some(([k, y]) => k.startsWith('b-') && y.e === 3))],
  ['Copier pour mon coach', 'Progrès, Ta semaine', [P, H('dimanche'), '[data-a=copier-bilan]'], vu('#annonce')],
  ['Photos de progression', 'Progrès', [P, H('photos')], dit('.page', 'Face', 'Profil', 'Dos')],
  ['Prendre une photo avec le contour', 'Progrès, Photos', [P, H('photos'), '.photos .fort'], vu('.scene .pose')],
  ['Crédits', 'Progrès, Réglages', [P, H('reglages'), 'a[href="#credits"]'], dit('.page', 'Pexels')],
];
const AILLEURS = [['Installation expliquée, essai sans installer', 'Premier lancement', 1, '2-minuit'], ['Poids de départ, récupérer ses données', 'Premier lancement', 1, '1-seance'], ['Bouton « Installer » d’une mise à jour', 'Partout, en haut', 1, '4-maj'], ['Fonctionnement sans réseau', 'Partout', 0, '4-maj'], ['Comparer avant et après, supprimer, inclure ou non dans la sauvegarde', 'Progrès, Photos', 2, '7-nouveautes'], ['Alerte de match', 'Aujourd’hui', 0, '2-minuit'], ['Rappel de sauvegarde', 'Aujourd’hui', 0, '2-minuit'], ['Aide au verrouillage de l’écran', 'Aujourd’hui', 0, '2-minuit'], ['Bip de fin de repos, minuteur juste après une veille', 'Partout', 0, '1-seance'], ['Barre de séance sur tous les écrans', 'Partout', 1, '1-seance'], ['Semaine légère, première fois, semaines 1 et 2', 'Série', 1, 'progression.test'], ['Séance ouverte depuis la veille', 'Aujourd’hui', 0, '2-minuit']];
const s = await serveur(), lot = 4, res = [], D = faussesDonnees(SEANCES, 'l');
async function ouvrier(k) {
  const t = await telephone(); await t.page.goto(s.url); await t.importer(D).catch(async () => { throw new Error('import'); }); await t.vers('#jour'); const depart = await t.base();
  const remettre = async plus => { await t.page.goto('about:blank'); await t.page.goto(s.url + 'icones/icone-192.png'); await t.page.evaluate(R => new Promise(ok => { localStorage.clear(); const q = indexedDB.open('coach'); q.onsuccess = () => { const x = q.result.transaction('r', 'readwrite'), o = x.objectStore('r'); o.clear(); for (const [k, v] of Object.entries(R)) o.put(v, k); x.oncomplete = () => { q.result.close(); ok(); }; }; }), { ...depart, ...plus }); };
  for (let i = k; i < F.length; i += lot) {
    const [nom, ou, gestes, test, etat] = F[i]; let ok = false, err = '';
    try {
      const jour = await (async () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }))(), cle = `s-${jour}-l`, N = etat === 'plein' ? 4 : 1;
      const cours = etat === 'cours' || etat === 'plein' ? { [cle]: { d: jour, id: 'l', wk: 5, t0: Date.now() - 6e5, cours: { i: 0 }, t: Date.now(), ex: SEANCES.l.exercices.map((e, j) => ({ n: e.nom, p: e, s: j ? [] : Array.from({ length: N }, () => ({ w: 30, r: 9, ok: 1, t: Date.now() })) })) }, meta: { ...depart.meta, actif: { cle, t: Date.now() } } } : {};
      await remettre(cours); await t.page.goto(s.url + (etat === 'progres' ? '#progres' : '')); await t.page.waitForSelector('html[data-pret]'); const m = await t.page.evaluate(async () => (await import('./js/coach/repas.js')).prochainRepas()?.m ?? 3);
      for (const g of gestes) { await t.page.click(g.replace('ICI', m), { timeout: 4000 }); await t.page.waitForTimeout(g === '.bas .fort' ? 650 : 60); if (await t.page.isVisible('.fete')) { await t.page.click('.fete'); await t.page.waitForTimeout(900); } }
      ok = await test(t);
    } catch (e) { err = e.message.split('\n')[0]; }
    res[i] = { nom, ou, n: gestes.length + (etat === 'progres' ? 1 : 0), ok, err };
  }
  const e = t.erreurs.filter(x => !/ERR_|404/.test(x)); await t.nav.close(); return e;
}
const er = (await Promise.all([...Array(lot).keys()].map(ouvrier))).flat(); s.fermer();
for (const r of res) console.log(r.ok ? '  ok' : '  RATÉ', r.nom, `(${r.n})`, r.err);
fs.writeFileSync(new URL('../../FONCTIONS.md', import.meta.url), `# Où se trouve chaque fonction\n\nTableau écrit par \`tests/e2e/5-fonctions.mjs\`. Gestes comptés depuis l’ouverture de l’app.\n\n| Fonction | Où | Gestes | Test |\n|---|---|---|---|\n${[...res.map(r => [r.nom, r.ou, r.n, r.ok ? 'réussi' : 'RATÉ']), ...AILLEURS.map(a => [a[0], a[1], a[2], `réussi (${a[3]})`])].map(l => `| ${l.join(' | ')} |`).join('\n')}\n`);
v(res.every(r => r.ok), `${res.filter(r => r.ok).length} fonctions sur ${res.length}`); v(res.every(r => r.n <= 3), 'jamais plus de 3 gestes ' + res.filter(r => r.n > 3).map(r => r.nom + ' ' + r.n)); v(!er.length, 'aucune erreur ' + er.join('|'));
