// Aujourd'hui, la série, toute la séance, le bilan, et la récompense.
import { SEANCES, parHaltere } from '../data/programme.js';
import { consigneSemaine, estAssiste, estPoidsDuCorps, unite, phrase } from '../logique/progression.js';
import { faites, volume, totalSeries, recordsBattus } from '../logique/suivi.js';
import { iso, decaler, lundi, dateCourte, jourMois, jourSemaine, JOURS_LONGS } from '../logique/dates.js';
import { lireNombre } from '../logique/nombres.js';
import { dureeEstimee, propose } from '../logique/programme.js';
import { MOMENTS } from '../data/plats.js';
import * as M from '../modele.js';
import { lireCle, meta, poserMeta } from '../stockage.js';
import { veille, preparerSon } from '../appareil.js';
import { barre } from '../dessin.js';
import * as E from './encours.js';
import * as C from './chrono.js';
import { photo, prochainRepas } from './repas.js';
import { enPause } from './echauffement.js';
import { attendu, pret, motif } from '../ajustements.js';
import { photosAttendues } from './corps.js';
import { app, $, calme, SOUPLE, esc, lien, gros, kilos, pluriel, couleur, nom, nombre, rouler, mannequin, demander, annoncer, etiquette, tete, repos, RACINE, dire } from './base.js';

export const etat = { ordre: false };
const valeur = (n, y) => E.enTexte(n, y, kilos);
const plage = p => p.min === p.max ? `${p.max}` : `${p.min} à ${p.max}`;
const majuscule = t => t[0].toUpperCase() + t.slice(1);

/* ---------- quelle séance aujourd'hui ? ---------- */
/** cours : ouverte. prete : à commencer (ou à continuer). faite : finie. repos : rien de prévu. */
export function duJour() {
  const jour = iso(), e = E.enCours(); if (e) return { type: 'cours', e, id: e.s.id, cle: e.cle, s: e.s };
  const choix = meta().choix?.jour === jour && SEANCES[meta().choix.id] ? meta().choix.id : null, du = M.seances().filter(s => s.d === jour);
  const prete = id => { const cle = `s-${jour}-${id}`; return { type: 'prete', id, cle, s: M.ouvrirSeance(cle) }; };
  const faite = s => ({ type: 'faite', id: s.id, cle: s.cle, s: M.ouvrirSeance(s.cle) });
  if (choix) { const s = du.find(x => x.id === choix); return s?.done ? faite(s) : prete(choix); }
  const ouverte = du.find(s => !s.done); if (ouverte) return prete(ouverte.id);
  if (du.length) return faite(du.at(-1));
  const id = M.jourPlan(jour).seance; if (id) return prete(id);
  for (let i = 1; i < 8; i++) { const j = decaler(jour, i), q = M.jourPlan(j).seance; if (q) return { type: 'repos', id: q, le: j, cle: `s-${jour}-${q}`, s: M.ouvrirSeance(`s-${jour}-${q}`) }; }
  return { type: 'repos', id: null };
}
/** Un match dans les deux jours, et une séance qui tombe mal. */
function match(d) {
  const jour = iso(), n = [0, 1, 2].find(k => M.jourPlan(decaler(jour, k)).ping === 3); if (n == null) return '';
  const quand = ['aujourd’hui', 'demain', 'après-demain'][n];
  if (n === 0) return 'Tu as un match aujourd’hui. Mieux vaut le repos.';
  if (d.id === 'l' && d.type !== 'repos' && d.type !== 'faite') return `Tu as un match ${quand}. Évite Legs, choisis une autre séance.`;
  return `Tu as un match ${quand}.`;
}
function avis(d) {
  const a = [], m = match(d);
  if (m) a.push(`<p>${m} <a href="#semaine">Voir la semaine</a></p>`);
  if (d.type === 'cours' && d.s.d !== iso()) a.push(`<p>Cette séance date du ${dateCourte(d.s.d)}. Elle garde sa date. ${etiquette('La terminer', 'finir')}</p>`);
  if (M.sauvegardeEnRetard()) a.push('<p>Ta sauvegarde date de plus d’une semaine. <a href="#reglages">Sauvegarder</a></p>');
  if (attendu()) a.push('<p>Ta semaine est finie. <a href="#dimanche">Voir ta semaine</a></p>');
  if (photosAttendues()) a.push(`<p>Ta dernière photo a un mois. <a href="#photos">Prendre mes photos</a> ou ${etiquette('plus tard', 'photos-tard')}</p>`);
  if (veille.etat === 'impossible' && !M.metaVeille()) a.push(`<p>Ton iPhone ne laisse pas Coach garder l’écran allumé. Ouvre Réglages, Luminosité et affichage, Verrouillage automatique, et choisis 5 minutes. Le repos restera juste, même après un verrouillage. ${etiquette('J’ai compris', 'veille-vue')}</p>`);
  return a.length ? `<div class="avis">${a.join('')}</div>` : '';
}
function suiteRepas() {
  const r = prochainRepas(); if (!r) return '<a class="suite" href="#repas"><b>Tous tes repas sont mangés</b><span>Voir ceux de demain</span></a>';
  return `<a class="suite" href="#repas/${r.jour}_${r.m}">${photo(r.plat)}<b>${esc(r.plat.nom)}</b><span>${majuscule(MOMENTS[r.m].toLowerCase())}, prêt en ${r.plat.minutes} min</span></a>`;
}
const kiloCourt = (n, w) => `${kilos(w)} kg${estAssiste(n) ? ' d’aide' : parHaltere(n) ? '<i> par haltère</i>' : ''}`;
/** Charge prévue : ce qui est déjà fait, sinon le conseil du jour. */
function prevu(d, i) {
  const x = d.s.ex[i], p = M.prescrit(d.s, i), f = faites(x), c = f.length ? null : M.conseil(d.cle, d.s, i), n = M.nbPrevues(d.s, i), pdc = estPoidsDuCorps(x.n);
  const kg = pdc ? 'Sans poids' : f.length ? kiloCourt(x.n, f.at(-1).w) : c.charge == null ? 'À choisir' : kiloCourt(x.n, c.charge);
  return `<b>${kg}</b><small>${f.length && !M.complet(d.s, i) ? `${f.length} sur ${n} faites` : f.length ? 'Fait' : `${c.mot && c.mot !== 'Garde' ? c.mot + ' · ' : ''}${n} × ${p.min}-${p.max}`}</small>`;
}
const exercices = d => `<ol class="liste">${d.s.ex.map((x, i) => `<li><a href="${lien('fiche', x.n)}"><span>${nom(x.n)}</span><span>${prevu(d, i)}</span></a></li>`).join('')}</ol>`;

export function jour() {
  const d = duJour(), w = M.semaineActuelle();
  if (d.type === 'repos') return `<section class="jour repos"><div class="corps photo-repos"><img src="${RACINE}icones/repos.jpg" alt=""></div><h1 class="enorme">Repos</h1>
    <p class="duree">Semaine ${w} sur 12</p><p class="phrase">Ton corps construit le muscle aujourd’hui. Mange bien et dors.</p>${avis(d)}
    ${d.id ? `<div class="apres-repos"><p>${majuscule(d.le === decaler(iso(), 1) ? 'demain' : JOURS_LONGS[jourSemaine(d.le)])}</p><h2 style="color:${couleur(d.id)}">${SEANCES[d.id].nom}</h2><p>${SEANCES[d.id].but}, ${dureeEstimee(d.s.ex.map(x => x.p), M.semaineActuelle(d.le))} min</p></div>` : ''}
    ${etiquette('Faire une séance quand même', 'choisir', '', 'simple')}${suiteRepas()}</section>`;
  const s = d.s, i = Math.max(0, d.e ? d.e.i : s.ex.findIndex((_, k) => !M.complet(s, k))), n = totalSeries(s), aujourdhui = s.d === iso();
  const bouton = d.type === 'cours' ? `<button class="fort" data-a="reprendre">Reprendre, ${E.titreSerie(d.e)}</button>` : d.type === 'faite' ? `<a class="fort" href="${lien('bilan', d.cle)}">Voir le bilan</a>` : `<button class="fort" data-a="commencer" data-id="${d.id}">${n ? 'Continuer' : 'Commencer'}</button>`;
  const chaud = d.type === 'prete' && !n ? etiquette(enPause(d.id) ? 'Reprendre l’échauffement' : 'S’échauffer d’abord, 5 min', 'echauffer', `data-id="${d.id}"`, 'simple') : '';
  return `<section class="jour ${chaud ? 'avec-chaud' : ''}">${mannequin(s.ex[i].n)}<h1 class="enorme">${SEANCES[d.id].nom}</h1>
    <p class="duree">${d.type === 'faite' ? `Terminée, ${pluriel(n, 'série')}` : `${dureeEstimee(s.ex.map(x => x.p), s.wk)} min`}<span>Semaine ${s.wk} sur 12${aujourdhui ? '' : `, séance du ${dateCourte(s.d)}`}</span></p>
    ${exercices(d)}<div class="lancer">${chaud}${bouton}</div>
    <div class="options">${etiquette('Choisir une autre séance', 'choisir')}${d.type === 'cours' ? etiquette('Terminer la séance', 'finir') : d.type === 'faite' ? etiquette('Reprendre cette séance', 'commencer', `data-id="${d.id}"`) : ''}</div>${avis(d)}
    <details><summary>Consigne de la semaine et échauffement</summary><p>${consigneSemaine(s.wk).texte}</p><p>Avant de commencer : l’échauffement guidé, ou 5 minutes de cardio doux puis 2 séries légères du premier exercice.</p><p>Douleur vive dans une articulation, ou douleur du dos qui descend dans la jambe : arrête l’exercice et consulte si ça dure.</p></details>
    ${suiteRepas()}</section>`;
}
export function choisir() {
  const p = M.programme(), d = duJour(), w = M.semaineActuelle();
  return `<section class="page">${tete('Quelle séance ?')}<ul class="grandes">${Object.entries(p).map(([id, x]) => `<li><button data-a="prendre-seance" data-id="${id}" style="--c:${couleur(id)}" ${d.id === id && d.type !== 'repos' ? 'aria-current="true"' : ''}><b>${x.nom}</b><span>${x.but}, ${dureeEstimee(x.exercices, w)} min</span></button></li>`).join('')}</ul></section>`;
}

/* ---------- la série ---------- */
const puce = (e, k, N) => {
  const x = e.s.ex[e.i], y = x.s[k], pdc = estPoidsDuCorps(x.n);
  return `<button ${y?.ok ? `data-a="corriger" data-j="${k}"` : 'disabled'} class="${y?.ok ? 'ok' : ''}" ${k === e.j ? 'aria-current="step"' : ''} aria-label="Série ${k + 1}${y?.ok ? `, ${valeur(x.n, y)}, corriger` : k < N ? ', à faire' : ''}">${y?.ok ? (pdc ? `${y.r} reps` : `${kilos(y.w)} × ${y.r}`) : `Série ${k + 1}`}</button>`;
};
const boutonValeur = (quoi, v, unite) => { const t = v == null ? '–' : kilos(v); return `<button class="valeur" data-a="taper" data-c="${quoi}" aria-label="${t} ${unite}, toucher pour écrire">${nombre(t, quoi)}<small>${unite}</small></button>`; };
function reglage(quoi, v, unite, moins, plus) {
  return `<div class="regle"><button class="rond" data-pas="${quoi},-1" aria-label="${moins}">−</button>${boutonValeur(quoi, v, unite)}<button class="rond" data-pas="${quoi},1" aria-label="${plus}">+</button></div>`;
}
const quand = (le, d) => !le ? 'Dernière fois' : lundi(le) === decaler(lundi(d), -7) ? 'Semaine dernière' : `Le ${jourMois(le)}`;
/** Le mot et sa raison, jamais l'un sans l'autre. */
export const raisonMot = (c, classe = 'avant') => `<p class="${classe}">${phrase(c).replace(/^(Monte|Garde|Allège)/, '<em class="mot">$1</em>')}</p>`;
/** Tout ce qui est sous le mannequin : c'est la seule partie redessinée d'une série à l'autre. */
export function bas(e, passee) {
  const { s, i, j, corrige } = e, x = s.ex[i], n = x.n, p = M.prescrit(s, i), N = M.nbPrevues(s, i), v = E.saisie(e), c = v.conseil, pdc = estPoidsDuCorps(n), tout = E.toutFait(s) && j >= N && !x.b;
  const premiere = !c.derniere && !faites(x).length, debut = j === 0 && !corrige, pourquoi = debut && !passee ? motif(s.id, n, s.d) : '';
  const avant = c.derniere && E.serieTexte(n, c.derniere, kilos);
  const nb = Math.max(N, x.s.length, j + 1);
  return `<div class="info"><h1>${nom(n)}</h1><p class="ou">${corrige ? `Tu corriges la série ${j + 1}` : majuscule(E.titreSerie(e))} · objectif ${plage(p)} reps</p>
    ${passee ? `<p>Séance du ${dateCourte(s.d)}, sans chrono</p>` : debut && !premiere ? '' : `<p>${E.EFFORT(s.wk, j >= N - 1)}</p>`}
    ${pourquoi ? `<p class="avant">${esc(pourquoi)}</p>` : ''}    ${premiere ? `<p class="avant">${pdc ? c.raison : 'Choisis une charge facile, avec 4 à 5 reps en réserve'}</p>` : avant ? `<p class="avant">${quand(c.le, s.d)} : <b>${avant}</b></p><p class="avant">${s.d === iso() ? 'Aujourd’hui' : 'Prévu'} : ${pdc ? '' : `<b>${kilos(c.charge)} ${unite(n)}</b>, `}vise <b>${c.cibles.join(', ')}</b></p>${debut || c.mot !== 'Garde' ? raisonMot(c) : ''}` : ''}</div>
    <div class="series">${Array.from({ length: nb }, (_, k) => puce(e, k, N)).join('')}</div>
    <p class="aide">Corrige avec ce que tu as vraiment fait</p>
    ${pdc ? '' : reglage('w', v.w, unite(n), 'Moins lourd', 'Plus lourd')}${reglage('r', v.r, 'reps', 'Une répétition de moins', 'Une répétition de plus')}
    ${tout ? `<button class="fort" data-a="${passee ? 'fermer-correction' : 'finir'}">${passee ? 'Terminé' : 'Terminer la séance'}</button>` : `<button class="fort" data-a="fait">${corrige ? 'Enregistrer la correction' : j >= N ? 'Valider une série en plus' : 'Série terminée'}</button>`}
    <div class="gestes">${corrige ? etiquette('Effacer cette série', 'effacer-serie') + etiquette('Ne rien changer', 'sans-corriger') : `${tout ? etiquette('Une série en plus', 'fait') : ''}${propose(n) ? `<a class="lien" href="${lien('fiche', n)}">Voir la fiche</a>` : ''}${faites(x).length || n === x.p.nom && !x.p.alternative ? '' : etiquette(n === x.p.nom ? 'Machine prise' : 'Reprendre l’exercice prévu', 'machine')}`}</div>`;
}
export function serie(cle) {
  const e = cle ? E.lire(cle) : E.enCours(); if (!e) return '';
  return `<section class="serie"><div class="hautserie">${etiquette(cle ? 'Terminé' : 'Quitter', cle ? 'fermer-correction' : 'quitter')}<a class="lien" href="${cle ? lien('passee', cle) : '#seance'}" ${cle ? 'data-remplace' : ''}>Toute la séance</a></div>${mannequin(e.s.ex[e.i].n)}<div class="bas">${bas(e, !!cle)}</div></section>`;
}
/** La séance affichée sur l'écran de saisie : celle en cours, ou celle qu'on corrige. */
export const visee = () => app.ecran === 'corriger' ? E.lire(app.arg) : E.enCours();
export async function pas(quoi, sens) {
  const e = visee(); if (!e) return; const x = e.s.ex[e.i], v = E.saisie(e), p = quoi === 'w' ? M.palier(x.n, M.prescrit(e.s, e.i)) : 1;
  await ecrireSaisie(e, quoi, Math.round(((v[quoi] ?? 0) + sens * p) * 100) / 100, sens);
}
async function ecrireSaisie(e, quoi, n, sens = 1) {
  n = quoi === 'w' ? Math.min(1999, Math.max(0, n)) : Math.min(500, Math.max(1, Math.round(n)));
  const el = $(`.bas .n.${quoi}`), t = quoi === 'w' ? kilos(n) : String(n); if (el) { rouler(el, t, sens, 200); el.closest('button')?.setAttribute('aria-label', `${t}, toucher pour écrire`); }
  await E.saisir(e, { [quoi]: n });
}
const etats = (s, i) => s.ex.map((_, k) => M.complet(s, k) ? 'fait' : k === i ? 'cours' : '');

/* ---------- récompense ---------- */
/** Un disque se charge sur la barre ; un record remplace l'ancien chiffre. Toucher passe. */
export function feter(s, r) {
  const d = document.createElement('div'), x = s.ex[r.exercice], n = etats(s, -1).filter(z => z === 'fait').length; d.className = 'fete';
  const pdc = estPoidsDuCorps(x.n), chiffre = y => pdc ? String(y.r) : kilos(y.w), meme = r.record && !pdc && r.record.nouveau.w === r.record.ancien.w;
  const de = r.record && (meme ? String(r.record.ancien.r) : chiffre(r.record.ancien)), a = r.record && (meme ? String(r.record.nouveau.r) : chiffre(r.record.nouveau));
  d.innerHTML = `${r.plein ? barre(etats(s, -1), r.exercice) : ''}<h2>${r.record ? 'Record' : 'Exercice terminé'}</h2>${r.record ? `<div class="battu">${nombre(de)}<small>${pdc || meme ? 'reps' : unite(x.n)}</small></div>` : ''}<p>${esc(x.n)}</p>${r.plein ? `<p class="gris">${n} sur ${s.ex.length} exercices</p>` : ''}`;
  document.body.append(d); dire(r.record ? `Record battu, ${valeur(x.n, r.record.nouveau)}` : 'Exercice terminé');
  if (!calme()) {
    d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
    for (const g of d.querySelectorAll('.charge')) g.animate([{ transform: `translateX(${g.classList.contains('d') ? 170 : -170}px)`, opacity: 0 }, { transform: 'none', opacity: 1, offset: .7 }, { transform: `translateX(${g.classList.contains('d') ? 5 : -5}px)`, offset: .82 }, { transform: 'none' }], { duration: 640, delay: 140, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
  }
  if (r.record) setTimeout(() => { const el = $('.n', d); if (!el) return; rouler(el, a, 1, 460); if (!calme()) $('.battu', d).animate([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 460, easing: SOUPLE }); }, 620);
  return new Promise(ok => {
    let fini = false; const fin = () => { if (fini) return; fini = true; const z = calme() ? null : d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); (z ? z.finished : Promise.resolve()).then(() => { d.remove(); ok(); }); };
    d.addEventListener('click', ev => { ev.stopPropagation(); fin(); }); setTimeout(fin, r.record ? 2300 : 1500);
  });
}

/* ---------- toute la séance, en cours ou passée ---------- */
export function seance(cle) {
  const e = cle ? E.lire(cle) : E.enCours(); if (!e) return '';
  const { s } = e, p = !!cle;
  return `<section class="page">${tete(p ? SEANCES[s.id].nom : 'Toute la séance', p ? `${majuscule(dateCourte(s.d))}, ${pluriel(totalSeries(s), 'série')}` : `${s.ex.filter((_, k) => M.complet(s, k)).length} sur ${s.ex.length} exercices, semaine ${s.wk}`)}
    ${barre(etats(s, p ? -1 : e.i))}
    <ol class="toute">${s.ex.map((x, i) => { const N = M.nbPrevues(s, i), f = faites(x).length, c = M.prescrit(s, i); return `<li class="${M.complet(s, i) ? 'fait' : ''}"><button class="nomex" data-a="viser" data-i="${i}" ${!p && i === e.i ? 'aria-current="step"' : ''}><b>${nom(x.n)}</b><span>${M.complet(s, i) ? 'Fait' : f ? `${f} sur ${N} séries` : `${N} × ${c.min}-${c.max}, repos ${repos(c.repos)}`}${f && parHaltere(x.n) ? ', kg par haltère' : ''}</span></button>
      ${etat.ordre && !p ? `<div class="gestes">${etiquette('Monter', 'ordre', `data-i="${i}" data-s="-1" ${i ? '' : 'disabled'}`)}${etiquette('Descendre', 'ordre', `data-i="${i}" data-s="1" ${i < s.ex.length - 1 ? '' : 'disabled'}`)}</div>` : f ? `<div class="series">${x.s.map((y, j) => y?.ok ? `<button class="ok" data-a="viser" data-i="${i}" data-j="${j}" aria-label="Corriger la série ${j + 1}">${estPoidsDuCorps(x.n) ? `${y.r} reps` : `${kilos(y.w)} × ${y.r}`}</button>` : '').join('')}</div>` : ''}</li>`; }).join('')}</ol>
    <p class="gris">Touche un exercice pour y aller, une série pour la corriger.</p>
    ${p ? `<div class="gestes">${etiquette('Supprimer cette séance', 'supprimer-seance', `data-k="${cle}"`)}</div>` : `<div class="gestes">${etiquette(etat.ordre ? 'Ordre terminé' : 'Changer l’ordre', 'mode-ordre')}<a class="lien" href="#paliers">Régler les paliers</a></div><button class="fort" data-a="finir">Terminer la séance</button>${etiquette('Abandonner', 'abandonner', '', 'simple')}`}</section>`;
}

/* ---------- bilan ---------- */
/** Le dernier exercice n'a pas de chrono derrière lui : la question attend ici. */
function reserveFinale(cle, s) {
  if (s.d !== iso()) return ''; let i = -1, t = 0; s.ex.forEach((x, k) => { const f = Math.max(0, ...faites(x).map(y => y.t || 0)); if (f > t && M.complet(s, k)) { t = f; i = k; } });
  return i < 0 ? '' : `<h2>Il t’en restait combien ?</h2><p class="gris">Reps possibles en plus, à la fin de ${nom(s.ex[i].n)}</p>${C.reserves(cle, i, s.ex[i].q)}`;
}
export function bilan(cle) {
  const r = lireCle(cle); if (!r) return ''; const s = M.ouvrirSeance(cle), avant = M.seances().filter(x => x.cle !== cle && x.d <= s.d), rec = recordsBattus(s, avant), f = E.prochaineFois(s);
  return `<section class="page bilan">${barre(etats(s, -1))}<h1>${SEANCES[s.id].nom}<br>${s.stop ? 'arrêtée' : 'terminée'}</h1>
    <dl class="chiffres"><div class="large"><dt>Total soulevé</dt><dd>${nombre(gros(volume(s)))}<small>kg</small></dd></div><div><dt>Durée</dt><dd>${nombre(s.min ? String(s.min) : '–')}<small>min</small></dd></div><div><dt>Séries</dt><dd>${nombre(String(totalSeries(s)))}</dd></div></dl>
    <h2>${rec.length ? pluriel(rec.length, 'record') : 'Pas de record cette fois'}</h2>
    ${rec.length ? `<ul class="records">${rec.map(x => `<li><span>${nom(x.nom)}</span><span><s>${valeur(x.nom, x.ancien)}</s><b>${valeur(x.nom, x.nouveau)}</b></span></li>`).join('')}</ul>` : '<p class="gris">On progresse souvent d’une répétition à la fois. Chaque série notée sert à la suivante.</p>'}
    ${reserveFinale(cle, s)}<h2>La prochaine fois</h2>
    ${f.leger ? '<p>Ce sera ta semaine légère : moitié moins de séries, charges baissées de 10 %.</p>' : f.liste.length ? `<ul class="records">${f.liste.map(x => `<li><span>${nom(x.nom)}<small>${phrase(x.c)}</small></span><span><b>${kiloCourt(x.nom, x.c.charge)}</b></span></li>`).join('')}</ul>` : '<p>Mêmes charges, vise une répétition de plus par série.</p>'}
    <div class="gestes"><a class="lien" href="${lien('passee', cle)}">Voir ou corriger les séries</a></div>${attendu() === lundi(s.d) && pret(lundi(s.d)) ? '<p>C’était la dernière séance de ta semaine.</p><a class="simple" href="#dimanche">Voir ta semaine</a>' : ''}<a class="fort" href="#jour">Terminé</a>${suiteRepas()}</section>`;
}

/* ---------- actions ---------- */
const nEst = (n, N) => `${n === 1 ? 'La série faite est gardée' : n ? `Les ${n} séries faites sont gardées` : 'Aucune série n’est faite, rien ne sera noté'}${n && n < N ? `, sur ${N} prévues` : ''}.`;
async function finir(abandon) {
  const e = E.enCours(); if (!e) return; const n = totalSeries(e.s), N = e.s.ex.reduce((t, _, i) => t + M.nbPrevues(e.s, i), 0);
  const v = await demander(abandon ? 'Abandonner la séance ?' : 'Terminer la séance ?', nEst(n, N), [['oui', abandon ? 'Abandonner' : 'Terminer', 'fort'], ['non', 'Continuer la séance']]);
  if (v !== 'oui') return; etat.ordre = false;
  if (await E.terminer(e, abandon)) app.aller(lien('bilan', e.cle)); else { annoncer('Séance fermée, sans série.'); app.aller('#jour'); }
}
export const ACTIONS = {
  choisir: async () => { if (E.enCours()) { const v = await demander('Une séance est en cours', 'Termine-la avant d’en choisir une autre. Les séries faites sont gardées.', [['finir', 'Terminer la séance', 'fort'], ['non', 'Continuer la séance']]); return v === 'finir' ? finir() : v && app.aller('#serie'); } app.aller('#choisir'); },
  'prendre-seance': async d => { await poserMeta({ choix: { jour: iso(), id: d.id } }); app.aller('#jour'); },
  commencer: async d => { preparerSon(); await E.commencer(d.id); app.aller('#serie'); },
  reprendre: () => { C.agrandir(); app.aller('#serie'); },
  agrandir: () => { C.agrandir(); app.aller('#serie'); },
  quitter: () => app.aller('#jour'),
  finir: () => finir(false), abandonner: () => finir(true),
  async fait(d, b) {
    const p = app.ecran === 'corriger', e = visee(); if (!e) return; if (!p) preparerSon();
    const r0 = b.getBoundingClientRect(), r = await E.valider(e, !p);
    if (r.manque) { annoncer(r.manque === 'kg' ? 'Indique d’abord ta charge avec + ou en touchant le chiffre.' : 'Indique d’abord tes répétitions.'); return; }
    if (r.echec) return;
    if (p) { if (r.corrige) return app.retour(); return app.rendre(); }
    app.rendre();
    if (r.plein || r.record) await feter(lireCle(e.cle), r);
    if (r.fini && r.plein) {
      const v = await demander('Toutes les séries sont faites', 'Tu peux terminer, ou ajouter une série.', [['oui', 'Terminer la séance', 'fort'], ['non', 'Ajouter une série']]);
      if (v === 'oui') { const x = E.enCours(); if (await E.terminer(x)) app.aller(lien('bilan', x.cle)); }
      return;
    }
    if (!r.corrige) C.eclore(r0, r.plein ? { cle: e.cle, i: r.exercice } : null);
  },
  corriger: async d => { const e = visee(); await E.aller(e, e.i, +d.j); app.rendre(); },
  'sans-corriger': async () => { const e = visee(); delete e.s.ex[e.i].b; await E.aller(e, e.i); if (app.ecran === 'corriger') app.retour(); else app.rendre(); },
  'effacer-serie': async () => { await E.annulerSerie(visee()); annoncer('Série effacée.'); app.rendre(); },
  machine: async () => { const e = visee(); if (await E.machinePrise(e)) { app.rendre(); annoncer(`Maintenant : ${visee().s.ex[e.i].n}`); } else annoncer('Efface d’abord les séries déjà faites sur cet exercice.'); },
  viser: async d => { const p = app.ecran === 'passee', e = p ? E.lire(app.arg) : E.enCours(); await E.aller(e, +d.i, d.j != null ? +d.j : null); app.aller(p ? lien('corriger', e.cle) : '#serie'); },
  ordre: async d => { await E.deplacer(E.enCours(), +d.i, +d.s); app.rendre(); },
  'mode-ordre': () => { etat.ordre = !etat.ordre; app.rendre(); },
  'fermer-correction': () => app.retour(),
  /** Le chiffre devient un champ : le clavier s'ouvre. */
  taper: (d, b) => {
    const e = visee(), v = E.saisie(e)[d.c], i = document.createElement('input'); i.inputMode = d.c === 'w' ? 'decimal' : 'numeric'; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.className = 'tape'; i.value = v == null ? '' : kilos(v); i.setAttribute('aria-label', d.c === 'w' ? 'Poids en kg' : 'Répétitions');
    b.replaceWith(i); i.focus(); i.select();
    i.addEventListener('input', () => { const n = lireNombre(i.value); if (n != null && (d.c === 'w' || n >= 1)) E.saisir(visee(), { [d.c]: d.c === 'r' ? Math.min(500, Math.round(n)) : n }); }); // gardé à chaque frappe
    i.addEventListener('keydown', ev => { if (ev.key === 'Enter') i.blur(); }); i.addEventListener('blur', () => { if (!i.isConnected) return; const e2 = visee(), g = document.createElement('div'); g.innerHTML = boutonValeur(d.c, E.saisie(e2)[d.c], d.c === 'w' ? unite(e2.s.ex[e2.i].n) : 'reps'); i.replaceWith(g.firstChild); }, { once: true });
  },
  'veille-vue': async () => { await poserMeta({ veilleVue: 1 }); app.rendre(); },
  // chrono
  'chrono-fiche': () => { const n = C.nomChrono(); C.reduire(); if (n) app.aller(lien('fiche', n)); },
  reserve: async d => { const q = await E.noterReserve(d.k, +d.i, +d.v); for (const b of document.querySelectorAll('[data-v][data-reserve]')) b.setAttribute('aria-pressed', String(+b.dataset.v === q)); },
  'chrono-reduire': () => C.reduire(),
  plus30: () => C.plus30(), passer: () => C.finirRepos(false),
};
