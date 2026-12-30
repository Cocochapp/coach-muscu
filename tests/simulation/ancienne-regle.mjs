// L'ancienne règle de charge (une rep de plus par séance), figée pour la comparer à la nouvelle dans les simulations. L'application ne s'en sert pas.
import { baisser, ajouterAide, palierDefaut, estAssiste, estPoidsDuCorps } from '../../docs/js/logique/progression.js';
import { parHaltere } from '../../docs/js/data/programme.js'; import { CHARGE } from '../../docs/js/data/regles.js'; import { ecart } from '../../docs/js/logique/dates.js'; import { fr } from '../../docs/js/logique/nombres.js';
const EPS = 1e-9, net = n => Math.round(n * 1000) / 1000;
const maxi = s => Math.max(...s.map(y => y.w || 0));
/** Reps totales sur les n premières séries : une séance de 2 séries se compare à une séance de 4. */
const reps = (s, n) => s.slice(0, n).reduce((a, y) => a + y.r, 0);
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
  const viser = (plus = 1) => { const c = Array.from({ length: n }, (_, j) => Math.min(max, Math.max(min, derniere[j]?.r ?? pire))); if (plus) { const m = Math.min(...c), j = c.indexOf(m); if (m < max) c[j]++; } return c; };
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
    return pire >= max ? rep(null, viser(0), 'egal', 'Haut de la fourchette atteint, ralentis la descente pour durcir.') : rep(null, viser(), 'egal', 'Vise une rep de plus.');
  }
  // 3. Sous la fourchette : une fois ne change rien, deux fois de suite allègent.
  if (sous(ref)) {
    if (!(normales.length >= CHARGE.SEANCES_SOUS && normales.slice(0, CHARGE.SEANCES_SOUS).every(sous))) return rep(kg, viser(0), 'egal', `Une séance sous ${min} reps, ça arrive. Même charge, vise ${min} reps.`);
    const b = alleger(), c = !b.garde ? b.charge : as ? net(kg + pas) : kg - pas > EPS ? net(kg - pas) : kg;
    return c === kg ? rep(kg, egales(min), 'egal', `Deux séances sous ${min} reps, mais c’est déjà le plus petit palier, garde la charge.`) : rep(c, egales(min), 'moins', `Deux séances de suite sous ${min} reps, ${as ? 'ajoute un peu d’aide' : 'allège'} pour retrouver des reps propres.`);
  }
  if (gel) return rep(kg, viser(0), 'egal', 'Zone sensible cette semaine, même charge, sans forcer.');
  // 4. En haut de la fourchette.
  if (enHaut(ref)) {
    if (as && kg <= 0) return rep(0, viser(0), 'egal', 'Tu n’as plus besoin d’aide, passe à la version sans assistance.');
    const deja = normales[1] && enHaut(normales[1]) && maxi(normales[1].series) === kg;
    if (r === 0 && !deja) return rep(kg, viser(0), 'egal', `${max} reps partout, mais il ne t’en restait aucune, consolide une séance de plus.`);
    const large = pire >= max + CHARGE.DEPASSE;
    return rep(monter(), egales(min), 'plus', large ? `Tu dépasses largement ${max} reps, donc ${palierTexte}.` : `Toutes tes séries à ${max} reps, donc ${palierTexte}.`);
  }
  // 5. Beaucoup trop facile.
  if (r === 5 && !(as && kg <= 0)) return rep(monter(), egales(min), 'plus', `Il te restait 5 reps ou plus, donc ${palierTexte}.`);
  // 6. Trois séances sans progrès. Ne compte pas si tu gardais encore 3 reps ou plus : il faut d'abord pousser un peu plus.
  const l = normales.slice(0, CHARGE.SEANCES_BLOQUEES);
  if (l.length === CHARGE.SEANCES_BLOQUEES && l.every(h => h.semaine >= CHARGE.SEMAINE_COMPTE && maxi(h.series) === kg)) {
    const k = Math.min(...l.map(h => h.series.length)), m = l.map(h => reps(h.series, k));
    if (m.every((x, j) => !j || m[j - 1] <= x)) {
      if (r >= 3) return rep(kg, viser(), 'egal', 'Il te restait 3 reps ou plus, même charge, va chercher une rep de plus.');
      const b = alleger();
      return rep(b.charge, egales(min), b.garde ? 'egal' : 'moins', b.garde ? `3 séances sans progrès. Baisser d’un palier serait trop : garde la charge et repars à ${min} reps.` : `3 séances sans progrès, ${as ? 'ajoute un peu d’aide' : 'allège d’environ 10 %'} et repars.`);
    }
  }
  return rep(kg, viser(), 'egal', 'Même charge, vise une rep de plus.');
}

