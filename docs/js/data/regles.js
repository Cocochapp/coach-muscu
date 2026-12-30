// Toutes les règles du coach automatique, au même endroit. Change un nombre ici, puis lance `npm test` et `npm run simuler`.

/* ---------- charge, à chaque séance ---------- */
export const CHARGE = {
  BAISSE: .10,            // « environ 10 % de moins »
  BAISSE_MAX: .20,        // si le palier oblige à baisser de plus de 20 %, la charge est gardée
  SEANCES_BLOQUEES: 3,    // séances sans progrès avant de baisser de 10 %
  SEANCES_SOUS: 2,        // séances de suite sous la fourchette avant d'alléger
  DEPASSE: 3,             // reps au-dessus du haut de la fourchette, sur toutes les séries : « nettement »
  DEBUT: 3,               // semaines 1 à 3 : on garde 3 reps en réserve ; si tu en gardes moins, rien n'augmente
  PALIER_GRAND: .10,      // un palier qui dépasse 10 % de la charge attend que toutes les séries soient en haut de la fourchette
  SEANCES_HAUT: 4,        // sauf après ce nombre de séances de suite avec toutes les séries en haut (2 sans réponse)
  MARGE: .5,              // une hausse attend si elle ferait sans doute tomber de plus d'une demi-rep sous la fourchette
  PAUSE_COURTE: 10,       // jours sans faire l'exercice : 10 % de moins
  PAUSE_LONGUE: 20,       // au-delà : on reprend comme en semaine 1, avec 20 % de moins
  SEMAINE_COMPTE: 3,      // avant cette semaine, l'effort est volontairement bas : pas de « stagnation »
  MEME_SEANCE: 10,        // jours : compare avec la même séance (Legs avec Legs) si elle n'est pas plus vieille que ça
};
/** « Il t'en restait combien ? » : valeur gardée, texte du bouton. */
export const RESERVES = [[0, '0'], [1, '1-2'], [3, '3-4'], [5, '5 ou plus']];

/* ---------- programme, une fois par semaine, toujours avec ton accord ---------- */
export const PROGRAMME = {
  RECUL: 14,              // jours de données avant toute conclusion
  SEMAINE_MIN: 4,         // avant : aucun changement de séries
  STAGNE: 3,              // semaines sans progrès avant de proposer une série
  BLOQUE: 6,              // semaines sans progrès avant de proposer l'alternative
  ENERGIE_MIN: 3,         // énergie minimale pour ajouter une série
  PART_SEANCES: .8,       // séances faites pour ajouter une série : 4 sur 5
  AJOUTS_MAX: 2,          // séries ajoutées par semaine
  SERIES_MUSCLE: 14,      // séries par semaine pour le muscle principal (un muscle secondaire compte pour une demie)
  SERIES_SEANCE: 20,
  SERIES_EXERCICE: 5,
  SERIES_MIN: 2,          // on n'enlève pas de série en dessous
  ALTERNATIVES_MAX: 1,    // exercices remplacés par semaine : un seul, pour savoir ce qui a marché
  REGLAGES_MAX: 3,        // changements de programme proposés en une semaine
  ATTENTE: 3,             // semaines avant de toucher de nouveau au même exercice
  REFUS: 2,               // semaines avant de reproposer ce que tu as refusé
  EXOS_EN_BAISSE: 3,      // exercices en baisse, deux semaines de suite : semaine allégée
  REPS_BAISSE: 2,         // à charge égale, reps perdues sur l'exercice pour parler de baisse
  EXOS_FATIGUE: 3,        // exercices bloqués avec une énergie basse : semaine allégée plutôt qu'une série en moins
  ECART_ALLEGEES: 3,      // semaines entre deux semaines allégées
  MATCH: 2,               // jours après un match où une baisse ne compte pas
  MANQUEES: 3,            // semaines avec des séances manquées, sur les 4 dernières : version plus courte
};

/* ---------- calories ---------- */
export const CALORIES = {
  PESEES: 4, SUR: 14,     // au moins 4 pesées sur les 14 derniers jours
  FENETRE: 28,            // la tendance regarde jusqu'à 28 jours, mais jamais avant le dernier ajustement
  ETENDUE: 10,            // jours entre la première et la dernière pesée
  LENT: .15, RAPIDE: .40, // kg par semaine
  PAS: 150, MIN: 2700, MAX: 3600,
  ATTENTE: 14,            // jours entre deux ajustements
  REPAS_JOURS: 14,        // jours de repas relus avant de toucher à l'objectif
  REPAS_NOTES: .80,       // part des repas notés en dessous de laquelle on ne conclut rien
  ECART_REPAS: 150,       // kcal par jour entre ce que tu manges et l'objectif : au-delà, on vise d'abord l'objectif
  IDEE: { texte: 'un verre de lait et une banane', ing: [['lait', 250], ['banane', 120]] },
};

/* ---------- douleur ---------- */
export const DOULEUR = { FORTE: 4, DUREE: 10 }; // FORTE : à partir de 4 sur 10, retrait proposé. DUREE : jours pendant lesquels la réponse compte.
const COUDE = ['Extension triceps corde', 'Extension triceps à la barre, poulie', 'Extension triceps au-dessus de la tête, poulie', 'Extension triceps haltère au-dessus de la tête', 'Développé couché prise serrée', 'Dips assistés', 'Curl poulie basse', 'Curl barre EZ', 'Curl marteau', 'Curl haltères', 'Curl incliné haltères', 'Tractions assistées'];
/** Exercices qui sollicitent le plus chaque zone. L'alternative d'un exercice n'est proposée que si elle n'est pas dans la même liste. */
export const SOLLICITE = {
  epaule: ['Développé incliné machine', 'Développé incliné haltères', 'Développé couché haltères', 'Chest press machine', 'Écarté poulie basse vers le haut', 'Pec deck', 'Développé épaules machine', 'Développé épaules haltères', 'Élévation latérale poulie', 'Élévation latérale haltères', 'Élévation latérale machine', 'Extension triceps au-dessus de la tête, poulie', 'Extension triceps haltère au-dessus de la tête', 'Développé couché prise serrée', 'Dips assistés', 'Tractions assistées', 'Pull-over poulie haute', 'Pull-over haltère', 'Relevé de genoux suspendu'],
  coude: COUDE,
  poignet: ['Développé couché haltères', 'Développé incliné haltères', 'Développé épaules haltères', 'Développé couché prise serrée', 'Curl poulie basse', 'Curl barre EZ', 'Curl haltères', 'Curl incliné haltères', 'Extension triceps à la barre, poulie', 'Relevé de genoux suspendu', 'Soulevé de terre roumain haltères'],
  dos: ['Soulevé de terre roumain haltères', 'Extension au banc à lombaires', 'Hack squat', 'Presse à cuisses', 'Rowing assis poulie', 'Mollets debout', 'Crunch poulie haute', 'Crunch machine'],
  hanche: ['Hack squat', 'Presse à cuisses', 'Soulevé de terre roumain haltères', 'Extension au banc à lombaires', 'Relevé de genoux suspendu'],
  genou: ['Hack squat', 'Presse à cuisses', 'Leg extension'],
  cheville: ['Mollets debout', 'Mollets à la presse', 'Hack squat'],
  autre: [], // zone inconnue : conseil seulement, aucun retrait automatique
};
