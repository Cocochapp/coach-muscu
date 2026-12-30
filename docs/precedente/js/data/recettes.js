// Mode cuisine : une étape par écran. {pates} est remplacé par la quantité du jour, {lait*.6} par une partie de cette quantité.
// e(texte, ingrédients montrés, repère visuel, minutes du minuteur, nom du minuteur)
const e = (texte, ing, repere = '', min = 0, nom = '') => ({ texte, ing: ing ? ing.split(' ') : [], repere, min, nom });

const COEUR_POULET = 'Coupe le plus gros morceau : la chair est blanche partout, le jus est clair, plus rien de rosé (75 °C à cœur).';
const COEUR_DINDE = 'Coupe au plus épais : la chair est blanche partout, sans trace rosée (75 °C à cœur).';
const COEUR_BOEUF = 'Au centre, la viande est brune, plus du tout rose (au moins 70 °C à cœur).';
const patesCuire = e('Plonge {pates} de pâtes dans un grand volume d’eau bouillante salée. Remue tout de suite, puis laisse cuire 10 min, ou le temps du paquet.', 'pates', 'Goûte : elles sont tendres, avec un cœur encore un peu ferme.', 10, 'Pâtes');
const rizCuire = e('Verse {riz} de riz dans une casserole d’eau bouillante salée. Laisse cuire à petits bouillons 11 min, ou le temps du paquet, puis égoutte.', 'riz', 'Les grains sont gonflés et tendres, sans cœur dur.', 11, 'Riz');
const pdtEau = e('Épluche {pdt} de pommes de terre et coupe-les en morceaux de 3 cm. Couvre-les d’eau froide salée, porte à ébullition, puis compte 20 min.', 'pdt', 'La pointe d’un couteau entre sans forcer.', 20, 'Pommes de terre');
const pouletPoele = e('Coupe {poulet} de poulet en deux dans l’épaisseur. Fais-le cuire dans une poêle antiadhésive bien chaude, 6 min par face à feu moyen.', 'poulet', COEUR_POULET, 12, 'Poulet');
const pouletDes = e('Coupe {poulet} de poulet en dés de 2 cm. Fais-les sauter 8 min à feu moyen-vif, en remuant souvent.', 'poulet', COEUR_POULET, 8, 'Poulet');
const dindePoele = e('Fais cuire {dinde} de dinde dans une poêle antiadhésive chaude, 4 min par face à feu moyen.', 'dinde', COEUR_DINDE, 8, 'Dinde');
const steakPoele = e('Pose {boeuf} de steak haché dans une poêle bien chaude, sans matière grasse. Compte 4 min par face, sans l’écraser.', 'boeuf', COEUR_BOEUF, 8, 'Steak haché');
const boeufEmiette = e('Émiette {boeuf} de steak haché dans une poêle chaude. Fais dorer 6 min en cassant les morceaux à la cuillère.', 'boeuf', COEUR_BOEUF, 6, 'Viande');

export const RECETTES = {
  porridge: [
    e('Verse {avoine} de flocons et {lait} de lait dans une casserole. Chauffe à feu moyen 5 min, en remuant sans arrêt.', 'avoine lait', 'La cuillère laisse une trace au fond, et le mélange nappe la cuillère.', 5, 'Porridge'),
    e('Casse 2 œufs dans une poêle antiadhésive chaude. Laisse cuire 3 min à feu moyen.', 'oeuf', 'Le blanc est opaque partout, le jaune est comme tu l’aimes.', 3, 'Œufs'),
    e('Verse le porridge dans un bol. Coupe la banane en rondelles par-dessus, puis ajoute {cac} de beurre de cacahuète. Les œufs se mangent à côté.', 'banane cac', 'Le beurre de cacahuète commence à fondre : c’est prêt.'),
  ],
  'tartines-oeufs': [
    e('Fais griller {pain} de pain complet, 2 à 3 min au grille-pain.', 'pain', 'Le pain est doré et croustille sous le doigt.'),
    e('Bats 3 œufs avec une pincée de sel. Verse-les dans une poêle à feu doux et remue 3 min à la spatule.', 'oeuf', 'Les œufs sont pris mais encore brillants et moelleux.', 3, 'Œufs brouillés'),
    e('Pose les œufs sur la moitié des tartines. Étale {miel} de miel sur les autres. Banane et {lait} de lait à côté.', 'miel banane lait'),
  ],
  overnight: [
    e('La veille au soir, mélange dans un bocal {avoine} de flocons, {lait} de lait et {fb} de fromage blanc.', 'avoine lait fb', 'Tous les flocons sont mouillés.'),
    e('Ferme et laisse au moins 6 h au frigo, au mieux toute la nuit.', 'avoine fb', 'Le matin, le mélange est épais et les flocons sont tendres.'),
    e('Le matin, coupe la pomme en petits dés. Ajoute-la avec {noix} de noix concassées et {miel} de miel.', 'pomme noix miel'),
  ],
  pancakes: [
    e('Mixe 30 s : {avoine} de flocons, 3 œufs, la banane et {lait} de lait.', 'avoine oeuf banane lait', 'La pâte est lisse et coule en ruban épais.'),
    e('Laisse reposer la pâte 5 min, pendant que la poêle antiadhésive chauffe à feu moyen.', 'avoine', 'La pâte a un peu épaissi.', 5, 'Repos de la pâte'),
    e('Verse de petites louches, espacées. Compte 2 min, retourne, puis encore 2 min.', 'oeuf', 'Retourne quand des bulles crèvent à la surface. L’autre face doit être dorée, sans pâte liquide au centre.', 2, 'Une face'),
    e('Empile les pancakes. Ajoute {fb} de fromage blanc et {miel} de miel.', 'fb miel'),
  ],
  'tartines-cac': [
    e('Fais griller {pain} de pain complet, 2 à 3 min au grille-pain.', 'pain', 'Le pain est doré et bien chaud.'),
    e('Étale tout de suite {cac} de beurre de cacahuète sur le pain chaud.', 'cac', 'Il s’assouplit et s’étale tout seul.'),
    e('Coupe la banane en rondelles et pose-les dessus. {lait} de lait et {fb} de fromage blanc à côté.', 'banane lait fb'),
  ],
  'pain-perdu': [
    e('Bats 2 œufs avec {lait*.6} de lait dans une assiette creuse.', 'oeuf lait', 'Le mélange est uniforme, sans filet de blanc.'),
    e('Trempe {pain} de pain, 20 s de chaque côté.', 'pain', 'Le pain est imbibé, mais il se tient encore.'),
    e('Dore les tranches dans une poêle antiadhésive à feu moyen, 3 min par face.', 'pain', 'Les deux faces sont bien dorées, et l’œuf est pris au centre.', 6, 'Pain perdu'),
    e('Verse {miel} de miel. Orange en quartiers, {fb} de fromage blanc et le reste du lait à côté.', 'miel orange fb'),
  ],
  'croque-matin': [
    e('Préchauffe le four à 200 °C. Pose {jambon} de jambon et {rape} de fromage râpé sur {pain} de pain.', 'pain jambon rape', 'Le fromage couvre bien le pain.'),
    e('Enfourne 6 min, sur la grille du milieu.', 'pain rape', 'Le fromage est fondu et commence à dorer.', 6, 'Tartines'),
    e('Pendant ce temps, casse 2 œufs dans une poêle chaude et laisse cuire 3 min.', 'oeuf', 'Le blanc est opaque partout.', 3, 'Œufs'),
    e('Pose les œufs sur les tartines. Orange et {lait} de lait à côté.', 'orange lait'),
  ],
  smoothie: [
    e('Verse d’abord {lait} de lait dans le mixeur. Ajoute {avoine} de flocons, la banane en morceaux, {cac} de beurre de cacahuète et {fb} de fromage blanc.', 'lait avoine banane cac fb', 'Le liquide est au fond : les lames tournent mieux.'),
    e('Mixe 1 min à pleine vitesse.', 'avoine', 'Plus aucun flocon visible, la boisson est lisse.', 1, 'Mixage'),
    e('Sers dans un grand verre et bois-le frais, dans les 20 minutes.', 'lait'),
  ],

  'poulet-pdt': [
    pdtEau, pouletPoele,
    e('Coupe {tom} de tomates et {conc} de concombre en morceaux. Mélange avec {salade} de salade et {colza} d’huile de colza.', 'salade tom conc colza', 'Les feuilles brillent légèrement, sans huile au fond.'),
    e('Sers le poulet avec les pommes de terre et la salade composée. Pomme en dessert.', 'pomme'),
  ],
  'dinde-riz': [
    rizCuire, dindePoele,
    e('Râpe {car} de carottes. Coupe {radis} de radis et {conc} de concombre en rondelles. Assaisonne avec {colza} d’huile de colza.', 'car radis conc colza'),
    e('Sers la dinde sur le riz, les crudités à côté. Pomme en dessert.', 'pomme'),
  ],
  'steak-pdt': [
    pdtEau, steakPoele,
    e('Coupe {tom} de tomates et {radis} de radis. Mélange avec {salade} de salade et {colza} d’huile de colza.', 'salade tom radis colza'),
    e('Sers le steak avec les pommes de terre et la salade. Orange en dessert.', 'orange'),
  ],
  'salade-riz': [
    rizCuire,
    e('Passe le riz sous l’eau froide 30 s, puis égoutte-le bien.', 'riz', 'Le riz est froid et les grains se séparent.'),
    pouletPoele,
    e('Laisse tiédir le poulet 5 min, puis coupe-le en dés.', 'poulet', 'Vérifie encore : aucun dé rosé à l’intérieur.', 5, 'Poulet, repos'),
    e('Mélange le riz, le poulet, {mais} de maïs, {tom} de tomates en dés, {salade} de salade et {colza} d’huile de colza. Pomme en dessert.', 'mais tom salade colza pomme', 'Pour demain : boîte fermée, au frigo tout de suite, à manger dans les 24 h.'),
  ],
  'dinde-pdt': [
    pdtEau, dindePoele,
    e('Râpe {car} de carottes et coupe {radis} de radis en rondelles. Mélange avec {salade} de salade et {colza} d’huile de colza.', 'car radis salade colza'),
    e('Sers la dinde avec les pommes de terre et les crudités. Pomme en dessert.', 'pomme'),
  ],
  'steak-riz': [
    rizCuire, steakPoele,
    e('Mélange {mais} de maïs, {tom} de tomates en morceaux et {salade} de salade avec {colza} d’huile de colza.', 'mais tom salade colza'),
    e('Sers le steak sur le riz, la salade à côté. Orange en dessert.', 'orange'),
  ],
  'poulet-roti': [
    e('Préchauffe le four à 200 °C. Coupe {pdt} de pommes de terre en quartiers, sale-les et étale-les sur une plaque avec du papier cuisson.', 'pdt', 'Une seule couche, sans que les quartiers se touchent trop.'),
    e('Enfourne les pommes de terre seules pendant 15 min.', 'pdt', 'Les bords commencent à sécher.', 15, 'Pommes de terre'),
    e('Ajoute {poulet} de poulet sur la plaque, retourne les pommes de terre, et remets 20 min au four.', 'poulet', COEUR_POULET, 20, 'Poulet au four'),
    e('Râpe {car} de carottes, coupe {radis} de radis et {conc} de concombre. Assaisonne avec {colza} d’huile de colza. Pomme en dessert.', 'car radis conc colza pomme'),
  ],
  bolognaise: [
    patesCuire, boeufEmiette,
    e('Verse {st} de sauce tomate sur la viande. Laisse mijoter 5 min à feu doux.', 'st', 'La sauce fait de petites bulles et nappe la viande.', 5, 'Sauce'),
    e('Égoutte les pâtes, mélange-les à la sauce, puis ajoute {rape} de fromage râpé. {salade} de salade à côté.', 'rape salade', 'Le fromage fond au contact des pâtes chaudes.'),
  ],
  'poulet-pdt-mais': [
    e('Préchauffe le four à 200 °C. Coupe {pdt} de pommes de terre en quartiers et mélange-les avec {olive} d’huile d’olive et du sel.', 'pdt olive', 'Chaque quartier est luisant.'),
    e('Étale-les sur une plaque et enfourne 35 min. Retourne-les à mi-cuisson.', 'pdt', 'Dorées dehors, tendres quand tu les piques.', 35, 'Pommes de terre'),
    pouletPoele,
    e('Sers avec {mais} de maïs égoutté et {tom} de tomates en morceaux.', 'mais tom'),
  ],
  'pates-poulet': [
    patesCuire, pouletDes,
    e('Ajoute {st} de sauce tomate au poulet et chauffe 2 min.', 'st', 'La sauce fait de petites bulles.', 2, 'Sauce'),
    e('Mélange avec les pâtes égouttées et {rape} de fromage râpé. {conc} de concombre en rondelles à côté.', 'rape conc'),
  ],
  burger: [
    e('Préchauffe le four à 210 °C. Coupe {pdt} de pommes de terre en frites, sèche-les dans un torchon et mélange-les avec {olive} d’huile d’olive.', 'pdt olive', 'Des frites de la largeur d’un doigt, bien sèches.'),
    e('Étale-les sur une plaque et enfourne 30 min. Retourne-les à mi-cuisson.', 'pdt', 'Les bords sont dorés et croustillants.', 30, 'Frites au four'),
    steakPoele,
    e('Pose {rape} de fromage sur le steak, couvre et attends 1 min.', 'rape', 'Le fromage a fondu.', 1, 'Fromage'),
    e('Sers le steak sur {salade} de salade et {tom} de tomates en tranches, avec les frites.', 'salade tom'),
  ],
  'pates-poulet-fromage': [
    patesCuire, pouletDes,
    e('Ajoute {st} de sauce tomate au poulet, chauffe 2 min, puis mélange avec les pâtes et {rape} de fromage râpé.', 'st rape', 'Le fromage file quand tu soulèves les pâtes.', 2, 'Sauce'),
    e('Râpe {car} de carottes et sers-les à côté.', 'car'),
  ],
  omelette: [
    e('Coupe {pdt} de pommes de terre en dés de 1 cm. Fais-les cuire dans {olive} d’huile d’olive, à couvert et à feu moyen, 15 min. Remue toutes les 3 min.', 'pdt olive', 'Les dés sont dorés et s’écrasent à la fourchette.', 15, 'Pommes de terre'),
    e('Bats 3 œufs avec du sel, ajoute {rape} de fromage râpé, puis verse sur les pommes de terre.', 'oeuf rape', 'Les œufs couvrent toute la poêle.'),
    e('Baisse à feu doux, couvre et laisse cuire 4 min.', 'oeuf', 'Le dessus est pris : plus d’œuf liquide quand tu penches la poêle.', 4, 'Omelette'),
    e('Sers avec {salade} de salade et {tom} de tomates.', 'salade tom'),
  ],
  'salade-pates': [
    patesCuire,
    e('Égoutte les pâtes et passe-les 30 s sous l’eau froide.', 'pates', 'Elles sont froides et ne collent plus.'),
    e('Coupe {jambon} de jambon, {tom} de tomates et {conc} de concombre en petits dés.', 'jambon tom conc'),
    e('Mélange le tout avec {mais} de maïs, {rape} de fromage et {olive} d’huile d’olive.', 'mais rape olive', 'Pour demain : boîte fermée, au frigo, à manger dans les 24 h.'),
  ],
  'riz-saute': [
    rizCuire,
    e('Bats 2 œufs et brouille-les 2 min dans une grande poêle, avec la moitié de l’huile de colza. Mets-les de côté.', 'oeuf colza', 'Les œufs sont pris, en gros morceaux.', 2, 'Œufs'),
    e('Dans la même poêle, fais sauter à feu vif le riz, {jambon} de jambon en dés et {mais} de maïs dans le reste de l’huile, 4 min.', 'riz jambon mais', 'Le riz crépite et quelques grains dorent.', 4, 'Riz sauté'),
    e('Remets les œufs et mélange. Sers avec {car} de carottes crues râpées.', 'oeuf car'),
  ],
  gratin: [
    e('Préchauffe le four à 200 °C. Plonge {pates} de pâtes dans l’eau bouillante salée et arrête la cuisson 2 min avant le temps du paquet, soit environ 8 min.', 'pates', 'Elles sont encore fermes : elles finiront au four.', 8, 'Pâtes'),
    pouletDes,
    e('Mélange les pâtes et le poulet dans un plat, verse {lait} de lait et couvre avec {rape} de fromage râpé.', 'lait rape', 'Le fromage couvre toute la surface.'),
    e('Enfourne 15 min à 200 °C.', 'rape', 'Le dessus est bien doré et le lait bouillonne sur les bords.', 15, 'Gratin'),
    e('Laisse tiédir 3 min. Sers avec {tom} de tomates et {salade} de salade.', 'tom salade'),
  ],
  hachis: [
    pdtEau, boeufEmiette,
    e('Ajoute {st} de sauce tomate à la viande et laisse mijoter 3 min. Préchauffe le four à 200 °C.', 'st', 'La sauce a épaissi et enrobe la viande.', 3, 'Sauce'),
    e('Égoutte les pommes de terre et écrase-les avec {lait} de lait et du sel.', 'pdt lait', 'La purée est souple, sans gros morceaux.'),
    e('Étale la viande dans un plat, couvre de purée, puis de {rape} de fromage. Enfourne 15 min à 200 °C.', 'rape', 'Le dessus est doré et croustille.', 15, 'Hachis au four'),
    e('Laisse tiédir 3 min et sers avec {salade} de salade.', 'salade'),
  ],
  'escalope-panee': [
    pdtEau,
    e('Mixe {avoine} de flocons 10 s. Bats 1 œuf dans une assiette. Passe {dinde} de dinde dans l’œuf, puis dans les flocons, en appuyant.', 'dinde oeuf avoine', 'La viande est couverte partout.'),
    e('Chauffe {olive} d’huile d’olive à feu moyen. Cuis la dinde 5 min par face.', 'olive', 'La croûte est dorée. ' + COEUR_DINDE, 10, 'Dinde panée'),
    e('Égoutte les pommes de terre et écrase-les avec {lait} de lait et du sel. {tom} de tomates à côté.', 'pdt lait tom', 'La purée est souple, sans gros morceaux.'),
  ],
  'riz-tomate': [
    rizCuire, boeufEmiette,
    e('Ajoute {st} de sauce tomate et {mais} de maïs à la viande. Laisse mijoter 4 min à feu doux.', 'st mais', 'La sauce fait de petites bulles.', 4, 'Sauce'),
    e('Sers sur le riz avec {rape} de fromage râpé. {conc} de concombre en rondelles à côté.', 'rape conc'),
  ],
  'poulet-miel': [
    rizCuire,
    e('Coupe {poulet} de poulet en lanières. Fais-les cuire 8 min à feu moyen-vif dans {colza} d’huile de colza.', 'poulet colza', COEUR_POULET, 8, 'Poulet'),
    e('Ajoute {miel} de miel et remue 1 min.', 'miel', 'Les lanières brillent et brunissent. Arrête avant que le miel fonce trop.', 1, 'Miel'),
    e('Sers sur le riz, avec {car} de carottes râpées et {conc} de concombre. Orange en dessert.', 'car conc orange'),
  ],
  'pdt-jambon': [
    e('Préchauffe le four à 200 °C. Lave {pdt} de pommes de terre, pique-les plusieurs fois à la fourchette et enfourne-les entières 45 min.', 'pdt', 'La lame d’un couteau traverse sans résistance.', 45, 'Pommes de terre'),
    e('Ouvre-les en croix. Garnis avec {fb} de fromage blanc salé et {jambon} de jambon en lanières.', 'fb jambon', 'La chair fume quand tu ouvres.'),
    e('Coupe {radis} de radis, mélange-les avec {salade} de salade et {colza} d’huile de colza. Pomme en dessert.', 'radis salade colza pomme'),
  ],
  'sandwich-poulet': [
    pouletPoele,
    e('Laisse reposer 3 min, puis coupe le poulet en tranches fines.', 'poulet', 'Le jus reste dans la viande, et aucune tranche n’est rosée.', 3, 'Repos'),
    e('Arrose {pain} de pain avec {olive} d’huile d’olive. Ajoute le poulet, {rape} de fromage, {salade} de salade et {tom} de tomates en rondelles.', 'pain olive rape salade tom', 'Pour l’emporter : emballe-le serré, garde-le au frais, à manger dans la journée.'),
    e('Pomme en dessert.', 'pomme'),
  ],

  'bol-fb': [
    e('Verse {fb} de fromage blanc dans un bol. Ajoute {avoine} de flocons.', 'fb avoine', 'Attends 5 min si tu les préfères tendres.'),
    e('Ajoute {noix} de noix concassées et {miel} de miel. Orange en quartiers à côté.', 'noix miel orange'),
  ],
  'sandwich-jambon': [
    e('Pose {jambon} de jambon entre {pain} de pain complet.', 'pain jambon', 'Grille le pain 2 min si tu le préfères croustillant.'),
    e('Sers avec {noix} de noix, la pomme et {lait} de lait.', 'noix pomme lait'),
  ],
  'tartine-cac-gouter': [
    e('Étale {cac} de beurre de cacahuète, puis {miel} de miel, sur {pain} de pain.', 'pain cac miel', 'Une couche régulière, jusqu’aux bords.'),
    e('Sers avec {lait} de lait et la pomme.', 'lait pomme'),
  ],
  shake: [
    e('Verse {lait} de lait dans le mixeur, puis la banane en morceaux, {avoine} de flocons et {cac} de beurre de cacahuète.', 'lait banane avoine cac'),
    e('Mixe 1 min à pleine vitesse et bois-le frais.', 'lait', 'Une mousse se forme, plus aucun flocon visible.', 1, 'Mixage'),
  ],
  barres: [
    e('Tiédis {cac} de beurre de cacahuète et {miel} de miel, 20 s au micro-ondes. Mélange avec {avoine} de flocons.', 'cac miel avoine', 'Tous les flocons sont enrobés et collent entre eux.'),
    e('Tasse fort dans une petite boîte, sur 2 cm d’épaisseur, et laisse 1 h au frigo.', 'avoine', 'Le bloc est ferme et se démoule d’un seul morceau.', 60, 'Barres au frigo'),
    e('Coupe en barres. {fb} de fromage blanc et la pomme à côté.', 'fb pomme', 'Fais-en pour 3 jours : elles se gardent au frigo.'),
  ],
  'oeufs-durs': [
    e('Plonge 2 œufs dans l’eau bouillante et compte 10 min.', 'oeuf', 'Le jaune sera ferme jusqu’au centre.', 10, 'Œufs durs'),
    e('Passe-les 1 min sous l’eau froide, puis écale-les.', 'oeuf', 'La coquille se décolle facilement.', 1, 'Eau froide'),
    e('Sers avec {pain} de pain, {noix} de noix, l’orange et {lait} de lait.', 'pain noix orange lait'),
  ],
  croque: [
    e('Pose {jambon} de jambon et {rape} de fromage entre {pain} de pain. Appuie un peu.', 'pain jambon rape', 'Le fromage reste à l’intérieur.'),
    e('Dore 3 min par face dans une poêle antiadhésive, à feu moyen.', 'pain', 'Le pain est doré et le fromage coule sur les bords.', 6, 'Croque'),
    e('Banane et {lait} de lait à côté.', 'banane lait'),
  ],
  'fb-fruits': [
    e('Verse {fb} de fromage blanc dans un bol et coupe la banane en rondelles par-dessus.', 'fb banane'),
    e('Ajoute {avoine} de flocons et {cac} de beurre de cacahuète.', 'avoine cac', 'Remue juste un peu, pour garder des marbrures.'),
  ],
};
