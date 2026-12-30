// Règles des photos de progression. Fonctions pures.
import { ecart, estDate } from './dates.js';
/** Le poids noté le plus près de la date, à dix jours au plus. */
export function poidsAu(pesees, d) { const l = pesees.map(p => ({ ...p, e: Math.abs(ecart(p.d, d)) })).filter(p => p.e <= 10).sort((a, b) => a.e - b.e || (a.d < b.d ? 1 : -1)); return l[0]?.v ?? null; }
/** Rappel : un mois après la dernière photo, ou après « Plus tard ». Jamais sans première photo. */
export function rappelPhotos(dates, repousse, jour) { if (!dates.length) return false; const d = [...dates, ...(repousse ? [repousse] : [])].sort().at(-1); return ecart(d, jour) >= 30; }
/** Cadre : l'image couvre toujours le cadre. x et y : décalage du centre, en parts du cadre. */
export function cadrer({ iw, ih, W, H, x, y, z }) {
  z = Math.min(4, Math.max(1, z)); const k = Math.max(W / iw, H / ih) * z, w = iw * k, h = ih * k, mx = (w - W) / 2 / W, my = (h - H) / 2 / H;
  x = Math.min(mx, Math.max(-mx, x)); y = Math.min(my, Math.max(-my, y)); return { x, y, z, w, h, gauche: (W - w) / 2 + x * W, haut: (H - h) / 2 + y * H };
}
export const photosValides = l => (Array.isArray(l) ? l : []).filter(p => { const m = /^(\d{4}-\d{2}-\d{2})-(face|profil|dos)$/.exec(p?.cle ?? ''); return m && estDate(m[1]) && typeof p.jpeg === 'string' && p.jpeg.length < 8e6 && p.jpeg.startsWith('/9j/') && Number.isFinite(p.t) && p.t > 0; }).slice(0, 600).map(({ cle, t, jpeg }) => ({ cle, t, jpeg }));
