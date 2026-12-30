# Coach

Carnet de musculation installable sur iPhone : séances, fiches techniques, repas et suivi. Tout marche sans réseau, et les données restent sur le téléphone.

- `docs/` : l'application publiée (aucune dépendance, aucun serveur)
  - `js/data/` : programme, technique, fiches, aliments, plats
  - `js/logique/` : progression, minuteur, calories, suivi, sauvegarde (fonctions testées)
  - `js/vues/` : les écrans
- `tests/` : tests des règles, et parcours dans un navigateur (`tests/e2e/`)
- `outils/` : liste hors connexion, icônes, contrôle de confidentialité

Après chaque changement dans `docs/` : `npm run build`, `npm test`, `npm run e2e`, `npm run prive`.
