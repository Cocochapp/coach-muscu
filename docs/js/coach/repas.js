// Repas du jour, bibliothèque de plats, courses et mode cuisine.
import { PLATS, PAR_ID, MOMENTS } from '../data/plats.js';
import { ALIMENTS, RAYONS } from '../data/aliments.js';
import { RECETTES } from '../data/recettes.js';
import { PHOTOS } from '../data/photos.js';
import { total, quantite, courses, OBJECTIF_MIN, OBJECTIF_MAX, PAS_OBJECTIF } from '../logique/calories.js';
import { iso, lundi, decaler, jourMois, jourSemaine, versDate, JOURS } from '../logique/dates.js';
import * as Min from '../logique/minuteur.js';
import * as M from '../modele.js';
import { lireCle, meta, poserMeta } from '../stockage.js';
import * as C from './chrono.js';
import { app, $, $$, calme, SOUPLE, esc, lien, gros, nombre, rouler, annoncer, etiquette, tete, puces, RACINE, dire } from './base.js';

export const etat = { jour: iso(), m: null, filtre: '' };
const r10 = n => gros(Math.round(n / 10) * 10);
export const adressePhoto = id => `${RACINE}photos/${id}.jpg?v=${PHOTOS[id + '.jpg']?.v || 0}`;
/** Sans réseau et sans téléchargement, les ingrédients remplacent la photo. */
export const photo = (p, c = '') => `<span class="photo ${c}" data-plat="${p.id}"><img src="${adressePhoto(p.id)}" alt="" decoding="async" ${c === 'petite' ? 'loading="lazy"' : ''}></span>`;
export function brancherPhotos(page) {
  for (const i of $$('.photo img', page)) i.addEventListener('error', () => { const b = i.parentElement, p = PAR_ID[b.dataset.plat]; b.classList.add('sans'); b.innerHTML = `<i>${Object.keys(p.ing).slice(0, 4).map(k => ALIMENTS[k].nom.split(',')[0]).join('<br>')}</i>`; });
}
const mange = jour => lireCle('f-' + jour)?.e || {};
const brut = p => total(Object.entries(p.ing));
const favoris = () => M.reglages().fav;
const favori = id => etiquette(favoris().includes(id) ? 'Retirer des favoris' : 'Ajouter aux favoris', 'favori', `data-id="${id}"`);

/** Le prochain repas pas encore mangé : aujourd'hui selon l'heure. null si tout est mangé. */
export function prochainRepas() {
  const jour = iso(), h = new Date().getHours() + new Date().getMinutes() / 60, m0 = h < 10.5 ? 0 : h < 14.5 ? 1 : h < 18 ? 2 : 3, e = mange(jour), l = M.jourRepas(jour).repas;
  const m = [0, 1, 2, 3].find(k => k >= m0 && !e[k]) ?? [0, 1, 2, 3].find(k => !e[k]); return m == null ? null : { jour, m, plat: l[m].plat };
}
const lireCtx = x => { const [jour, m] = String(x || '').split('_'); return /^\d{4}-\d{2}-\d{2}$/.test(jour) && /^[0-3]$/.test(m) ? { jour, m: +m } : null; };
/** Les quantités du menu si le plat vient d'un jour précis, sinon celles de base. */
export function quantites(id, ctx) {
  const r = ctx && M.jourRepas(ctx.jour).repas[ctx.m]; return Object.fromEntries(r && r.plat.id === id ? r.ing : Object.entries(PAR_ID[id].ing));
}

/* ---------- les repas du jour ---------- */
export const bilanJour = jour => { const j = M.jourRepas(jour), e = mange(jour); return { j, e, pris: total(j.repas.filter((_, i) => e[i]).flatMap(r => r.ing)), but: M.reglages().kcal }; };
function jauges(jour) {
  const { j, pris, but } = bilanJour(jour), un = (t, v, sur, u) => `<div><p>${nombre(v)}<span>/ ${sur} ${u}</span></p><div class="piste"><i style="transform:scaleX(${Math.min(1, t)})"></i></div></div>`;
  return un(pris.kcal / but, r10(pris.kcal), gros(but), 'kcal') + un(pris.prot / j.total.prot, gros(pris.prot), gros(j.total.prot), 'g de protéines');
}
export function repas(x) {
  const c = lireCtx(x); if (c) { etat.jour = c.jour; etat.m = c.m; }
  const jour = etat.jour, { j, e } = bilanJour(jour), auj = iso(), d0 = decaler(auj, -28);
  return `<section class="repas"><h1 class="cache">Repas</h1><div class="jours">${Array.from({ length: 57 }, (_, k) => decaler(d0, k)).map(d => `<button data-a="jour-repas" data-j="${d}" ${d === jour ? 'aria-current="date"' : ''}><small>${d === auj ? 'Auj.' : JOURS[jourSemaine(d)]}</small>${versDate(d).getDate()}</button>`).join('')}</div>
    <div class="plats" id="plats">${j.repas.map((r, m) => `<article data-m="${m}" class="${e[m] ? 'ok' : ''}"><a href="${lien('plat', r.plat.id + '/' + jour + '_' + m)}">${photo(r.plat)}<span class="moment">${MOMENTS[m]}</span><h2>${esc(r.plat.nom)}</h2><p>${r.plat.minutes} min, ${r10(r.total.kcal)} kcal, ${Math.round(r.total.prot)} g de protéines</p></a>
      <button class="fort" data-a="cuisiner" data-id="${r.plat.id}" data-x="${jour}_${m}">Cuisiner</button><div class="gestes"><button class="lien manger" data-a="mange" data-m="${m}">${e[m] ? 'Annuler, pas mangé' : 'J’ai mangé'}</button><a class="lien" href="${lien('remplacer', jour + '_' + m)}">Remplacer</a></div></article>`).join('')}</div>
    <p class="points" aria-hidden="true">${j.repas.map((_, m) => `<i data-m="${m}"></i>`).join('')}</p>
    <ul class="rangs"><li><a href="#courses"><span>Liste de courses</span></a></li><li><a href="#plats"><span>Tous les plats et favoris</span></a></li></ul>
    <details><summary>Manger autour de la séance</summary><p><b>Le matin :</b> petit-déj 60 à 90 min avant. Si ça ne passe pas, une banane, puis le petit-déj après.</p><p><b>L’après-midi :</b> déjeune 2 à 3 h avant, et garde ton goûter pour après.</p><p><b>Oméga-3 sans poisson :</b> noix et huile de colza sont dans les menus.</p><p><b>Compléments :</b> aucun n’est obligatoire. La créatine (3 à 5 g par jour) est le mieux prouvé. En compétition, prends un produit conforme à la norme antidopage NF EN 17444.</p></details>
    </section><button class="jauges" data-a="calories" aria-label="Calories et protéines du jour, toucher pour le détail">${jauges(jour)}</button>`;
}
/** Place le bon jour et le bon repas, et suit le glissement. */
export function apresRepas(page) {
  const l = $('#plats', page), jours = $('.jours', page), a = $('[aria-current]', jours), { e } = bilanJour(etat.jour);
  jours.scrollLeft = a.offsetLeft - jours.clientWidth / 2 + a.offsetWidth / 2;
  if (etat.m == null) { const p = etat.jour === iso() && prochainRepas(); etat.m = p ? p.m : [0, 1, 2, 3].find(k => !e[k]) ?? 0; }
  const place = () => { l.scrollLeft = l.children[etat.m].offsetLeft - l.children[0].offsetLeft; }, points = () => $$('.points i', page).forEach(i => i.classList.toggle('la', +i.dataset.m === etat.m));
  place(); points();
  l.addEventListener('scroll', () => { const m = Math.round(l.scrollLeft / (l.children[1].offsetLeft - l.children[0].offsetLeft)); if (m !== etat.m && m >= 0 && m < 4) { etat.m = m; points(); } }, { passive: true });
}
/** « J'ai mangé » : la photo part dans la jauge, qui se remplit. */
async function manger(m) {
  const jour = etat.jour, k = 'f-' + jour, f = lireCle(k) || {}, e = { ...f.e }, plus = !e[m]; if (plus) e[m] = 1; else delete e[m];
  if (!await M.poser(k, { ...f, e })) return;
  const art = $(`#plats article[data-m="${m}"]`), z = $('.jauges'); if (!art || !z) return app.rendre();
  art.classList.toggle('ok', plus); $('.manger', art).textContent = plus ? 'Annuler, pas mangé' : 'J’ai mangé'; dire(plus ? 'Repas compté' : 'Repas retiré');
  const { j, pris, but } = bilanJour(jour), cible = [[pris.kcal / but, r10(pris.kcal)], [pris.prot / j.total.prot, gros(pris.prot)]];
  const remplir = () => [...z.children].forEach((d, i) => {
    const p = $('i', d), de = p.style.transform, a = `scaleX(${Math.min(1, cible[i][0])})`; rouler($('.n', d), cible[i][1], plus ? 1 : -1, 420); p.style.transform = a;
    if (!calme()) p.animate([{ transform: de }, { transform: plus ? `scaleX(${Math.min(1, cible[i][0] + .025)})` : a, offset: .7 }, { transform: a }], { duration: 520, easing: 'ease-out' });
  });
  const im = $('img', art); if (!plus || calme() || !im) return remplir();
  const r = im.getBoundingClientRect(), b = $('.piste', z).getBoundingClientRect(), T = 230, v = new Image(), x = r.left + r.width / 2, y = Math.max(r.top + r.height / 2, 140);
  v.src = im.src; v.className = 'vole'; v.style.cssText = `width:${T}px;height:${T}px;left:${x - T / 2}px;top:${y - T / 2}px`; document.body.append(v);
  v.animate([{ transform: 'scale(1.15)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .25 }, { transform: `translate(${b.left + b.width * Math.min(1, cible[0][0]) - x}px,${b.top + 5 - y}px) scale(.06)`, opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' }).finished.then(() => { v.remove(); remplir(); });
}
function calories() {
  const { j, pris, but } = bilanJour(etat.jour), d = document.createElement('dialog'), l = (n, c, u = 'g') => `<div><dt>${n}</dt><dd>${c === 'kcal' ? r10(pris[c]) : Math.round(pris[c])}<small> / ${c === 'kcal' ? gros(but) : Math.round(j.total[c])} ${u}</small></dd></div>`;
  d.className = 'demande'; const t0 = M.reglages().kcal;
  const html = () => { const k = M.reglages().kcal; return `<h2>Mangé aujourd’hui</h2><dl class="macros">${l('Calories', 'kcal', 'kcal')}${l('Protéines', 'prot')}${l('Glucides', 'gluc')}${l('Lipides', 'lip')}</dl><p>Ton objectif de calories par jour</p><div class="regle"><button class="rond" data-k="${-PAS_OBJECTIF}" ${k <= OBJECTIF_MIN ? 'disabled' : ''} aria-label="${PAS_OBJECTIF} de moins">−</button><span class="valeur">${nombre(gros(k))}</span><button class="rond" data-k="${PAS_OBJECTIF}" ${k >= OBJECTIF_MAX ? 'disabled' : ''} aria-label="${PAS_OBJECTIF} de plus">+</button></div><p class="gris">Les féculents changent en premier, puis le pain, l’avoine, les laitages et les matières grasses. Jamais la viande, les œufs, les légumes ni les fruits.</p><button class="fort" data-k="0">Fermer</button>`; };
  if (etat.jour !== iso()) d.dataset.autre = 1;
  d.innerHTML = html().replace('Mangé aujourd’hui', etat.jour === iso() ? 'Mangé aujourd’hui' : `Mangé le ${jourMois(etat.jour)}`);
  const fin = () => { d.close(); d.remove(); if (M.reglages().kcal !== t0) app.rendre(); };
  d.addEventListener('click', async ev => { ev.stopPropagation(); const b = ev.target.closest('button'); if (!b) return ev.target === d && fin(); const n = +b.dataset.k; if (!n) return fin(); await reglerKcal(n); const k = M.reglages().kcal; rouler($('.n', d), gros(k), Math.sign(n)); $$('.rond', d).forEach(q => { q.disabled = +q.dataset.k < 0 ? k <= OBJECTIF_MIN : k >= OBJECTIF_MAX; }); });
  d.addEventListener('cancel', ev => { ev.preventDefault(); fin(); }); document.body.append(d); d.showModal();
  if (!calme()) d.animate([{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: SOUPLE });
}
export const reglerKcal = n => M.regler({ kcal: Math.max(OBJECTIF_MIN, Math.min(OBJECTIF_MAX, M.reglages().kcal + n)) });

/* ---------- plats ---------- */
const carte = (p, a, extra = '') => `<li><${a} ${extra}>${photo(p, 'petite')}<b>${esc(p.nom)}</b><span>${p.minutes} min, ${r10(brut(p).kcal)} kcal, ${Math.round(brut(p).prot)} g de protéines${favoris().includes(p.id) ? '<br>Favori' : ''}</span></${a}></li>`;
export function plats() {
  const f = etat.filtre, l = PLATS.filter(p => f === '' ? true : f === 'fav' ? favoris().includes(p.id) : p.moments.includes(+f));
  return `<section class="page">${tete('Tous les plats')}${puces([['', 'Tous'], ['fav', 'Favoris'], ...MOMENTS.map((m, i) => [String(i), m])], f, 'filtre-plats', 'm')}
    ${l.length ? `<ul class="cartes">${l.map(p => carte(p, 'a', `href="${lien('plat', p.id)}"`)).join('')}</ul>` : '<p>Ouvre un plat et touche « Ajouter aux favoris » : tu le retrouveras ici.</p>'}</section>`;
}
export function remplacer(x) {
  const c = lireCtx(x); if (!c) return ''; const actuel = M.jourRepas(c.jour).repas[c.m].plat, f = favoris();
  const l = PLATS.filter(p => p.moments.includes(c.m) && p.id !== actuel.id).sort((a, b) => f.includes(b.id) - f.includes(a.id));
  return `<section class="page">${tete('Remplacer', esc(actuel.nom))}<p>Tes favoris sont en premier. Les quantités du jour se recalculent toutes seules.</p><ul class="cartes">${l.map(p => carte(p, 'button', `data-a="prendre-plat" data-id="${p.id}"`)).join('')}</ul></section>`;
}
const liste = q => `<ul class="ing">${Object.entries(q).map(([k, g]) => `<li><span>${ALIMENTS[k].nom}</span><b>${quantite(k, g)}</b></li>`).join('')}</ul>`;
export function plat(x) {
  const [id, ctx] = x.split('/'), p = Object.hasOwn(PAR_ID, id) && PAR_ID[id]; if (!p) return ''; const c = lireCtx(ctx), q = quantites(id, c), t = total(Object.entries(q));
  return `<section class="plat">${etiquette('Retour', 'retour', '', 'retour')}${photo(p)}<h1>${esc(p.nom)}</h1><p>${p.minutes} min, ${p.moments.map(m => MOMENTS[m].toLowerCase()).join(' ou ')}</p>
    <button class="fort" data-a="cuisiner" data-id="${id}" data-x="${c ? ctx : ''}">Cuisiner</button><div class="gestes">${favori(id)}${c ? `<a class="lien" href="${lien('remplacer', ctx)}">Remplacer</a>` : ''}</div>
    <h2>Ingrédients</h2>${liste(q)}<p class="gris">${c ? 'Quantités de ce jour, à cru, ajustées à ton objectif.' : 'Quantités de base, à cru. Dans ton menu, elles s’ajustent à ton objectif.'}</p>
    <dl class="macros"><div><dt>Calories</dt><dd>${r10(t.kcal)}</dd></div><div><dt>Protéines</dt><dd>${Math.round(t.prot)} g</dd></div><div><dt>Glucides</dt><dd>${Math.round(t.gluc)} g</dd></div><div><dt>Lipides</dt><dd>${Math.round(t.lip)} g</dd></div></dl>
    <h2>Étapes</h2><ol class="consignes">${RECETTES[id].map(z => `<li>${phrase(z.texte, q)}</li>`).join('')}</ol></section>`;
}
export function courses_() {
  const l0 = lundi(etat.jour), l = courses(Array.from({ length: 7 }, (_, i) => M.jourRepas(decaler(l0, i)))), pris = lireCle('c-' + l0)?.b || {}, k = Object.keys(l);
  return `<section class="page">${tete('Courses', `Du ${jourMois(l0)} au ${jourMois(decaler(l0, 6))}, pour une personne`)}<div class="gestes">${etiquette('Semaine d’avant', 'semaine-courses', 'data-n="-7"')}${etiquette('Semaine d’après', 'semaine-courses', 'data-n="7"')}</div>
    <p class="compte"><b id="pris">${k.filter(x => pris[x]).length}</b> sur ${k.length} pris</p>${RAYONS.map(r => `<h2>${r}</h2>${k.filter(x => ALIMENTS[x].rayon === r).map(x => `<label class="coche"><input type="checkbox" data-achat="${x}" data-lundi="${l0}" ${pris[x] ? 'checked' : ''}><span>${ALIMENTS[x].nom}</span><b>${quantite(x, l[x], true)}</b></label>`).join('')}`).join('')}</section>`;
}

/* ---------- mode cuisine ---------- */
/** Met les quantités dans une étape : {pates} devient 120 g, {lait*.6} une partie de la quantité. */
export const phrase = (t, q) => t.replace(/\{(\w+)(?:\*([\d.]+))?\}/g, (_, k, x) => quantite(k, x ? Math.round(q[k] * x / 10) * 10 : q[k]));
const cuisineEnCours = () => { const c = meta().cuisine; return c && Object.hasOwn(PAR_ID, c.plat) ? c : null; };
const garderCuisine = v => poserMeta({ cuisine: { ...meta().cuisine, ...v } });
export function cuisine() {
  const c = cuisineEnCours(); if (!c) return ''; const p = PAR_ID[c.plat], q = quantites(c.plat, lireCtx(c.x)), et = RECETTES[c.plat], n = et.length, k = Math.min(c.etape, n);
  const haut = `<div class="hautserie">${etiquette('Quitter', 'retour-cuisine')}<span class="gris">${esc(p.nom)}</span></div>`;
  if (!k) return `<section class="cuisine prepare">${haut}<h1>Prépare</h1><p>Sors tout avant de commencer. Touche ce qui est prêt.</p><div class="cochelist">${Object.entries(q).map(([a, g]) => `<label class="coche"><input type="checkbox" data-prepare="${a}" ${c.coches?.[a] ? 'checked' : ''}><span>${ALIMENTS[a].nom}</span><b>${quantite(a, g)}</b></label>`).join('')}</div><div class="pas-cuisine"><button class="fort" data-a="etape" data-n="1">Commencer la recette</button></div></section>`;
  const z = et[k - 1], fin = k === n, m = C.cuisson(c.plat, k);
  return `<section class="cuisine">${haut}<p class="pas">Étape ${k} sur ${n}</p><h1 class="${z.texte.length > 150 ? 'long' : ''}">${phrase(z.texte, q)}</h1>${z.repere ? `<p class="repere">${phrase(z.repere, q)}</p>` : ''}
    ${z.min ? cuve(c.plat, k, z, m) : `${photo(p, 'bandeau')}`}
    ${z.ing.length ? `<ul class="etape-ing">${z.ing.map(a => `<li><b>${quantite(a, q[a])}</b><span>${ALIMENTS[a].nom.replace(/, cru.*/, '')}</span></li>`).join('')}</ul>` : ''}
    <div class="pas-cuisine">${etiquette('Avant', 'etape', `data-n="${k - 1}"`, 'simple')}${fin ? `<button class="fort" data-a="recette-finie">${c.x ? 'J’ai mangé' : 'C’est prêt'}</button>` : `<button class="fort" data-a="etape" data-n="${k + 1}">Suivant</button>`}</div></section>`;
}
/** Le minuteur de l'étape : un réservoir chaud qui se vide. */
function cuve(plat, k, z, m) {
  if (!m) return `<button class="cuve prete" data-a="cuire" data-plat="${plat}" data-k="${k}">${nombre(Min.horloge(z.min * 60))}<span>Lancer le minuteur</span></button>`;
  const fini = m.fin <= Date.now(); if (fini) return `<div class="cuve finie"><strong>C’est prêt</strong><div>${etiquette('+1 min', 'cuire-plus', `data-plat="${plat}" data-k="${k}"`, '')}${etiquette('Arrêter', 'cuire-stop', `data-plat="${plat}" data-k="${k}"`, '')}</div></div>`;
  const h = Min.horloge(Min.restant(m, Date.now())), dedans = vrai => { const b = vrai ? 'button' : 'span', a = t => vrai ? `data-a="${t}" data-plat="${plat}" data-k="${k}"` : ''; return `<div class="dedans">${nombre(h)}<div><${b} ${a('cuire-plus')}>+1 min</${b}><${b} ${a('cuire-stop')}>Arrêter</${b}></div></div>`; };
  return `<div class="cuve" data-plat="${plat}" data-etape="${k}">${C.reservoir(dedans(true), dedans(false))}</div>`;
}
export function apresCuisine(page) { const g = $('.cuve[data-plat][data-etape]', page), m = g && C.cuisson(g.dataset.plat, +g.dataset.etape); if (m) C.couler(g, m); }

/* ---------- actions ---------- */
const basculer = (l, x) => l.includes(x) ? l.filter(y => y !== x) : [...l, x];
export const ACTIONS = {
  'jour-repas': d => { etat.jour = d.j; etat.m = null; app.rendre(true); },
  mange: d => manger(+d.m), calories,
  favori: async (d, b) => { await M.regler({ fav: basculer(favoris(), d.id) }); b.textContent = favoris().includes(d.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'; },
  'filtre-plats': d => { etat.filtre = d.m; app.rendre(true); },
  'prendre-plat': async d => { const c = lireCtx(app.arg), k = 'f-' + c.jour, f = lireCle(k) || {}; await M.poser(k, { ...f, p: { ...f.p, [c.m]: d.id } }); etat.jour = c.jour; etat.m = c.m; app.aller('#repas', true); annoncer('Repas remplacé.'); },
  'semaine-courses': d => { etat.jour = decaler(etat.jour, +d.n); etat.m = null; app.rendre(); },
  cuisiner: async d => { const c = cuisineEnCours(); if (!c || c.plat !== d.id || c.x !== d.x) await poserMeta({ cuisine: { plat: d.id, x: d.x, etape: 0, coches: {} } }); app.aller('#cuisine'); },
  etape: async d => { await garderCuisine({ etape: +d.n }); app.rendre(true); },
  'retour-cuisine': () => app.retour(),
  cuire: async d => { const z = RECETTES[d.plat][+d.k - 1]; await C.cuire({ plat: d.plat, etape: +d.k, nom: z.nom || PAR_ID[d.plat].nom }, z.min); app.rendre(); },
  'cuire-plus': async d => { const m = C.cuisson(d.plat, +d.k), fini = m && m.fin <= Date.now(); await C.plusCuisson(d.plat, +d.k); if (fini) return app.rendre(); const g = $('.cuve[data-etape]'); if (g) C.couler(g, C.cuisson(d.plat, +d.k), true); },
  'cuire-stop': async d => { await C.arreterCuisson(d.plat, +d.k); app.rendre(); },
  'cuisson-voir': async d => { const c = cuisineEnCours(); await poserMeta({ cuisine: c?.plat === d.plat ? { ...c, etape: +d.etape } : { plat: d.plat, x: '', etape: +d.etape, coches: {} } }); if (app.ecran === 'cuisine') app.rendre(true); else app.aller('#cuisine'); },
  'recette-finie': async () => {
    const c = cuisineEnCours(), x = lireCtx(c.x); await poserMeta({ cuisine: null }); if (!x) { app.retour(); return annoncer(`${PAR_ID[c.plat].nom} : bon appétit !`); }
    etat.jour = x.jour; etat.m = x.m; const deja = mange(x.jour)[x.m]; app.aller('#repas', true); if (!deja) setTimeout(() => manger(x.m), calme() ? 0 : 420);
  },
};
export const CHANGEMENTS = {
  achat: async (t, d) => { const k = 'c-' + d.lundi; await M.poser(k, { b: { ...lireCle(k)?.b, [d.achat]: t.checked ? 1 : 0 } }); $('#pris').textContent = $$('[data-achat]:checked').length; },
  prepare: async (t, d) => { await garderCuisine({ coches: { ...meta().cuisine?.coches, [d.prepare]: t.checked ? 1 : 0 } }); },
};
