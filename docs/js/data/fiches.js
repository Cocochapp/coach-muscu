// Fiches : muscles, réglage, respiration, sensation. Les consignes et l'erreur viennent de technique.js.
export const MUSCLES = {
  pecs: 'Pectoraux', epaules: 'Épaules, avant', cote: 'Épaules, côté', arriere: 'Épaules, arrière', triceps: 'Triceps',
  dorsaux: 'Grand dorsal', trapezes: 'Milieu du dos', hauttrap: 'Haut du trapèze', lombaires: 'Bas du dos', biceps: 'Biceps', avantbras: 'Avant-bras',
  abdos: 'Abdos', fessiers: 'Fessiers', quadriceps: 'Quadriceps', ischios: 'Arrière des cuisses', mollets: 'Mollets',
};
const f = (principaux, secondaires, reglage, respiration, sentir) => ({ principaux, secondaires, reglage, respiration, sentir });
const POUSSE = 'Inspire en descendant, souffle en poussant.', TIRE = 'Souffle en tirant, inspire au retour.', LEVE = 'Souffle en montant, inspire en descendant.';

export const FICHES = {
  'Développé incliné machine': f(['pecs'], ['epaules', 'triceps'], 'Règle le siège pour que les poignées arrivent au niveau du haut des pecs.', POUSSE, 'En haut des pecs, sous les clavicules.'),
  'Développé incliné haltères': f(['pecs'], ['epaules', 'triceps'], 'Incline le dossier à 20-30°. Monte les haltères avec l’aide des cuisses.', POUSSE, 'En haut des pecs, sous les clavicules.'),
  'Développé couché haltères': f(['pecs'], ['triceps', 'epaules'], 'Banc à plat. Pose les haltères sur les cuisses avant de t’allonger.', POUSSE, 'Au milieu des pecs, avec un étirement en bas.'),
  'Chest press machine': f(['pecs'], ['triceps', 'epaules'], 'Règle le siège pour avoir les poignées au milieu des pecs.', POUSSE, 'Au milieu des pecs.'),
  'Écarté poulie basse vers le haut': f(['pecs'], ['epaules'], 'Deux poulies tout en bas, une poignée de chaque côté. Avance d’un pas.', 'Souffle en rapprochant les mains, inspire en ouvrant.', 'En haut et à l’intérieur des pecs.'),
  'Pec deck': f(['pecs'], ['epaules'], 'Règle le siège pour avoir les poignées à hauteur de poitrine, et le départ sans étirement forcé.', 'Souffle en fermant, inspire en ouvrant.', 'À l’intérieur des pecs.'),
  'Développé épaules machine': f(['epaules'], ['cote', 'triceps'], 'Règle le siège pour que les poignées partent à hauteur d’épaules.', POUSSE, 'Sur l’avant et le dessus des épaules.'),
  'Développé épaules haltères': f(['epaules'], ['cote', 'triceps'], 'Dossier presque droit, un cran en arrière.', POUSSE, 'Sur l’avant et le dessus des épaules.'),
  'Élévation latérale poulie': f(['cote'], ['hauttrap'], 'Poulie tout en bas, une poignée. Place-toi de profil, le câble passe devant toi.', LEVE, 'Sur le côté de l’épaule.'),
  'Élévation latérale haltères': f(['cote'], ['hauttrap'], 'Debout, un haltère léger dans chaque main.', LEVE, 'Sur le côté des épaules.'),
  'Élévation latérale machine': f(['cote'], ['hauttrap'], 'Règle le siège pour aligner tes épaules avec l’axe de la machine.', LEVE, 'Sur le côté des épaules.'),
  'Extension triceps corde': f(['triceps'], ['avantbras'], 'Poulie en haut, avec la corde. Recule d’un petit pas.', 'Souffle en poussant vers le bas, inspire en remontant.', 'À l’arrière du bras.'),
  'Extension triceps à la barre, poulie': f(['triceps'], ['avantbras'], 'Poulie en haut, avec la barre droite ou en V.', 'Souffle en poussant vers le bas, inspire en remontant.', 'À l’arrière du bras.'),
  'Extension triceps au-dessus de la tête, poulie': f(['triceps'], ['abdos'], 'Corde sur la poulie. Tourne le dos à la machine, un pied devant.', 'Inspire en pliant les coudes, souffle en tendant les bras.', 'À l’arrière du bras, avec un étirement près de l’épaule.'),
  'Extension triceps haltère au-dessus de la tête': f(['triceps'], ['abdos'], 'Assis, dossier droit. Un seul haltère tenu à deux mains.', 'Inspire en descendant, souffle en tendant les bras.', 'À l’arrière du bras, avec un étirement près de l’épaule.'),
  'Développé couché prise serrée': f(['triceps'], ['pecs', 'epaules'], 'Banc à plat, yeux sous la barre. Règle les sécurités juste sous la poitrine.', POUSSE, 'À l’arrière des bras, puis dans les pecs.'),
  'Dips assistés': f(['triceps'], ['pecs', 'epaules'], 'Choisis l’aide, puis pose les genoux sur le support. Plus le poids affiché est grand, plus c’est facile.', POUSSE, 'À l’arrière des bras et en bas des pecs.'),
  'Tirage vertical prise neutre': f(['dorsaux'], ['biceps', 'trapezes'], 'Cale les cuisses sous le boudin. Prends la poignée où les paumes se font face.', TIRE, 'Sur les côtés du dos, sous les aisselles.'),
  'Tractions assistées': f(['dorsaux'], ['biceps', 'trapezes'], 'Choisis l’aide, puis pose les genoux sur le support. Plus le poids affiché est grand, plus c’est facile.', 'Souffle en montant, inspire en descendant.', 'Sur les côtés du dos, sous les aisselles.'),
  'Rowing appui poitrine': f(['trapezes'], ['dorsaux', 'arriere', 'biceps'], 'Règle le siège pour avoir le support au milieu de la poitrine, et les bras tendus au départ.', TIRE, 'Entre les omoplates.'),
  'Rowing assis poulie': f(['trapezes'], ['dorsaux', 'biceps', 'arriere'], 'Pieds sur les appuis, genoux un peu pliés, poignée serrée.', TIRE, 'Entre les omoplates et sur les côtés du dos.'),
  'Pull-over poulie haute': f(['dorsaux'], ['triceps', 'abdos'], 'Poulie en haut, avec la barre. Recule d’un pas et penche un peu le buste.', 'Souffle en descendant la barre, inspire en remontant.', 'Sur les côtés du dos.'),
  'Pull-over haltère': f(['dorsaux'], ['pecs', 'triceps'], 'Allongé sur le banc, un seul haltère tenu à deux mains au-dessus de la poitrine.', 'Inspire en descendant derrière la tête, souffle en remontant.', 'Sur les côtés du dos et dans les pecs.'),
  'Face pull': f(['arriere'], ['trapezes', 'biceps'], 'Corde sur la poulie, à hauteur du visage. Recule jusqu’à avoir les bras tendus.', TIRE, 'À l’arrière des épaules.'),
  'Oiseau poulie': f(['arriere'], ['trapezes'], 'Poulies à hauteur d’épaules, câbles croisés, sans poignée si possible.', 'Souffle en ouvrant, inspire au retour.', 'À l’arrière des épaules.'),
  'Reverse pec deck': f(['arriere'], ['trapezes'], 'Assis face au dossier, poignées à hauteur d’épaules, bras de la machine réglés vers l’avant.', 'Souffle en ouvrant, inspire au retour.', 'À l’arrière des épaules.'),
  'Curl poulie basse': f(['biceps'], ['avantbras'], 'Poulie tout en bas, avec la barre. Recule d’un petit pas.', LEVE, 'Sur l’avant du bras.'),
  'Curl barre EZ': f(['biceps'], ['avantbras'], 'Prends la barre dans les creux, mains à largeur d’épaules.', LEVE, 'Sur l’avant du bras.'),
  'Curl marteau': f(['biceps'], ['avantbras'], 'Debout, un haltère dans chaque main, paumes face à face.', LEVE, 'Sur l’avant du bras et le dessus de l’avant-bras.'),
  'Curl haltères': f(['biceps'], ['avantbras'], 'Debout, un haltère dans chaque main.', LEVE, 'Sur l’avant du bras.'),
  'Curl incliné haltères': f(['biceps'], ['avantbras'], 'Incline le dossier à environ 60°. Laisse pendre les bras derrière le buste.', LEVE, 'Sur l’avant du bras, avec un étirement en bas.'),
  'Crunch poulie haute': f(['abdos'], [], 'Corde sur la poulie haute. À genoux, mains de chaque côté de la tête.', 'Souffle en enroulant, inspire en remontant.', 'Sur le ventre, du sternum au nombril.'),
  'Crunch machine': f(['abdos'], [], 'Règle le siège pour que l’axe de la machine soit au niveau du ventre.', 'Souffle en enroulant, inspire au retour.', 'Sur le ventre, du sternum au nombril.'),
  'Relevé de genoux suspendu': f(['abdos'], ['avantbras'], 'Suspends-toi à la barre, ou cale les avant-bras sur la chaise romaine.', 'Souffle en montant les genoux, inspire en descendant.', 'En bas du ventre.'),
  'Hack squat': f(['quadriceps'], ['fessiers'], 'Épaules sous les appuis, pieds au milieu de la plateforme. Débloque les sécurités une fois en place.', 'Inspire en descendant, souffle en remontant.', 'Sur le devant des cuisses.'),
  'Presse à cuisses': f(['quadriceps'], ['fessiers', 'ischios'], 'Règle le dossier pour partir genoux pliés à 90° environ. Pieds au milieu du plateau.', 'Inspire en descendant, souffle en poussant.', 'Sur le devant des cuisses et dans les fessiers.'),
  'Soulevé de terre roumain haltères': f(['ischios'], ['fessiers', 'lombaires'], 'Debout, un haltère dans chaque main, genoux un peu pliés.', 'Inspire en descendant, souffle en remontant.', 'À l’arrière des cuisses, comme un étirement.'),
  'Extension au banc à lombaires': f(['lombaires'], ['fessiers', 'ischios'], 'Règle l’appui juste sous le pli des hanches. Chevilles bloquées.', LEVE, 'Dans les fessiers et le bas du dos, sans pincement.'),
  'Leg curl assis': f(['ischios'], ['mollets'], 'Genoux alignés avec l’axe de la machine. Bloque les cuisses avec le boudin.', 'Souffle en pliant les genoux, inspire au retour.', 'À l’arrière des cuisses.'),
  'Leg curl allongé': f(['ischios'], ['mollets'], 'Genoux juste après le bord du banc, coussin au-dessus des chevilles.', 'Souffle en pliant les genoux, inspire au retour.', 'À l’arrière des cuisses.'),
  'Hip thrust': f(['fessiers'], ['ischios'], 'Banc sous les omoplates, protection sur la barre, barre dans le pli des hanches.', LEVE, 'Dans les fessiers.'),
  'Pont fessier avec haltère': f(['fessiers'], ['ischios'], 'Allongé au sol, pieds près des fesses, un seul haltère posé sur les hanches.', LEVE, 'Dans les fessiers.'),
  'Leg extension': f(['quadriceps'], [], 'Genoux alignés avec l’axe de la machine, coussin juste au-dessus du pied.', LEVE, 'Sur le devant des cuisses, au-dessus du genou.'),
  'Split squat haltères': f(['quadriceps'], ['fessiers'], 'Un grand pas entre les deux pieds, un haltère dans chaque main.', LEVE, 'Sur le devant de la cuisse avant et dans la fesse.'),
  'Mollets debout': f(['mollets'], [], 'Épaules sous les appuis, avant-pieds au bord de la plateforme.', LEVE, 'Dans les mollets, avec un étirement en bas.'),
  'Mollets à la presse': f(['mollets'], [], 'Avant-pieds en bas du plateau. Garde les sécurités de la presse en place.', 'Souffle en poussant, inspire au retour.', 'Dans les mollets, avec un étirement en bas.'),
};

// Animations disponibles : { 'Nom': { id, vues: ['face', 'profil'] } }. Une fiche sans animation s'affiche sans vidéo.
export const ANIMATIONS = {
  'Hack squat': { id: 'hack_squat', vues: ['profil', 'trois-quarts'] },
  'Tirage vertical prise neutre': { id: 'tirage_vertical_neutre', vues: ['dos', 'trois-quarts'] },
  'Élévation latérale poulie': { id: 'elevation_laterale_poulie', vues: ['face', 'trois-quarts'] },
};
