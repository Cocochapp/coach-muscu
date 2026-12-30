// Conflits entre la muscu et le ping. ping : 0 rien, 1 léger, 2 intense, 3 match.
import { SEANCES } from '../data/programme.js';
import { JOURS_LONGS, decaler, jourSemaine } from './dates.js';
export const PING = ['Pas de ping', 'Ping léger', 'Ping intense', 'Match'];

/** lire(date) renvoie { seance, ping }. Les deux jours avant le lundi sont regardés aussi. */
export function alertes(debut, lire) {
  const graves = [], conseils = [], vus = new Set();
  for (let i = 0; i < 7; i++) {
    const jour = decaler(debut, i), { seance, ping } = lire(jour), nom = JOURS_LONGS[jourSemaine(jour)];
    if (seance) vus.add(seance);
    if (ping === 3) {
      for (const d of [1, 2]) if (lire(decaler(jour, -d)).seance === 'l') graves.push(`Legs tombe ${d === 1 ? 'la veille de' : 'deux jours avant'} ton match du ${nom}, soit ${d === 1 ? 'moins de' : 'environ'} 48 h avant. Avance-la si tu peux.`);
      if (seance) graves.push(`${SEANCES[seance].nom} est prévu un jour de match (${nom}). Mieux vaut le repos.`);
    }
    if (ping === 2 && seance === 'l') graves.push(`Legs et ping intense le même jour (${nom}). Déplace l’un des deux.`);
    if (ping && ping < 3 && seance && seance !== 'l') conseils.push(`${nom[0].toUpperCase() + nom.slice(1)} : muscu le matin, ping plus tard, avec si possible 6 h entre les deux.`);
  }
  const manque = Object.keys(SEANCES).filter(x => !vus.has(x));
  if (manque.length) conseils.push(`Pas placé cette semaine : ${manque.map(x => SEANCES[x].nom).join(', ')}.`);
  return { graves, conseils };
}
