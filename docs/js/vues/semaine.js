import { SEANCES, SEMAINES } from '../data/programme.js';
import { alertes, PING } from '../logique/semaine.js';
import { JOURS, JOURS_LONGS, iso, lundi, decaler, jourMois } from '../logique/dates.js';
import { totalProgramme } from '../logique/programme.js';
import * as M from '../modele.js';
import { lireCle } from '../stockage.js';
import { IC } from '../dessin.js';
import { entete, onglets } from './commun.js';

export const etat = { lundi: null };
export const lundiVu = () => etat.lundi || lundi(iso());
export function vue(sous) {
  const type = sous === 'type', l0 = lundiVu(), s = type ? M.reglages() : M.semaineDe(l0), w = M.semaineActuelle();
  // Semaine type : elle se répète, donc le samedi d'avant est aussi celui de la semaine type.
  const a = alertes(l0, type ? j => { const i = (new Date(j + 'T12:00:00').getDay() + 6) % 7; return { seance: s.plan[i], ping: s.ping[i] }; } : M.jourPlan);
  return entete('Semaine', `Semaine ${w} du programme`) + `<main>${onglets('semaine', type ? 'type' : 'dates', [['dates', 'Par date'], ['type', 'Semaine type']])}
  ${type ? '<p class="doux">Le modèle utilisé quand tu ne changes rien. Place ici tes entraînements habituels.</p>' : `<div class="jour"><button class="rond" data-a="semaine-p" data-n="-7" aria-label="Semaine précédente">${IC.retour}</button><b>${l0 === lundi(iso()) ? 'Cette semaine' : 'Semaine du ' + jourMois(l0)}</b><button class="rond" data-a="semaine-p" data-n="7" aria-label="Semaine suivante">${IC.suite}</button></div>`}
  ${a.graves.length ? `<div class="info alerte"><ul>${a.graves.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
  <div class="planning">${JOURS.map((j, i) => { const d = decaler(l0, i); return `<div class="${!type && d === iso() ? 'auj' : ''}"><b>${j}<small>${type ? '' : d.slice(8).replace(/^0/, '')}</small></b><select data-plan="${i}" aria-label="Séance du ${JOURS_LONGS[i]}"><option value="">Repos</option>${Object.entries(SEANCES).map(([k, x]) => `<option value="${k}" ${s.plan[i] === k ? 'selected' : ''}>${x.nom}</option>`).join('')}</select><select data-ping="${i}" aria-label="Ping du ${JOURS_LONGS[i]}" class="${s.ping[i] === 3 ? 'match' : ''}">${PING.map((x, v) => `<option value="${v}" ${s.ping[i] === v ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`; }).join('')}</div>
  ${!type && lireCle('p-' + l0) ? '<button class="large" data-a="semaine-type">Revenir à ma semaine type</button>' : ''}
  ${a.conseils.length ? `<div class="info"><ul>${a.conseils.map(x => `<li>${x}</li>`).join('')}</ul></div>` : a.graves.length ? '' : `<p class="info">${s.ping.some(Boolean) ? 'Aucun conflit avec ton ping.' : 'Ajoute tes jours de ping et de match pour vérifier que tout s’enchaîne bien.'}</p>`}
  <a class="bouton large" href="#programme">Modifier le programme<small>${totalProgramme(M.programme())} séries par semaine</small></a>
  <section><h3>Tes 12 semaines</h3><ol class="douze">${SEMAINES.map(p => `<li class="${w >= p.de && w <= p.a ? 'auj' : ''}"><b>${p.de === p.a ? p.de : p.de + ' à ' + p.a}</b><span>${p.texte}</span></li>`).join('')}</ol><p class="doux">Après la semaine 12, l’app reprend à la semaine 4. Prends aussi une semaine légère si tu baisses deux séances de suite, si tu dors mal ou si les courbatures durent.</p></section>
  <section><h3><label for="debut">Début du programme</label></h3><input type="date" id="debut" value="${M.reglages().start}"><p class="doux">Sinon, il démarre tout seul à ta première série validée.</p></section></main>`;
}
