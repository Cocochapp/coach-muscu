// Règles de charge. Fonctions pures : aucune lecture de l'écran ni du stockage. Les nombres sont dans data/regles.js.
import { SEMAINES, ASSISTES, POIDS_DU_CORPS, estHaltere, parHaltere } from '../data/programme.js';
import { CHARGE } from '../data/regles.js';
import { ecart, decaler, lundi } from './dates.js';
import { fr } from './nombres.js';

const EPS = 1e-9;
const net = n => Math.round(n * 1000) / 1000;

export const estAssiste = nom => ASSISTES.includes(nom);
export const estPoidsDuCorps = nom => POIDS_DU_CORPS.includes(nom);
/** L'unité à écrire après une charge : la seule source pour tous les écrans. */
export const unite = nom => estAssiste(nom) ? 'kg d’aide' : parHaltere(nom) ? 'kg par haltère' : 'kg';
export const minuscule = t => t && t[0].toLowerCase() + t.slice(1);
/** « Monte : il te restait 5 reps ou plus, donc 2,5 kg de plus. » */
export const phrase = c => c.mot ? `${c.mot} : ${minuscule(c.raison)}` : c.raison;

/** Semaine 1 à 12, puis retour à la semaine 4. */
export function semaineProgramme(debut, jour) {
  if (!debut) return 1;
  const s = Math.max(1, Math.floor(ecart(debut, jour) / 7) + 1);
  return s <= 12 ? s : (s - 4) % 9 + 4;
}
/** Après plus de 20 jours sans aucune séance, le programme repart en semaine 1 le jour de la reprise. Rien n'est modifié : c'est calculé. */
export function debutEffectif(debut, dates, jour) {
  if (!debut) return debut;
  let d = debut, avant = null;
  for (const x of [...new Set([...dates.filter(y => y < jour), jour])].sort()) { if (avant && ecart(avant, x) > CHARGE.PAUSE_LONGUE && x > d) d = x; avant = x; }
  return d;
}
/** Semaine à suivre : 7 si tu as accepté une semaine allégée. Celle d'après ne l'est pas une deuxième fois. */
export function semaineSuivie({ debut, dates = [], allegees = [], jour }) {
  const w = semaineProgramme(debutEffectif(debut, dates, jour), jour), l = lundi(jour);
  return allegees.includes(l) ? 7 : w === 7 && allegees.includes(decaler(l, -7)) ? 8 : w;
}
export const consigneSemaine = s => SEMAINES.find(p => s >= p.de && s <= p.a);
export const nbSeries = (n, s) => s === 1 ? Math.min(2, n) : s === 2 ? Math.min(3, n) : s === 7 ? Math.ceil(n / 2) : n;

/** Palier par défaut : 2 kg aux haltères, 5 kg d'aide, sinon celui du programme. */
export const palierDefaut = (nom, ex) => estHaltere(nom) ? 2 : estAssiste(nom) ? 5 : ex.palier;

/**
 * Baisse de 10 %, arrondie au palier le plus proche.
 * Si rien ne change : un palier de moins. Si la baisse dépasse 20 % : charge gardée.
 */
export function baisser(charge, palier, part = CHARGE.BAISSE, max = CHARGE.BAISSE_MAX) {
  let c = net(Math.round(charge * (1 - part) / palier) * palier);
  if (c >= charge - EPS) c = net(charge - palier);
  const garde = c <= 0 || (charge - c) / charge > max + EPS;
  return { charge: garde ? charge : c, garde };
}

/**
 * Même règle pour un exercice assisté, en ajoutant de l'aide.
 * La baisse se mesure sur la charge réellement soulevée : poids du corps moins aide.
 * Sans poids du corps connu, on ajoute un palier.
 */
export function ajouterAide(aide, palier, poidsCorps, part = CHARGE.BAISSE, max = CHARGE.BAISSE_MAX) {
  if (!poidsCorps || poidsCorps <= aide) return { charge: net(aide + palier), garde: false };
  const soulevee = poidsCorps - aide;
  let a = net(Math.round((aide + soulevee * part) / palier) * palier);
  if (a <= aide + EPS) a = net(aide + palier);
  const garde = (a - aide) / soulevee > max + EPS;
  return { charge: garde ? aide : a, garde };
}

const maxi = s => Math.max(...s.map(y => y.w || 0));
/** Reps totales sur les n premières séries : une séance de 2 séries se compare à une séance de 4. */
const reps = (s, n) => s.slice(0, n).reduce((a, y) => a + y.r, 0);
const RESERVE_DEBUT = 3;
const MOTS = { plus: 'Monte', moins: 'Allège', egal: 'Garde', debut: '' };

/**
 * Conseil du jour.
 * historique : séances passées de l'exercice, la plus récente d'abord : { semaine, d, series: [{ w, r }], reserve }.
 *   reserve : 0, 1 (1-2), 3 (3-4), 5 (5 ou plus), ou absent si la question n'a pas eu de réponse.
 * n : séries prévues. jour : date de la séance. gel : une douleur légère touche cet exercice, donc pas d'augmentation.
 * Retourne { derniere, le, raison, charge, reps, cibles, sens, mot } ; charge = null si aucune charge à proposer.
 */
export function conseiller({ nom, ex, historique, semaine, palier, poidsCorps, n = ex.series, jour, gel = false, dernierJour }) {
  const { min, max } = ex, pdc = estPoidsDuCorps(nom), as = estAssiste(nom), pas = palier || palierDefaut(nom, ex);
  const egales = r => Array(n).fill(r);
  if (!historique.length) return { derniere: null, le: null, charge: null, reps: min, cibles: egales(min), sens: 'debut', mot: '', raison: pdc ? `Vise ${min} reps propres.` : `Première fois : choisis une ${as ? 'aide' : 'charge'} qui te laisse 4 à 5 reps en réserve.` };

  const normales = historique.filter(h => h.semaine !== 7), ref = normales[0] || historique[0], derniere = ref.series, kg = maxi(derniere), pire = Math.min(...derniere.map(y => y.r));
  const rep = (charge, cibles, sens, raison, mot = MOTS[sens]) => ({ derniere, le: ref.d ?? null, charge: pdc ? null : charge, reps: cibles[0], cibles, sens, mot, raison });
  /** Mêmes reps que la dernière fois, dans la fourchette, avec une rep de plus sur la première série la plus faible. */
  const viser = (plus = 1, l = derniere) => { const bas = Math.min(...l.map(y => y.r)), c = Array.from({ length: n }, (_, j) => Math.min(max, Math.max(min, l[j]?.r ?? bas))); if (plus) { const m = Math.min(...c), j = c.indexOf(m); if (m < max) c[j]++; } return c; };
  /** Chaque série gagne plus(j) reps, sans dépasser le haut de la fourchette. */
  const viserPartout = plus => viser(0).map((x, j) => Math.min(max, x + plus(j)));
  const alleger = (part, limite) => as ? ajouterAide(kg, pas, poidsCorps, part, limite) : baisser(kg, pas, part, limite);
  const monter = () => as ? net(Math.max(0, kg - pas)) : net(kg + pas), palierTexte = as ? `${fr(Math.min(pas, kg))} kg d’aide en moins` : `${fr(pas)} kg de plus${parHaltere(nom) ? ' par haltère' : ''}`;

  // 1. Une pause passe avant tout le reste.
  const absent = jour && (dernierJour || historique[0].d) ? ecart(dernierJour || historique[0].d, jour) : 0;
  if (absent > CHARGE.PAUSE_LONGUE) {
    const b = alleger(CHARGE.BAISSE_MAX, .3);
    return rep(b.charge, egales(min), b.garde || pdc ? 'egal' : 'moins', `${absent} jours sans cet exercice, reprends doucement, avec 4 à 5 reps en réserve.`);
  }
  // 2. Semaine légère.
  if (semaine === 7) {
    if (pdc) return rep(null, egales(min), 'leger', 'Semaine légère, reste facile.', 'Allège');
    const b = alleger();
    return rep(b.charge, egales(min), 'leger', b.garde ? 'Semaine légère, même charge car le palier serait trop grand. Moins de séries, 4 à 5 reps en réserve.' : `Semaine légère, ${as ? 'un peu plus d’aide' : 'environ 10 % de moins'}. Reste facile.`, b.garde ? 'Garde' : 'Allège');
  }
  if (absent >= CHARGE.PAUSE_COURTE) {
    const b = alleger();
    return rep(b.charge, egales(min), b.garde || pdc ? 'egal' : 'moins', b.garde || pdc ? `${absent} jours sans cet exercice, repars à ${min} reps.` : `${absent} jours sans cet exercice, ${as ? 'un peu plus d’aide' : 'environ 10 % de moins'} pour repartir.`);
  }
  const enHaut = h => Math.min(...h.series.map(y => y.r)) >= max, sous = h => Math.min(...h.series.map(y => y.r)) < min, r = ref.reserve;
  if (pdc) {
    if (gel) return rep(null, viser(0), 'egal', 'Zone sensible cette semaine, mêmes reps, sans forcer.');
    return pire >= max ? rep(null, viser(0), 'egal', 'Haut de la fourchette atteint, ralentis la descente pour durcir.') : r === 0 ? rep(null, viser(), 'egal', 'Il ne t’en restait aucune, vise une seule rep de plus au total.') : r >= 3 ? rep(null, viserPartout(() => 2), 'egal', 'Il te restait 3 reps ou plus, vise 1 à 2 reps de plus par série.') : rep(null, viserPartout(() => 1), 'egal', 'Vise 1 rep de plus sur chaque série.');
  }
  // 3. Sous la fourchette : une fois ne change rien. Deux fois de suite après une hausse : retour à la charge d'avant. Sinon, 10 % de moins.
  if (sous(ref)) {
    if (!(normales.length >= CHARGE.SEANCES_SOUS && normales.slice(0, CHARGE.SEANCES_SOUS).every(sous))) return rep(kg, viser(0), 'egal', `Une séance sous ${min} reps, ça arrive. Même charge, vise ${min} reps.`);
    const prec = normales.slice(0, CHARGE.SEANCES_SOUS).every(h => maxi(h.series) === kg) && normales[CHARGE.SEANCES_SOUS], p = prec ? maxi(prec.series) : null;
    if (prec && (as ? p > kg && (!poidsCorps || (p - kg) / (poidsCorps - kg) <= CHARGE.BAISSE_MAX + EPS) : p < kg && p > 0 && (kg - p) / kg <= CHARGE.BAISSE_MAX + EPS)) return rep(p, viser(0, prec.series), 'moins', `Deux séances de suite sous ${min} reps, reviens à ${fr(p)} ${unite(nom)} pour retrouver des reps propres.`);
    const b = alleger(), c = !b.garde ? b.charge : as ? net(kg + pas) : kg - pas > EPS ? net(kg - pas) : kg;
    return c === kg ? rep(kg, egales(min), 'egal', `Deux séances sous ${min} reps, mais c’est déjà le plus petit palier, garde la charge.`) : rep(c, egales(min), 'moins', `Deux séances de suite sous ${min} reps, ${as ? 'ajoute un peu d’aide' : 'allège'} pour retrouver des reps propres.`);
  }
  if (gel) return rep(kg, viser(0), 'egal', 'Zone sensible cette semaine, même charge, sans forcer.');
  const haut = enHaut(ref), debut = semaine <= CHARGE.DEBUT;
  if (haut && as && kg <= 0) return rep(0, viser(0), 'egal', 'Tu n’as plus besoin d’aide, passe à la version sans assistance.');
  // 4. Premières semaines : l'effort reste loin de l'échec.
  if (debut && r < RESERVE_DEBUT) return rep(kg, viser(0), 'egal', 'Jusqu’à la semaine 3, garde 3 reps en réserve, donc même charge et mêmes reps.');
  // 5. Monter d'un palier, jamais plus. Un grand palier demande toutes les séries en haut, avec au moins 1 rep en réserve ; sans réponse, deux séances de suite.
  const soulevee = as ? poidsCorps > kg ? poidsCorps - kg : null : kg, grand = soulevee != null && pas / soulevee > CHARGE.PALIER_GRAND + EPS, large = pire >= max + CHARGE.DEPASSE;
  const milieu = Math.ceil((min + max) / 2);
  // Reps à attendre après la hausse : celles faites, plus la réserve, moins ce que coûte le palier. Trop peu, on attend. Quelques séances de suite tout en haut suffisent quand même, pour ne jamais rester bloqué.
  const prevues = soulevee ? pire + (r ?? 1) - pas / soulevee * (30 + pire) : max, tenu = k => normales.length >= k && normales.slice(0, k).every(h => enHaut(h) && maxi(h.series) === kg), prudent = tenu(r == null ? 2 : CHARGE.SEANCES_HAUT) || prevues >= min - CHARGE.MARGE - EPS;
  const pret = prudent && (grand ? haut && (r >= 1 || r == null && (tenu(2) || large)) : r === 5 || (r === 3 ? pire >= milieu : r === 1 ? derniere[0].r >= max && pire >= max - 1 : r == null && haut));
  if (pret) {
    const motif = large ? `Tu dépasses largement ${max} reps` : r === 5 ? 'Il te restait 5 reps ou plus' : haut ? `Toutes tes séries à ${max} reps` : r === 3 ? `Il te restait 3 à 4 reps, avec au moins ${milieu} reps partout` : `Première série à ${max} reps et les autres juste derrière`;
    return rep(monter(), egales(min), 'plus', `${motif}, donc ${palierTexte}.${debut ? ' Garde 3 reps en réserve.' : ''}`);
  }
  if (haut) return rep(kg, viser(0), 'egal', r === 0 ? `${max} reps partout, mais il ne t’en restait aucune, garde la charge jusqu’à finir avec 1 rep en réserve.` : `${max} reps partout, mais le palier est grand pour cette charge, confirme encore une séance.`);
  // 6. Il t'en restait 3 ou plus : 1 à 2 reps de plus par série.
  if (r >= 3) return rep(kg, viserPartout(j => debut && r === 3 || derniere[j]?.r >= milieu ? 1 : 2), 'egal', r === 5 ? 'Il te restait 5 reps ou plus, mais le palier est grand pour cette charge, vise d’abord 1 à 2 reps de plus par série.' : `Il te restait 3 à 4 reps, vise ${debut ? '1 rep' : '1 à 2 reps'} de plus par série.`);
  // 7. Trois séances sans progrès.
  const l = normales.slice(0, CHARGE.SEANCES_BLOQUEES);
  if (l.length === CHARGE.SEANCES_BLOQUEES && l.every(h => h.semaine >= CHARGE.SEMAINE_COMPTE && maxi(h.series) === kg)) {
    const k = Math.min(...l.map(h => h.series.length)), m = l.map(h => reps(h.series, k));
    if (m.every((x, j) => !j || m[j - 1] <= x)) {
      const b = alleger();
      return rep(b.charge, egales(min), b.garde ? 'egal' : 'moins', b.garde ? `3 séances sans progrès. Baisser d’un palier serait trop, garde la charge et repars à ${min} reps.` : `3 séances sans progrès, ${as ? 'ajoute un peu d’aide' : 'allège d’environ 10 %'} et repars.`);
    }
  }
  // 8. Sinon, des reps : une par série, ou une seule en tout s'il ne t'en restait aucune.
  return r === 0 ? rep(kg, viser(), 'egal', 'Il ne t’en restait aucune, vise une seule rep de plus au total.') : rep(kg, viserPartout(() => 1), 'egal', `${r === 1 ? 'Il te restait 1 à 2 reps' : 'Même charge'}, vise 1 rep de plus sur chaque série.`);
}

/**
 * Passé d'un exercice, la séance la plus récente d'abord. Si l'exercice revient deux fois par semaine, seule la même séance compte (Legs avec Legs),
 * tant qu'elle n'est pas trop ancienne. dernierJour : la dernière fois que l'exercice a été fait, quelle que soit la séance.
 */
export function passe(seances, nom, { id, avant, sauf }) {
  const tout = seances.filter(x => x.cle !== sauf && x.d <= avant).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0).flatMap(x => x.ex.filter(z => z.n === nom).map(z => ({ id: x.id, d: x.d, semaine: x.wk, series: (z.s || []).filter(y => y?.ok), reserve: z.q })).filter(h => h.series.length));
  const meme = tout.filter(h => h.id === id);
  return { historique: meme.length && ecart(meme[0].d, tout[0].d) <= CHARGE.MEME_SEANCE ? meme : tout, dernierJour: tout[0]?.d };
}
