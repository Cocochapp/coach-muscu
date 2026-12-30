import { PLATS, PAR_ID, MOMENTS } from '../data/plats.js';
import { ALIMENTS, RAYONS } from '../data/aliments.js';
import { total, quantite, courses, platsDuJour, OBJECTIF_MIN, OBJECTIF_MAX, PAS_OBJECTIF } from '../logique/calories.js';
import { iso, dateCourte, lundi, decaler, jourMois } from '../logique/dates.js';
import { milliers } from '../logique/nombres.js';
import * as M from '../modele.js';
import { lireCle } from '../stockage.js';
import { IC } from '../dessin.js';
import { esc, lien, entete, onglets } from './commun.js';

export const etat = { jour: iso(), moment: '' };
const r10 = n => milliers(Math.round(n / 10) * 10);
const ingredients = l => `<ul class="ing">${l.map(([k, g]) => `<li><span>${ALIMENTS[k].nom}</span><b>${quantite(k, g)}</b></li>`).join('')}</ul>`;
const brut = p => total(Object.entries(p.ing));
const favoris = () => M.reglages().fav;
const etoile = id => { const f = favoris().includes(id); return `<button class="etoile" data-a="favori" data-id="${id}" aria-pressed="${f}" aria-label="${f ? 'Retirer des' : 'Mettre en'} favoris">${IC.etoile}</button>`; };

export function vue(sous = 'menu') {
  const v = { menu, plats, courses: vueCourses }[sous] ? sous : 'menu';
  return entete('Repas', `Objectif ${milliers(M.reglages().kcal)} kcal par jour`) + `<main>${onglets('repas', v, [['menu', 'Menu'], ['plats', 'Plats'], ['courses', 'Courses']])}${{ menu, plats, courses: vueCourses }[v]()}</main>`;
}
function menu() {
  const jour = etat.jour, j = M.jourRepas(jour), mange = lireCle('f-' + jour)?.e || {}, but = M.reglages().kcal;
  const pris = total(j.repas.filter((r, i) => mange[i]).flatMap(r => r.ing));
  const macro = (nom, c) => `<div><dt>${nom}</dt><dd>${Math.round(pris[c])}<small> / ${Math.round(j.total[c])} g</small></dd></div>`;
  return `<div class="jour"><button class="rond" data-a="jour" data-n="-1" aria-label="Jour précédent">${IC.retour}</button><b>${jour === iso() ? 'Aujourd’hui' : dateCourte(jour)}</b><button class="rond" data-a="jour" data-n="1" aria-label="Jour suivant">${IC.suite}</button></div>
  <section class="energie"><p><b>${r10(pris.kcal)}</b> / ${r10(j.total.kcal)} kcal</p><div class="jauge"><i style="width:${Math.min(100, pris.kcal / j.total.kcal * 100)}%"></i></div>
  <dl>${macro('Protéines', 'prot')}${macro('Glucides', 'gluc')}${macro('Lipides', 'lip')}</dl><p class="doux">Mangé / prévu</p></section>
  ${j.repas.map((r, i) => `<section class="repas ${mange[i] ? 'ok' : ''}"><div class="repas-t"><div><span class="doux">${MOMENTS[i]} · ${r10(r.total.kcal)} kcal</span><h3><a href="${lien('plat', r.plat.id)}">${esc(r.plat.nom)}</a></h3></div>${etoile(r.plat.id)}</div>${ingredients(r.ing)}
  <div class="actions"><button class="${mange[i] ? '' : 'fort'}" data-a="mange" data-m="${i}" aria-pressed="${!!mange[i]}">${mange[i] ? 'Mangé, annuler' : 'J’ai mangé'}</button><a class="bouton" href="${lien('remplacer', jour + '_' + i)}">Remplacer</a><a class="bouton" href="${lien('plat', r.plat.id)}">Recette</a></div></section>`).join('')}
  <section><h3>Objectif calories</h3><div class="ligne"><button data-a="kcal" data-n="${-PAS_OBJECTIF}" ${but <= OBJECTIF_MIN ? 'disabled' : ''}>${IC.moins}<span>${PAS_OBJECTIF}</span></button><b class="gros">${milliers(but)}</b><button data-a="kcal" data-n="${PAS_OBJECTIF}" ${but >= OBJECTIF_MAX ? 'disabled' : ''}>${IC.plus}<span>${PAS_OBJECTIF}</span></button></div><p class="doux">Les féculents changent en premier, puis le pain, l’avoine, les laitages et les matières grasses. Jamais la viande, les œufs, les légumes ni les fruits.</p></section>
  <section><h3>Autour de la séance</h3><p><b>Le matin :</b> petit-déj 60 à 90 min avant. Si ça ne passe pas, une banane, puis le petit-déj après.</p><p><b>L’après-midi :</b> déjeune 2 à 3 h avant, et garde ton goûter pour après.</p><p><b>Oméga-3 sans poisson :</b> noix et huile de colza sont dans les menus.</p><p><b>Compléments :</b> aucun n’est obligatoire. La créatine (3 à 5 g par jour) est le mieux prouvé. En compétition, prends un produit conforme à la norme antidopage NF EN 17444.</p></section>`;
}
const ligne = (p, href, extra = '') => `<li><a href="${href}" ${extra}><span>${esc(p.nom)}<small>${p.minutes} min · environ ${r10(brut(p).kcal)} kcal · ${Math.round(brut(p).prot)} g de protéines</small></span></a>${etoile(p.id)}</li>`;
function plats() {
  const f = etat.moment, l = PLATS.filter(p => f === '' ? true : f === 'fav' ? favoris().includes(p.id) : p.moments.includes(+f));
  return `<div class="puces">${[['', 'Tous'], ['fav', 'Favoris'], ...MOMENTS.map((m, i) => [String(i), m])].map(([k, n]) => `<button data-a="moment" data-m="${k}" aria-pressed="${k === f}">${n}</button>`).join('')}</div>
  ${l.length ? `<ul class="liens">${l.map(p => ligne(p, lien('plat', p.id))).join('')}</ul>` : '<p class="info">Touche l’étoile d’un plat pour le retrouver ici.</p>'}`;
}
export function plat(id) {
  const p = PAR_ID[id]; if (!p) return entete('Plat', '', IC.retour) + '<main><p class="info">Ce plat n’existe pas.</p></main>';
  const t = brut(p);
  return `${entete(esc(p.nom), p.moments.map(m => MOMENTS[m]).join(' ou ') + ` · ${p.minutes} min`, IC.retour)}<main>
  <section class="energie"><dl><div><dt>Calories</dt><dd>${r10(t.kcal)}</dd></div><div><dt>Protéines</dt><dd>${Math.round(t.prot)} g</dd></div><div><dt>Glucides</dt><dd>${Math.round(t.gluc)} g</dd></div><div><dt>Lipides</dt><dd>${Math.round(t.lip)} g</dd></div></dl></section>
  <section><div class="exo-t"><h3>Ingrédients</h3>${etoile(id)}</div>${ingredients(Object.entries(p.ing))}<p class="doux">Quantités de base, à cru. Dans ton menu, elles s’ajustent à ton objectif.</p></section>
  <section><h3>Étapes</h3><ol class="consignes">${p.etapes.map(e => `<li>${e}</li>`).join('')}</ol></section></main>`;
}
export function remplacer(x) {
  const [jour, m] = x.split('_'), i = +m, actuel = platsDuJour(jour, lireCle('f-' + jour)?.p)[i], f = favoris();
  const l = PLATS.filter(p => p.moments.includes(i) && p.id !== actuel).sort((a, b) => f.includes(b.id) - f.includes(a.id));
  return `${entete('Remplacer', `${MOMENTS[i]} : ${esc(PAR_ID[actuel].nom)}`, IC.retour)}<main><p class="doux">Tes favoris sont en premier. Les quantités du jour se recalculent toutes seules.</p><ul class="liens">${l.map(p => ligne(p, '#', `data-a="prendre" data-jour="${jour}" data-m="${i}" data-id="${p.id}"`)).join('')}</ul></main>`;
}
function vueCourses() {
  const l0 = lundi(etat.jour), l = courses(Array.from({ length: 7 }, (_, i) => M.jourRepas(decaler(l0, i)))), pris = lireCle('c-' + l0)?.b || {}, k = Object.keys(l);
  return `<div class="jour"><button class="rond" data-a="jour" data-n="-7" aria-label="Semaine précédente">${IC.retour}</button><b>Du ${jourMois(l0)} au ${jourMois(decaler(l0, 6))}</b><button class="rond" data-a="jour" data-n="7" aria-label="Semaine suivante">${IC.suite}</button></div>
  <p class="doux">${k.filter(x => pris[x]).length} sur ${k.length} pris. Pour une personne, plats remplacés compris.</p>
  ${RAYONS.map(r => `<section class="courses"><h3>${r}</h3>${k.filter(x => ALIMENTS[x].rayon === r).map(x => `<label><input type="checkbox" data-achat="${x}" data-lundi="${l0}" ${pris[x] ? 'checked' : ''}><span>${ALIMENTS[x].nom}</span><b>${quantite(x, l[x], true)}</b></label>`).join('')}</section>`).join('')}`;
}
