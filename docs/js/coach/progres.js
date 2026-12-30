// Progrès : une phrase, une courbe, et le détail à un geste.
import { SEANCES, SEMAINES, parHaltere } from '../data/programme.js';
import { FICHES, MUSCLES } from '../data/fiches.js';
import { tendance, totalSeries, volume, faites, meilleure, seriesParMuscle, semaines } from '../logique/suivi.js';
import { estPoidsDuCorps, estAssiste, unite } from '../logique/progression.js';
import { iso, dateCourte, jourMois, lundi, decaler, ecart, estDate, JOURS_LONGS } from '../logique/dates.js';
import { lireNombre } from '../logique/nombres.js';
import { MAX_EXERCICES, MAX_REPS, MAX_SERIES, dureeEstimee, muscles, musclesProgramme, prescription, propose, totalProgramme } from '../logique/programme.js';
import { alertes, PING } from '../logique/semaine.js';
import * as M from '../modele.js';
import { meta, lireCle, poserMeta } from '../stockage.js';
import { horsLigne, veille, estInstallee } from '../appareil.js';
import { courbe } from '../dessin.js';
import * as E from './encours.js';
import { blocMedias } from './medias.js';
import * as Aj from '../ajustements.js';
import { resume } from './corps.js';
import { app, $, calme, esc, lien, gros, kilos, nom, pluriel, demander, annoncer, etiquette, tete, rang, puces, repos, mots, simple, RACINE } from './base.js';

export const etat = { muscles: null, semaine: null, ouvert: -1, q: '', m: '', coller: false, bilanImport: null };
const valeur = (n, y) => E.enTexte(n, y, kilos);

/* ---------- courbe ---------- */
const points = (n, s) => s.flatMap(x => x.ex.filter(z => z.n === n && faites(z).length).map(z => { const y = meilleure(n, faites(z)); return { d: x.d, v: estPoidsDuCorps(n) ? y.r : y.w, texte: `${dateCourte(x.d)} : ${valeur(n, y)}`, y }; }));
const trace = (pts, o) => `<div class="trace">${courbe(pts, o)}<i class="voile"></i></div>`;
/** La courbe se découvre de gauche à droite. */
export function dessiner(page) { const v = $('.voile', page); if (!v) return; if (calme()) v.remove(); else v.animate([{ transform: 'none' }, { transform: 'translateX(101%)' }], { duration: 900, delay: 120, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }).finished.then(() => v.remove(), () => {}); }

const faits = s => [...new Set(s.flatMap(x => x.ex.filter(z => faites(z).length).map(z => z.n)))].sort((a, b) => a.localeCompare(b, 'fr'));
/** Le plus beau progrès : la plus forte hausse, en proportion, entre la première séance et la meilleure récente. */
function vedette(s) {
  let m = null; const jour = iso();
  for (const n of faits(s)) {
    const p = points(n, s); if (p.length < 2) continue; const a = p[0], b = p.at(-1), pdc = estPoidsDuCorps(n), diff = estAssiste(n) ? a.v - b.v : b.v - a.v, j = ecart(a.d, b.d); if (diff <= 0 || j < 5 || ecart(b.d, jour) > 45) continue;
    const part = diff / Math.max(1, a.v); if (!m || part > m.part) m = { n, p, part, diff, j, pdc };
  }
  return m;
}
function cle(s, p) {
  const v = vedette(s); if (v) { const sem = Math.max(1, Math.round(v.j / 7)); return { v, t: `${estAssiste(v.n) ? `${kilos(v.diff)} kg d’aide en moins` : `+${kilos(v.diff)} ${v.pdc ? 'reps' : unite(v.n)}`} en ${pluriel(sem, 'semaine')}`, sous: v.n }; }
  if (s.length) return { t: `${pluriel(s.length, 'séance')} ${s.length > 1 ? 'notées' : 'notée'}`, sous: 'Ta courbe monte dès que tu ajoutes du poids ou des répétitions' };
  if (p.length > 1) return { t: 'Ton poids est suivi', sous: 'Fais ta première séance pour voir tes charges' };
  return { t: 'Tout commence ici', sous: 'Fais ta première séance : ta courbe apparaîtra sur cet écran' };
}
export function progres() {
  const s = M.seances(), p = M.pesees(), k = cle(s, p), t = tendance(p), n = k.v?.n || faits(s)[0], w = M.semaineActuelle();
  const c = n ? trace(points(n, s), { titre: n, unite: estPoidsDuCorps(n) ? 'reps' : unite(n), haut: 290 }) : p.length ? trace(p.map(x => ({ d: x.d, v: x.v, texte: `${dateCourte(x.d)} : ${kilos(x.v)} kg` })), { titre: 'Poids du corps', haut: 290 }) : '';
  return `<section class="page progres"><h1 class="cle">${k.t}</h1><p class="ou">${n && k.v ? `<a href="${lien('charges', n)}">${nom(k.sous)}</a>` : nom(k.sous)}</p>${c}
    <ul class="rangs">${rang('#dimanche', 'Ta semaine', '', 'Bilan, prochaines charges, propositions')}${rang('#photos', 'Photos de progression', '', resume())}${rang('#charges', 'Charges et répétitions', '', 'Semaine par semaine')}${rang('#records', 'Records', String(faits(s).length || ''))}${rang('#poids', 'Poids du corps', p.length ? `${kilos(p.at(-1).v)} kg` : '', t == null ? 'Ajouter une pesée' : `${t < 0 ? '−' : '+'}${Math.round(Math.abs(t) * 100) * 10} g par semaine`)}${rang('#muscles', 'Séries par muscle')}${rang('#historique', 'Historique', String(s.length || ''), 'Ouvrir, corriger, ajouter une séance')}
    ${rang('#semaine', 'Ma semaine et mon ping')}${rang('#douze', 'Les 12 semaines', `Semaine ${w}`)}${rang('#programme', 'Modifier le programme', `${totalProgramme(M.programme())} séries`)}${rang('#paliers', 'Paliers de charge')}${rang('#bibliotheque', 'Fiches d’exercices', String(Object.keys(FICHES).length))}${rang('#ajustements', 'Ajustements du coach', String(Aj.ajustements().filter(a => !a.refus).length || ''))}${rang('#reglages', 'Sauvegarde et réglages', '', meta().sauvegarde ? `Sauvegardé le ${jourMois(iso(new Date(meta().sauvegarde)))}` : 'Aucune sauvegarde pour l’instant')}</ul></section>`;
}
export function charges(x) {
  const s = M.seances(), l = faits(s); if (!l.length) return `<section class="page">${tete('Charges')}<p>Valide ta première série, et tes charges apparaîtront ici.</p></section>`;
  const n = l.includes(x) ? x : vedette(s)?.n || l[0], pdc = estPoidsDuCorps(n), as = estAssiste(n);
  return `<section class="page">${tete('Charges')}<select id="exo" aria-label="Exercice">${l.map(y => `<option ${y === n ? 'selected' : ''}>${esc(y)}</option>`).join('')}</select>${trace(points(n, s), { titre: n, unite: pdc ? 'reps' : unite(n), haut: 240 })}
    ${as ? '<p>Aide en kg : plus la courbe descend, plus tu es fort.</p>' : ''}
    <table><caption>Meilleure séance de chaque semaine</caption><thead><tr><th>Semaine du</th>${pdc ? '' : `<th>${as ? 'Aide' : parHaltere(n) ? 'Par haltère' : 'Poids'}</th>`}<th>Reps</th></tr></thead><tbody>${semaines(n, s).map(z => `<tr><td>${jourMois(z.lundi)}</td>${pdc ? '' : `<td>${kilos(z.top.w)} kg</td>`}<td>${z.series.map(y => y.r).join(', ')}</td></tr>`).join('')}</tbody></table>${propose(n) ? `<a class="lien" href="${lien('fiche', n)}">Voir la fiche</a>` : ''}</section>`;
}
export function records() {
  const s = M.seances(), l = faits(s);
  return `<section class="page">${tete('Records')}${l.length ? `<ul class="rangs">${l.map(x => { let q; for (const z of s) for (const e of z.ex) if (e.n === x) { const m = meilleure(x, faites(e)); if (m && (!q || meilleure(x, [q.m, m]) === m && (m.w !== q.m.w || m.r !== q.m.r))) q = { m, d: z.d }; } return rang(lien('charges', x), nom(x), valeur(x, q.m).replace(/.par.haltère/, '<i>$&</i>'), dateCourte(q.d)); }).join('')}</ul>` : '<p>Ta première séance posera tes premiers records.</p>'}</section>`;
}
export function poids() {
  const p = M.pesees(), { avis: a, reste, possible, message } = Aj.calories(), t = a?.tendance ?? tendance(p), k = M.reglages().kcal;
  const conseil = !a ? 'Il faut 4 pesées sur les deux dernières semaines pour un conseil.' : a.flou ? 'Tes pesées bougent trop d’un jour à l’autre pour conclure. Continue encore quelques jours.' : !a.sens ? 'Tu es dans le bon rythme, ne change rien.' : `${a.sens > 0 ? 'C’est un peu lent.' : 'C’est un peu rapide.'} ${a.limite ? 'Tu es déjà à la limite de l’objectif calories de l’app.' : a.attente ? `Ton objectif vient de changer. Attends encore ${pluriel(reste, 'jour')} avant d’y toucher.` : message}`;
  return `<section class="page">${tete('Poids du corps')}<form class="pesee" data-f="poids"><label for="kgc">Ton poids ce matin, en kg</label><div><input id="kgc" inputmode="decimal" autocomplete="off" placeholder="${p.length ? kilos(p.at(-1).v) : '–'}"><button class="fort">Enregistrer</button></div></form><p class="gris">À jeun, environ 3 fois par semaine. Regarde la tendance, pas le chiffre du jour.</p>
    ${t == null ? '<h2>Tendance</h2><p>Il faut 4 pesées sur au moins 10 jours. Objectif : 200 à 300 g par semaine.</p>' : `<h2>${t < 0 ? '−' : '+'}${Math.round(Math.abs(t) * 100) * 10} g par semaine</h2><p>${conseil} Objectif : 200 à 300 g.</p>${possible ? etiquette(`Passer de ${gros(k)} à ${gros(a.nouveau)} kcal par jour`, 'kcal', '', 'simple') : ''}`}
    ${p.length ? trace(p.map(x => ({ d: x.d, v: x.v, texte: `${dateCourte(x.d)} : ${kilos(x.v)} kg` })), { titre: 'Poids du corps', haut: 240, objectif: j => p[0].v + j / 7 * .25 }) : ''}
    ${p.length ? `<h2>Tes pesées</h2><ul class="historique">${p.slice(-60).reverse().map(x => `<li><span>${dateCourte(x.d)}</span><b>${kilos(x.v)} kg</b>${etiquette('Supprimer', 'supprimer-pesee', `data-k="w-${x.d}" aria-label="Supprimer la pesée du ${dateCourte(x.d)}"`)}</li>`).join('')}</ul>` : ''}</section>`;
}
const barres = (t, max) => `<ul class="barresm">${Object.entries(t).sort((a, b) => b[1] - a[1]).map(([m, n]) => `<li><span>${MUSCLES[m]}</span><b>${kilos(n)}</b><i style="transform:scaleX(${n / max})"></i></li>`).join('')}</ul><p class="gris">Un muscle secondaire compte pour une demi-série.</p>`;
const semaineNav = (l0, a) => `<div class="gestes">${etiquette('Semaine d’avant', a, 'data-n="-7"')}${etiquette('Semaine d’après', a, 'data-n="7"')}</div>`;
const titreSemaine = l0 => l0 === lundi(iso()) ? 'Cette semaine' : `Semaine du ${jourMois(l0)}`;
export function parMuscle() {
  const l0 = etat.muscles || lundi(iso()), t = seriesParMuscle(M.seances().filter(x => lundi(x.d) === l0), muscles);
  return `<section class="page">${tete('Séries par muscle', titreSemaine(l0))}${semaineNav(l0, 'semaine-muscles')}${Object.keys(t).length ? barres(t, Math.max(10, ...Object.values(t))) : '<p>Aucune série cette semaine.</p>'}</section>`;
}
export function historique() {
  const s = M.seances().slice().reverse();
  return `<section class="page">${tete('Historique')}${s.length ? `<ul class="rangs passe">${s.map(x => `<li><a href="${lien('passee', x.cle)}"><span>${SEANCES[x.id].nom}<small>${dateCourte(x.d)}, ${pluriel(totalSeries(x), 'série')}<br>${gros(volume(x))} kg${x.min ? `, ${x.min} min` : ''}</small></span></a>${etiquette('Supprimer', 'supprimer-seance', `data-k="${x.cle}" aria-label="Supprimer ${SEANCES[x.id].nom} du ${dateCourte(x.d)}"`)}</li>`).join('')}</ul>` : '<p>Aucune séance pour l’instant.</p>'}
    <h2>Ajouter une séance oubliée</h2><form class="oubli" data-f="oubli"><label for="od">Date</label><input type="date" id="od" max="${iso()}" value="${decaler(iso(), -1)}"><label for="os">Séance</label><select id="os">${Object.entries(SEANCES).map(([i, x]) => `<option value="${i}">${x.nom}</option>`).join('')}</select><button class="fort">Remplir</button></form></section>`;
}

/* ---------- semaine, 12 semaines ---------- */
const lundiVu = () => etat.semaine || lundi(iso());
export function semaine(x) {
  const type = x === 'type', l0 = lundiVu(), s = type ? M.reglages() : M.semaineDe(l0);
  // Semaine type : elle se répète, donc le samedi d'avant est aussi celui de la semaine type.
  const a = alertes(l0, type ? j => { const i = (new Date(j + 'T12:00:00').getDay() + 6) % 7; return { seance: s.plan[i], ping: s.ping[i] }; } : M.jourPlan);
  return `<section class="page">${tete(type ? 'Semaine type' : 'Ma semaine', type ? 'Le modèle utilisé quand tu ne changes rien' : titreSemaine(l0))}<div class="puces"><a href="#semaine" data-remplace aria-pressed="${!type}">Par date</a><a href="#semaine/type" data-remplace aria-pressed="${type}">Semaine type</a></div>${type ? '' : semaineNav(l0, 'semaine-plan')}
    ${a.graves.length ? `<div class="avis">${a.graves.map(z => `<p>${z}</p>`).join('')}</div>` : ''}
    <div class="planning">${JOURS_LONGS.map((j, i) => { const d = decaler(l0, i); return `<div ${!type && d === iso() ? 'class="auj"' : ''}><b>${j[0].toUpperCase() + j.slice(1)}${type ? '' : ` ${+d.slice(8)}`}</b><select data-plan="${i}" aria-label="Séance du ${j}"><option value="">Repos</option>${Object.entries(SEANCES).map(([k, y]) => `<option value="${k}" ${s.plan[i] === k ? 'selected' : ''}>${y.nom}</option>`).join('')}</select><select data-ping="${i}" aria-label="Ping du ${j}">${PING.map((y, v) => `<option value="${v}" ${s.ping[i] === v ? 'selected' : ''}>${y}</option>`).join('')}</select></div>`; }).join('')}</div>
    ${!type && lireCle('p-' + l0) ? etiquette('Revenir à ma semaine type', 'semaine-type', '', 'simple') : ''}
    ${a.conseils.length ? a.conseils.map(z => `<p>${z}</p>`).join('') : a.graves.length ? '' : `<p>${s.ping.some(Boolean) ? 'Aucun conflit avec ton ping.' : 'Ajoute tes jours de ping et de match pour vérifier que tout s’enchaîne bien.'}</p>`}</section>`;
}
export function douze() {
  const w = M.semaineActuelle();
  return `<section class="page">${tete('12 semaines', `Tu es en semaine ${w}`)}<ol class="douze">${SEMAINES.map(p => `<li ${w >= p.de && w <= p.a ? 'aria-current="step"' : ''}><b>${p.de === p.a ? p.de : `${p.de} à ${p.a}`}</b><span>${p.texte}</span></li>`).join('')}</ol><p class="gris">Après la semaine 12, l’app reprend à la semaine 4. Prends aussi une semaine légère si tu baisses deux séances de suite, si tu dors mal ou si les courbatures durent.</p>
    <h2><label for="debut">Début du programme</label></h2><input type="date" id="debut" value="${M.reglages().start}"><p class="gris">Sinon, il démarre tout seul à ta première série validée.</p></section>`;
}

/* ---------- programme ---------- */
const lireProg = x => { const [id, place] = String(x || '').split('/'), p = M.programme(); return { id: p[id] ? id : 'p1', place, p }; };
const reglage = (i, c, n, v, min, max) => `<div class="pas"><span>${n}</span><button class="rond" data-a="prog-pas" data-i="${i}" data-c="${c}" data-s="-1" aria-label="${n} : moins" ${v <= min ? 'disabled' : ''}>−</button><b>${v}</b><button class="rond" data-a="prog-pas" data-i="${i}" data-c="${c}" data-s="1" aria-label="${n} : plus" ${v >= max ? 'disabled' : ''}>+</button></div>`;
function exo(e, i, l, id, p) {
  const o = etat.ouvert === i;
  return `<li class="${o ? 'ouvert' : ''}"><button class="nomex" data-a="prog-ouvrir" data-i="${i}" aria-expanded="${o}"><b>${nom(e.nom)}</b><span>${e.series} × ${e.min}-${e.max}${o ? '' : ', toucher pour changer'}</span></button>${o ? `${reglage(i, 'series', 'Séries', e.series, 1, MAX_SERIES)}${reglage(i, 'min', 'Reps, minimum', e.min, 1, e.max)}${reglage(i, 'max', 'Reps, maximum', e.max, e.min, MAX_REPS)}
    <p class="gris">Repos ${repos(e.repos)}${e.alternative ? `, machine prise : ${esc(e.alternative)}${e.alt ? `, ${e.series} × ${e.alt.min}-${e.alt.max}` : ''}` : ''}</p>
    <div class="gestes">${etiquette('Monter', 'prog-bouger', `data-i="${i}" data-s="-1" ${i ? '' : 'disabled'}`)}${etiquette('Descendre', 'prog-bouger', `data-i="${i}" data-s="1" ${i < l.length - 1 ? '' : 'disabled'}`)}<a class="lien" href="${lien('programme', id + '/' + i)}">Remplacer</a>${etiquette('Retirer', 'prog-retirer', `data-i="${i}" ${l.length > 1 ? '' : 'disabled'}`)}</div>
    ${l.length > 1 ? `<select data-vers="${i}" aria-label="Déplacer dans une autre séance"><option value="">Déplacer dans une autre séance</option>${Object.entries(p).filter(([k]) => k !== id).map(([k, s]) => { const deja = s.exercices.some(x => x.nom === e.nom), plein = s.exercices.length >= MAX_EXERCICES; return `<option value="${k}" ${deja || plein ? 'disabled' : ''}>${s.nom}${deja ? ' (déjà présent)' : plein ? ' (complète)' : ''}</option>`; }).join('')}</select>` : ''}` : ''}</li>`;
}
export function programme(x) {
  const { id, place, p } = lireProg(x), l = p[id].exercices; if (place) return choisir(id, place, p);
  const t = musclesProgramme(p), change = Object.values(p).some(s => s.modifie);
  return `<section class="page">${tete('Programme', `${totalProgramme(p)} séries par semaine. Chaque changement est gardé aussitôt.`)}<div class="puces">${Object.entries(p).map(([k, s]) => `<a href="${lien('programme', k)}" data-remplace aria-pressed="${k === id}">${s.nom}</a>`).join('')}</div>
    <p class="ou">${pluriel(l.length, 'exercice')}, ${l.reduce((a, e) => a + e.series, 0)} séries, environ ${dureeEstimee(l)} min</p><ol class="toute">${l.map((e, i) => exo(e, i, l, id, p)).join('')}</ol>
    ${l.length < MAX_EXERCICES ? `<a class="simple" href="${lien('programme', id + '/plus')}">Ajouter un exercice</a>` : `<p class="gris">${MAX_EXERCICES} exercices au maximum par séance.</p>`}
    <h2>Séries par muscle et par semaine</h2>${barres(t, Math.max(10, ...Object.values(t)))}<p class="gris">Pour les 5 séances, hors semaines 1, 2 et 7. Une séance déjà commencée se termine avec le programme qu’elle avait au départ.</p>
    ${change ? etiquette('Revenir au programme d’origine', 'prog-origine', '', 'simple') : '<p class="gris">C’est le programme d’origine.</p>'}</section>`;
}
function choisir(id, place, p) {
  const r = place !== 'plus' && p[id].exercices[+place];
  return `<section class="page">${tete(r ? 'Remplacer' : 'Ajouter', r ? esc(r.nom) : p[id].nom)}<input type="search" id="prog-cherche" placeholder="Chercher un exercice" aria-label="Chercher un exercice" value="${esc(etat.q)}" autocomplete="off">${puces([['', 'Tous'], ...Object.entries(MUSCLES)], etat.m, 'prog-muscle', 'm')}<div id="prog-liste">${listeProg(id)}</div></section>`;
}
export function listeProg(x) {
  const { id, p } = lireProg(x), deja = new Set(p[id].exercices.map(e => e.nom)), w = mots(etat.q), m = etat.m;
  const l = Object.keys(FICHES).filter(n => !deja.has(n) && (!m || FICHES[n].principaux.includes(m) || FICHES[n].secondaires.includes(m)) && w.every(q => simple(n).includes(q))).sort((a, b) => (m ? FICHES[b].principaux.includes(m) - FICHES[a].principaux.includes(m) : 0) || a.localeCompare(b, 'fr'));
  return l.length ? `<ul class="rangs">${l.map(n => { const e = prescription(n); return `<li><button data-a="prog-prendre" data-n="${esc(n)}"><span>${nom(n)}<small>${FICHES[n].principaux.map(z => MUSCLES[z]).join(', ')}</small></span><b>${e.series} × ${e.min}-${e.max}</b></button></li>`; }).join('')}</ul>` : '<p>Aucun exercice à proposer. Essaie un autre mot, ou choisis « Tous ».</p>';
}
const copie = (p, id) => structuredClone(p[id].exercices);
async function changer(f) { const { id, place, p } = lireProg(app.arg), l = copie(p, id); if (await f(l, id, p, place) === false) return; await M.changerProgramme(id, l); app.rendre(); }

/* ---------- paliers ---------- */
export function paliers() {
  const e = E.enCours(), l = new Map(); for (const s of e ? [e.s, ...Object.values(M.programme()).map(z => ({ ex: z.exercices.map(x => ({ n: x.nom, p: x })) }))] : Object.values(M.programme()).map(z => ({ ex: z.exercices.map(x => ({ n: x.nom, p: x })) }))) for (const x of s.ex) if (!estPoidsDuCorps(x.n) && !l.has(x.n)) l.set(x.n, x.p);
  return `<section class="page">${tete('Paliers', 'Le plus petit écart possible sur ta machine ou tes haltères')}<ul class="paliers">${[...l].map(([n, p]) => `<li><label><span>${nom(n)}${parHaltere(n) ? '<small>Par haltère</small>' : ''}</span><input data-palier="${esc(n)}" inputmode="decimal" autocomplete="off" value="${kilos(M.palier(n, p))}"><b>kg</b></label></li>`).join('')}</ul></section>`;
}

/* ---------- réglages ---------- */
export function reglages() {
  const m = meta(), th = m.theme || 'auto', etats = [horsLigne.pret ? 'Utilisable sans réseau' : 'Pas encore prêt sans réseau. Garde l’app ouverte avec du réseau.', estInstallee() ? 'Installée sur l’écran d’accueil' : 'Ouverte dans le navigateur, pas encore installée', { impossible: 'Écran allumé impossible ici. Règle le verrouillage automatique sur 5 minutes.', actif: 'Écran gardé allumé pendant la séance', inconnu: 'Écran allumé : vérifié à ta première séance' }[veille.etat]];
  return `<section class="page">${tete('Sauvegarde et réglages')}<h2>Sauvegarde</h2><p>Tes données et tes photos sont uniquement sur ce téléphone. ${m.sauvegarde ? `Dernière sauvegarde : ${dateCourte(iso(new Date(m.sauvegarde)))}.` : 'Aucune sauvegarde pour l’instant.'}</p><button class="fort" data-a="exporter">Sauvegarder dans un fichier</button><p class="gris">Choisis « Enregistrer dans Fichiers ». Coach te le rappelle chaque semaine.</p>
    <h2>Récupérer des données</h2><label class="simple" for="fichier">Ouvrir un fichier de sauvegarde</label><input type="file" id="fichier" class="cache" accept=".json,.txt,application/json,text/plain">${etiquette('Coller le texte de l’ancienne version', 'coller', `aria-expanded="${etat.coller}"`, 'simple')}${etat.coller ? '<textarea id="texte" rows="5" placeholder="Colle ici le texte de « Copier mes données »" aria-label="Texte à importer"></textarea><button class="fort" data-a="importer">Importer ce texte</button>' : ''}${etat.bilanImport ? `<div class="avis" role="status"><p><b>${etat.bilanImport.titre}</b></p><p>${etat.bilanImport.texte}</p><p>${etat.bilanImport.detail}</p></div>` : ''}<p class="gris">Rien n’est effacé : pour chaque élément, la version la plus récente est gardée. Une copie est faite avant, le nombre de séances et de pesées est vérifié après.</p>
    <h2>Photos et animations</h2><div class="bloc-medias">${blocMedias()}</div>
    <h2>Apparence</h2>${puces([['auto', 'Repas clairs'], ['sombre', 'Tout sombre'], ['clair', 'Tout clair']], th, 'theme', 't')}
    <h2>État de l’app</h2>${etats.map(t => `<p>${t}</p>`).join('')}
    <h2>Revenir en arrière</h2><p>La version d’avant reste disponible et utilise les mêmes données. ${m.maj || m.copie ? `Une copie de tes données a été faite avant la mise à jour, le ${dateCourte(iso(new Date(m.maj || m.copie)))}.` : ''}</p><a class="simple" href="${RACINE}precedente/">Ouvrir la version d’avant</a><a class="lien" href="${RACINE}ancienne/">Ouvrir la toute première version</a>${m.maj || m.copie ? etiquette('Récupérer la copie d’avant', 'copie-avant', '', 'simple') : ''}
    <p class="gris">Ces conseils visent un sportif en bonne santé. Les calories sont des estimations : ta balance a le dernier mot.</p><a class="lien" href="#credits">Crédits des photos</a></section>`;
}

/* ---------- actions ---------- */
export const ACTIONS = {
  point: d => annoncer(d.t),
  kcal: async () => { const { avis: a, possible } = Aj.calories(), de = M.reglages().kcal; if (!possible) return; await Aj.appliquerTout([{ cle: 'kcal', type: 'kcal', sem: lundi(iso()), de, a: a.nouveau, titre: `${a.sens > 0 ? '+' : '−'}${Math.abs(a.nouveau - de)} kcal par jour`, detail: [`${de} kcal deviennent ${a.nouveau} kcal`], raison: 'Choisi depuis l’écran du poids, d’après ta tendance.' }]); app.rendre(); annoncer(`Objectif : ${gros(M.reglages().kcal)} kcal par jour.`); },
  'supprimer-pesee': async d => { if (await demander('Supprimer cette pesée ?', dateCourte(d.k.slice(2)), [['oui', 'Supprimer', 'fort'], ['non', 'Garder']]) !== 'oui') return; await M.poser(d.k, { del: 1 }); app.rendre(); },
  'supprimer-seance': async d => { const s = lireCle(d.k); if (await demander('Supprimer cette séance ?', `${SEANCES[s.id].nom}, ${dateCourte(s.d)}. Ses séries seront effacées.`, [['oui', 'Supprimer', 'fort'], ['non', 'Garder']]) !== 'oui') return; await M.poser(d.k, { del: 1 }); if (meta().actif?.cle === d.k) await poserMeta({ actif: null, minuteur: null }); app.aller('#historique', true); annoncer('Séance supprimée.'); },
  'semaine-muscles': d => { etat.muscles = decaler(etat.muscles || lundi(iso()), +d.n); app.rendre(); },
  'semaine-plan': d => { etat.semaine = decaler(lundiVu(), +d.n); app.rendre(); },
  'semaine-type': async () => { await M.poser('p-' + lundiVu(), { del: 1 }); app.rendre(); },
  'prog-ouvrir': d => { etat.ouvert = etat.ouvert === +d.i ? -1 : +d.i; app.rendre(); },
  'prog-pas': d => changer(l => { const e = l[+d.i], b = { series: [1, MAX_SERIES], min: [1, e.max], max: [e.min, MAX_REPS] }[d.c]; e[d.c] = Math.min(b[1], Math.max(b[0], e[d.c] + +d.s)); }),
  'prog-bouger': d => changer(l => { const i = +d.i, j = i + +d.s; if (!l[j]) return false; [l[i], l[j]] = [l[j], l[i]]; etat.ouvert = j; }),
  'prog-retirer': d => changer(l => { if (l.length < 2) return false; l.splice(+d.i, 1); etat.ouvert = -1; }),
  'prog-muscle': d => { etat.m = d.m; app.rendre(); },
  'prog-prendre': async d => { const { id, place, p } = lireProg(app.arg), l = copie(p, id), n = d.n; if (!propose(n) || l.some(e => e.nom === n)) return; if (place === 'plus') { if (l.length >= MAX_EXERCICES) return; l.push(prescription(n)); etat.ouvert = l.length - 1; } else if (l[+place]) { l[+place] = { ...prescription(n), series: l[+place].series }; etat.ouvert = +place; } else return; Object.assign(etat, { q: '', m: '' }); await M.changerProgramme(id, l); app.retour(); },
  'prog-origine': async () => { if (await demander('Revenir au programme d’origine ?', 'Tous tes changements du programme seront effacés. Tes séances déjà faites ne bougent pas.', [['oui', 'Remettre l’origine', 'fort'], ['non', 'Garder mes changements']]) !== 'oui') return; await M.programmeOrigine(); etat.ouvert = -1; app.rendre(); annoncer('Programme d’origine remis.'); },
  coller: () => { etat.coller = !etat.coller; app.rendre(); $('#texte')?.focus(); },
};
export const FORMULAIRES = {
  async poids() { const v = lireNombre($('#kgc').value); if (!v || v < 35 || v > 200) return annoncer('Indique un poids entre 35 et 200 kg.'); if (await M.poser('w-' + iso(), { v })) { app.rendre(); annoncer('Poids enregistré.'); } },
  oubli() { const d = $('#od').value; if (!estDate(d) || d > iso()) return annoncer('Choisis une date passée.'); app.aller(lien('passee', `s-${d}-${$('#os').value}`)); },
};
const changerSemaine = async (champ, i, v) => {
  const type = app.arg === 'type', src = type ? M.reglages() : M.semaineDe(lundiVu()), n = [...src[champ]]; n[i] = v;
  if (type) await M.regler({ [champ]: n }); else await M.poser('p-' + lundiVu(), { plan: [...src.plan], ping: [...src.ping], [champ]: n }); app.rendre();
};
export const CHANGEMENTS = {
  plan: (t, d) => changerSemaine('plan', +d.plan, t.value), ping: (t, d) => changerSemaine('ping', +d.ping, +t.value),
  vers: (t, d) => changer(async (l, id, p) => { const v = p[t.value] && copie(p, t.value), i = +d.vers; if (!v || l.length < 2 || !l[i] || v.length >= MAX_EXERCICES || v.some(e => e.nom === l[i].nom)) return false; v.push(...l.splice(i, 1)); etat.ouvert = -1; await M.changerProgramme(t.value, v); }),
  palier: async (t, d) => { const v = lireNombre(t.value); if (!v || v < .25 || v > 50) { annoncer('Le palier doit être entre 0,25 et 50 kg.'); return app.rendre(); } await M.regler({ pal: { ...M.reglages().pal, [d.palier]: v } }); annoncer(`${d.palier} : palier de ${kilos(v)} ${unite(d.palier)}.`); },
};
