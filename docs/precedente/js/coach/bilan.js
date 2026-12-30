// Le bilan de la semaine : un résumé, deux questions, et un texte à copier. Rien n'est envoyé.
import { SEANCES } from '../data/programme.js';
import { RESERVES } from '../data/regles.js';
import { ZONES, moyenneRepas } from '../logique/bilan.js';
import { tendance, faites, totalSeries, volume } from '../logique/suivi.js';
import { unite, phrase, minuscule } from '../logique/progression.js';
import { iso, lundi, decaler, jourMois, dateCourte, JOURS_LONGS } from '../logique/dates.js';
import { PING } from '../logique/semaine.js';
import * as M from '../modele.js';
import * as Aj from '../ajustements.js';
import { lireCle } from '../stockage.js';
import * as E from './encours.js';
import { bilanJour } from './repas.js';
import { raisonMot } from './seance.js';
import { app, esc, lien, nom, gros, kilos, pluriel, etiquette, fleche, tete, annoncer } from './base.js';

const etat = { l0: null, questions: false, exos: false, reste: false };
const vu = () => etat.l0 || Aj.semaineAVoir();
export const remettre = () => { Object.assign(etat, { l0: null, questions: false, exos: false, reste: false }); };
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
const chargeTexte = (n, c) => `${c.charge == null ? '' : `${kilos(c.charge)} ${unite(n)}, `}vise ${c.cibles.join(', ')}`;
const ETATS = { progres: [1, 'Progrès'], premiere: [0, 'Première fois'], egal: [0, 'Pareil'], leger: [0, 'Semaine légère'], voulu: [-1, 'Allégé exprès'], recul: [-1, 'En baisse'] };
const motEtat = x => x.stagne ? [0, `Stagne depuis ${x.sans} semaines`] : ETATS[x.etat];
/** À montrer tout de suite : la charge change, ou l'exercice bloque. Le reste est rangé. */
const aVoir = x => x.stagne || x.etat === 'recul' || x.etat === 'voulu' || ['Monte', 'Allège'].includes(x.c.mot);

const choix = (l, actif, champ, c = '') => `<div class="reponses ${c}" role="group">${l.map(([k, n]) => `<button data-a="ressenti" data-c="${champ}" data-v="${k}" aria-pressed="${String(actif) === String(k)}">${n}</button>`).join('')}</div>`;
const souffre = r => !!r.z && r.z !== 'non', repondu = r => !!r.e && !!r.z && (!souffre(r) || r.n != null);
function questions(r) {
  return `<h2>Ton énergie, de 1 à 5</h2>${choix([1, 2, 3, 4, 5].map(k => [k, k]), r.e, 'e')}<p class="legende"><span>À plat</span><span>En pleine forme</span></p>
    <h2>Une douleur ?</h2>${choix([['non', 'Aucune'], ...Object.entries(ZONES)], r.z, 'z')}${souffre(r) ? `<p class="ou">Intensité, de 0 à 10</p>${choix(Array.from({ length: 11 }, (_, k) => [k, k]), r.n, 'n', 'onze')}${choix([[1, 'Vive, ou qui descend dans un membre']], r.v, 'v')}` : ''}`;
}
const resumeReponses = r => `Énergie ${r.e} sur 5, ${souffre(r) ? `${ZONES[r.z].toLowerCase()} à ${r.n} sur 10` : 'aucune douleur'}`;
function proposition(p) {
  return `<article class="propo"><h3>${esc(p.titre)}</h3>${p.detail.map(x => `<p>${esc(x)}</p>`).join('')}<p class="gris">${esc(p.raison)}</p><div class="deuxchoix"><button class="oui" data-a="ajuster" data-k="${esc(p.cle)}">Appliquer</button><button data-a="garder" data-k="${esc(p.cle)}">Garder comme avant</button></div></article>`;
}
const decide = a => `<article class="propo"><h3>${esc(a.titre)}</h3><p class="gris">${a.refus ? 'Gardé comme avant.' : a.annule ? 'Appliqué, puis annulé.' : `Appliqué. ${esc(a.raison)}`}</p>${a.refus ? etiquette('Changer d’avis', 'reproposer', `data-k="${a.k}"`) : Aj.annulable(a) ? etiquette('Annuler', 'annuler-ajustement', `data-k="${a.k}"`) : ''}</article>`;
function exercice(x) {
  const [s, m] = motEtat(x);
  return `<li><a href="${lien('charges', x.nom)}"><b>${nom(x.nom)}</b>${fleche(s, m)}</a><dl>${x.avant ? `<div><dt>Avant</dt><dd>${series(x.nom, x.avant)}</dd></div>` : ''}<div><dt>Cette fois</dt><dd>${series(x.nom, x.apres)}</dd></div><div class="suivant"><dt>Prochaine</dt><dd>${chargeTexte(x.nom, x.c)}</dd></div></dl>${x.c.mot ? raisonMot(x.c, 'raison') : ''}</li>`;
}
const compte = (n, un, plusieurs) => n ? [`${n} ${n > 1 ? plusieurs : un}`] : [];
/** Une phrase, sans reproche. */
function phraseBilan(l) {
  if (!l.length) return 'Aucune séance notée cette semaine.'; const n = t => l.filter(t).length, p = n(x => x.etat === 'progres' && !x.stagne), leger = n(x => x.etat === 'leger'), neuf = n(x => x.etat === 'premiere');
  if (leger * 2 > l.length) return 'Semaine légère faite : place à la récupération.'; if (neuf * 2 > l.length) return `${pluriel(neuf, 'exercice')} ${neuf > 1 ? 'notés' : 'noté'} pour la première fois : tes repères sont posés.`;
  const s = [...compte(p, 'exercice progresse', 'exercices progressent'), ...compte(n(x => x.stagne), 'bloque', 'bloquent'), ...compte(n(x => x.etat === 'recul' && !x.stagne), 'baisse un peu', 'baissent un peu')].join(', ');
  return s ? `${p * 2 >= l.length ? 'Bonne semaine : ' : 'Cette semaine : '}${s}.` : 'Semaine stable : tu tiens tes charges.';
}
/** Le titre du groupe replié. */
function titreGroupe(l, tout) {
  const p = l.filter(x => x.etat === 'progres').length, autres = tout.some(x => x.etat === 'progres' && !x.stagne && !l.includes(x)) ? (p > 1 ? 'autres ' : 'autre ') : '', r = l.length - p;
  return [...compte(p, `${autres}exercice progresse`, `${autres}exercices progressent`), ...(p ? compte(r, 'reste pareil', 'restent pareils') : compte(r, 'exercice garde sa charge', 'exercices gardent leur charge'))].join(', ');
}

export function bilanSemaine() {
  const d = donnees(vu()), { a, r } = d, faits = Aj.ajustements().filter(x => x.sem === d.l0), courante = d.l0 === lundi(iso()), l = a.propositions, tous = a.exercices.map(x => ({ ...x, c: prochaine(x) })), voir = tous.filter(aVoir), ranges = tous.filter(x => !aVoir(x));
  const decision = d.pret ? `<h2 class="decision">${a.decision}</h2><p>${a.pourquoi}</p>${a.conseils.map(c => `<p>${esc(c)}</p>`).join('')}${l.map(proposition).join('')}${l.length > 1 ? etiquette('Tout appliquer', 'tout-appliquer', '', 'fort') : ''}${faits.map(decide).join('')}` : '<h2 class="decision">Ta semaine n’est pas finie</h2><p>Mes propositions arrivent dimanche, ou dès ta dernière séance.</p>';
  // Sans réponse, les questions suivent la décision. Ensuite, elles se rangent.
  const q = d.pret && Aj.actuelle(d.l0), ouvertes = q && (!repondu(r) || etat.questions);
  return `<section class="page semaine-bilan">${tete('Ta semaine', `Du ${jourMois(d.l0)} au ${jourMois(d.fin)}, ${pluriel(a.faites, 'séance')} sur ${a.prevues}`)}
    <p class="phrase">${phraseBilan(tous)}</p>${decision}${ouvertes ? questions(r) : ''}
    ${voir.length ? `<h2>Ce qui change ou bloque</h2><ul class="exos">${voir.map(exercice).join('')}</ul>` : ''}
    ${ranges.length ? `<details class="range" data-range="exos" ${etat.exos ? 'open' : ''}><summary>${titreGroupe(ranges, tous)}</summary><ul class="exos">${ranges.map(exercice).join('')}</ul></details>` : ''}
    ${q && !ouvertes ? `<details class="range" data-range="reponses"><summary>${resumeReponses(r)}</summary>${questions(r)}</details>` : ''}
    <details class="range" data-range="reste" ${etat.reste ? 'open' : ''}><summary>Poids, repas et ping</summary><p>${d.dernier ? `<b>${kilos(d.dernier.v)} kg</b> le ${jourMois(d.dernier.d)}. ${d.t == null ? 'Il faut 4 pesées sur au moins 10 jours pour une tendance.' : `Tendance : ${signe(d.t)} par semaine, pour un objectif de 200 à 300 g.`}` : 'Aucune pesée pour l’instant.'}</p>
    <p>${d.rep ? `<b>${gros(d.rep.kcal)} kcal</b> et <b>${d.rep.prot} g</b> de protéines par jour, en moyenne sur ${pluriel(d.rep.jours, 'jour')} et ${d.rep.repas} repas notés.` : 'Touche « J’ai mangé » dans Repas pour avoir ta moyenne.'}</p>
    <p>${d.ping.length ? d.ping.map(([i, v]) => `${JOURS_LONGS[i][0].toUpperCase() + JOURS_LONGS[i].slice(1)} : ${PING[v].toLowerCase()}`).join('<br>') : 'Aucun ping noté cette semaine.'}</p></details>
    <button class="simple" data-a="copier-bilan">Copier pour mon coach</button><p class="gris">Le texte contient toutes tes séries, ton poids et tes réponses. Il est seulement copié, rien n’est envoyé.</p>
    <div class="gestes">${etiquette('Semaine d’avant', 'bilan-semaine', 'data-n="-7"')}${courante ? '' : etiquette('Semaine d’après', 'bilan-semaine', 'data-n="7"')}<a class="lien" href="#ajustements">Tous les ajustements</a></div></section>`;
}
/** Un groupe ouvert reste ouvert quand l'écran se redessine. */
export function apresBilan(page) { for (const x of page.querySelectorAll('details[data-range]')) x.addEventListener('toggle', () => { if (x.isConnected && x.dataset.range !== 'reponses') etat[x.dataset.range] = x.open; }); }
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
    M.ouvrirSeance(s.cle).ex.forEach((x, i, t) => { const f = faites(x), p = M.prescrit({ ...s, ex: t }, i); l.push(`- ${x.n}, prévu ${M.nbPrevues({ ...s, ex: t }, i)} × ${p.min}-${p.max} : ${f.length ? f.map(y => valeur(x.n, y)).join(' ; ') : 'pas fait'}${x.q == null ? '' : ` (reps en réserve : ${reserve[x.q]})`}`); });
  }
  if (!d.s.length) l.push('Aucune séance notée.');
  titre('Évolution');
  for (const x of d.a.exercices) { const c = prochaine(x); l.push(`- ${x.nom} : ${motEtat(x)[1].toLowerCase()}${x.avant ? `, avant ${series(x.nom, x.avant)}` : ''}, cette semaine ${series(x.nom, x.apres)}, prochaine fois ${chargeTexte(x.nom, c)}${c.mot ? ` (${minuscule(phrase(c)).replace(/\.$/, '')})` : ''}`); }
  if (!d.a.exercices.length) l.push('Rien à comparer.');
  titre('Poids'); l.push(d.pesees.length ? d.pesees.map(p => `${jourMois(p.d)} : ${kilos(p.v)} kg`).join(' ; ') : 'Pas de pesée cette semaine.', d.t == null ? 'Tendance : pas assez de pesées' : `Tendance : ${signe(d.t)} par semaine (objectif 200 à 300 g)`);
  titre('Repas'); l.push(d.rep ? `Moyenne : ${gros(d.rep.kcal)} kcal et ${d.rep.prot} g de protéines par jour, sur ${pluriel(d.rep.jours, 'jour')} et ${d.rep.repas} repas notés` : 'Aucun repas noté.', `Objectif : ${gros(M.reglages().kcal)} kcal par jour`);
  titre('Ping'); l.push(d.ping.length ? d.ping.map(([i, v]) => `${JOURS_LONGS[i]} : ${PING[v].toLowerCase()}`).join(' ; ') : 'Aucun.');
  titre('Ressenti'); l.push(`Énergie : ${r.e ? `${r.e} sur 5` : 'pas de réponse'}`, `Douleur : ${!r.z ? 'pas de réponse' : r.z === 'non' ? 'aucune' : `${ZONES[r.z].toLowerCase()}${r.n != null ? `, ${r.n} sur 10` : ''}${r.v ? ', vive ou qui descend dans un membre' : ''}`}`);
  const aj = Aj.ajustements().filter(x => x.sem === l0); if (aj.length) { titre('Ajustements'); for (const x of aj) l.push(`- ${x.titre} : ${x.refus ? 'refusé' : x.annule ? 'annulé' : 'appliqué'}`); }
  return l.join('\n').replace(/\u00a0|\u202f/g, ' ').replace(/(\p{L}\.)\.(?!\.)/gu, '$1');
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
    if (!v.z || v.z === 'non') { delete v.n; delete v.v; } const complet = !repondu(lireCle(k) || {}) && repondu(v); if (souffre(v)) etat.questions = true; await M.poser(k, Object.keys(v).length ? v : { del: 1 }); app.rendre(complet && !etat.questions); // tout est répondu : la décision passe en haut
  },
  ajuster: async d => { const n = await Aj.appliquerTout(lesQuels(d)); app.rendre(); annoncer(n ? 'C’est appliqué. Tu peux l’annuler à tout moment.' : 'Ce réglage n’est plus possible : ton programme a changé.'); },
  'tout-appliquer': async () => { const n = await Aj.appliquerTout(lesQuels()); app.rendre(); annoncer(`${pluriel(n, 'changement')} ${n > 1 ? 'appliqués' : 'appliqué'}. Tu peux annuler à tout moment.`); },
  garder: async d => { const [p] = lesQuels(d); if (p) await Aj.garder(p); app.rendre(); annoncer('Rien ne change.'); },
  reproposer: async d => { await Aj.reproposer(d.k); app.rendre(); },
  'annuler-ajustement': async d => { const ok = await Aj.annulerUn(d.k); app.rendre(); annoncer(ok ? 'Annulé. Tout est comme avant.' : 'Ce réglage a changé depuis. Modifie-le dans ton programme.'); },
  'copier-bilan': async () => annoncer(await copier(texteBilan()) ? 'Bilan copié. Colle-le où tu veux.' : 'La copie est bloquée ici. Réessaie depuis l’app installée.'),
};
