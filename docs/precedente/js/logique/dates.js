// Dates au format AAAA-MM-JJ, à l'heure locale. Lundi = 0.
export const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const JOURS_LONGS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const versDate = s => new Date(s + 'T12:00:00');
export const ecart = (a, b) => Math.round((versDate(b) - versDate(a)) / 864e5);
export const jourSemaine = s => (versDate(s).getDay() + 6) % 7;
export const decaler = (s, n) => { const d = versDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const lundi = s => decaler(s, -jourSemaine(s));
export const estDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(versDate(s)) && iso(versDate(s)) === s;
export const dateCourte = s => versDate(s).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
export const jourMois = s => versDate(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
