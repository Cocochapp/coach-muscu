# Coach

Carnet de musculation installable sur iPhone : séances, fiches techniques, repas et suivi. Tout marche sans réseau, et les données restent sur le téléphone.

- `docs/` : l'application publiée (aucune dépendance, aucun serveur)
  - `js/data/` : programme, technique, fiches, aliments, plats
  - `js/logique/` : progression, minuteur, calories, suivi, sauvegarde (fonctions testées)
  - `js/coach/` : les écrans, le chrono, la séance en cours
- `docs/ancienne/` : la version d’avant la refonte, sur les mêmes données
- `docs/videos/` : les animations, téléchargées sur demande seulement
- `blender/` : mannequin, matériel et mouvements (un fichier par exercice dans `exercices/`)
- `tests/` : tests des règles, et parcours dans un navigateur (`tests/e2e/`)
- `outils/` : liste hors connexion, icônes, contrôle de confidentialité

Après chaque changement dans `docs/` : `npm run build`, `npm test`, `npm run e2e`, `npm run prive`.

## Animations

Il faut Blender 5.3 et ffmpeg. Le mannequin se construit une fois avec l'extension MPFB 2.0.18 : `blender -b -P blender/mannequin.py -- rendus/mannequin.blend`.

- Contrôle chiffré (angles, mains, pieds, traversées) : `blender -b rendus/mannequin.blend -P blender/animer.py -- hack_squat mesure rendus/essais`
- Rendu, vidéos et planches : `node outils/animations.mjs hack_squat`. Relancer la commande reprend là où elle s'est arrêtée.
