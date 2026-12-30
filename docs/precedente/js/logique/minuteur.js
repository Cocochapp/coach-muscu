// Le minuteur ne compte pas : il garde l'heure de fin. Il reste donc juste après une mise en veille.
export const demarrer = (secondes, maintenant) => ({ debut: maintenant, fin: maintenant + secondes * 1000, signale: false });
export const prolonger = (m, secondes, maintenant) => ({ ...m, fin: Math.max(m.fin, maintenant) + secondes * 1000, signale: false });
export const restant = (m, maintenant) => Math.max(0, Math.ceil((m.fin - maintenant) / 1000));
export const part = (m, maintenant) => Math.min(1, Math.max(0, (m.fin - maintenant) / Math.max(1, m.fin - m.debut)));
export const horloge = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/** État : 'court', 'sonne' (vient de finir), 'depasse' (fini pendant l'absence) ou 'oublie' (fini depuis 10 min). */
export function etat(m, maintenant) {
  const retard = maintenant - m.fin;
  if (retard < 0) return 'court';
  if (retard > 600e3) return 'oublie';
  return !m.signale && retard < 3000 ? 'sonne' : 'depasse';
}
