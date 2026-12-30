// Le coach de la semaine : il lit, il propose, il ne change rien tout seul. Fonctions pures, règles dans data/regles.js.
import { PROGRAMME as P, CALORIES as K, DOULEUR as D, SOLLICITE, CHARGE } from '../data/regles.js';
import { SEANCES } from '../data/programme.js';
import { ZONES, comparer, mangeRecent } from './bilan.js';
import { ALIMENTS } from '../data/aliments.js';
import { faites, meilleure, tendance, marge } from './suivi.js';
import { ecart, decaler, lundi, estDate } from './dates.js';
import { estPoidsDuCorps } from './progression.js';
import { applique, connu, muscles, musclesProgramme, prescription, propose, relire } from './programme.js';
import { fr, milliers } from './nombres.js';

/* ---------- douleur ---------- */
/** 0 : rien. 1 : légère (charge gardée). 2 : retrait proposé (forte, vive, ou deux semaines de suite). */
export function niveauDouleur(r, avant) {
  if (!r?.z || r.z === 'non' || r.n === 0) return 0;
  const encore = avant?.z && avant.z !== 'non' && avant.n !== 0;
  return r.v || r.n >= D.FORTE || encore ? 2 : 1;
}
export const sollicite = (nom, zone) => !!SOLLICITE[zone]?.includes(nom);
/** Pas d'augmentation sur les exercices d'une zone sensible, tant que la dernière réponse est récente. ressenti : lundi => réponse. */
export function gele(nom, jour, ressenti) {
  for (const l of [lundi(jour), decaler(lundi(jour), -7)]) { const r = ressenti(l); if (r?.z) return ecart(decaler(l, 6), jour) <= D.DUREE && niveauDouleur(r) > 0 && sollicite(nom, r.z); }
  return false;
}

/* ---------- calories ---------- */
/**
 * { sens, tendance, nouveau, limite, attente, flou, mange, bloque } ou null s'il n'y a pas assez de pesées. flou : les pesées sautent trop pour conclure.
 * bloque : l'objectif ne bouge pas, parce que le problème est ailleurs. « notes » : trop de repas pas notés. « dessous », « dessus » : tu ne manges pas ton objectif. « ecart » : ton poids monte vite sans que tes repas notés l'expliquent.
 */
export function avisCalories({ pesees, kcal, jour, dernier, repas }) {
  const attente = !!dernier && ecart(dernier, jour) < K.ATTENTE, l = pesees.filter(p => p.d <= jour && ecart(p.d, jour) <= K.FENETRE && (attente || !dernier || p.d >= dernier));
  if (l.filter(p => ecart(p.d, jour) < K.SUR).length < K.PESEES || ecart(l[0].d, l.at(-1).d) < K.ETENDUE) return null;
  const t = tendance(l, K.FENETRE), e = marge(l, K.FENETRE), brut = t < K.LENT ? 1 : t > K.RAPIDE ? -1 : 0, flou = brut > 0 && t + e > K.LENT || brut < 0 && t - e < K.RAPIDE, sens = flou ? 0 : brut, nouveau = Math.min(K.MAX, Math.max(K.MIN, kcal + sens * K.PAS));
  const mange = mangeRecent(repas, jour, K.REPAS_JOURS), diff = mange.kcal - kcal;
  const bloque = !sens ? null : mange.part < K.REPAS_NOTES - 1e-9 ? 'notes' : diff < -K.ECART_REPAS ? sens > 0 ? 'dessous' : 'ecart' : sens < 0 && diff > K.ECART_REPAS ? 'dessus' : null;
  return { sens, tendance: t, nouveau, limite: !!sens && nouveau === kcal, attente, flou, mange, bloque };
}
/** Un changement d'objectif n'est proposé que si tout est réuni. */
export const kcalPossible = a => !!a?.sens && !a.limite && !a.attente && !a.bloque;
/** Ce qu'il faut faire avant de toucher à l'objectif. */
export function messageRepas(a, kcal) {
  if (!a?.bloque) return ''; const tu = `Tu manges environ ${milliers(Math.round(a.mange.kcal / 10) * 10)} kcal pour un objectif de ${milliers(kcal)}.`, vite = a.sens < 0;
  if (a.bloque === 'dessous') return `${tu} Atteins-le d’abord. Une idée simple : ajoute ${K.IDEE.texte}, environ ${Math.round(K.IDEE.ing.reduce((t, [k, g]) => t + g * ALIMENTS[k].kcal / 100, 0) / 10) * 10} kcal.`;
  if (a.bloque === 'dessus') return `${tu} Reviens d’abord à ton objectif.`;
  if (a.bloque === 'ecart') return `Ton poids monte vite, alors que tu notes environ ${milliers(Math.round(a.mange.kcal / 10) * 10)} kcal pour un objectif de ${milliers(kcal)}. Note tout ce que tu manges avant de changer l’objectif.`;
  return `Ton poids monte ${vite ? 'vite' : 'trop peu'}, mais seulement ${Math.round(a.mange.part * 100)} % de tes repas sont notés. Note-les pendant deux semaines avant de changer l’objectif.`;
}

/* ---------- un exercice, semaine après semaine ---------- */
/** Une ligne par semaine : la meilleure séance. On repart de zéro après une longue pause. */
function lignes(seances, id, nom, fin) {
  const m = new Map(); let avant = null;
  for (const s of seances) {
    if (s.id !== id || s.d > fin) continue; const i = s.ex.findIndex(x => x.n === nom && faites(x).length); if (i < 0) continue;
    if (avant && ecart(avant, s.d) > CHARGE.PAUSE_LONGUE) m.clear(); avant = s.d;
    const l = lundi(s.d), series = faites(s.ex[i]), v = m.get(l); if (!v || comparer(nom, series, v.series) > 0) m.set(l, { l, d: s.d, wk: s.wk, series, s, i });
  }
  return [...m.values()];
}
const totalReps = (l, k) => l.slice(0, k).reduce((t, y) => t + y.r, 0);
/** Une vraie baisse : non voulue, nette, et pas juste après un match. */
function baisse(nom, x, y, ctx) {
  if (!x || !y || comparer(nom, x.series, y.series) >= 0 || ctx.conseil(x.s, x.i).mot === 'Allège') return false;
  for (let j = 0; j <= P.MATCH; j++) if (ctx.ping(decaler(x.d, -j)) === 3) return false;
  const a = meilleure(nom, x.series), b = meilleure(nom, y.series), k = Math.min(x.series.length, y.series.length);
  return a.w !== b.w || totalReps(y.series, k) - totalReps(x.series, k) >= P.REPS_BAISSE;
}
/**
 * { id, nom, avant, apres, etat, sans, stagne, bloque, baisse, baisseAvant }
 * etat : premiere, leger, voulu (allégé exprès), progres, egal, recul. sans : semaines depuis le dernier progrès.
 */
export function suivre(ctx, id, nom) {
  const tout = lignes(ctx.seances, id, nom, decaler(ctx.l0, 6)), ici = tout.at(-1)?.l === ctx.l0 ? tout.at(-1) : null; if (!ici) return null;
  const o = { id, nom, avant: tout.at(-2)?.series || null, apres: ici.series, s: ici.s, i: ici.i, sans: 0, stagne: false, bloque: false, baisse: false, baisseAvant: false };
  if (ici.wk === 7) return { ...o, etat: 'leger' };
  const l = tout.filter(x => x.wk !== 7), prec = l.at(-2); if (!prec) return { ...o, etat: 'premiere' };
  let top = null; for (const x of l) if (!top || comparer(nom, x.series, top.series) > 0) { top = x; o.sans = 0; } else if (x.wk >= CHARGE.SEMAINE_COMPTE) o.sans++;
  const c = comparer(nom, ici.series, prec.series), voulu = c < 0 && ctx.conseil(ici.s, ici.i).mot === 'Allège';
  o.etat = voulu ? 'voulu' : c > 0 ? 'progres' : c < 0 ? 'recul' : 'egal';
  // sans compte depuis ton meilleur niveau. La baisse de 10 % passe d'abord : pas d'autre réglage la même semaine.
  // Tout en haut de la fourchette avec de la réserve : l'exercice attend un grand palier, il ne stagne pas.
  const x = ici.s.ex[ici.i], haut = (x.p ? applique(x.p, nom) : prescription(nom))?.max ?? Infinity; // les vieilles séances n'ont pas gardé leur prescription
  const attend = !estPoidsDuCorps(nom) && x.q !== 0 && ici.series.every(y => y.r >= haut);
  // Deux semaines de progrès de suite, par exemple après un allègement : il remonte, il ne stagne pas non plus.
  const remonte = c > 0 && l.length > 2 && comparer(nom, prec.series, l.at(-3).series) > 0;
  o.stagne = o.sans >= P.STAGNE && !voulu && !attend && !remonte; o.bloque = o.sans >= P.BLOQUE && !voulu && !attend && !remonte;
  o.baisse = baisse(nom, ici, prec, ctx); const semaineAvant = l.at(-2)?.l === decaler(ctx.l0, -7) ? l.at(-2) : null;
  o.baisseAvant = !!semaineAvant && baisse(nom, semaineAvant, l.at(-3), ctx);
  return o;
}

/* ---------- la semaine ---------- */
const nomSeance = id => SEANCES[id].nom, ORDRE = { progres: 0, premiere: 1, egal: 2, leger: 3, voulu: 4, recul: 5 };
const seriesDe = l => l.reduce((t, e) => t + e.series, 0);
/**
 * ctx : { l0, jour, seances (de la plus ancienne à la plus récente), programme, planType (semaine habituelle), plan(lundi) => { plan, ping }, ping(date), ressenti(lundi), pesees, repas(jour), kcal, alterne, allegees, ajustements, semaine(date), conseil(s, i) }
 * ajustements : [{ cle, type, sem, id, nom, refus, annule, ... }]
 * Retourne { exercices, faites, prevues, recul, propositions, conseils, decision, pourquoi }.
 */
export function analyser(ctx) {
  const { l0, programme, ajustements } = ctx, fin = decaler(l0, 6), suivante = decaler(l0, 7), r = ctx.ressenti(l0), semaines = n => decaler(l0, -7 * n);
  const faitesEn = l => new Set(ctx.seances.filter(s => lundi(s.d) === l).map(s => s.id)).size, prevuesEn = l => ctx.plan(l).plan.filter(Boolean).length;
  const vus = new Set(), exercices = []; for (const s of ctx.seances) if (lundi(s.d) === l0) for (const x of s.ex) { const k = s.id + '/' + x.n; if (vus.has(k) || !faites(x).length) continue; vus.add(k); const e = suivre(ctx, s.id, x.n); if (e) exercices.push(e); }
  exercices.sort((a, b) => ORDRE[a.etat] - ORDRE[b.etat] || a.stagne - b.stagne);
  const res = { exercices, faites: faitesEn(l0), prevues: prevuesEn(l0), propositions: [], conseils: [], recul: true }, prop = p => { if (!refuse(p.cle)) res.propositions.push({ ...p, sem: l0 }); };
  // Les règles de séries ne reviennent pas sur un exercice avant quelques semaines, ni sur un refus récent.
  const vivants = ajustements.filter(a => !a.annule && !a.refus), refuse = cle => ajustements.some(a => (a.refus || a.annule) && a.cle === cle && ecart(a.sem, l0) < 7 * (a.type === 'retrait' ? 1 : P.REFUS));
  const touche = (id, nom) => vivants.some(a => ['plus', 'moins', 'alternative', 'retour'].includes(a.type) && (a.id === id && a.nom === nom || a.nouveau === nom) && ecart(a.sem, l0) < 7 * P.ATTENTE);

  // 1. Douleur : passe avant tout, même sans recul.
  const mal = niveauDouleur(r, ctx.ressenti(semaines(1))), zone = mal && ZONES[r.z].toLowerCase(), enPause = vivants.filter(a => a.type === 'retrait' && !vivants.some(b => b.type === 'retour' && b.retrait === a.k));
  if (r?.v && mal) res.conseils.push('Douleur vive, ou qui descend dans un membre : arrête l’exercice qui la déclenche et consulte un médecin avant de le reprendre.');
  if (mal === 2) {
    const p = retrait(programme, ctx.planType, ctx.alterne, r.z);
    if (p) prop({ cle: 'retrait:' + r.z, type: 'retrait', zone: r.z, ...p, titre: `Reposer la zone : ${zone}`, raison: r.v ? 'Tu signales une douleur vive ou qui descend dans un membre.' : r.n >= D.FORTE ? `Douleur à ${r.n} sur 10.` : 'Douleur présente deux semaines de suite.' });
    if (!r.v) res.conseils.push(r.z === 'autre' ? 'Évite les exercices qui réveillent cette douleur. Si elle dure, vois un médecin ou un kiné.' : `Si la douleur dure (${zone}), vois un médecin ou un kiné.`);
  } else if (mal === 1) res.conseils.push(r.z === 'autre' ? 'Douleur légère : évite les exercices qui la réveillent, et ne force pas.' : `Douleur légère (${zone}) : les exercices concernés gardent leur charge la semaine prochaine.`);
  if (!mal && (r?.z === 'non' || r?.n === 0)) for (const a of enPause) if (a.sem < l0) prop({ cle: 'retour:' + a.zone, type: 'retour', zone: a.zone, retrait: a.k, titre: `Reprendre : ${ZONES[a.zone].toLowerCase()}`, detail: a.retires.map(x => `Remettre ${x.ex.nom} dans ${nomSeance(x.id)}`).concat((a.jours || []).map(x => `Remettre ${nomSeance(x.id)} dans ta semaine`)), raison: 'Plus de douleur cette semaine. Les charges repartent plus bas.' });

  // 2. Calories : ses propres règles, ses propres données.
  const dernierKcal = vivants.filter(a => a.type === 'kcal').map(a => a.d).sort().at(-1), jourK = ctx.jour < fin ? ctx.jour : fin, c = avisCalories({ pesees: ctx.pesees, kcal: ctx.kcal, jour: jourK, dernier: dernierKcal, repas: ctx.repas });
  // Pendant une coupure, le poids ne dit rien du programme : on attend deux semaines avec des séances.
  res.tendance = c?.tendance ?? null;
  const entraine = faitesEn(l0) && faitesEn(semaines(1)); if (c?.bloque && !c.attente && entraine) { res.repas = c.bloque; res.conseils.push(messageRepas(c, ctx.kcal)); }
  if (kcalPossible(c) && entraine) prop({ cle: 'kcal', type: 'kcal', de: ctx.kcal, a: c.nouveau, titre: `${c.sens > 0 ? '+' : '−'}${Math.abs(c.nouveau - ctx.kcal)} kcal par jour`, detail: [`${ctx.kcal} kcal deviennent ${c.nouveau} kcal`], raison: `Ton poids bouge de ${c.tendance < 0 ? '−' : '+'}${Math.round(Math.abs(c.tendance) * 100) * 10} g par semaine. L’objectif est de 200 à 300 g, et tu manges bien tes ${milliers(ctx.kcal)} kcal.` });

  // 3. Le programme.
  const premiere = ctx.seances[0]?.d, wk = ctx.semaine(fin), wkSuivante = ctx.semaine(suivante), avecSeance = new Set(ctx.seances.filter(s => s.d <= fin).map(s => lundi(s.d))).size;
  res.recul = !!premiere && ecart(premiere, fin) + 1 >= P.RECUL && avecSeance >= 2;
  const manque = res.faites < res.prevues, stagnent = exercices.filter(e => e.stagne), baissent = exercices.filter(e => e.baisse && e.baisseAvant), allegeeRecente = Array.from({ length: P.ECART_ALLEGEES + 1 }, (_, n) => n - 1).some(n => (ctx.allegees.includes(semaines(n)) || ctx.seances.some(s => lundi(s.d) === semaines(n) && s.wk === 7)));
  // Après une semaine allégée pour fatigue, aucune série en plus avant quelques semaines.
  const repose = ctx.allegees.some(l => l >= semaines(P.ECART_ALLEGEES) && l <= suivante), dansPlan = (id, nom) => programme[id].exercices.find(x => x.nom === nom);
  if (res.recul && wk !== 7) {
    const alleger = raison => { if (wkSuivante === 7) res.conseils.push('Ta semaine légère arrive : elle tombe bien.'); else if (!allegeeRecente) { prop({ cle: 'allegee', type: 'allegee', semaine: suivante, titre: 'Une semaine allégée', detail: ['La semaine prochaine : moitié moins de séries, charges baissées de 10 %'], raison }); return true; } return false; };
    let allege = false;
    if (baissent.length >= P.EXOS_EN_BAISSE) allege = alleger(`${baissent.length} exercices baissent depuis deux semaines. Un peu de repos les fera repartir.`);
    else if (r?.e && r.e < P.ENERGIE_MIN && stagnent.length >= P.EXOS_FATIGUE) allege = alleger(`${stagnent.length} exercices n’avancent plus et ton énergie est à ${r.e} sur 5.`);
    const quatre = [0, 1, 2, 3].map(semaines).filter(l => l >= lundi(premiere) && faitesEn(l)), rates = quatre.filter(l => faitesEn(l) < prevuesEn(l));
    if (wk >= P.SEMAINE_MIN && rates.length >= P.MANQUEES && !vivants.some(a => a.type === 'rythme' && ecart(a.sem, l0) < 7 * P.ATTENTE)) {
      const n = Math.min(4, Math.max(3, Math.round(rates.reduce((t, l) => t + faitesEn(l), 0) / rates.length))), v = version(ctx.planType, n, ctx.alterne);
      if (v) prop({ cle: 'rythme', type: 'rythme', ...v, titre: `Une version à ${n} séances`, detail: n === 4 ? ['Push 1, Pull 1, Legs, puis Push 2 et Pull 2 une semaine sur deux'] : ['Push 1, Pull 1 et Legs'], raison: `Tu fais plutôt ${n} séances par semaine en ce moment. Autant que chaque muscle ait la sienne.` });
    }
    if (wk >= P.SEMAINE_MIN && !allege) {
      // Ce que tu as déjà accepté ou refusé cette semaine compte dans les limites.
      const deja = ajustements.filter(a => !a.annule && a.sem === l0 && ['plus', 'moins', 'alternative'].includes(a.type)); let reglages = deja.length, change = deja.filter(a => a.type === 'alternative').length; const pris = new Set(), libre = e => dansPlan(e.id, e.nom) && !touche(e.id, e.nom) && !pris.has(e.nom) && !(mal && sollicite(e.nom, r.z));
      for (const e of exercices.filter(x => x.bloque && libre(x)).sort((a, b) => b.sans - a.sans)) {
        if (change >= P.ALTERNATIVES_MAX || reglages >= P.REGLAGES_MAX) break;
        const x = dansPlan(e.id, e.nom), alt = x.alternative; if (!alt || !propose(alt) || programme[e.id].exercices.some(y => y.nom === alt) || vivants.some(a => a.type === 'alternative' && a.nom === alt) || mal && sollicite(alt, r.z)) continue;
        pris.add(e.nom); if (refuse(`alternative:${e.id}:${e.nom}`)) continue; reglages++; change++; prop({ cle: `alternative:${e.id}:${e.nom}`, type: 'alternative', id: e.id, nom: e.nom, nouveau: alt, titre: `${e.nom} : changer d’exercice`, detail: [`${alt} le remplace dans ${nomSeance(e.id)}, avec ${x.series} séries`], raison: `Ton meilleur niveau n’est pas battu depuis ${e.sans} semaines malgré les réglages. Un geste proche relance souvent la progression.` });
      }
      const reste = stagnent.filter(e => libre(e));
      if (r?.e && r.e < P.ENERGIE_MIN) for (const e of reste) { if (reglages >= P.AJOUTS_MAX) break; const x = dansPlan(e.id, e.nom); if (x.series <= P.SERIES_MIN || refuse(`moins:${e.id}:${e.nom}`)) continue; reglages++; prop({ cle: `moins:${e.id}:${e.nom}`, type: 'moins', id: e.id, nom: e.nom, de: x.series, vers: x.series - 1, titre: `${e.nom} : 1 série de moins`, detail: [`${x.series} séries deviennent ${x.series - 1} dans ${nomSeance(e.id)}`], raison: `Bloqué depuis ${e.sans} semaines avec une énergie à ${r.e} sur 5 : tu récupères mal en ce moment.` }); }
      else if (r?.e >= P.ENERGIE_MIN && r.z && !mal && wkSuivante !== 7 && !repose && res.faites >= Math.ceil(res.prevues * P.PART_SEANCES)) {
        let ajouts = deja.filter(a => a.type === 'plus').length; const futur = structuredClone(programme);
        for (const e of reste) {
          if (ajouts >= P.AJOUTS_MAX || reglages >= P.REGLAGES_MAX) break; const l = futur[e.id].exercices, x = l.find(y => y.nom === e.nom), m = musclesProgramme(dansSemaine(futur, ctx.planType, ctx.alterne));
          if (refuse(`plus:${e.id}:${e.nom}`) || x.series >= P.SERIES_EXERCICE || seriesDe(l) >= P.SERIES_SEANCE || muscles(e.nom).principaux.some(k => (m[k] || 0) + 1 > P.SERIES_MUSCLE)) continue;
          const de = x.series++; ajouts++; reglages++; prop({ cle: `plus:${e.id}:${e.nom}`, type: 'plus', id: e.id, nom: e.nom, de, vers: de + 1, titre: `${e.nom} : 1 série de plus`, detail: [`${de} séries deviennent ${de + 1} dans ${nomSeance(e.id)}`], raison: `Ton meilleur niveau n’est pas battu depuis ${e.sans} semaines, alors que tu as de l’énergie et que tu viens régulièrement.` });
        }
      } else if (reste.length && (!r?.e || !r.z)) res.conseils.push('Réponds aux deux questions pour que je puisse te proposer un réglage.');
    }
    if (exercices.some(e => e.etat === 'recul') && [0, 1, 2, 3, 4, 5, 6].some(j => ctx.ping(decaler(l0, j)) === 3)) res.conseils.push('Tu avais un match : une petite baisse autour est normale, je n’en tire aucune conclusion.');
    if (r?.e && r.e < P.ENERGIE_MIN && !res.propositions.length) res.conseils.push('Énergie basse : mise sur le sommeil et sur tes repas cette semaine.');
  }
  return Object.assign(res, decider(res, { wk, manque, r }));
}
/** Une phrase claire. */
function decider(res, { wk }) {
  const n = res.propositions.length, bien = res.exercices.filter(e => ['progres', 'egal', 'premiere'].includes(e.etat)).length;
  if (n) return { decision: `Je te propose ${n} changement${n > 1 ? 's' : ''}`, pourquoi: res.recul ? 'Rien ne change sans ton accord.' : 'Pas encore assez de recul pour le reste. Rien ne change sans ton accord.' };
  if (!res.recul) return { decision: 'Pas encore assez de recul', pourquoi: 'Il me faut deux semaines de séances. En attendant, tes charges s’ajustent toutes seules.' };
  if (!res.exercices.length) return { decision: 'On reprend quand tu veux', pourquoi: 'Aucune séance notée cette semaine. Les charges s’adapteront à la reprise.' };
  if (wk === 7) return { decision: 'On ne change rien, c’était la semaine légère', pourquoi: 'Elle sert à récupérer. La progression reprend la semaine prochaine.' };
  if (bien * 2 >= res.exercices.length && res.repas === 'dessous') return { decision: 'On garde le programme, mange ton objectif', pourquoi: 'Les séances marchent. C’est l’assiette qui manque.' };
  if (bien * 2 >= res.exercices.length) return { decision: 'On ne change rien, ça marche', pourquoi: res.exercices.some(e => e.stagne || e.etat === 'recul') ? 'Les charges s’ajustent déjà toutes seules là où ça coince.' : 'Continue comme ça.' };
  return { decision: 'On ne change rien pour l’instant', pourquoi: 'Une semaine moins bonne ne suffit pas pour toucher au programme. Les charges s’ajustent toutes seules.' };
}
const active = (id, plan, alterne) => plan.includes(id) || !!alterne && id === 'u2' && plan.includes('p2');
const dansSemaine = (programme, plan, alterne) => Object.fromEntries(Object.entries(programme).filter(([id]) => active(id, plan, alterne) || !plan.some(Boolean)));

/** Retirer ce qui sollicite la zone. Une séance qui n'aurait plus qu'un exercice est mise en pause entière. */
function retrait(programme, plan, alterne, zone) {
  const retires = [], jours = [], detail = [];
  for (const [id, s] of Object.entries(programme)) {
    if (!active(id, plan, alterne)) continue; const touches = s.exercices.map((ex, i) => ({ id, i, ex })).filter(x => sollicite(x.ex.nom, zone)); if (!touches.length) continue;
    const pris = new Set(s.exercices.map(e => e.nom)), l = touches.map(x => { const alt = x.ex.alternative, ok = alt && propose(alt) && !sollicite(alt, zone) && !pris.has(alt); if (ok) pris.add(alt); return { ...x, ...(ok ? { par: alt } : {}) }; });
    if (s.exercices.length - l.filter(x => !x.par).length < 2) { plan.forEach((p, i) => { if (p === id) jours.push({ i, id }); }); detail.push(`${nomSeance(id)} en pause`); continue; }
    retires.push(...l); for (const x of l) detail.push(x.par ? `${nomSeance(id)} : ${x.par} à la place de ${x.ex.nom}` : `${nomSeance(id)} : sans ${x.ex.nom}`);
  }
  return detail.length ? { retires, jours, detail } : null;
}
/** 3 séances : Push 1, Pull 1, Legs. 4 : une quatrième, Push 2 et Pull 2 en alternance. Les jours déjà choisis sont gardés. */
function version(plan, n, alterne) {
  if (plan.filter(Boolean).length <= n || !['p1', 'u1', 'l'].every(x => plan.includes(x))) return null;
  const quatrieme = plan.includes('p2') ? 'p2' : 'u2', garde = ['p1', 'u1', 'l', ...(n === 4 ? [quatrieme] : [])], vus = new Set();
  return { avantPlan: [...plan], avantAlterne: alterne ? 1 : 0, plan: plan.map(x => garde.includes(x) && !vus.has(x) ? (vus.add(x), n === 4 && x === quatrieme ? 'p2' : x) : ''), alterne: n === 4 ? 1 : 0 };
}
/** Version à 4 séances : Pull 2 prend la place de Push 2 une semaine sur deux. */
export const alterner = (plan, l0) => Math.round(ecart('2024-01-01', l0) / 7) % 2 ? plan.map(x => x === 'p2' ? 'u2' : x) : plan;

/* ---------- appliquer, annuler ---------- */
// etat : { prog: { id: [exercices] }, plan, alterne, kcal, allegees }. Les deux fonctions rendent un nouvel état, ou null si le programme a déjà changé.
const copier = e => structuredClone(e), exo = (e, a, nom = a.nom) => e.prog[a.id].findIndex(x => x.nom === nom);
export function appliquer(etat, a) {
  const e = copier(etat);
  if (a.type === 'plus' || a.type === 'moins') { const i = exo(e, a); if (i < 0 || e.prog[a.id][i].series !== a.de) return null; e.prog[a.id][i].series = a.vers; }
  else if (a.type === 'alternative') { const i = exo(e, a); if (i < 0 || exo(e, a, a.nouveau) >= 0) return null; e.prog[a.id][i] = remplacer(e.prog[a.id][i], a.nouveau); }
  else if (a.type === 'allegee') e.allegees = [...new Set([...e.allegees, a.semaine])].sort();
  else if (a.type === 'rythme') { e.plan = [...a.plan]; e.alterne = a.alterne; }
  else if (a.type === 'kcal') e.kcal = a.a;
  else if (a.type === 'retrait') { for (const x of a.retires) { const l = e.prog[x.id], i = l.findIndex(y => y.nom === x.ex.nom); if (i < 0) continue; if (x.par && !l.some(y => y.nom === x.par)) l[i] = remplacer(l[i], x.par); else if (l.length > 1) l.splice(i, 1); } for (const x of a.jours) if (e.plan[x.i] === x.id) e.plan[x.i] = ''; }
  return e;
}
const remplacer = (x, nom) => ({ ...prescription(nom), series: x.series });
/** Défait seulement ce que l'ajustement avait changé. Sert aussi au retour après une douleur. */
export function annuler(etat, a) {
  const e = copier(etat);
  if (a.type === 'plus' || a.type === 'moins') { const i = exo(e, a); if (i < 0 || e.prog[a.id][i].series !== a.vers) return null; e.prog[a.id][i].series = a.de; }
  else if (a.type === 'alternative') { const i = exo(e, a, a.nouveau); if (i < 0 || exo(e, a) >= 0) return null; e.prog[a.id][i] = { ...copier(a.ancien), series: e.prog[a.id][i].series }; }
  else if (a.type === 'allegee') e.allegees = e.allegees.filter(x => x !== a.semaine);
  else if (a.type === 'rythme') { e.plan = [...a.avantPlan]; e.alterne = a.avantAlterne; }
  else if (a.type === 'kcal') e.kcal = Math.min(K.MAX, Math.max(K.MIN, e.kcal + a.de - a.a));
  else if (a.type === 'retrait') {
    for (const x of [...a.retires].sort((p, q) => p.i - q.i)) { const l = e.prog[x.id]; if (l.some(y => y.nom === x.ex.nom)) continue; const i = x.par ? l.findIndex(y => y.nom === x.par) : -1; if (i >= 0) l[i] = copier(x.ex); else if (l.length < 7) l.splice(Math.min(x.i, l.length), 0, copier(x.ex)); }
    for (const x of a.jours) if (!e.plan[x.i] && !e.plan.includes(x.id)) e.plan[x.i] = x.id;
  }
  return e;
}
export const enTendance = t => `${t < 0 ? '−' : '+'}${fr(Math.round(Math.abs(t) * 100) * 10)} g`;

/* ---------- relire un ajustement venu d'une sauvegarde ---------- */
const TYPES = ['plus', 'moins', 'alternative', 'allegee', 'rythme', 'kcal', 'retrait', 'retour'];
const texte = (v, n = 300) => typeof v === 'string' && v.length <= n, plan7 = v => Array.isArray(v) && v.length === 7 && v.every(x => x === '' || Object.hasOwn(SEANCES, x)), entre = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export function relireAjustement(v) {
  if (!v || !TYPES.includes(v.type) || !texte(v.cle, 150) || !estDate(v.sem) || !estDate(v.d) || !texte(v.titre) || !texte(v.raison) || !Array.isArray(v.detail) || v.detail.length > 40 || !v.detail.every(x => texte(x))) return null;
  const o = { type: v.type, cle: v.cle, sem: v.sem, d: v.d, titre: v.titre, raison: v.raison, detail: [...v.detail] }; for (const x of ['refus', 'annule']) if (v[x]) o[x] = 1;
  if (['plus', 'moins', 'alternative'].includes(v.type)) { if (!Object.hasOwn(SEANCES, v.id ?? '') || !connu(v.nom)) return null; o.id = v.id; o.nom = v.nom; }
  if (v.type === 'plus' || v.type === 'moins') { if (!entre(v.de, 1, 8) || !entre(v.vers, 1, 8)) return null; o.de = v.de; o.vers = v.vers; }
  if (v.type === 'alternative') { if (!propose(v.nouveau)) return null; o.nouveau = v.nouveau; if (!o.refus) { o.ancien = relire(v.ancien); if (!o.ancien) return null; } }
  if (v.type === 'allegee') { if (!estDate(v.semaine)) return null; o.semaine = v.semaine; }
  if (v.type === 'kcal') { if (!entre(v.de, K.MIN, K.MAX) || !entre(v.a, K.MIN, K.MAX)) return null; o.de = v.de; o.a = v.a; }
  if (v.type === 'rythme') { if (!plan7(v.plan) || !plan7(v.avantPlan)) return null; Object.assign(o, { plan: [...v.plan], avantPlan: [...v.avantPlan], alterne: v.alterne ? 1 : 0, avantAlterne: v.avantAlterne ? 1 : 0 }); }
  if (v.type === 'retrait' || v.type === 'retour') { if (!Object.hasOwn(ZONES, v.zone ?? '')) return null; o.zone = v.zone; }
  if (v.type === 'retour') { if (!texte(v.retrait, 40)) return null; o.retrait = v.retrait; }
  if (v.type === 'retrait') {
    if (!Array.isArray(v.retires) || !Array.isArray(v.jours)) return null; const l = v.retires.map(x => { const ex = relire(x?.ex); return ex && Object.hasOwn(SEANCES, x.id ?? '') && entre(x.i, 0, 19) ? { id: x.id, i: x.i, ex, ...(propose(x.par) ? { par: x.par } : {}) } : null; });
    if (!l.every(Boolean)) return null; o.retires = l; o.jours = v.jours.filter(x => entre(x?.i, 0, 6) && Object.hasOwn(SEANCES, x.id ?? '')).map(x => ({ i: x.i, id: x.id }));
  }
  return o;
}
