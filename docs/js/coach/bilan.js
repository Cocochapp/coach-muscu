// Le bilan de la semaine : un résumé, deux questions, et un texte à copier. Rien n'est envoyé.
import { SEANCES, parHaltere } from '../data/programme.js';
import { ZONES, INTENSITES, exercicesSemaine, moyenneRepas } from '../logique/bilan.js';
import { tendance, faites, totalSeries, volume } from '../logique/suivi.js';
import { iso, lundi, decaler, jourMois, dateCourte, jourSemaine, JOURS_LONGS } from '../logique/dates.js';
import { PING } from '../logique/semaine.js';
import * as M from '../modele.js';
import { lireCle } from '../stockage.js';
import * as E from './encours.js';
import { bilanJour } from './repas.js';
import { app, $, esc, lien, nom, nombre, gros, kilos, pluriel, etiquette, tete, annoncer } from './base.js';

const etat = { l0: null };
const vu = () => etat.l0 || lundi(iso());
export const remettre = () => { etat.l0 = null; };
const valeur = (n, y) => E.enTexte(n, y, kilos);
const signe = t => `${t < 0 ? '−' : '+'}${Math.round(Math.abs(t) * 100) * 10} g`;

function donnees(l0) {
  const jours = Array.from({ length: 7 }, (_, i) => decaler(l0, i)), fin = jours[6], auj = iso(), toutes = M.seances(), s = toutes.filter(x => x.d >= l0 && x.d <= fin), plan = M.semaineDe(l0);
  const rep = moyenneRepas(jours.filter(j => j <= auj).map(j => { const b = bilanJour(j); return { kcal: b.pris.kcal, prot: b.pris.prot, repas: Object.values(b.e).filter(Boolean).length }; }));
  const p = M.pesees().filter(x => x.d <= fin);
  return { l0, fin, s, prevues: plan.plan.filter(Boolean).length, ex: exercicesSemaine(toutes, l0), rep, pesees: p.filter(x => x.d >= l0), dernier: p.at(-1), t: tendance(p), ping: jours.map((j, i) => [i, plan.ping[i]]).filter(x => x[1]), wk: M.semaineActuelle(l0 <= auj && auj <= fin ? auj : fin), r: lireCle('b-' + l0) || {} };
}
const liste = l => `<ul class="records">${l.map(x => `<li><a href="${lien('charges', x.nom)}">${nom(x.nom)}</a><span>${x.avant && x.etat !== 'egal' ? `<s>${valeur(x.nom, x.avant)}</s>` : ''}<b>${valeur(x.nom, x.apres)}</b></span></li>`).join('')}</ul>`;
const choix = (l, actif, champ) => `<div class="reponses" role="group">${l.map(([k, n]) => `<button data-a="ressenti" data-c="${champ}" data-v="${k}" aria-pressed="${String(actif) === String(k)}">${n}</button>`).join('')}</div>`;

export function bilanSemaine() {
  const d = donnees(vu()), { s, ex, rep, r } = d, de = e => ex.filter(x => x.etat === e && !x.stagne), haut = de('progres'), stagne = ex.filter(x => x.stagne), egal = de('egal'), bas = de('recul'), neuf = de('premiere'), leger = de('leger');
  const bloc = (titre, l, note = '') => l.length ? `<h2>${titre}</h2>${note ? `<p class="gris">${note}</p>` : ''}${liste(l)}` : '';
  return `<section class="page semaine-bilan">${tete('Bilan de la semaine', `Du ${jourMois(d.l0)} au ${jourMois(d.fin)}, semaine ${d.wk} sur 12`)}
    <div class="gestes">${etiquette('Semaine d’avant', 'bilan-semaine', 'data-n="-7"')}${d.l0 < lundi(iso()) ? etiquette('Semaine d’après', 'bilan-semaine', 'data-n="7"') : ''}</div>
    <dl class="chiffres"><div class="large"><dt>${s.length > 1 ? 'Séances faites' : 'Séance faite'}</dt><dd>${nombre(String(s.length))}<small>sur ${d.prevues} prévues</small></dd></div>
      <div><dt>Calories par jour</dt><dd>${nombre(rep ? gros(rep.kcal) : '–', 'moyen')}</dd></div><div><dt>Protéines par jour</dt><dd>${nombre(rep ? String(rep.prot) : '–', 'moyen')}<small>g</small></dd></div></dl>
    <p class="gris">${rep ? `Moyenne sur ${pluriel(rep.jours, 'jour')}, avec ${rep.repas} repas notés mangés.` : 'Touche « J’ai mangé » dans Repas pour avoir ta moyenne.'}</p>
    ${bloc('En progrès', haut)}${bloc('Ça stagne', stagne, 'Trois séances sans mieux faire. Regarde ton sommeil, tes repas et ta technique avant de forcer.')}${bloc('Pareil que la dernière fois', egal)}${bloc('En baisse', bas)}${bloc('Première fois', neuf)}${bloc('Semaine légère', leger)}
    ${s.length ? '' : '<p>Aucune séance notée cette semaine.</p>'}
    <h2>Poids</h2><p>${d.dernier ? `<b>${kilos(d.dernier.v)} kg</b>, pesée du ${jourMois(d.dernier.d)}</p><p>${d.t == null ? 'Il faut 4 pesées sur au moins 10 jours pour une tendance.' : `Tendance : ${signe(d.t)} par semaine, pour un objectif de 200 à 300 g.`}` : 'Aucune pesée pour l’instant.'}</p>
    <h2>Ping</h2><p>${d.ping.length ? d.ping.map(([i, v]) => `${JOURS_LONGS[i][0].toUpperCase() + JOURS_LONGS[i].slice(1)} : ${PING[v].toLowerCase()}`).join('<br>') : 'Aucun ping noté cette semaine.'}</p>
    <h2>Ton énergie, de 1 à 5</h2>${choix([1, 2, 3, 4, 5].map(k => [k, k]), r.e, 'e')}<p class="legende"><span>À plat</span><span>En pleine forme</span></p>
    <h2>Une douleur ?</h2>${choix([['non', 'Aucune'], ...Object.entries(ZONES)], r.z, 'z')}${r.z && r.z !== 'non' ? `<p class="ou">Intensité</p>${choix(Object.entries(INTENSITES), r.n, 'n')}${r.n === 3 ? '<p>Douleur vive : arrête l’exercice concerné, et consulte si ça dure.</p>' : ''}` : ''}
    <button class="fort" data-a="copier-bilan">Copier pour mon coach</button><p class="gris">Le texte contient toutes tes séries, ton poids et tes réponses. Il est seulement copié, rien n’est envoyé.</p></section>`;
}

/** Texte clair, sans mise en forme, avec toutes les séries. */
export function texteBilan(l0 = vu()) {
  const d = donnees(l0), l = [], titre = t => l.push('', t.toUpperCase()), r = d.r;
  l.push(`BILAN DU ${jourMois(d.l0)} AU ${jourMois(d.fin)}`.toUpperCase(), `Semaine ${d.wk} sur 12 du programme`, `Séances : ${d.s.length} sur ${d.prevues} prévues`);
  titre('Séances');
  for (const s of d.s) {
    l.push('', `${dateCourte(s.d)}, ${SEANCES[s.id].nom}${s.min ? `, ${s.min} min` : ''}, ${pluriel(totalSeries(s), 'série')}, ${gros(volume(s))} kg au total${s.stop ? ', arrêtée avant la fin' : ''}${s.done ? '' : ', pas terminée'}`);
    M.ouvrirSeance(s.cle).ex.forEach((x, i, t) => { const f = faites(x), p = M.prescrit({ ...s, ex: t }, i); l.push(`- ${x.n}${parHaltere(x.n) ? ' (kg par haltère)' : ''}, prévu ${M.nbPrevues({ ...s, ex: t }, i)} × ${p.min}-${p.max} : ${f.length ? f.map(y => valeur(x.n, y)).join(' ; ') : 'pas fait'}`); });
  }
  if (!d.s.length) l.push('Aucune séance notée.');
  titre('Évolution');
  const mots = { progres: 'progrès', egal: 'pareil', recul: 'baisse', premiere: 'première fois', leger: 'semaine légère' };
  for (const x of d.ex) l.push(`- ${x.nom} : ${x.stagne ? 'stagne depuis 3 séances' : mots[x.etat]}${x.avant ? `, ${valeur(x.nom, x.avant)} avant, ${valeur(x.nom, x.apres)} cette semaine` : `, ${valeur(x.nom, x.apres)}`}`);
  if (!d.ex.length) l.push('Rien à comparer.');
  titre('Poids'); l.push(d.pesees.length ? d.pesees.map(p => `${jourMois(p.d)} : ${kilos(p.v)} kg`).join(' ; ') : 'Pas de pesée cette semaine.', d.t == null ? 'Tendance : pas assez de pesées' : `Tendance : ${signe(d.t)} par semaine (objectif 200 à 300 g)`);
  titre('Repas'); l.push(d.rep ? `Moyenne : ${gros(d.rep.kcal)} kcal et ${d.rep.prot} g de protéines par jour, sur ${pluriel(d.rep.jours, 'jour')} et ${d.rep.repas} repas notés` : 'Aucun repas noté.', `Objectif : ${gros(M.reglages().kcal)} kcal par jour`);
  titre('Ping'); l.push(d.ping.length ? d.ping.map(([i, v]) => `${JOURS_LONGS[i]} : ${PING[v].toLowerCase()}`).join(' ; ') : 'Aucun.');
  titre('Ressenti'); l.push(`Énergie : ${r.e ? `${r.e} sur 5` : 'pas de réponse'}`, `Douleur : ${!r.z ? 'pas de réponse' : r.z === 'non' ? 'aucune' : `${ZONES[r.z].toLowerCase()}${r.n ? `, intensité ${INTENSITES[r.n].toLowerCase()}` : ''}`}`);
  return l.join('\n').replace(/\u00a0|\u202f/g, ' ');
}
async function copier(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const z = document.createElement('textarea'); z.value = t; z.readOnly = true; z.className = 'cache'; document.body.append(z); z.select(); z.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch { /* rien */ } z.remove(); return ok;
  }
}
/** Le dimanche, tant que les questions n'ont pas de réponse. */
export const bilanAttendu = () => jourSemaine(iso()) === 6 && !lireCle('b-' + lundi(iso())) && M.seances().some(s => s.d >= lundi(iso()));
export const ACTIONS = {
  'bilan-semaine': d => { const n = decaler(vu(), +d.n); etat.l0 = n > lundi(iso()) ? null : n; app.rendre(); },
  ressenti: async d => {
    const k = 'b-' + vu(), { t, ...v } = lireCle(k) || {}, x = d.c === 'z' ? d.v : +d.v; if (v[d.c] === x) delete v[d.c]; else v[d.c] = x;
    if (!v.z || v.z === 'non') delete v.n; await M.poser(k, Object.keys(v).length ? v : { del: 1 }); app.rendre();
  },
  'copier-bilan': async () => annoncer(await copier(texteBilan()) ? 'Bilan copié. Colle-le où tu veux.' : 'La copie est bloquée ici. Réessaie depuis l’app installée.'),
};
