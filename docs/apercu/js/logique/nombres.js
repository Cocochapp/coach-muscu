export const fr = n => String(Math.round(n * 100) / 100).replace('.', ',');
export const lireNombre = s => { const n = parseFloat(String(s).replace(',', '.')); return isFinite(n) && n >= 0 && n < 2000 ? n : null; };
export const milliers = n => Math.round(n).toLocaleString('fr-FR');
