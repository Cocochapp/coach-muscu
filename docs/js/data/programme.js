// Les 5 séances. Chaque exercice : nom, alternative, séries, reps min, reps max, repos (s), palier (kg).
const ex = (nom, alternative, series, min, max, repos, palier) => ({ nom, alternative, series, min, max, repos, palier });

export const SEANCES = {
  p1: {
    nom: "Push 1", but: "Haut des pecs et épaules",
    exercices: [
      ex("Développé incliné machine", "Développé incliné haltères", 3, 8, 10, 150, 2.5),
      ex("Développé couché haltères", "Chest press machine", 3, 8, 12, 120, 2),
      ex("Écarté poulie basse vers le haut", "Pec deck", 2, 12, 15, 75, 2.5),
      ex("Développé épaules machine", "Développé épaules haltères", 3, 8, 12, 120, 2.5),
      ex("Élévation latérale poulie", "Élévation latérale haltères", 4, 12, 15, 60, 1.25),
      ex("Extension triceps corde", "Extension triceps à la barre, poulie", 3, 10, 12, 75, 2.5),
      ex("Extension triceps au-dessus de la tête, poulie", "Extension triceps haltère au-dessus de la tête", 2, 12, 15, 60, 2.5),
    ],
  },
  u1: {
    nom: "Pull 1", but: "Largeur du dos",
    exercices: [
      ex("Tirage vertical prise neutre", "Tractions assistées", 4, 8, 10, 150, 2.5),
      ex("Rowing appui poitrine", "Rowing assis poulie", 3, 8, 12, 120, 2.5),
      ex("Pull-over poulie haute", "Pull-over haltère", 3, 12, 15, 75, 2.5),
      ex("Face pull", "Oiseau poulie", 3, 15, 20, 60, 2.5),
      ex("Curl poulie basse", "Curl barre EZ", 3, 10, 12, 75, 2.5),
      ex("Curl marteau", "Curl haltères", 2, 10, 12, 60, 2),
      ex("Crunch poulie haute", "Crunch machine", 3, 12, 15, 60, 2.5),
    ],
  },
  l: {
    nom: "Legs", but: "Jambes complètes",
    exercices: [
      ex("Hack squat", "Presse à cuisses", 4, 8, 10, 150, 5),
      ex("Soulevé de terre roumain haltères", "Extension au banc à lombaires", 3, 8, 10, 150, 2),
      ex("Leg curl assis", "Leg curl allongé", 3, 10, 15, 90, 2.5),
      ex("Hip thrust", "Pont fessier avec haltère", 3, 8, 12, 120, 5),
      ex("Leg extension", "Split squat haltères", 3, 12, 15, 75, 2.5),
      ex("Mollets debout", "Mollets à la presse", 3, 10, 15, 60, 5),
    ],
  },
  p2: {
    nom: "Push 2", but: "Épaules et triceps",
    exercices: [
      ex("Développé épaules haltères", "Développé épaules machine", 3, 8, 10, 150, 2),
      ex("Développé incliné haltères", "Développé incliné machine", 3, 8, 12, 120, 2),
      ex("Élévation latérale machine", "Élévation latérale poulie", 4, 12, 15, 60, 2.5),
      ex("Développé couché prise serrée", "Dips assistés", 3, 8, 10, 120, 2.5),
      ex("Extension triceps haltère au-dessus de la tête", "Extension triceps au-dessus de la tête, poulie", 2, 10, 12, 75, 2),
    ],
  },
  u2: {
    nom: "Pull 2", but: "Dos, arrière d’épaule et rappel jambes",
    exercices: [
      ex("Tractions assistées", "Tirage vertical prise neutre", 4, 6, 10, 150, 5),
      ex("Rowing assis poulie", "Rowing appui poitrine", 3, 8, 12, 120, 2.5),
      ex("Reverse pec deck", "Oiseau poulie", 3, 12, 15, 60, 2.5),
      ex("Curl incliné haltères", "Curl poulie basse", 3, 10, 12, 75, 2),
      ex("Relevé de genoux suspendu", "Crunch machine", 3, 10, 15, 60, 2.5),
      ex("Leg extension", "Split squat haltères", 2, 12, 15, 75, 2.5),
      ex("Mollets debout", "Mollets à la presse", 2, 10, 15, 60, 5),
    ],
  },
};

// Les 12 semaines.
export const SEMAINES = [
  { de: 1, a: 1, texte: "2 séries par exercice, 4 à 5 reps en réserve. Tout doit sembler facile." },
  { de: 2, a: 2, texte: "3 séries maximum, 3 à 4 reps en réserve." },
  { de: 3, a: 3, texte: "Toutes les séries, 3 reps en réserve." },
  { de: 4, a: 6, texte: "2 à 3 reps en réserve. Ajoute des reps, puis du poids." },
  { de: 7, a: 7, texte: "Semaine légère : moitié moins de séries, charge baissée de 10 %." },
  { de: 8, a: 10, texte: "2 reps en réserve. Progresse sur les reps." },
  { de: 11, a: 12, texte: "1 à 2 reps en réserve sur la dernière série." },
];

export const POIDS_DU_CORPS = ["Relevé de genoux suspendu"];
export const ASSISTES = ["Tractions assistées","Dips assistés"];
// Un seul haltère tenu à deux mains : la charge n'est pas « par haltère ».
export const UN_HALTERE = ["Pull-over haltère", "Pont fessier avec haltère", "Extension triceps haltère au-dessus de la tête"];
export const estHaltere = nom => /haltère|marteau/i.test(nom);
export const parHaltere = nom => estHaltere(nom) && !UN_HALTERE.includes(nom);
