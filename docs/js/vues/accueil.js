import { barre, IC } from '../dessin.js';
export const installer = () => `<main class="accueil">${barre(['fait', 'fait', 'fait', 'fait', 'fait'])}<h1>Installe Coach</h1><p>À faire une seule fois, depuis Safari. Ensuite, Coach s’ouvre en plein écran et marche sans réseau.</p>
<ol class="etapes"><li><span>Touche <b>Partager</b> ${IC.partager}</span><small>Si tu ne le vois pas, touche d’abord le bouton ··· de Safari.</small></li><li><span>Choisis <b>Sur l’écran d’accueil</b></span><small>Descends dans la liste si besoin.</small></li><li><span>Touche <b>Ajouter</b></span><small>Puis ouvre Coach depuis ton écran d’accueil.</small></li></ol>
<p class="info"><b>Note tes séances dans l’app installée, pas ici.</b> Safari et l’app installée peuvent garder des données séparées.</p><button class="large" data-a="sans-installer">Essayer dans Safari sans installer</button></main>`;
export const poidsDepart = () => `<main class="accueil">${barre(['fait', '', '', '', ''])}<h1>Ton poids de départ</h1><p>Il sert à suivre ta progression. Il reste sur ce téléphone et n’est envoyé nulle part.</p>
<form data-f="depart"><div class="regle seule"><label for="depart">kg</label><input id="depart" inputmode="decimal" autocomplete="off" placeholder="–"></div><button class="fort large">Commencer</button></form>
<button class="large" data-a="recuperer">J’ai déjà des données à récupérer</button></main>`;
