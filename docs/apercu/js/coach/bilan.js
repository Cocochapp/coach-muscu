// Le bilan de la semaine : un résumé, deux questions, et un texte à copier. Rien n'est envoyé.
import { SEANCES, parHaltere } from '../data/programme.js';
import { RESERVES } from '../data/regles.js';
import { ZONES, moyenneRepas } from '../logique/bilan.js';
import { tendance, faites, totalSeries, volume } from '../logique/suivi.js';
import { estAssiste } from '../logique/progression.js';
import { iso, lundi, decaler, jourMois, dateCourte, JOURS_LONGS } from '../logique/dates.js';
import { PING } from '../logique/semaine.js';
import * as M from '../modele.js';
import * as Aj from '../ajustements.js';
import { lireCle } from '../stockage.js';
import * as E from './encours.js';
import { bilanJour } from './repas.js';
import { app, esc, lien, nom, gros, kilos, pluriel, etiquette, fleche, tete, annoncer } from './base.js';

const etat = { l0: null };
const vu = () => etat.l0 || Aj.semaineAVoir();
export const remettre = () => { etat.l0 = null; };
const signe = t => `${t < 0 ? '−' : '+'}${Math.round(Math.abs(t) * 100) * 10} g`;
const series = (n, l) => E.serieTexte(n, l, kilos);

function donnees(l0) {
  const jours = Array.from({ length: 7 }, (_, i) => decaler(l0, i)), fin = jours[6], auj = iso(), s = M.seances().filter(x => x.d >= l0 && x.d <= fin), plan = M.semaineDe(l0);
  const rep = moyenneRepas(jours.filter(j => j <= auj).map(j => { const b = bilanJour(j); return { kcal: b.pris.kcal, prot: b.pris.prot, repas: Object.values(b.e).filter(Boolean).length }; }));
  const p = M.pesees().filter(x => x.d <= fin);
  const a = Aj.analyse(l0);
  return { l0, fin, s, a, pret: Aj.pret(l0), rep, pesees: p.filter(x => x.d >= l0), dernier: p.at(-1), t: a.tendance ?? tendance(p), ping: jours.map((j, i) => [i, plan.ping[i]]).filter(x => x[1]), wk: M.semaineActuelle(l0 <= auj && auj <= fin ? auj : fin), r: lireCle('b-' + l0) || {} };
}
/** La même séance, une semaine plus tard. */
export function prochaine(e) { const j = decaler(e.s.d, 7), s = M.ouvrirSeance(e.s.cle); return M.conseil('', { ...s, wk: M.semaineActuelle(j) }, e.i, j); }
const chargeTexte = (n, c) => `${c.charge == null ? '' : `${kilos(c.charge)} kg${estAssiste(n) ? ' d’aide' : ''}, `}vise ${c.cibles.join(', ')}`;
const ETATS = { progres: [1, 'Progrès'], premiere: [0, 'Première fois'], egal: [0, 'Pareil'], leger: [0, 'Semaine légère'], voulu: [-1, 'Allégé exprès'], recul: [-1, 'En baisse'] };
const motEtat = x => x.stagne ? [0, `Stagne depuis ${x.sans} semaines`] : ETATS[x.etat];

const choix = (l, actif, champ, c = '') => `<div class="reponses ${c}" role="group">${l.map(([k, n]) => `<button data-a="ressenti" data-c="${champ}" data-v="${k}" aria-pressed="${String(actif) === String(k)}">${n}</button>`).join('')}</div>`;
function questions(r) {
  const mal = r.z && r.z !== 'non';
  return `<h2>Ton énergie, de 1 à 5</h2>${choix([1, 2, 3, 4, 5].map(k => [k, k]), r.e, 'e')}<p class="legende"><span>À plat</span><span>En pleine forme</span></p>
    <h2>Une douleur ?</h2>${choix([['non', 'Aucune'], ...Object.entries(ZONES)], r.z, 'z')}${mal ? `<p class="ou">Intensité, de 0 à 10</p>${choix(Array.from({ length: 11 }, (_, k) => [k, k]), r.n, 'n', 'onze')}${choix([[1, 'Vive, ou qui descend dans un membre']], r.v, 'v')}` : ''}`;
}
function proposition(p) {
  return `<article class="propo"><h3>${esc(p.titre)}</h3>${p.detail.map(x => `<p>${esc(x)}</p>`).join('')}<p class="gris">${esc(p.raison)}</p><div class="deuxchoix"><button class="oui" data-a="ajuster" data-k="${esc(p.cle)}">Appliquer</button><button data-a="garder" data-k="${esc(p.cle)}">Garder comme avant</button></div></article>`;
}
const decide = a => `<article class="propo"><h3>${esc(a.titre)}</h3><p class="gris">${a.refus ? 'Gardé comme avant.' : a.annule ? 'Appliqué, puis annulé.' : 'Appliqué.'}</p>${a.refus ? etiquette('Changer d’avis', 'reproposer', `data-k="${a.k}"`) : Aj.annulable(a) ? etiquette('Annuler', 'annuler-ajustement', `data-k="${a.k}"`) : ''}</article>`;
function exercice(x) {
  const c = prochaine(x), [s, m] = motEtat(x);
  return `<li><a href="${lien('charges', x.nom)}"><b>${nom(x.nom)}</b>${fleche(s, m)}</a><dl>${x.avant ? `<div><dt>Avant</dt><dd>${series(x.nom, x.avant)}</dd></div>` : ''}<div><dt>Cette fois</dt><dd>${series(x.nom, x.apres)}</dd></div><div class="suivant"><dt>Prochaine</dt><dd>${chargeTexte(x.nom, c)}${c.mot ? `<em class="mot">${c.mot}</em>` : ''}</dd></div></dl></li>`;
}

export function bilanSemaine() {
  const d = donnees(vu()), { a, r } = d, faits = Aj.ajustements().filter(x => x.sem === d.l0), courante = d.l0 === lundi(iso()), l = a.propositions;
  const decision = d.pret ? `<h2 class="decision">${a.decision}</h2><p>${a.pourquoi}</p>${a.conseils.map(c => `<p>${esc(c)}</p>`).join('')}${l.map(proposition).join('')}${l.length > 1 ? etiquette('Tout appliquer', 'tout-appliquer', '', 'fort') : ''}${faits.map(decide).join('')}` : '<h2 class="decision">Ta semaine n’est pas finie</h2><p>Mes propositions arrivent dimanche, ou dès ta dernière séance.</p>';
  return `<section class="page semaine-bilan">${tete('Ta semaine', `Du ${jourMois(d.l0)} au ${jourMois(d.fin)}, ${pluriel(a.faites, 'séance')} sur ${a.prevues}`)}
    ${d.pret && Aj.actuelle(d.l0) ? questions(r) : ''}${decision}
    ${a.exercices.length ? `<h2>Tes exercices</h2><ul class="exos">${a.exercices.map(exercice).join('')}</ul>` : '<p>Aucune séance notée cette semaine.</p>'}
    <h2>Poids, repas et ping</h2><p>${d.dernier ? `<b>${kilos(d.dernier.v)} kg</b> le ${jourMois(d.dernier.d)}. ${d.t == null ? 'Il faut 4 pesées sur au moins 10 jours pour une tendance.' : `Tendance : ${signe(d.t)} par semaine, pour un objectif de 200 à 300 g.`}` : 'Aucune pesée pour l’instant.'}</p>
    <p>${d.rep ? `<b>${gros(d.rep.kcal)} kcal</b> et <b>${d.rep.prot} g</b> de protéines par jour, en moyenne sur ${pluriel(d.rep.jours, 'jour')} et ${d.rep.repas} repas notés.` : 'Touche « J’ai mangé » dans Repas pour avoir ta moyenne.'}</p>
    <p>${d.ping.length ? d.ping.map(([i, v]) => `${JOURS_LONGS[i][0].toUpperCase() + JOURS_LONGS[i].slice(1)} : ${PING[v].toLowerCase()}`).join('<br>') : 'Aucun ping noté cette semaine.'}</p>
    <button class="simple" data-a="copier-bilan">Copier pour mon coach</button><p class="gris">Le texte contient toutes tes séries, ton poids et tes réponses. Il est seulement copié, rien n’est envoyé.</p>
    <div class="gestes">${etiquette('Semaine d’avant', 'bilan-semaine', 'data-n="-7"')}${courante ? '' : etiquette('Semaine d’après', 'bilan-semaine', 'data-n="7"')}<a class="lien" href="#ajustements">Tous les ajustements</a></div></section>`;
}
export function historiqueAjustements() {
  const l = Aj.ajustements().filter(a => !a.refus).reverse();
  return `<section class="page">${tete('Ajustements', 'Tout ce que le coach a changé, avec ton accord')}${l.length ? l.map(a => `<article class="propo"><p class="gris">${dateCourte(a.d)}</p><h3>${esc(a.titre)}</h3>${a.detail.map(x => `<p>${esc(x)}</p>`).join('')}<p class="gris">${esc(a.raison)}</p>${a.annule ? '<p><b>Annulé</b></p>' : Aj.annulable(a) ? etiquette('Annuler', 'annuler-ajustement', `data-k="${a.k}"`) : ''}</article>`).join('') : '<p>Rien pour l’instant. Les propositions arrivent dans « Ta semaine ».</p>'}
    <p class="gris">Tes charges s’ajustent à chaque séance, avec la raison affichée. Tes séances déjà faites ne sont jamais modifiées.</p></section>`;
}

/** Texte clair, sans mise en forme, avec toutes les séries. */
export function texteBilan(l0 = vu()) {
  const d = donnees(l0), l = [], titre = t => l.push('', t.toUpperCase()), r = d.r, valeur = (n, y) => E.enTexte(n, y, kilos), reserve = Object.fromEntries(RESERVES);
  l.push(`BILAN DU ${jourMois(d.l0)} AU ${jourMois(d.fin)}`.toUpperCase(), `Semaine ${d.wk} sur 12 du programme`, `Séances : ${d.a.faites} sur ${d.a.prevues} prévues`);
  titre('Séances');
  for (const s of d.s) {
    l.push('', `${dateCourte(s.d)}, ${SEANCES[s.id].nom}${s.min ? `, ${s.min} min` : ''}, ${pluriel(totalSeries(s), 'série')}, ${gros(volume(s))} kg au total${s.stop ? ', arrêtée avant la fin' : ''}${s.done ? '' : ', pas terminée'}`);
    M.ouvrirSeance(s.cle).ex.forEach((x, i, t) => { const f = faites(x), p = M.prescrit({ ...s, ex: t }, i); l.push(`- ${x.n}${parHaltere(x.n) ? ' (kg par haltère)' : ''}, prévu ${M.nbPrevues({ ...s, ex: t }, i)} × ${p.min}-${p.max} : ${f.length ? f.map(y => valeur(x.n, y)).join(' ; ') : 'pas fait'}${x.q == null ? '' : ` (reps en réserve : ${reserve[x.q]})`}`); });
  }
  if (!d.s.length) l.push('Aucune séance notée.');
  titre('Évolution');
  for (const x of d.a.exercices) l.push(`- ${x.nom} : ${motEtat(x)[1].toLowerCase()}${x.avant ? `, avant ${series(x.nom, x.avant)}` : ''}, cette semaine ${series(x.nom, x.apres)}, prochaine fois ${chargeTexte(x.nom, prochaine(x))}`);
  if (!d.a.exercices.length) l.push('Rien à comparer.');
  titre('Poids'); l.push(d.pesees.length ? d.pesees.map(p => `${jourMois(p.d)} : ${kilos(p.v)} kg`).join(' ; ') : 'Pas de pesée cette semaine.', d.t == null ? 'Tendance : pas assez de pesées' : `Tendance : ${signe(d.t)} par semaine (objectif 200 à 300 g)`);
  titre('Repas'); l.push(d.rep ? `Moyenne : ${gros(d.rep.kcal)} kcal et ${d.rep.prot} g de protéines par jour, sur ${pluriel(d.rep.jours, 'jour')} et ${d.rep.repas} repas notés` : 'Aucun repas noté.', `Objectif : ${gros(M.reglages().kcal)} kcal par jour`);
  titre('Ping'); l.push(d.ping.length ? d.ping.map(([i, v]) => `${JOURS_LONGS[i]} : ${PING[v].toLowerCase()}`).join(' ; ') : 'Aucun.');
  titre('Ressenti'); l.push(`Énergie : ${r.e ? `${r.e} sur 5` : 'pas de réponse'}`, `Douleur : ${!r.z ? 'pas de réponse' : r.z === 'non' ? 'aucune' : `${ZONES[r.z].toLowerCase()}${r.n != null ? `, ${r.n} sur 10` : ''}${r.v ? ', vive ou qui descend dans un membre' : ''}`}`);
  const aj = Aj.ajustements().filter(x => x.sem === l0); if (aj.length) { titre('Ajustements'); for (const x of aj) l.push(`- ${x.titre} : ${x.refus ? 'refusé' : x.annule ? 'annulé' : 'appliqué'}`); }
  return l.join('\n').replace(/\u00a0|\u202f/g, ' ');
}
async function copier(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const z = document.createElement('textarea'); z.value = t; z.readOnly = true; z.className = 'cache'; document.body.append(z); z.select(); z.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch { /* rien */ } z.remove(); return ok;
  }
}
const lesQuels = d => Aj.analyse(vu()).propositions.filter(p => !d || p.cle === d.k);
export const ACTIONS = {
  'bilan-semaine': d => { const n = decaler(vu(), +d.n), l = lundi(iso()); etat.l0 = n > l ? l : n; app.rendre(true); },
  ressenti: async d => {
    const k = 'b-' + vu(), { t, ...v } = lireCle(k) || {}, x = d.c === 'z' ? d.v : +d.v; etat.l0 = vu(); if (v[d.c] === x) delete v[d.c]; else v[d.c] = x;
    if (!v.z || v.z === 'non') { delete v.n; delete v.v; } await M.poser(k, Object.keys(v).length ? v : { del: 1 }); app.rendre();
  },
  ajuster: async d => { const n = await Aj.appliquerTout(lesQuels(d)); app.rendre(); annoncer(n ? 'C’est appliqué. Tu peux l’annuler à tout moment.' : 'Ce réglage n’est plus possible : ton programme a changé.'); },
  'tout-appliquer': async () => { const n = await Aj.appliquerTout(lesQuels()); app.rendre(); annoncer(`${pluriel(n, 'changement')} ${n > 1 ? 'appliqués' : 'appliqué'}. Tu peux annuler à tout moment.`); },
  garder: async d => { const [p] = lesQuels(d); if (p) await Aj.garder(p); app.rendre(); annoncer('Rien ne change.'); },
  reproposer: async d => { await Aj.reproposer(d.k); app.rendre(); },
  'annuler-ajustement': async d => { const ok = await Aj.annulerUn(d.k); app.rendre(); annoncer(ok ? 'Annulé. Tout est comme avant.' : 'Ce réglage a changé depuis. Modifie-le dans ton programme.'); },
  'copier-bilan': async () => annoncer(await copier(texteBilan()) ? 'Bilan copié. Colle-le où tu veux.' : 'La copie est bloquée ici. Réessaie depuis l’app installée.'),
};
