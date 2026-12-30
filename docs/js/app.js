// Point d'entrée : navigation, actions, minuteur.
import { R, charger, ecrire, surErreur, meta, poserMeta, poser, lireCle, aExporter } from './stockage.js';
import * as M from './modele.js';
import * as Min from './logique/minuteur.js';
import { iso, decaler, estDate, lundi } from './logique/dates.js';
import { lireNombre, fr } from './logique/nombres.js';
import { OBJECTIF_MIN, OBJECTIF_MAX } from './logique/calories.js';
import { lire, fusionner, exporter } from './logique/sauvegarde.js';
import { SEANCES } from './data/programme.js';
import { estInstallee, estIOS, garderEcran, preparerSon, bip, horsLigne, installerHorsLigne, mettreAJour } from './appareil.js';
import { adresse, blocVideos, brancherVideo, telechargerVideos, verifierVideos } from './videos.js';
import { IC } from './dessin.js';
import * as S from './vues/seance.js';
import * as F from './vues/fiches.js';
import * as Rp from './vues/repas.js';
import * as Su from './vues/suivi.js';
import * as Se from './vues/semaine.js';
import * as Pg from './vues/programme.js';
import * as A from './vues/accueil.js';

const $ = id => document.getElementById(id), page = $('page'), dock = $('dock'), nav = $('nav');
const MENU = [['seance', 'Séance'], ['fiches', 'Fiches'], ['repas', 'Repas'], ['suivi', 'Suivi'], ['semaine', 'Semaine']];
const PARENT = { fiche: 'fiches', plat: 'repas', remplacer: 'repas', passee: 'suivi', programme: 'semaine' };
let sansInstaller = false, jourAffiche = iso(), derniereVue = '';
const defil = {};

/* ---------- affichage ---------- */
const route = () => { const [v, ...x] = location.hash.slice(1).split('/'); let a = ''; try { a = decodeURIComponent(x.join('/')); } catch { /* adresse abîmée */ } return [v || 'seance', a]; };
const passee = () => route()[0] === 'passee';

function rendre() {
  const [v, x] = route();
  if (!estInstallee() && estIOS && !sansInstaller) return accueil(A.installer());
  if (!meta().accueil && !(v === 'suivi' && x === 'donnees')) return accueil(A.poidsDepart());
  let html, bas = '';
  if (v === 'fiches') html = F.bibliotheque();
  else if (v === 'fiche') html = F.fiche(x);
  else if (v === 'repas') html = Rp.vue(x || 'menu');
  else if (v === 'plat') html = Rp.plat(x);
  else if (v === 'remplacer' && /^\d{4}-\d{2}-\d{2}_[0-3]$/.test(x)) html = Rp.remplacer(x);
  else if (v === 'suivi') html = Su.vue(x || 'poids');
  else if (v === 'semaine') html = Se.vue(x);
  else if (v === 'programme') { const r = Pg.vue(x); html = r.html; bas = r.dock; }
  else {
    const p = v === 'passee' && /^s-\d{4}-\d{2}-\d{2}-\w+$/.test(x) && SEANCES[x.slice(13)];
    if (p) { if (S.etat.cle !== x) { S.ouvrir(x); S.etat.revoir = true; } } else if (!S.etat.cle || S.etat.passee) S.ouvrir(M.seanceDuJour());
    S.etat.passee = !!p;
    const r = S.vue(!!p); html = r.html; bas = r.dock;
  }
  page.innerHTML = html;
  S.etat.nouveau = -1;
  dock.innerHTML = `<div id="minuteur" hidden></div>${bas}`;
  nav.hidden = false;
  const actif = PARENT[v] || (MENU.some(m => m[0] === v) ? v : 'seance');
  nav.innerHTML = MENU.map(([k, n]) => `<a href="#${k}" ${k === actif ? 'aria-current="page"' : ''}>${IC[k]}<span>${n}</span></a>`).join('');
  tictac();
  page.querySelector('.puces [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  brancherVideo(page);
}
const peindreVideos = () => document.querySelectorAll('.bloc-videos').forEach(e => { e.innerHTML = blocVideos(); });
function accueil(html) { page.innerHTML = html; dock.innerHTML = ''; nav.hidden = true; mesurer(); }
const mesurer = () => document.documentElement.style.setProperty('--dock', dock.offsetHeight + 'px');
let annonceT;
function annoncer(t, bouton) {
  $('annonce').innerHTML = `<span></span>${bouton || ''}`; $('annonce').firstChild.textContent = t; $('annonce').className = 'vu';
  clearTimeout(annonceT); if (!bouton) annonceT = setTimeout(() => { $('annonce').className = ''; }, 3500);
}
const theme = () => { const t = meta().theme; if (t && t !== 'auto') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };

/* ---------- minuteur ---------- */
function tictac() {
  const m = meta().minuteur, el = $('minuteur'), t = Date.now();
  if (!el) return;
  const e = m && !passee() ? Min.etat(m, t) : 'oublie', cache = e === 'oublie';
  if (e === 'sonne') { poserMeta({ minuteur: { ...m, signale: true } }); bip(); }
  if (el.hidden !== cache || !el.firstChild) {
    el.hidden = cache;
    el.innerHTML = '<i id="reste"></i><b id="temps" role="timer"></b><button data-a="plus30">+30 s</button><button data-a="passer">Passer</button>';
    mesurer();
  }
  if (cache) return;
  const fini = e !== 'court';
  el.classList.toggle('fini', fini);
  $('temps').textContent = fini ? 'C’est reparti' : Min.horloge(Min.restant(m, t));
  $('reste').style.transform = `scaleX(${fini ? 1 : Min.part(m, t)})`;
}
setInterval(tictac, 250);

/* ---------- actions ---------- */
const changerSemaine = async (champ, i, v) => {
  const type = route()[1] === 'type', src = type ? M.reglages() : M.semaineDe(Se.lundiVu()), n = [...src[champ]]; n[i] = v;
  if (type) await M.regler({ [champ]: n }); else await poser('p-' + Se.lundiVu(), { plan: [...src.plan], ping: [...src.ping], [champ]: n });
  if (S.etat.cle && !S.existe()) S.etat.cle = null;
  rendre();
};
async function importer(texte) {
  try {
    const { donnees, ignores } = lire(texte), { nouveaux, deja } = fusionner(R, donnees), n = Object.keys(nouveaux).length;
    if (!await ecrire(nouveaux)) return;
    await poserMeta({ accueil: 1, premier: meta().premier || Date.now() });
    S.etat.cle = null; Su.etat.coller = false; rendre();
    annoncer(`${n} éléments récupérés${deja ? `, ${deja} déjà à jour` : ''}${ignores ? `, ${ignores} illisibles` : ''}.`);
  } catch (e) { annoncer(e.message); }
}
async function sauvegarder() {
  const nom = `sauvegarde-coach-${iso()}.json`, f = new File([exporter(aExporter())], nom, { type: 'application/json' });
  try {
    if (estIOS && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
    await poserMeta({ sauvegarde: Date.now() }); rendre(); annoncer('Sauvegarde créée.');
  } catch (e) { if (e.name !== 'AbortError') annoncer('La sauvegarde n’a pas pu être créée. Réessaie.'); }
}
const basculer = (l, x) => l.includes(x) ? l.filter(y => y !== x) : [...l, x];

const modifier = async fait => { await fait; Pg.etat.confirme = false; S.etat.cle = null; rendre(); };

const ACTIONS = {
  retour: () => history.length > 1 ? history.back() : (location.hash = '#seance'),
  'sans-installer': () => { sansInstaller = true; rendre(); },
  recuperer: () => { location.hash = '#suivi/donnees'; },
  maj: mettreAJour,
  // programme
  'prog-ouvrir': d => { Pg.etat.ouvert = Pg.etat.ouvert === +d.i ? -1 : +d.i; rendre(); },
  'prog-pas': d => modifier(Pg.pas(route()[1], +d.i, d.c, +d.s)),
  'prog-bouger': d => modifier(Pg.bouger(route()[1], +d.i, +d.s)),
  'prog-retirer': d => modifier(Pg.retirer(route()[1], +d.i)),
  'prog-muscle': d => { Pg.etat.m = d.m; rendre(); },
  'prog-prendre': async d => { await Pg.prendre(route()[1], d.n); S.etat.cle = null; history.back(); },
  'prog-origine': async () => { if (!Pg.etat.confirme) { Pg.etat.confirme = true; return rendre(); } await modifier(M.programmeOrigine()); annoncer('Programme d’origine remis.'); },
  // séance
  choix: () => { S.etat.choix = !S.etat.choix; rendre(); },
  choisir: d => { S.ouvrir(`s-${iso()}-${d.id}`); S.etat.choix = false; rendre(); scrollTo(0, 0); },
  exo: d => { S.viser(+d.i); rendre(); scrollTo(0, 0); },
  serie: d => { S.viser(S.etat.i, +d.j); rendre(); },
  pas: d => {
    const s = M.ouvrirSeance(S.etat.cle), n = s.ex[S.etat.i].n, pas = d.c === 'w' ? M.palier(n, M.prescrit(s, S.etat.i)) : 1;
    S.etat[d.c] = Math.min(1999, Math.max(d.c === 'r' ? 1 : 0, Math.round(((S.etat[d.c] ?? 0) + d.s * pas) * 100) / 100));
    $(d.c === 'w' ? 'kg' : 'rp').value = fr(S.etat[d.c]);
  },
  async valider() {
    const p = passee(); if (!p) preparerSon();
    const r = await S.valider(p);
    if (r.manque) { $(r.manque).focus(); return annoncer(r.manque === 'kg' ? 'Indique d’abord la charge.' : 'Indique d’abord les reps.'); }
    if (r.echec) return;
    if (!p) {
      if (!M.reglages().start) await M.regler({ start: iso() });
      await poserMeta({ actif: { cle: S.etat.cle, t: Date.now() }, premier: meta().premier || Date.now(), ...(r.corrige ? {} : { minuteur: Min.demarrer(r.repos, Date.now()) }) });
      await garderEcran(true);
    }
    document.activeElement?.blur?.(); rendre(); if (r.change) scrollTo(0, 0);
  },
  annuler: async () => { await S.annuler(); rendre(); },
  alternative: async () => { if (await S.alternative()) rendre(); else annoncer('Annule d’abord les séries déjà faites sur cet exercice.'); },
  palier: () => { S.etat.pal = !S.etat.pal; rendre(); },
  async 'palier-ok'() {
    const v = lireNombre($('pal').value), s = M.ouvrirSeance(S.etat.cle);
    if (!v || v < .25 || v > 50) return annoncer('Le palier doit être entre 0,25 et 50 kg.');
    await M.regler({ pal: { ...M.reglages().pal, [s.ex[S.etat.i].n]: v } }); S.viser(S.etat.i, S.etat.j); rendre();
  },
  async terminer() {
    if (passee()) { S.etat.cle = null; return ACTIONS.retour(); }
    if (!await S.terminer()) return annoncer('Valide au moins une série avant de terminer.');
    await poserMeta({ minuteur: null, actif: null }); await garderEcran(false); rendre(); scrollTo(0, 0);
  },
  revoir: () => { S.etat.revoir = true; rendre(); },
  'veille-vue': async () => { await poserMeta({ veilleVue: 1 }); rendre(); },
  plus30: async () => { preparerSon(); await poserMeta({ minuteur: Min.prolonger(meta().minuteur, 30, Date.now()) }); tictac(); },
  passer: async () => { await poserMeta({ minuteur: null }); tictac(); },
  // fiches
  muscle: d => { F.filtre.m = d.m; rendre(); },
  angle: (d, b) => {
    const f = b.closest('.film'), v = f.querySelector('video'), t = v.currentTime, r = v.playbackRate, joue = !v.paused, n = `${f.dataset.id}-${d.v}`;
    v.poster = adresse(n + '.jpg'); v.src = adresse(n + '.mp4');
    v.onloadedmetadata = () => { v.currentTime = t; v.playbackRate = r; if (joue) v.play().catch(() => {}); };
    f.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b));
  },
  videos: () => telechargerVideos(peindreVideos),
  pause: (d, b) => { const v = b.closest('.film').querySelector('video'); if (v.paused) v.play().catch(() => {}); else v.pause(); },
  ralenti: (d, b) => { const v = b.closest('.film').querySelector('video'), l = v.playbackRate === 1; v.playbackRate = l ? .4 : 1; b.setAttribute('aria-pressed', l); },
  // repas
  jour: d => { Rp.etat.jour = decaler(Rp.etat.jour, +d.n); rendre(); },
  moment: d => { Rp.etat.moment = d.m; rendre(); },
  async mange(d) { const k = 'f-' + Rp.etat.jour, f = lireCle(k) || {}, e = { ...f.e }; if (e[d.m]) delete e[d.m]; else e[d.m] = 1; await poser(k, { ...f, e }); rendre(); },
  async prendre(d) { const k = 'f-' + d.jour, f = lireCle(k) || {}; await poser(k, { ...f, p: { ...f.p, [d.m]: d.id } }); history.back(); },
  favori: async d => { await M.regler({ fav: basculer(M.reglages().fav, d.id) }); rendre(); },
  async kcal(d) { const k = Math.max(OBJECTIF_MIN, Math.min(OBJECTIF_MAX, M.reglages().kcal + +d.n)); await M.regler({ kcal: k }); rendre(); annoncer(`Objectif : ${k} kcal par jour.`); },
  // suivi
  point: d => annoncer(d.t),
  async supprimer(d) { if (Su.etat.suppr !== d.k) Su.etat.suppr = d.k; else { Su.etat.suppr = ''; await poser(d.k, { del: 1 }); if (S.etat.cle === d.k) S.etat.cle = null; } rendre(); },
  'semaine-m': d => { Su.etat.lundi = decaler(Su.etat.lundi || lundi(iso()), +d.n); rendre(); },
  exporter: sauvegarder,
  coller: () => { Su.etat.coller = !Su.etat.coller; rendre(); $('texte')?.focus(); },
  importer: () => importer($('texte').value),
  theme: async d => { await poserMeta({ theme: d.t }); theme(); rendre(); },
  // semaine
  'semaine-p': d => { Se.etat.lundi = decaler(Se.lundiVu(), +d.n); rendre(); },
  'semaine-type': async () => { await poser('p-' + Se.lundiVu(), { del: 1 }); rendre(); },
};
const FORMULAIRES = {
  async poids() { const v = lireNombre($('kgc').value); if (!v || v < 35 || v > 200) return annoncer('Indique un poids entre 35 et 200 kg.'); if (await poser('w-' + iso(), { v })) { rendre(); annoncer('Poids enregistré.'); } },
  async depart() { const v = lireNombre($('depart').value); if (!v || v < 35 || v > 200) return annoncer('Indique un poids entre 35 et 200 kg.'); if (await poser('w-' + iso(), { v })) { await poserMeta({ accueil: 1, premier: Date.now() }); location.hash = '#seance'; rendre(); scrollTo(0, 0); } },
  oubli() { const d = $('od').value; if (!estDate(d) || d > iso()) return annoncer('Choisis une date passée.'); location.hash = `#passee/s-${d}-${$('os').value}`; },
};
let occupe = false;
document.addEventListener('click', async ev => {
  const l = ev.target.closest('a[data-remplace]');
  if (l) { ev.preventDefault(); history.replaceState(null, '', l.getAttribute('href')); return rendre(); }
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return;
  if (b.tagName === 'A') ev.preventDefault();
  if (b.dataset.a !== 'supprimer') Su.etat.suppr = '';
  if (occupe) return; // un double toucher ne valide pas deux séries
  occupe = true;
  try { await ACTIONS[b.dataset.a](b.dataset, b); } finally { occupe = false; }
});
document.addEventListener('submit', ev => { ev.preventDefault(); FORMULAIRES[ev.target.dataset.f]?.(); });
document.addEventListener('focusin', ev => { if (ev.target.matches('.regle input')) ev.target.select(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('.regle:not(.seule) input')) ev.target.blur(); });
document.addEventListener('input', ev => {
  const t = ev.target, c = t.dataset.champ;
  if (c) { const v = lireNombre(t.value); S.etat[c] = c === 'r' && v != null ? Math.round(v) : v; }
  else if (t.id === 'prog-cherche') { Pg.etat.q = t.value; $('prog-liste').innerHTML = Pg.liste(route()[1]); }
  else if (t.id === 'recherche') { F.filtre.q = t.value; $('resultats').innerHTML = F.resultats(); }
});
document.addEventListener('change', async ev => {
  const t = ev.target, d = t.dataset;
  if (d.plan != null) changerSemaine('plan', +d.plan, t.value);
  else if (d.ping != null) changerSemaine('ping', +d.ping, +t.value);
  else if (d.vers != null) modifier(Pg.envoyer(route()[1], +d.vers, t.value));
  else if (d.achat) { const k = 'c-' + d.lundi; await poser(k, { b: { ...lireCle(k)?.b, [d.achat]: t.checked ? 1 : 0 } }); }
  else if (t.id === 'debut') { await M.regler({ start: t.value }); if (!S.existe()) S.etat.cle = null; rendre(); }
  else if (t.id === 'exo') { Su.etat.exo = t.value; rendre(); }
  else if (t.id === 'fichier' && t.files[0]) importer(await t.files[0].text());
});
addEventListener('hashchange', () => { const x = route(); Pg.etat.confirme = false; if (x[0] !== 'programme' || x[1].split('/')[0] !== Pg.etat.id) { Pg.etat.ouvert = -1; Pg.etat.id = x[1].split('/')[0]; } rendre(); const h = location.hash, a = PARENT[route()[0]]; scrollTo(0, a ? 0 : defil[h] || 0); derniereVue = h; });
addEventListener('scroll', () => { if (derniereVue === location.hash) defil[derniereVue] = scrollY; }, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (jourAffiche !== iso()) { jourAffiche = iso(); Rp.etat.jour = iso(); S.etat.cle = null; rendre(); }
  tictac();
});

/* ---------- démarrage ---------- */
history.scrollRestoration = 'manual';
surErreur(() => annoncer('Enregistrement impossible sur ce téléphone. Vérifie l’espace libre, puis rouvre Coach.'));
await charger();
theme(); derniereVue = location.hash; rendre();
if (meta().actif && Date.now() - meta().actif.t < 3 * 36e5) garderEcran(true);
verifierVideos().then(peindreVideos);
installerHorsLigne(async q => {
  if (q === 'maj') return annoncer('Une nouvelle version est prête.', '<button data-a="maj">Installer</button>');
  if (!horsLigne.pret) return;
  document.querySelectorAll('.reseau').forEach(e => { e.className = 'reseau oui'; e.textContent = 'Coach marche sans réseau'; });
  if (!meta().horsLigneVu) { await poserMeta({ horsLigneVu: 1 }); annoncer('Téléchargement fini : Coach marche maintenant sans réseau.'); }
});
