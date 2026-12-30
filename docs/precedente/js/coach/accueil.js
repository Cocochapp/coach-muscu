// Premier lancement : installation, poids de départ. Et les crédits.
import { barre } from '../dessin.js';
import { PAR_ID } from '../data/plats.js';
import { CREDITS } from '../data/credits.js';
import { esc, etiquette, tete } from './base.js';
export const installer = () => `<section class="page accueil">${barre(['fait', 'fait', 'fait', 'fait', 'fait'])}<h1>Installe Coach</h1><p>À faire une seule fois, depuis Safari. Ensuite, Coach s’ouvre en plein écran et marche sans réseau.</p>
  <ol class="consignes"><li><b>Touche « Partager »</b><br>Si tu ne le vois pas, touche d’abord le bouton ··· de Safari.</li><li><b>Choisis « Sur l’écran d’accueil »</b><br>Descends dans la liste si besoin.</li><li><b>Touche « Ajouter »</b><br>Puis ouvre Coach depuis ton écran d’accueil.</li></ol>
  <p>Note tes séances dans l’app installée, pas ici : Safari et l’app installée peuvent garder des données séparées.</p>${etiquette('Essayer sans installer', 'sans-installer', '', 'simple')}</section>`;
export const poidsDepart = () => `<section class="page accueil">${barre(['fait', '', '', '', ''])}<h1>Ton poids de départ</h1><p>Il sert à suivre ta progression. Il reste sur ce téléphone et n’est envoyé nulle part.</p>
  <form class="pesee" data-f="depart"><label for="depart">Poids en kg</label><div><input id="depart" inputmode="decimal" autocomplete="off" placeholder="–"><button class="fort">Commencer</button></div></form>${etiquette('J’ai déjà des données à récupérer', 'recuperer', '', 'simple')}</section>`;
export const credits = () => `<section class="page">${tete('Crédits')}<p>Photos sous licence Pexels, libres de droits. Merci à leurs auteurs.</p><ul class="historique">${Object.entries(CREDITS).map(([p, [id, auteur]]) => `<li><span>${esc(PAR_ID[p].nom)}</span><a href="https://www.pexels.com/photo/${id}/" target="_blank" rel="noopener">${esc(auteur)}</a></li>`).join('')}</ul><p>Animations créées pour Coach avec Blender. Corps de base : MPFB, licence CC0. Police : Archivo, licence OFL.</p></section>`;
