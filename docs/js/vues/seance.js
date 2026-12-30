// La séance : un exercice à la fois, deux grands réglages, un bouton.
import { SEANCES, parHaltere } from '../data/programme.js';
import { consigneSemaine, estAssiste, estPoidsDuCorps } from '../logique/progression.js';
import { faites, volume, totalSeries, recordsBattus, duree } from '../logique/suivi.js';
import { iso, dateCourte } from '../logique/dates.js';
import { fr, milliers } from '../logique/nombres.js';
import { dureeEstimee, propose } from '../logique/programme.js';
import * as M from '../modele.js';
import { lireCle } from '../stockage.js';
import { veille, horsLigne } from '../appareil.js';
import { barre, couleurDisque, IC } from '../dessin.js';
import { esc, lien, repos } from './commun.js';

export const etat = { cle: null, i: 0, j: 0, w: null, r: null, choix: false, revoir: false, nouveau: -1, pal: false };

const prochaine = (s, i) => { for (let j = 0; ; j++) if (!s.ex[i].s[j]?.ok) return j; };
/** Prépare les valeurs affichées : déjà saisies, sinon celles de la série d'avant, sinon le conseil. */
export function viser(i, j) {
  const s = M.ouvrirSeance(etat.cle), x = s.ex[i];
  etat.i = i; etat.j = j ?? prochaine(s, i); etat.pal = false;
  const c = M.conseil(etat.cle, s, i), y = x.s[etat.j], avant = x.s[etat.j - 1];
  etat.w = y?.ok ? y.w : avant?.ok ? avant.w : c.charge;
  etat.r = y?.ok ? y.r : c.reps;
}
export function ouvrir(cle) {
  if (etat.cle === cle) return;
  Object.assign(etat, { cle, choix: false, revoir: false, nouveau: -1 });
  const s = M.ouvrirSeance(cle), i = s.ex.findIndex((_, k) => !M.complet(s, k));
  viser(Math.max(0, i));
}
const etats = s => s.ex.map((_, i) => M.complet(s, i) ? 'fait' : i === etat.i ? 'cours' : '');

function choix(s) {
  return `<div class="choix">${Object.entries(M.programme()).map(([id, x]) => `<button data-a="choisir" data-id="${id}" ${id === s.id ? 'aria-current="true"' : ''}><b>${x.nom}</b><span>${x.but}<small>environ ${dureeEstimee(x.exercices, M.semaineActuelle())} min</small></span></button>`).join('')}</div>`;
}
export function bilan(s) {
  const avant = M.seances().filter(x => x.cle !== etat.cle && x.d <= s.d), rec = recordsBattus(s, avant);
  return `<main class="bilan"><h2>Séance terminée</h2>
  <dl class="chiffres"><div><dt>Durée</dt><dd>${s.min ?? '–'}<small> min</small></dd></div><div><dt>Séries</dt><dd>${totalSeries(s)}</dd></div><div class="large"><dt>Volume soulevé</dt><dd>${milliers(volume(s))}<small> kg</small></dd></div></dl>
  <section><h3>${rec.length ? `${rec.length} record${rec.length > 1 ? 's' : ''} battu${rec.length > 1 ? 's' : ''}` : 'Pas de record cette fois'}</h3>
  ${rec.length ? `<ul class="records">${rec.map(r => `<li><span>${esc(r.nom)}</span><b>${valeur(r.nom, r.nouveau)}</b><small>avant : ${valeur(r.nom, r.ancien)}</small></li>`).join('')}</ul>` : '<p class="doux">Normal : on progresse souvent d’une rep à la fois. Chaque série notée sert à la suivante.</p>'}</section>
  <button class="large" data-a="revoir">Voir ou corriger la séance</button></main>`;
}
export const valeur = (n, y) => estPoidsDuCorps(n) ? `${y.r} reps` : `${fr(y.w)} kg × ${y.r}`;

function avis(s, passee) {
  if (passee) return `<p class="info">Tu modifies la séance du <b>${dateCourte(s.d)}</b>. Le minuteur est coupé.</p>`;
  const a = [];
  if (!M.jourPlan(iso()).seance && !totalSeries(s)) a.push('<p class="info"><b>Aujourd’hui, c’est repos.</b> Voici ta prochaine séance, si tu veux l’avancer.</p>');
  if (M.sauvegardeEnRetard() && !totalSeries(s)) a.push(`<p class="info alerte"><b>Pense à ta sauvegarde.</b> Elle date de plus d’une semaine. <a href="${lien('suivi', 'donnees')}">Sauvegarder</a></p>`);
  if (veille.etat === 'impossible' && !M.metaVeille()) a.push('<div class="info"><b>Ton iPhone ne laisse pas l’app garder l’écran allumé.</b><p>Ouvre Réglages, puis Luminosité et affichage, puis Verrouillage automatique, et choisis 5 minutes pour la séance. Le temps de repos restera juste, même après un verrouillage.</p><button data-a="veille-vue">J’ai compris</button></div>');
  return a.join('');
}

export function vue(passee) {
  const s = M.ouvrirSeance(etat.cle), p = SEANCES[s.id], i = etat.i, ex = M.prescrit(s, i), x = s.ex[i], nom = x.n;
  const fini = s.done && !etat.revoir, pdc = estPoidsDuCorps(nom), as = estAssiste(nom), N = M.nbPrevues(s, i), c = M.conseil(etat.cle, s, i);
  const faits = s.ex.filter((_, k) => M.complet(s, k)).length, corrige = !!x.s[etat.j]?.ok, nb = Math.max(N, x.s.length, etat.j + 1);
  const tete = `<header class="tete seance"><button class="titre" data-a="choix" aria-expanded="${etat.choix}" ${passee ? 'disabled' : ''}><h1>${p.nom}</h1>${passee ? '' : IC.bas}</button><p><b>${faits}/${s.ex.length}</b> · semaine ${s.wk}</p>${barre(etats(s), etat.nouveau)}</header>`;
  if (etat.choix) return { html: tete + `<main>${choix(s)}</main>`, dock: '' };
  if (fini) return { html: tete + bilan(s), dock: '' };

  const memeCharge = c.derniere?.every(y => y.w === c.derniere[0].w);
  const dern = c.derniere && (pdc ? c.derniere.map(y => y.r).join(', ') + ' reps' : memeCharge ? `${fr(c.derniere[0].w)} kg × ${c.derniere.map(y => y.r).join(', ')}` : c.derniere.map(y => `${fr(y.w)} × ${y.r}`).join(', '));
  const html = `${tete}<main>${avis(s, passee)}
  <section class="exo" style="--c:${couleurDisque(i)}">
    <div class="exo-t"><h2>${esc(nom)}</h2>${propose(nom) ? `<a class="bouton" href="${lien('fiche', nom)}">Fiche</a>` : ''}</div>
    <p class="doux sous">${N} séries de ${ex.min} à ${ex.max} reps · repos ${repos(ex.repos)}</p>
    <div class="conseil">${c.derniere ? `<div><span>Dernière fois</span><b>${dern}</b></div><div><span>Aujourd’hui</span><b>${c.charge != null ? `${fr(c.charge)} kg${as ? ' d’aide' : ''} × ${c.reps}` : `${c.reps} reps`}</b></div>` : ''}${faites(x).length && c.derniere ? '' : `<p>${c.raison}</p>`}</div>
    <ol class="series">${Array.from({ length: nb }, (_, j) => { const y = x.s[j]; return `<li><button data-a="serie" data-j="${j}" class="${y?.ok ? 'ok' : ''}" ${j === etat.j ? 'aria-current="step"' : ''} aria-label="Série ${j + 1}${y?.ok ? ', faite' : ''}">${y?.ok ? `<b>${pdc ? y.r : fr(y.w)}</b><small>${pdc ? 'reps' : '× ' + y.r}</small>` : `<b>${j + 1}</b><small>${j === etat.j ? 'en cours' : 'à faire'}</small>`}</button></li>`; }).join('')}</ol>
    <div class="regles ${pdc ? 'seul' : ''}">
      ${pdc ? '' : `<div class="regle"><label for="kg">${as ? 'kg d’aide' : parHaltere(nom) ? 'kg par haltère' : 'kg'}</label><input id="kg" data-champ="w" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="–" value="${etat.w == null ? '' : fr(etat.w)}"><div><button data-a="pas" data-c="w" data-s="-1" aria-label="Moins de kg">${IC.moins}</button><button data-a="pas" data-c="w" data-s="1" aria-label="Plus de kg">${IC.plus}</button></div></div>`}
      <div class="regle"><label for="rp">reps</label><input id="rp" data-champ="r" inputmode="numeric" autocomplete="off" enterkeyhint="done" value="${etat.r ?? ''}"><div><button data-a="pas" data-c="r" data-s="-1" aria-label="Moins de reps">${IC.moins}</button><button data-a="pas" data-c="r" data-s="1" aria-label="Plus de reps">${IC.plus}</button></div></div>
    </div>
    ${as ? '<p class="doux">Ici, moins d’aide = plus dur.</p>' : ''}
    <div class="actions">${corrige ? '<button data-a="annuler">Annuler cette série</button>' : ''}
      ${nom === ex.nom && !ex.alternative ? '' : `<button data-a="alternative">${nom === ex.nom ? `Machine prise<small>${esc(ex.alternative)}</small>` : `Revenir à<small>${esc(ex.nom)}</small>`}</button>`}
      ${pdc ? '' : `<button data-a="palier">Palier<small>${fr(M.palier(nom, ex))} kg</small></button>`}</div>
    ${etat.pal ? `<div class="info"><label for="pal"><b>Plus petit écart possible sur ta machine ou tes haltères</b></label><div class="ligne"><input id="pal" inputmode="decimal" autocomplete="off" value="${fr(M.palier(nom, ex))}"><span>kg</span><button class="fort" data-a="palier-ok">Garder</button></div></div>` : ''}
  </section>
  <section><h3>La séance</h3><p class="doux">Environ ${dureeEstimee(s.ex.map(z => z.p), s.wk)} min avec l’échauffement</p>
    <ol class="liste">${s.ex.map((z, k) => `<li><button data-a="exo" data-i="${k}" ${k === i ? 'aria-current="true"' : ''}><i class="disque ${M.complet(s, k) ? 'ok' : ''}" style="--c:${couleurDisque(k)}"></i><span>${esc(z.n)}</span><b>${faites(z).length}/${M.nbPrevues(s, k)}</b></button></li>`).join('')}</ol>
    <p class="info"><b>Semaine ${s.wk}.</b> ${consigneSemaine(s.wk).texte}</p>
    <details><summary>Échauffement et sécurité</summary><p>Avant de commencer : 5 minutes de cardio doux, puis 2 séries légères du premier exercice. « En réserve » = les reps propres que tu pourrais encore faire.</p><p>Douleur vive dans une articulation, ou douleur du dos qui descend dans la jambe : arrête l’exercice et consulte si ça dure.</p></details>
    <button class="large" data-a="terminer">${passee ? 'Fermer' : 'Terminer la séance'}</button>
    <p class="reseau ${horsLigne.pret ? 'oui' : ''}">${horsLigne.pret ? 'Coach marche sans réseau' : 'Téléchargement pour l’usage sans réseau en cours'}</p>
  </section></main>`;
  const tout = faits === s.ex.length;
  const dock = corrige ? `<button class="valider" data-a="valider">Corriger la série ${etat.j + 1}</button>` : tout && etat.j >= N ? `<button class="valider" data-a="terminer">${passee ? 'Fermer' : 'Terminer la séance'}</button>` : `<button class="valider" data-a="valider">${etat.j >= N ? 'Valider une série en plus' : `Valider la série ${etat.j + 1}`}</button>`;
  return { html, dock };
}

/** Enregistre la série affichée. Retourne ce qui vient de se passer. */
export async function valider(passee) {
  const s = M.ouvrirSeance(etat.cle), i = etat.i, x = s.ex[i], pdc = estPoidsDuCorps(x.n), corrige = !!x.s[etat.j]?.ok, avant = M.complet(s, i), t = Date.now();
  if (!pdc && etat.w == null) return { manque: 'kg' };
  if (!etat.r) return { manque: 'rp' };
  for (let q = 0; q < etat.j; q++) x.s[q] ||= {};
  x.s[etat.j] = { w: pdc ? 0 : etat.w, r: etat.r, ok: 1, ...(passee ? {} : { t: corrige ? x.s[etat.j].t || t : t }) };
  if (!passee) s.t0 ||= t;
  if (!await M.poser(etat.cle, s)) return { echec: true };
  const plein = !avant && M.complet(s, i);
  etat.nouveau = plein ? i : -1;
  const suivant = plein ? [...s.ex.keys()].map(k => (i + 1 + k) % s.ex.length).find(k => !M.complet(s, k)) : i;
  viser(suivant ?? i);
  return { ok: true, corrige, repos: M.prescrit(s, i).repos, change: suivant !== i };
}
export async function annuler() { const s = M.ouvrirSeance(etat.cle); s.ex[etat.i].s[etat.j] = {}; await M.poser(etat.cle, s); viser(etat.i); }
export async function alternative() {
  const s = M.ouvrirSeance(etat.cle), x = s.ex[etat.i], ex = x.p;
  if (faites(x).length || (x.n === ex.nom && !ex.alternative)) return false;
  x.n = x.n === ex.nom ? ex.alternative : ex.nom; x.s = [];
  await M.poser(etat.cle, s); viser(etat.i); return true;
}
export async function terminer() {
  const s = M.ouvrirSeance(etat.cle);
  if (!totalSeries(s)) return false;
  if (!s.done) { s.min = duree(s, Date.now()) ?? undefined; s.done = 1; if (s.min == null) delete s.min; await M.poser(etat.cle, s); }
  etat.revoir = false; etat.nouveau = -1; return true;
}
export const existe = () => !!lireCle(etat.cle);
