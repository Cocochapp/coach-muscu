// Point d'entrée : navigation, actions, démarrage.
import { R, charger, surErreur, meta, poserMeta, aExporter, repecher, copierAvant, lireCopie, cles, ecrireProtege, avantMiseAJour } from '../stockage.js';
import * as M from '../modele.js';
import { iso } from '../logique/dates.js';
import { lireNombre } from '../logique/nombres.js';
import { lire, fusionner, exporter } from '../logique/sauvegarde.js';
import { SEANCES } from '../data/programme.js';
import { estInstallee, estIOS, garderEcran, preparerSon, horsLigne, installerHorsLigne, mettreAJour } from '../appareil.js';
import * as E from './encours.js';
import * as C from './chrono.js';
import * as S from './seance.js';
import * as Rp from './repas.js';
import * as P from './progres.js';
import * as F from './fiches.js';
import * as Me from './medias.js';
import * as B from './bilan.js';
import * as Ec from './echauffement.js';
import * as Ph from './corps.js';
import { chargerPhotos, photosCorps, photosAExporter, recevoirPhotos } from '../photosCorps.js';
import * as A from './accueil.js';
import { app, $, couleur, brancher, annoncer, demander, typo, pluriel, REPOS } from './base.js';

const page = $('#page'), nav = $('#nav'), pied = $('#pied'), APERCU = !!globalThis.COACH_BASE;
const ONGLETS = [['jour', 'Aujourd’hui'], ['repas', 'Repas'], ['progres', 'Progrès']];
const CLE = /^s-\d{4}-\d{2}-\d{2}-(\w+)$/, cleOk = x => { const m = CLE.exec(x); return m && SEANCES[m[1]]; };
/** Chaque écran : contenu, onglet allumé, clair (monde des repas), sans menu, suite après affichage. */
const ECRANS = {
  jour: { f: S.jour, o: 'jour', corps: 1 }, choisir: { f: S.choisir, o: 'jour' }, serie: { f: () => S.serie(), o: 'jour', nu: 1, corps: 1 }, seance: { f: () => S.seance(), o: 'jour' },
  passee: { f: x => cleOk(x) && S.seance(x), o: 'progres' }, corriger: { f: x => cleOk(x) && S.serie(x), o: 'progres', nu: 1, corps: 1 }, bilan: { f: x => cleOk(x) && S.bilan(x), o: 'jour' },
  echauffement: { f: Ec.echauffement, o: 'jour', nu: 1, corps: 1, apres: Ec.apresEchauffement }, dimanche: { f: B.bilanSemaine, o: 'progres', apres: B.apresBilan }, ajustements: { f: B.historiqueAjustements, o: 'progres' }, photos: { f: Ph.photos, o: 'progres', apres: Ph.apresPhotos }, pose: { f: Ph.pose, o: 'progres', nu: 1, corps: 1, apres: Ph.apresPose },
  bibliotheque: { f: F.bibliotheque, o: 'progres' }, fiche: { f: F.fiche, o: 'progres', corps: 1, apres: F.apresFiche },
  repas: { f: Rp.repas, o: 'repas', clair: 1, apres: Rp.apresRepas }, plats: { f: Rp.plats, o: 'repas', clair: 1 }, plat: { f: Rp.plat, o: 'repas', clair: 1 }, remplacer: { f: Rp.remplacer, o: 'repas', clair: 1 }, courses: { f: Rp.courses_, o: 'repas', clair: 1 }, cuisine: { f: Rp.cuisine, o: 'repas', clair: 1, nu: 1, apres: Rp.apresCuisine },
  progres: { f: P.progres, o: 'progres', apres: P.dessiner }, charges: { f: P.charges, o: 'progres', apres: P.dessiner }, records: { f: P.records, o: 'progres' }, poids: { f: P.poids, o: 'progres', apres: P.dessiner }, muscles: { f: P.parMuscle, o: 'progres' }, historique: { f: P.historique, o: 'progres' },
  semaine: { f: P.semaine, o: 'progres' }, douze: { f: P.douze, o: 'progres' }, programme: { f: P.programme, o: 'progres' }, paliers: { f: P.paliers, o: 'progres' }, reglages: { f: P.reglages, o: 'progres' }, credits: { f: A.credits, o: 'progres' },
};
let demarre = false, sansInstaller = false, jourVu = iso(), pas = 0;
const defil = {};

/* ---------- affichage ---------- */
const route = () => { const [v, ...x] = location.hash.slice(1).split('/'); let a = ''; try { a = decodeURIComponent(x.join('/')); } catch { /* adresse abîmée */ } return [Object.hasOwn(ECRANS, v) ? v : 'jour', a]; };
function habiller(v, arg) {
  const t = meta().theme || 'auto', e = ECRANS[v] || {}, clair = t === 'clair' ? !e.corps : t === 'auto' && !!e.clair;
  for (const x of [document.body, document.documentElement]) x.classList.toggle('clair', clair);
  const c = E.enCours()?.s.id || (v === 'bilan' || v === 'passee' || v === 'corriger' ? CLE.exec(arg)?.[1] : null), d = c ? null : S.duJour();
  document.documentElement.style.setProperty('--seance', c ? couleur(c) : d.type === 'repos' ? REPOS : couleur(d.id));
  $('meta[name=theme-color]').content = clair ? '#fbf2e4' : '#0a0c0e';
}
/** Redessine l'écran. haut : remonte en haut de page. */
export function rendre(haut = false) {
  if (!demarre) return; // tant que les données ne sont pas lues, rien ne s'affiche et rien ne peut s'écrire
  let [v, x] = route(); const garde = !estInstallee() && estIOS && !sansInstaller && !APERCU ? A.installer : !meta().accueil && v !== 'reglages' ? A.poidsDepart : null;
  if (garde) { app.ecran = 'accueil'; app.arg = ''; habiller('accueil', ''); page.innerHTML = typo(garde()); nav.hidden = true; document.body.classList.add('nu'); C.presenter('accueil'); return; }
  const avant = app.ecran + '/' + app.arg, neuf = avant !== v + '/' + x, e = ECRANS[v], ancien = app.ecran;
  if (ancien === 'pose' && neuf) Ph.quitter(); if (ancien !== 'dimanche' && v === 'dimanche') B.remettre();
  app.ecran = v; app.arg = x; habiller(v, x);
  const y = scrollY, corps = !neuf && (v === 'serie' || v === 'corriger') && $('.corps', page);
  const s = corps && S.visee(); // même exercice : la vidéo continue, seul le bas change
  if (s && $('.bas', page) && corps.dataset.nom === s.s.ex[s.i].n) $('.bas', page).innerHTML = typo(S.bas(s, v === 'corriger'));
  else {
    const h = e.f(x); if (!h) { app.ecran = ancien; return aller(e.o === 'progres' ? '#progres' : e.o === 'repas' ? '#repas' : '#jour', true); }
    page.innerHTML = typo(h); brancher(page); Rp.brancherPhotos(page); e.apres?.(page, x);
  }
  if (v === 'jour') titre();
  nav.hidden = !!e.nu; document.body.classList.toggle('nu', !!e.nu);
  nav.innerHTML = ONGLETS.map(([id, n]) => `<a href="#${id}" ${id === e.o ? 'aria-current="page"' : ''}>${n}</a>`).join('');
  if (neuf && ancien) { page.firstElementChild.classList.add('entre'); page.focus({ preventScroll: true }); }
  scrollTo(0, haut === true ? 0 : neuf ? defil[v + '/' + x] || 0 : y);
  garderEcran(!!E.enCours() || v === 'cuisine' || v === 'echauffement' || v === 'pose'); C.presenter(v);
}
/** Le nom de la séance prend toute la largeur. */
function titre() { const h = $('.jour h1', page); if (!h) return; const f = () => { h.style.fontSize = '100px'; h.style.fontSize = Math.min(150, 100 * (page.clientWidth - 36) / h.offsetWidth) + 'px'; }; f(); document.fonts?.ready.then(f); }
function aller(h, remplace) {
  if (location.hash === h) return rendre(true); delete defil[h.slice(1)]; if (remplace) { history.replaceState(null, '', h); return rendre(); }
  pas++; location.hash = h;
}
const retour = () => { if (pas > 0) { pas--; history.back(); } else aller(ECRANS[app.ecran]?.o === 'repas' ? '#repas' : ECRANS[app.ecran]?.o === 'progres' ? '#progres' : '#jour', true); };
Object.assign(app, { rendre, aller, retour });

/* ---------- données ---------- */
async function importer(texte) {
  try {
    const { donnees, ignores, photos } = lire(texte), { nouveaux, deja } = fusionner(R, donnees), n = Object.keys(nouveaux).length;
    const r = await proteger(nouveaux); if (!r) return;
    await poserMeta({ accueil: 1, premier: meta().premier || Date.now() }); P.etat.coller = false; const np = photos.length ? await recevoirPhotos(photos).catch(() => -1) : 0;
    P.etat.bilanImport = { ok: true, titre: 'Récupération réussie', texte: `Il y a maintenant ${contenu(r.compte)} dans Coach. Le compte est bon.`, detail: [`${pluriel(n, 'élément')} ${n > 1 ? 'ajoutés' : 'ajouté'}`, ...(deja ? [`${deja} déjà à jour`] : []), ...(ignores ? [`${pluriel(ignores, 'élément')} illisible${ignores > 1 ? 's' : ''}, non repris`] : []), ...(np > 0 ? [pluriel(np, 'photo')] : np < 0 ? ['les photos n’ont pas pu être reprises'] : [])].join(', ') + '.' };
    rendre(); annoncer(`Récupération réussie : ${contenu(r.compte)}.`);
  } catch (e) { P.etat.bilanImport = null; annoncer(e.message); }
}
const contenu = c => `${pluriel(c.seances, 'séance')} et ${pluriel(c.pesees, 'pesée')}`;
/** Copie avant, écriture, contrôle après. null si ça n'a pas marché : l'écran le dit, et rien n'a changé. */
async function proteger(nouveaux) {
  let r; try { r = await ecrireProtege(nouveaux, 'import'); } catch (e) { console.warn(e); r = { ok: false, copie: true }; }
  if (r.ok) return r;
  P.etat.bilanImport = { ok: false, titre: 'Récupération annulée', texte: r.copie ? 'La copie de sécurité n’a pas pu être faite. Rien n’a été touché.' : 'Le compte n’était pas bon après l’écriture. Tout a été remis comme avant.', detail: 'Vérifie l’espace libre du téléphone, puis réessaie.' };
  rendre(); annoncer('Récupération annulée. Tes données sont comme avant.'); return null;
}
let prete = null; // fichier déjà fait, si l'iPhone redemande un toucher avant d'ouvrir le partage
async function sauvegarder() {
  const nom = `sauvegarde-coach-${iso()}.json`, n = photosCorps().length; let photos = null;
  if (!prete && n) {
    const r = await demander('Inclure tes photos ?', `Tu as ${n} photo${n > 1 ? 's' : ''} de progression. Dans le fichier, elles sont lisibles par toute personne qui l’ouvre.`, [['non', 'Sauvegarder sans les photos', 'fort'], ['oui', 'Sauvegarder avec les photos']]); if (!r) return;
    if (r === 'oui') photos = await photosAExporter();
  }
  const f = prete || new File([exporter(aExporter(), photos)], nom, { type: 'application/json' }); prete = null;
  try {
    if (estIOS && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
    await poserMeta({ sauvegarde: Date.now() }); rendre(); annoncer('Sauvegarde créée.');
  } catch (e) { if (e.name === 'NotAllowedError') { prete = f; return annoncer('Le fichier est prêt.', '<button data-a="exporter">Enregistrer</button>'); } if (e.name !== 'AbortError') annoncer('La sauvegarde n’a pas pu être créée. Réessaie.'); }
}
const ACTIONS = {
  ...S.ACTIONS, ...Rp.ACTIONS, ...P.ACTIONS, ...F.ACTIONS, ...Me.ACTIONS, ...B.ACTIONS, ...Ec.ACTIONS, ...Ph.ACTIONS, retour,
  'sans-installer': () => { sansInstaller = true; rendre(); }, recuperer: () => aller('#reglages'), maj: mettreAJour,
  exporter: sauvegarder, importer: () => importer($('#texte').value), theme: async d => { await poserMeta({ theme: d.t }); rendre(); },
  'copie-avant': async () => {
    const c = await lireCopie('maj') || await lireCopie(); if (!c) return annoncer('La copie est illisible.'); const n = Object.keys(c.R).filter(k => k !== 'meta');
    if (await demander('Récupérer la copie ?', `Elle contient ${n.length} éléments. Ils remplacent les versions actuelles. Ce que tu as ajouté depuis est gardé.`, [['oui', 'Récupérer', 'fort'], ['non', 'Annuler']]) !== 'oui') return;
    const r = await proteger(Object.fromEntries(n.map(k => [k, c.R[k]]))); if (r) { P.etat.bilanImport = null; rendre(); annoncer(`Copie récupérée : ${contenu(r.compte)}.`); }
  },
};
const FORMULAIRES = {
  ...P.FORMULAIRES,
  async depart() { const v = lireNombre($('#depart').value); if (!v || v < 35 || v > 200) return annoncer('Indique un poids entre 35 et 200 kg.'); if (await M.poser('w-' + iso(), { v })) { await poserMeta({ accueil: 1, premier: Date.now() }); aller('#jour', true); scrollTo(0, 0); } },
};
const CHANGEMENTS = { ...Rp.CHANGEMENTS, ...P.CHANGEMENTS, ...Ph.CHANGEMENTS };

/* ---------- gestes ---------- */
let occupe = false;
document.addEventListener('click', async ev => {
  const r = ev.target.closest('a[data-remplace]'); if (r) { ev.preventDefault(); return aller(r.getAttribute('href'), true); }
  const l = ev.target.closest('a[href^="#"]'); if (l) { ev.preventDefault(); return aller(l.getAttribute('href')); }
  if (meta().minuteur || meta().cuissons?.length) preparerSon(); // iOS n'autorise le son qu'après un toucher
  const v = ev.target.closest('.corps video'); if (v) return v.paused ? v.play().catch(() => {}) : v.pause();
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled || occupe) return; // un double toucher ne valide pas deux séries
  occupe = true; try { await ACTIONS[b.dataset.a](b.dataset, b); } finally { occupe = false; }
});
document.addEventListener('submit', ev => { ev.preventDefault(); document.activeElement?.blur?.(); FORMULAIRES[ev.target.dataset.f]?.(); });
document.addEventListener('change', async ev => {
  const t = ev.target, d = t.dataset, k = Object.keys(d).find(x => CHANGEMENTS[x]);
  if (k) return CHANGEMENTS[k](t, d);
  if (t.id === 'debut') { await M.regler({ start: t.value }); rendre(); } else if (t.id === 'exo') aller('#charges/' + encodeURIComponent(t.value), true); else if (t.id === 'fichier' && t.files[0]) importer(await t.files[0].text()); else if (t.id === 'fichier-photo' && t.files[0]) Ph.choisirFichier(t.files[0]);
});
document.addEventListener('input', ev => {
  const t = ev.target; if (t.id === 'prog-cherche') { P.etat.q = t.value; $('#prog-liste').innerHTML = P.listeProg(app.arg); } else if (t.id === 'recherche') { F.filtre.q = t.value; $('#resultats').innerHTML = F.resultats(); }
});
document.addEventListener('focusin', ev => { if (ev.target.matches('.paliers input')) ev.target.select(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('.paliers input')) ev.target.blur(); });
let appui; const lacher = () => { clearTimeout(appui); clearInterval(appui); };
document.addEventListener('pointerdown', ev => {
  const b = ev.target.closest('[data-pas]'); if (!b) return; const [q, s] = b.dataset.pas.split(','); lacher(); S.pas(q, +s);
  appui = setTimeout(() => { appui = setInterval(() => S.pas(q, +s), 130); }, 420);
});
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, lacher); addEventListener('blur', lacher);
document.addEventListener('click', ev => { const b = ev.target.closest('[data-pas]'); if (b && ev.detail === 0) { const [q, s] = b.dataset.pas.split(','); S.pas(q, +s); } }); // clavier et VoiceOver
document.addEventListener('contextmenu', ev => { if (ev.target.closest('[data-pas]')) ev.preventDefault(); });
addEventListener('hashchange', () => { lacher(); const x = route(); if (x[0] !== 'corriger' && app.ecran === 'corriger') E.nettoyer(app.arg); if (x[0] !== 'programme') P.etat.ouvert = -1; if (x[0] !== 'seance') S.etat.ordre = false; rendre(); });
addEventListener('scroll', () => { defil[app.ecran + '/' + app.arg] = scrollY; }, { passive: true });
new ResizeObserver(() => document.documentElement.style.setProperty('--pied', pied.offsetHeight + 'px')).observe(pied);
/** Minuit : la séance ouverte garde sa date, le reste passe au nouveau jour. */
const minuit = () => { if (jourVu === iso()) return; jourVu = iso(); Rp.etat.jour = iso(); Rp.etat.m = null; if (['jour', 'repas', 'progres', 'choisir'].includes(app.ecran)) rendre(); };
setInterval(minuit, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) minuit(); });
C.surChangement(q => { if (q === 'repos' && app.ecran === 'serie' || q === 'cuisson' && app.ecran === 'cuisine') rendre(); });

/* ---------- démarrage ---------- */
history.scrollRestoration = 'manual';
/** L'onglet choisi d'une rangée qui défile reste visible. */
new MutationObserver(() => page.querySelectorAll('.puces [aria-pressed=true]').forEach(b => { const p = b.parentElement, x = b.offsetLeft - p.offsetLeft; if (x < p.scrollLeft || x + b.offsetWidth > p.scrollLeft + p.clientWidth) p.scrollLeft = x - 20; })).observe(page, { childList: true });
surErreur(() => annoncer('Enregistrement impossible sur ce téléphone. Vérifie l’espace libre, puis rouvre Coach.'));
await charger(); await chargerPhotos(); await repecher();
const fin = await avantMiseAJour().catch(e => { console.warn('Copie impossible', e); return null; });
if (await copierAvant().catch(e => console.warn('Copie impossible', e))) history.replaceState(null, '', location.pathname); // les adresses de l'ancienne version n'ont plus le même sens
for (const k of cles('s-')) if (R[k].cours) await E.nettoyer(k);
const maj = await fin?.(); demarre = true; rendre();
if (maj) annoncer(maj.ok ? `Mise à jour faite. Tes ${contenu(maj.compte)} sont là.${maj.compte.seances ? ' Tes prochaines charges ont été recalculées.' : ''}` : 'Un écart a été trouvé après la mise à jour. Tes données ont été remises comme avant.');
Me.verifier().then(Me.peindre);
if (!APERCU) installerHorsLigne(async q => {
  if (q === 'maj') return annoncer('Une nouvelle version est prête.', '<button data-a="maj">Installer</button>');
  if (!horsLigne.pret) return; if (app.ecran === 'reglages' && !$('#texte')?.value) rendre(); // jamais pendant qu'un texte est collé
  if (!meta().horsLigneVu) { await poserMeta({ horsLigneVu: 1 }); annoncer('Coach marche maintenant sans réseau.'); }
});
document.documentElement.dataset.pret = 1;
