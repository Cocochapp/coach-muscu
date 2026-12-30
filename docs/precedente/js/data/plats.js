// Bibliothèque de plats. moments : 0 matin, 1 midi, 2 goûter, 3 soir. Quantités en g (cru), lait en ml.
// Les calories ne sont jamais écrites ici : elles sont calculées depuis les ingrédients.
const plat = (id, nom, moments, minutes, ing, etapes) => ({ id, nom, moments, minutes, ing, etapes });

export const PLATS = [
  // Matin
  plat('porridge', 'Porridge banane et œufs', [0], 10, { avoine: 90, lait: 350, banane: 120, oeuf: 110, cac: 20 }, ['Chauffe les flocons dans le lait 4 à 5 min en remuant.', 'Cuis les œufs à part, à la poêle ou durs.', 'Ajoute la banane en rondelles et le beurre de cacahuète.']),
  plat('tartines-oeufs', 'Tartines et œufs brouillés', [0], 10, { pain: 160, oeuf: 165, lait: 250, banane: 120, miel: 20 }, ['Fais griller le pain.', 'Brouille les œufs à feu doux 3 min.', 'Mets les œufs sur la moitié des tartines, le miel sur les autres. Banane et lait à côté.']),
  plat('overnight', 'Flocons d’avoine de la veille', [0], 5, { avoine: 90, fb: 200, lait: 200, pomme: 150, noix: 20, miel: 10 }, ['La veille, mélange flocons, lait et fromage blanc.', 'Laisse au frigo toute la nuit.', 'Ajoute la pomme en dés, les noix et le miel.']),
  plat('pancakes', 'Pancakes avoine et banane', [0], 15, { avoine: 90, oeuf: 165, banane: 120, lait: 150, miel: 20, fb: 100 }, ['Mixe flocons, œufs, banane et lait.', 'Cuis de petites louches 2 min par face, dans une poêle antiadhésive.', 'Sers avec le fromage blanc et le miel.']),
  plat('tartines-cac', 'Tartines cacahuète et banane', [0], 5, { pain: 160, cac: 30, banane: 120, lait: 300, fb: 100 }, ['Fais griller le pain.', 'Étale le beurre de cacahuète, ajoute la banane en rondelles.', 'Lait et fromage blanc à côté.']),
  plat('pain-perdu', 'Pain perdu', [0], 12, { pain: 160, oeuf: 110, lait: 250, miel: 20, orange: 150, fb: 100 }, ['Bats les œufs avec 150 ml de lait.', 'Trempe le pain, puis dore-le 2 à 3 min par face.', 'Ajoute le miel. Orange, fromage blanc et reste du lait à côté.']),
  plat('croque-matin', 'Tartines jambon, fromage et œuf', [0], 12, { pain: 160, jambon: 80, rape: 30, oeuf: 110, orange: 150, lait: 200 }, ['Pose le jambon et le fromage sur le pain.', 'Passe au four 6 min à 200 °C.', 'Ajoute les œufs au plat. Orange et lait à côté.']),
  plat('smoothie', 'Smoothie avoine et cacahuète', [0], 5, { lait: 400, avoine: 80, banane: 120, cac: 30, fb: 150 }, ['Mets tout dans le mixeur, lait en premier.', 'Mixe 1 min.', 'Bois frais, dans les 20 minutes.']),

  // Midi et soir
  plat('poulet-pdt', 'Poulet, pommes de terre, salade composée', [1, 3], 30, { poulet: 150, pdt: 450, salade: 60, tom: 120, conc: 100, colza: 15, pomme: 150 }, ['Cuis les pommes de terre 20 min à l’eau.', 'Cuis le poulet 6 à 7 min par face, jusqu’à ce qu’il soit blanc à cœur.', 'Mélange les crudités avec l’huile de colza. Pomme en dessert.']),
  plat('dinde-riz', 'Dinde, riz, crudités', [1, 3], 20, { dinde: 150, riz: 110, car: 100, radis: 60, conc: 100, colza: 15, pomme: 150 }, ['Cuis le riz selon le paquet.', 'Cuis la dinde 4 min par face, à cœur.', 'Râpe les carottes, coupe radis et concombre, assaisonne à l’huile de colza.']),
  plat('steak-pdt', 'Steak, pommes de terre, salade', [1, 3], 25, { boeuf: 125, pdt: 450, salade: 60, tom: 120, radis: 60, colza: 15, orange: 150 }, ['Cuis les pommes de terre 20 min à l’eau.', 'Cuis le steak haché à cœur, 3 à 4 min par face.', 'Assaisonne la salade à l’huile de colza. Orange en dessert.']),
  plat('salade-riz', 'Salade de riz au poulet', [1, 3], 25, { poulet: 150, riz: 110, mais: 100, tom: 120, salade: 60, colza: 15, pomme: 150 }, ['Cuis le riz, puis rince-le à l’eau froide.', 'Cuis le poulet à cœur et coupe-le en dés.', 'Mélange tout avec l’huile de colza. Se prépare la veille, garde au frigo.']),
  plat('dinde-pdt', 'Dinde, pommes de terre, crudités', [1, 3], 25, { dinde: 150, pdt: 450, salade: 60, radis: 60, car: 100, colza: 15, pomme: 150 }, ['Cuis les pommes de terre 20 min à l’eau.', 'Cuis la dinde 4 min par face, à cœur.', 'Râpe les carottes et assaisonne les crudités à l’huile de colza.']),
  plat('steak-riz', 'Steak, riz, tomates', [1, 3], 20, { boeuf: 125, riz: 110, mais: 100, tom: 120, salade: 60, colza: 15, orange: 150 }, ['Cuis le riz selon le paquet.', 'Cuis le steak haché à cœur, 3 à 4 min par face.', 'Ajoute maïs, tomates et salade à l’huile de colza.']),
  plat('poulet-roti', 'Poulet rôti, pommes de terre, crudités', [1, 3], 40, { poulet: 150, pdt: 450, car: 100, radis: 60, conc: 100, colza: 15, pomme: 150 }, ['Coupe les pommes de terre en quartiers, enfourne 35 min à 200 °C.', 'Ajoute le poulet pour les 20 dernières minutes, vérifie qu’il est cuit à cœur.', 'Prépare les crudités avec l’huile de colza.']),
  plat('bolognaise', 'Pâtes bolognaise', [1, 3], 20, { boeuf: 125, pates: 120, st: 120, rape: 30, salade: 60 }, ['Cuis les pâtes.', 'Fais dorer la viande 6 min à cœur, ajoute la sauce tomate 5 min.', 'Mélange, ajoute le fromage. Salade à côté.']),
  plat('poulet-pdt-mais', 'Poulet, pommes de terre rôties, maïs', [1, 3], 40, { poulet: 150, pdt: 450, mais: 100, tom: 120, olive: 15 }, ['Coupe les pommes de terre, ajoute l’huile d’olive, enfourne 35 min à 200 °C.', 'Cuis le poulet 6 à 7 min par face, à cœur.', 'Ajoute le maïs et les tomates.']),
  plat('pates-poulet', 'Pâtes au poulet et tomate', [1, 3], 20, { poulet: 130, pates: 120, st: 120, rape: 30, conc: 100 }, ['Cuis les pâtes.', 'Cuis le poulet en dés 8 min, à cœur, puis ajoute la sauce tomate.', 'Mélange avec le fromage. Concombre à côté.']),
  plat('burger', 'Burger maison à l’assiette', [1, 3], 35, { boeuf: 125, pdt: 450, salade: 60, tom: 120, rape: 30, olive: 10 }, ['Coupe les pommes de terre en frites, ajoute l’huile, enfourne 30 min à 210 °C.', 'Cuis le steak haché à cœur, ajoute le fromage à la fin.', 'Sers sur la salade et les tomates.']),
  plat('pates-poulet-fromage', 'Pâtes au poulet et fromage', [1, 3], 20, { poulet: 130, pates: 120, st: 120, rape: 30, car: 100 }, ['Cuis les pâtes.', 'Cuis le poulet en dés 8 min, à cœur.', 'Mélange avec la sauce et le fromage. Carottes râpées à côté.']),
  plat('omelette', 'Omelette pommes de terre fromage', [1, 3], 30, { oeuf: 165, pdt: 450, rape: 30, salade: 60, tom: 120, olive: 10 }, ['Cuis les pommes de terre en dés 15 min à la poêle avec l’huile, à couvert.', 'Verse les œufs battus et le fromage.', 'Cuis 4 min à feu doux. Salade et tomates à côté.']),
  plat('salade-pates', 'Salade de pâtes au jambon', [1, 3], 15, { jambon: 100, pates: 120, mais: 80, tom: 120, conc: 100, rape: 20, olive: 12 }, ['Cuis les pâtes, rince-les à l’eau froide.', 'Coupe jambon, tomates et concombre.', 'Mélange avec le maïs, le fromage et l’huile d’olive.']),
  plat('riz-saute', 'Riz sauté aux œufs et jambon', [1, 3], 20, { riz: 110, oeuf: 110, jambon: 80, mais: 80, car: 80, colza: 12 }, ['Cuis le riz.', 'Brouille les œufs, puis fais sauter riz, jambon et maïs 4 min dans l’huile.', 'Sers avec les carottes crues râpées.']),
  plat('gratin', 'Gratin de pâtes au poulet', [1, 3], 35, { poulet: 130, pates: 120, lait: 150, rape: 40, tom: 120, salade: 60 }, ['Cuis les pâtes et le poulet en dés, à cœur.', 'Mets au plat avec le lait, couvre de fromage.', 'Gratine 15 min à 200 °C. Tomates et salade à côté.']),
  plat('hachis', 'Hachis parmentier', [1, 3], 45, { boeuf: 125, pdt: 450, lait: 80, st: 80, rape: 25, salade: 60 }, ['Cuis les pommes de terre 20 min et écrase-les avec le lait.', 'Fais dorer la viande à cœur avec la sauce tomate.', 'Couvre de purée et de fromage, gratine 15 min à 200 °C.']),
  plat('escalope-panee', 'Dinde panée à l’avoine, purée', [1, 3], 35, { dinde: 150, avoine: 30, oeuf: 55, pdt: 450, lait: 80, olive: 10, tom: 120 }, ['Trempe la dinde dans l’œuf, puis dans les flocons mixés.', 'Cuis 5 min par face dans l’huile, à cœur.', 'Écrase les pommes de terre cuites avec le lait. Tomates à côté.']),
  plat('riz-tomate', 'Riz à la tomate et bœuf', [1, 3], 25, { boeuf: 125, riz: 110, st: 120, mais: 80, rape: 20, conc: 100 }, ['Cuis le riz.', 'Fais dorer la viande à cœur, ajoute la sauce tomate et le maïs.', 'Sers sur le riz avec le fromage. Concombre à côté.']),
  plat('poulet-miel', 'Poulet au miel et riz', [1, 3], 20, { poulet: 150, riz: 110, miel: 15, colza: 10, car: 100, conc: 100, orange: 150 }, ['Cuis le riz.', 'Cuis le poulet en lanières 8 min, à cœur, ajoute le miel la dernière minute.', 'Carottes et concombre crus à côté. Orange en dessert.']),
  plat('pdt-jambon', 'Pommes de terre au four, jambon, fromage blanc', [1, 3], 50, { pdt: 450, jambon: 120, fb: 150, radis: 60, salade: 60, colza: 10, pomme: 150 }, ['Enfourne les pommes de terre entières 45 min à 200 °C.', 'Ouvre-les et garnis de fromage blanc et de jambon.', 'Radis et salade à l’huile de colza. Pomme en dessert.']),
  plat('sandwich-poulet', 'Grand sandwich au poulet', [1, 3], 15, { pain: 200, poulet: 130, salade: 40, tom: 120, rape: 25, olive: 8, pomme: 150 }, ['Cuis le poulet à cœur et coupe-le en tranches.', 'Garnis le pain avec l’huile, le poulet, le fromage et les crudités.', 'Pomme en dessert. Facile à emporter, au frais.']),

  // Goûter
  plat('bol-fb', 'Bol fromage blanc, avoine, noix', [2], 3, { fb: 250, avoine: 40, noix: 30, miel: 15, orange: 150 }, ['Verse le fromage blanc dans un bol.', 'Ajoute flocons, noix et miel.', 'Orange à côté.']),
  plat('sandwich-jambon', 'Sandwich jambon et noix', [2], 5, { pain: 80, jambon: 80, noix: 30, pomme: 150, lait: 200 }, ['Mets le jambon entre les tranches de pain.', 'Noix, pomme et lait à côté.']),
  plat('tartine-cac-gouter', 'Tartines cacahuète et miel', [2], 3, { pain: 80, cac: 30, miel: 10, lait: 250, pomme: 150 }, ['Étale le beurre de cacahuète et le miel.', 'Lait et pomme à côté.']),
  plat('shake', 'Lait frappé banane et avoine', [2], 5, { lait: 350, banane: 120, avoine: 50, cac: 20 }, ['Mixe tout pendant 1 min.', 'Pratique après la séance.']),
  plat('barres', 'Barres avoine et cacahuète', [2], 10, { avoine: 60, cac: 25, miel: 20, fb: 150, pomme: 150 }, ['Mélange flocons, beurre de cacahuète et miel tièdes.', 'Tasse dans une boîte, 1 h au frigo, puis coupe. Fais-en pour 3 jours.', 'Fromage blanc et pomme à côté.']),
  plat('oeufs-durs', 'Œufs durs, pain et fruit', [2], 12, { oeuf: 110, pain: 80, orange: 150, noix: 20, lait: 150 }, ['Cuis les œufs 10 min à l’eau bouillante.', 'Pain, noix, orange et lait à côté.']),
  plat('croque', 'Croque jambon fromage', [2], 10, { pain: 80, jambon: 60, rape: 30, banane: 120, lait: 150 }, ['Garnis le pain de jambon et de fromage.', 'Dore 3 min par face à la poêle.', 'Banane et lait à côté.']),
  plat('fb-fruits', 'Fromage blanc, banane et cacahuète', [2], 3, { fb: 250, banane: 120, avoine: 40, cac: 20 }, ['Coupe la banane dans le fromage blanc.', 'Ajoute flocons et beurre de cacahuète.']),
];

export const PAR_ID = Object.fromEntries(PLATS.map(p => [p.id, p]));
export const MOMENTS = ['Matin', 'Midi', 'Goûter', 'Soir'];

// Les 7 jours, du lundi au dimanche : matin, midi, goûter, soir.
export const MENUS = [
  ['porridge', 'poulet-pdt', 'bol-fb', 'bolognaise'],
  ['tartines-oeufs', 'dinde-riz', 'sandwich-jambon', 'poulet-pdt-mais'],
  ['porridge', 'steak-pdt', 'bol-fb', 'pates-poulet'],
  ['tartines-oeufs', 'salade-riz', 'bol-fb', 'burger'],
  ['porridge', 'dinde-pdt', 'sandwich-jambon', 'pates-poulet-fromage'],
  ['tartines-oeufs', 'steak-riz', 'bol-fb', 'omelette'],
  ['porridge', 'poulet-roti', 'sandwich-jambon', 'bolognaise'],
];
