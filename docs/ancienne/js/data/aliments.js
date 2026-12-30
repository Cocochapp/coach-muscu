// Valeurs pour 100 g. piece : poids d'une unité en g (0 = au poids).
const al = (nom, kcal, prot, gluc, lip, piece, rayon) => ({ nom, kcal, prot, gluc, lip, piece, rayon });

export const ALIMENTS = {
  avoine: al("Flocons d’avoine", 372, 13, 60, 7, 0, "Épicerie"),
  lait: al("Lait demi-écrémé", 46, 3.3, 4.8, 1.6, 0, "Frais"),
  banane: al("Banane", 90, 1.1, 20, 0.3, 120, "Fruits et légumes"),
  oeuf: al("Œufs", 140, 12.6, 0.7, 9.8, 55, "Frais"),
  cac: al("Beurre de cacahuète", 610, 25, 14, 50, 0, "Épicerie"),
  poulet: al("Blanc de poulet, cru", 110, 23, 0, 1.8, 0, "Viande"),
  dinde: al("Escalope de dinde, crue", 110, 24, 0, 1.5, 0, "Viande"),
  boeuf: al("Steak haché 5 %, cru", 130, 21, 0, 5, 0, "Viande"),
  pdt: al("Pommes de terre, crues", 80, 2, 17, 0.1, 0, "Fruits et légumes"),
  riz: al("Riz, cru", 350, 7, 78, 0.7, 0, "Épicerie"),
  pates: al("Pâtes, crues", 355, 12, 72, 1.5, 0, "Épicerie"),
  pain: al("Pain complet", 245, 9, 43, 2.5, 40, "Épicerie"),
  fb: al("Fromage blanc 3 %", 75, 7.2, 4, 3, 0, "Frais"),
  miel: al("Miel", 320, 0.3, 80, 0, 0, "Épicerie"),
  colza: al("Huile de colza", 900, 0, 0, 100, 0, "Épicerie"),
  olive: al("Huile d’olive", 900, 0, 0, 100, 0, "Épicerie"),
  rape: al("Fromage râpé", 370, 27, 0.5, 29, 0, "Frais"),
  pomme: al("Pomme", 54, 0.3, 12, 0.2, 150, "Fruits et légumes"),
  orange: al("Orange", 47, 1, 9, 0.2, 150, "Fruits et légumes"),
  noix: al("Noix", 690, 15, 7, 67, 0, "Épicerie"),
  salade: al("Salade", 15, 1.3, 1.5, 0.2, 0, "Fruits et légumes"),
  tom: al("Tomates", 19, 0.8, 3, 0.3, 0, "Fruits et légumes"),
  conc: al("Concombre", 14, 0.7, 2, 0.1, 0, "Fruits et légumes"),
  mais: al("Maïs", 90, 3, 17, 1.5, 0, "Épicerie"),
  radis: al("Radis", 15, 0.8, 2, 0.1, 0, "Fruits et légumes"),
  car: al("Carottes crues", 38, 0.8, 7, 0.3, 0, "Fruits et légumes"),
  st: al("Sauce tomate", 50, 1.5, 7, 1.5, 0, "Épicerie"),
  jambon: al("Jambon blanc", 115, 21, 1, 3, 0, "Viande"),
};
export const FECULENTS = ["pdt","riz","pates"];
export const RAYONS = ["Fruits et légumes", "Viande", "Frais", "Épicerie"];
