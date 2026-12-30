// Dessine l'icône (SVG) et l'exporte en PNG avec le navigateur de test.
import { chromium } from 'playwright-core';
const d = (x, h, c, o) => `<rect x="${x}" y="${256 - h / 2}" width="62" height="${h}" rx="14" fill="${c}"/><rect x="${x + 44}" y="${256 - h / 2}" width="18" height="${h}" rx="9" fill="${o}"/><rect x="${x + 10}" y="${274 - h / 2}" width="8" height="${h - 36}" rx="4" fill="#fff" opacity=".45"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%"><rect width="512" height="512" fill="#1a1c20"/>
<g fill="#fff" opacity=".12"><path d="M60 70l14 5-5 13-13-5zM420 60l12-6 6 13-13 6zM90 420l13 4-4 13-13-5zM440 400l13 5-6 12-12-5z"/></g><g fill="#4c83e6" opacity=".6"><path d="M250 50l13 5-5 12-12-5zM330 455l12 4-5 12-11-5z"/></g><g fill="#e0455a" opacity=".55"><path d="M40 200l11-5 5 11-11 5zM470 190l11 4-4 11-11-4z"/></g>
<rect x="0" y="238" width="452" height="36" rx="6" fill="#a4abb4"/><rect x="0" y="238" width="452" height="11" rx="5" fill="#eef1f4"/><rect x="84" y="202" width="34" height="108" rx="8" fill="#d3d8de"/>
${d(126, 348, '#d7263d', '#a3142a')}${d(194, 292, '#2563d9', '#1544a0')}${d(262, 236, '#ffc61a', '#c99400')}${d(330, 180, '#1f9d55', '#12703a')}</svg>`;
const b = await chromium.launch({ channel: 'msedge' });
for (const t of [180, 192, 512]) { const p = await b.newPage({ viewport: { width: t, height: t } }); await p.setContent(`<style>body{margin:0}</style>${svg}`); await p.screenshot({ path: `docs/icones/icone-${t}.png` }); }
await b.close();
