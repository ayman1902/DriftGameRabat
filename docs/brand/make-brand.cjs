// Builds the Rabat Rush brand files: logos, icon, pattern and PNG exports.
//   node docs/brand/make-brand.cjs          SVG files only
//   node docs/brand/make-brand.cjs --png    also the PNG and JPG exports (needs Microsoft Edge)
//
// The letters are drawn on a 100-unit cap height with 45° cut corners, the
// angle of zellige tiles, then slanted 12° for speed. Do not retype the logo
// in a font: use these files.
const fs = require('fs');
const path = require('path');
const DIR = __dirname;
const SLANT = Math.tan(12 * Math.PI / 180);

const C = {
  night: '#0B1027', navy: '#141B3D', sunset: '#FF6A2B', ember: '#E5302A',
  amber: '#FFB23E', gold: '#FFC24A', blue: '#2F6FE4', sand: '#FFF4E2', mist: '#AEB6D4',
};

// Each glyph: width, outline and holes. y=0 is the top of the capital.
const GLYPHS = {
  R: { w: 82, outer: [[18,0],[64,0],[82,18],[82,44],[73,53],[82,62],[82,82],[64,100],[56,100],[56,64],[26,64],[26,100],[0,100],[0,18]],
       holes: [[[26,20],[56,20],[56,43],[26,43]]] },
  A: { w: 82, outer: [[34,0],[82,0],[82,82],[64,100],[56,100],[56,70],[26,70],[26,100],[0,100],[0,34]],
       holes: [[[47,20],[56,20],[56,50],[26,50],[26,41]]] },
  B: { w: 82, outer: [[18,0],[64,0],[82,18],[82,40],[74,50],[82,58],[82,82],[64,100],[0,100],[0,18]],
       holes: [[[26,20],[56,20],[56,40],[26,40]], [[26,60],[56,60],[56,80],[26,80]]] },
  T: { w: 80, outer: [[14,0],[80,0],[80,20],[53,20],[53,82],[35,100],[27,100],[27,20],[0,20],[0,14]] },
  U: { w: 82, outer: [[18,0],[26,0],[26,80],[56,80],[56,0],[82,0],[82,82],[64,100],[16,100],[0,84],[0,18]] },
  S: { w: 82, outer: [[18,0],[82,0],[82,20],[26,20],[26,40],[64,40],[82,58],[82,82],[64,100],[0,100],[0,80],[56,80],[56,60],[18,60],[0,42],[0,18]] },
  H: { w: 82, outer: [[18,0],[26,0],[26,40],[56,40],[56,0],[82,0],[82,82],[64,100],[56,100],[56,60],[26,60],[26,100],[0,100],[0,18]] },
};
const GAP = 9, WORD_GAP = 30;

const r = n => +n.toFixed(2);
const ring = (pts, ox, oy, s) => 'M' + pts.map(([x, y]) => `${r(ox + (x + (100 - y) * SLANT) * s)} ${r(oy + y * s)}`).join('L') + 'Z';

// Path data for one word, drawn from (ox, oy) at scale s.
function word(text, ox = 0, oy = 0, s = 1) {
  let x = 0, d = '';
  for (const ch of text) {
    const g = GLYPHS[ch];
    d += ring(g.outer, ox + x * s, oy, s);
    for (const h of g.holes || []) d += ring(h, ox + x * s, oy, s);
    x += g.w + GAP;
  }
  return { d, width: (x - GAP + 100 * SLANT) * s };
}

const sunset = id => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.gold}"/><stop offset=".5" stop-color="${C.sunset}"/><stop offset="1" stop-color="${C.ember}"/></linearGradient>`;
const svg = (w, h, body, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" width="${r(w)}" height="${r(h)}"${extra}>${body}</svg>\n`;

// Horizontal: RABAT RUSH on one line. `ink` colours RABAT.
function horizontal(ink, title = 'Rabat Rush') {
  const a = word('RABAT', 4, 4), b = word('RUSH', 4 + a.width + WORD_GAP - 100 * SLANT, 4);
  const w = 4 + a.width + WORD_GAP - 100 * SLANT + b.width + 4;
  return { w, h: 108, body: `<title>${title}</title><defs>${sunset('rr-sun')}</defs><path fill="${ink}" fill-rule="evenodd" d="${a.d}"/><path fill="url(#rr-sun)" fill-rule="evenodd" d="${b.d}"/>` };
}
// Stacked: RABAT over RUSH, as on the title screen.
function stacked(ink) {
  const a = word('RABAT', 4, 4), b = word('RUSH', 4, 118);
  return { w: a.width + 8, h: 222, body: `<title>Rabat Rush</title><defs>${sunset('rr-sun2')}</defs><path fill="${ink}" fill-rule="evenodd" d="${a.d}"/><path fill="url(#rr-sun2)" fill-rule="evenodd" d="${b.d}"/>` };
}

// The icon: Hassan Tower in front of the Atlantic sunset.
function iconBody(id, { detail = true, tile = true } = {}) {
  const window = detail
    ? `<path fill="${C.amber}" d="M108 140V113a6.5 6.5 0 0 1 13 0V140ZM126 140V113a6.5 6.5 0 0 1 13 0V140Z"/>`
    : `<path fill="${C.amber}" d="M113 146V122a10.5 10.5 0 0 1 21 0V146Z"/>`;
  return `<defs>${sunset(id)}<clipPath id="${id}c"><rect width="256" height="256" rx="58"/></clipPath></defs>
<g clip-path="url(#${id}c)">${tile ? `<rect width="256" height="256" fill="${C.night}"/>` : ''}
<circle cx="140" cy="122" r="86" fill="url(#${id})"/>
<g fill="${C.night}"><rect x="0" y="150" width="256" height="8"/><rect x="0" y="170" width="256" height="11"/><rect x="0" y="193" width="256" height="70"/>
<path d="M84 196V66H92V58L100 50L108 58V66H116V58L124 50L132 58V66H140V58L148 50L156 58V66H163V196Z"/></g>${window}</g>`;
}
const icon = (opts) => ({ w: 256, h: 256, body: `<title>Rabat Rush</title>${iconBody('rr-i', opts)}` });

// Icon and horizontal wordmark side by side.
function lockup(ink) {
  const h = horizontal(ink);
  const body = `<title>Rabat Rush</title><g transform="scale(.52)">${iconBody('rr-l')}</g><g transform="translate(160 12.5)">${h.body.replace('<title>Rabat Rush</title>', '')}</g>`;
  return { w: 160 + h.w, h: 133.2, body };
}

// Three slanted bars, the speed mark used before labels.
const speed = { w: 60, h: 30, body: `<g fill="${C.sunset}"><path d="M10 0h12L12 30H0z"/><path d="M29 0h12L31 30H19z" fill="${C.ember}"/><path d="M48 0h12L50 30H38z" fill="${C.amber}"/></g>` };

// A zellige star lattice that tiles. Stroke colour and strength are set where it is used.
function pattern(stroke = '#FFFFFF', opacity = 0.07) {
  const star = (cx, cy, s) => {
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const a = Math.PI / 8 * i - Math.PI / 2, rad = i % 2 ? s * 0.765 : s;
      pts.push(`${r(cx + Math.cos(a) * rad)} ${r(cy + Math.sin(a) * rad)}`);
    }
    return 'M' + pts.join('L') + 'Z';
  };
  const d = [star(48, 48, 30), star(0, 0, 18), star(96, 0, 18), star(0, 96, 18), star(96, 96, 18)].join('')
    + 'M48 0V18M48 78V96M0 48H18M78 48H96';
  return { w: 96, h: 96, body: `<path d="${d}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="2"/>` };
}

const FILES = {
  'logo.svg': horizontal(C.sand),
  'logo-on-light.svg': horizontal(C.night),
  'logo-stacked.svg': stacked(C.sand),
  'logo-stacked-on-light.svg': stacked(C.night),
  'lockup.svg': lockup(C.sand),
  'lockup-on-light.svg': lockup(C.night),
  'icon.svg': icon(),
  'favicon.svg': icon({ detail: false }),
  'speed-mark.svg': speed,
  'pattern-zellige.svg': pattern(),
};

function writeSvgs() {
  for (const [name, f] of Object.entries(FILES)) fs.writeFileSync(path.join(DIR, name), svg(f.w, f.h, f.body));
  console.log('svg:', Object.keys(FILES).join(', '));
}

async function writePngs() {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage();
  const shoot = async (file, html, w, h, opts = {}) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<!DOCTYPE html><html><head><style>html,body{margin:0;background:transparent}</style></head><body>${html}</body></html>`, { waitUntil: 'load' });
    await page.screenshot({ path: file, omitBackground: !opts.type, ...opts });
    console.log('png:', path.relative(DIR, file));
  };
  const asImg = (name, w, h) => `<img src="data:image/svg+xml;base64,${Buffer.from(fs.readFileSync(path.join(DIR, name))).toString('base64')}" width="${w}" height="${h}" style="display:block">`;
  for (const s of [512, 192, 180, 32]) await shoot(path.join(DIR, `icon-${s}.png`), asImg(s <= 48 ? 'favicon.svg' : 'icon.svg', s, s), s, s);
  const lw = 1600, lh = Math.round(lw * FILES['logo.svg'].h / FILES['logo.svg'].w);
  await shoot(path.join(DIR, 'logo.png'), asImg('logo.svg', lw, lh), lw, lh);
  await shoot(path.join(DIR, 'logo-on-light.png'), asImg('logo-on-light.svg', lw, lh), lw, lh);
  const sw = 900, sh = Math.round(sw * FILES['logo-stacked.svg'].h / FILES['logo-stacked.svg'].w);
  await shoot(path.join(DIR, 'logo-stacked.png'), asImg('logo-stacked.svg', sw, sh), sw, sh);

  // Social card and README banner: a game picture with the logo over it.
  const hero = `data:image/jpeg;base64,${fs.readFileSync(path.join(DIR, '..', 'img', 'hero.jpg')).toString('base64')}`;
  const card = (w, h, logoW, line) => `<div style="position:relative;width:${w}px;height:${h}px;overflow:hidden;background:${C.night};font-family:'Segoe UI',sans-serif">
    <img src="${hero}" style="position:absolute;top:0;left:30%;width:70%;height:100%;object-fit:cover;object-position:50% 60%">
    <div style="position:absolute;inset:0;background:linear-gradient(90deg,${C.night} 0%,${C.night} 30%,${C.night}B0 42%,${C.night}00 62%),linear-gradient(0deg,${C.night}A0,${C.night}00 40%)"></div>
    <div style="position:absolute;left:${Math.round(w * .055)}px;top:50%;transform:translateY(-50%)">
      ${asImg('logo-stacked.svg', logoW, Math.round(logoW * 222 / FILES['logo-stacked.svg'].w))}
      <div style="color:${C.sand};font:600 ${Math.round(h * .052)}px/1.25 'Segoe UI',sans-serif;margin-top:${Math.round(h * .05)}px;max-width:${Math.round(w * .42)}px">${line}</div>
      <div style="margin-top:${Math.round(h * .035)}px;display:flex;gap:10px">${['Free', 'Offline', 'Any laptop', 'Every age'].map(t => `<span style="font:700 ${Math.round(h * .03)}px/1 Bahnschrift,'Segoe UI',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:${C.sand};border:2px solid ${C.sand}55;border-radius:99px;padding:${Math.round(h * .016)}px ${Math.round(h * .028)}px">${t}</span>`).join('')}</div>
    </div></div>`;
  await shoot(path.join(DIR, '..', 'img', 'social-card.jpg'), card(1200, 630, 400, 'Drive, fly and sail the real Rabat. Free for every computer.'), 1200, 630, { type: 'jpeg', quality: 88 });
  await shoot(path.join(DIR, '..', 'img', 'readme-banner.jpg'), card(1280, 520, 400, 'Drive, fly and sail the real Rabat. Free for every computer.'), 1280, 520, { type: 'jpeg', quality: 86 });
  await browser.close();
}

module.exports = { word, GLYPHS, SLANT, C };

if (require.main === module) {
  writeSvgs();
  if (process.argv.includes('--png')) writePngs().catch(e => { console.error(e); process.exit(1); });
}
