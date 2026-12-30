export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
export const lien = (vue, x) => '#' + vue + (x ? '/' + encodeURIComponent(x) : '');
export const onglets = (vue, actif, liste) => `<div class="segments" role="tablist">${liste.map(([id, nom]) => `<a role="tab" aria-selected="${id === actif}" href="${lien(vue, id)}" data-remplace>${nom}</a>`).join('')}</div>`;
export const entete = (titre, sous, retour) => `<header class="tete ${retour ? 'avec-retour' : ''}">${retour ? `<button class="rond" data-a="retour" aria-label="Retour">${retour}</button>` : ''}<div><h1>${titre}</h1>${sous ? `<p>${sous}</p>` : ''}</div></header>`;
export const repos = s => s >= 120 ? `${String(s / 60).replace('.', ',')} min` : `${s} s`;
