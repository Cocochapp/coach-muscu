import { SEANCES } from '../data/programme.js';
import { MUSCLES } from '../data/fiches.js';
import { tendance, avisPoids, totalSeries, volume, faites, meilleure, seriesParMuscle, semaines } from '../logique/suivi.js';
import { estPoidsDuCorps, estAssiste } from '../logique/progression.js';
import { OBJECTIF_MAX, OBJECTIF_MIN } from '../logique/calories.js';
import { iso, dateCourte, jourMois, lundi, decaler } from '../logique/dates.js';
import { fr, milliers } from '../logique/nombres.js';
import { muscles } from '../logique/programme.js';
import * as M from '../modele.js';
import { meta } from '../stockage.js';
import { blocVideos } from '../videos.js';
import { horsLigne, veille, estInstallee } from '../appareil.js';
import { courbe, IC } from '../dessin.js';
import { esc, lien, entete, onglets } from './commun.js';
import { valeur } from './seance.js';

export const etat = { exo: '', lundi: null, suppr: '', coller: false };
export function vue(sous) {
  const l = { poids, charges, seances: hist, donnees }, v = l[sous] ? sous : 'poids';
  return entete('Suivi', 'Poids, charges et historique') + `<main>${onglets('suivi', v, [['poids', 'Poids'], ['charges', 'Charges'], ['seances', 'Séances'], ['donnees', 'Données']])}${l[v]()}</main>`;
}
function poids() {
  const p = M.pesees(), t = tendance(p), a = avisPoids(t), k = M.reglages().kcal;
  const conseil = { lent: ['C’est un peu lent.', 150, k < OBJECTIF_MAX], rapide: ['C’est un peu rapide.', -150, k > OBJECTIF_MIN], bon: ['Tu es dans le bon rythme, ne change rien.'] }[a];
  return `<form class="pesee" data-f="poids"><label for="kgc">Ton poids ce matin</label><div class="ligne"><input id="kgc" inputmode="decimal" autocomplete="off" placeholder="${p.length ? fr(p.at(-1).v) : '–'}"><span>kg</span><button class="fort">Enregistrer</button></div></form>
  <p class="doux">À jeun, environ 3 fois par semaine. Regarde la tendance, pas le chiffre du jour.</p>
  <section class="tendance"><span class="doux">Tendance par semaine</span>${t == null ? '<b class="gros">–</b><p>Il faut 4 pesées sur au moins 10 jours. Objectif : 200 à 300 g par semaine.</p>' : `<b class="gros">${t < 0 ? '−' : '+'}${Math.round(Math.abs(t) * 100) * 10} g</b><p>${conseil[0]} Objectif : 200 à 300 g.</p>${conseil[1] ? conseil[2] ? `<button class="fort" data-a="kcal" data-n="${conseil[1]}">${conseil[1] > 0 ? 'Ajouter' : 'Enlever'} 150 kcal par jour</button>` : '<p>Tu es déjà à la limite de l’objectif calories de l’app.</p>' : ''}`}</section>
  ${p.length ? courbe(p.map(x => ({ d: x.d, v: x.v, texte: `${dateCourte(x.d)} : ${fr(x.v)} kg` })), { titre: 'Poids du corps', objectif: j => p[0].v + j / 7 * .25 }) : ''}
  <section><h3>Tes pesées</h3><ul class="hist">${p.slice(-20).reverse().map(x => `<li><span>${dateCourte(x.d)}</span><b>${fr(x.v)} kg</b>${suppr('w-' + x.d)}</li>`).join('') || '<li class="doux">Aucune pesée.</li>'}</ul></section>`;
}
const suppr = k => `<button data-a="supprimer" data-k="${k}">${etat.suppr === k ? 'Confirmer ?' : 'Supprimer'}</button>`;
function charges() {
  const s = M.seances(), noms = [...new Set(s.flatMap(x => x.ex.filter(z => faites(z).length).map(z => z.n)))].sort((a, b) => a.localeCompare(b, 'fr'));
  if (!noms.length) return '<p class="info"><b>Rien à montrer pour l’instant.</b> Valide ta première série, et tes charges apparaîtront ici.</p>';
  if (!noms.includes(etat.exo)) etat.exo = noms[0];
  const n = etat.exo, pdc = estPoidsDuCorps(n), sem = semaines(n, s), pts = s.flatMap(x => x.ex.filter(z => z.n === n && faites(z).length).map(z => { const y = meilleure(n, faites(z)); return { d: x.d, v: pdc ? y.r : y.w, texte: `${dateCourte(x.d)} : ${valeur(n, y)}` }; }));
  return `<select id="exo" aria-label="Exercice">${noms.map(x => `<option ${x === n ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
  ${estAssiste(n) ? '<p class="doux">Aide en kg : plus la courbe descend, plus tu es fort.</p>' : ''}${courbe(pts, { titre: n, unite: pdc ? 'reps' : 'kg' })}
  <table><caption>Meilleure séance de chaque semaine</caption><thead><tr><th>Semaine du</th><th>${pdc ? '' : estAssiste(n) ? 'Aide' : 'Poids'}</th><th>Reps</th></tr></thead><tbody>${sem.map(x => `<tr><td>${jourMois(x.lundi)}</td><td>${pdc ? '' : fr(x.top.w) + ' kg'}</td><td>${x.series.map(y => y.r).join(', ')}</td></tr>`).join('')}</tbody></table>
  <section><h3>Tes records</h3><ul class="hist">${noms.map(x => { let q; for (const z of s) for (const e of z.ex) if (e.n === x) { const m = meilleure(x, faites(e)); if (m && (!q || meilleure(x, [q.m, m]) === m && (m.w !== q.m.w || m.r !== q.m.r))) q = { m, d: z.d }; } return `<li><span>${esc(x)}<small>${jourMois(q.d)}</small></span><b>${valeur(x, q.m)}</b></li>`; }).join('')}</ul></section>`;
}
function hist() {
  const s = M.seances(), l0 = etat.lundi || lundi(iso()), t = seriesParMuscle(s.filter(x => lundi(x.d) === l0), muscles), max = Math.max(10, ...Object.values(t));
  return `<div class="jour"><button class="rond" data-a="semaine-m" data-n="-7" aria-label="Semaine précédente">${IC.retour}</button><b>${l0 === lundi(iso()) ? 'Cette semaine' : 'Semaine du ' + jourMois(l0)}</b><button class="rond" data-a="semaine-m" data-n="7" aria-label="Semaine suivante">${IC.suite}</button></div>
  <section><h3>Séries par muscle</h3>${Object.keys(t).length ? `<ul class="barres">${Object.entries(t).sort((a, b) => b[1] - a[1]).map(([m, n]) => `<li><span>${MUSCLES[m]}</span><i><u style="width:${n / max * 100}%"></u></i><b>${fr(n)}</b></li>`).join('')}</ul><p class="doux">Un muscle secondaire compte pour une demi-série.</p>` : '<p class="doux">Aucune série cette semaine.</p>'}</section>
  <section><h3>Tes séances</h3><ul class="hist">${s.slice(-60).reverse().map(x => `<li><a href="${lien('passee', x.cle)}"><span><strong>${SEANCES[x.id].nom}</strong> ${dateCourte(x.d)}<small>${totalSeries(x)} série${totalSeries(x) > 1 ? 's' : ''} · ${milliers(volume(x))} kg${x.min ? ` · ${x.min} min` : ''}</small></span></a>${suppr(x.cle)}</li>`).join('') || '<li class="doux">Aucune séance.</li>'}</ul></section>
  <section><h3>Ajouter une séance oubliée</h3><form class="oubli" data-f="oubli"><input type="date" id="od" max="${iso()}" value="${decaler(iso(), -1)}" aria-label="Date"><select id="os" aria-label="Séance">${Object.entries(SEANCES).map(([i, x]) => `<option value="${i}">${x.nom}</option>`).join('')}</select><button>Remplir</button></form></section>`;
}
function donnees() {
  const m = meta(), th = m.theme || 'auto';
  return `<section><h3>Sauvegarde</h3><p>Tes données sont uniquement sur ce téléphone. ${m.sauvegarde ? `Dernière sauvegarde : <b>${dateCourte(iso(new Date(m.sauvegarde)))}</b>.` : '<b>Aucune sauvegarde pour l’instant.</b>'}</p><button class="fort large" data-a="exporter">Sauvegarder dans un fichier</button><p class="doux">Choisis « Enregistrer dans Fichiers ». Coach te le rappelle chaque semaine.</p></section>
  <section><h3>Récupérer des données</h3><label class="bouton large" for="fichier">Ouvrir un fichier de sauvegarde</label><input type="file" id="fichier" class="cache" accept=".json,.txt,application/json,text/plain"><button class="large" data-a="coller" aria-expanded="${etat.coller}">Coller le texte de l’ancienne version</button>${etat.coller ? '<textarea id="texte" rows="5" placeholder="Colle ici le texte de « Copier mes données »" aria-label="Texte à importer"></textarea><button class="fort large" data-a="importer">Importer ce texte</button>' : ''}<p class="doux">Rien n’est effacé : pour chaque élément, la version la plus récente est gardée.</p></section>
  <section><h3>État de l’app</h3><ul class="etats"><li class="${horsLigne.pret ? 'oui' : 'non'}">${horsLigne.pret ? 'Utilisable sans réseau' : 'Pas encore prêt sans réseau. Garde l’app ouverte avec du réseau.'}</li><li class="${estInstallee() ? 'oui' : 'non'}">${estInstallee() ? 'Installée sur l’écran d’accueil' : 'Ouverte dans le navigateur, pas encore installée'}</li><li class="${veille.etat === 'impossible' ? 'non' : 'oui'}">${{ impossible: 'Écran allumé : impossible ici. Règle le verrouillage automatique sur 5 minutes.', actif: 'Écran gardé allumé pendant la séance', inconnu: 'Écran allumé : vérifié à ta première série' }[veille.etat]}</li></ul><div class="bloc-videos">${blocVideos()}</div></section>
  <section><h3>Apparence</h3><div class="puces">${[['auto', 'Comme l’iPhone'], ['clair', 'Clair'], ['sombre', 'Sombre']].map(([k, n]) => `<button data-a="theme" data-t="${k}" aria-pressed="${k === th}">${n}</button>`).join('')}</div></section>
  <p class="doux">Ces conseils visent un sportif en bonne santé. Les calories sont des estimations : ta balance a le dernier mot.</p>`;
}
