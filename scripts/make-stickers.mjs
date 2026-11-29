// Draws the 12 Kabmeet stickers into public/stickers/*.svg. Run: node scripts/make-stickers.mjs
// Original artwork, brand palette only. Text uses textLength so the label fits whatever font the device has.
import { mkdirSync, writeFileSync } from 'node:fs';

const C = { deep: '#065A4B', signal: '#00E676', blue: '#0072BB', yellow: '#F5EC1E', amber: '#F6A623', night: '#0A1F1A', mist: '#F2F7F5' };
const star = (x, y, s = 1, fill = C.yellow) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0-9L2.5-2.5L9 0L2.5 2.5L0 9L-2.5 2.5L-9 0L-2.5-2.5Z" fill="${fill}"/>`;

function burst(cx, cy, n, r1, r2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const r = i % 2 ? r2 : r1;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

const stickers = [
  { id: 'great-talk', label: 'Great talk', bg: C.blue, tilt: -4, art: `
    <rect x="88" y="30" width="20" height="44" rx="10" fill="${C.mist}" stroke="${C.night}" stroke-width="4"/>
    <path d="M77 62q0 24 21 24t21-24" fill="none" stroke="${C.yellow}" stroke-width="5" stroke-linecap="round"/>
    <path d="M98 86v16M84 102h28" stroke="${C.yellow}" stroke-width="5" stroke-linecap="round"/>
    ${star(52, 48, 1.3)}${star(146, 38, 1)}${star(150, 88, 0.8, C.signal)}` },
  { id: 'mind-blown', label: 'Mind blown', bg: C.amber, tilt: 3, art: `
    <polygon points="${burst(98, 76, 12, 54, 38)}" fill="${C.yellow}" stroke="${C.night}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="98" cy="78" r="25" fill="${C.mist}" stroke="${C.night}" stroke-width="4"/>
    <circle cx="89" cy="72" r="4" fill="${C.night}"/><circle cx="107" cy="72" r="4" fill="${C.night}"/>
    <ellipse cx="98" cy="90" rx="6" ry="8" fill="${C.night}"/>` },
  { id: 'slides-please', label: 'Slides please', bg: C.deep, tilt: -3, art: `
    <rect x="52" y="30" width="96" height="64" rx="7" fill="${C.mist}" stroke="${C.night}" stroke-width="4"/>
    <rect x="62" y="40" width="40" height="8" rx="4" fill="${C.deep}"/>
    <path d="M62 60h60M62 72h44M62 84h30" stroke="${C.blue}" stroke-width="5" stroke-linecap="round"/>
    <path d="M80 94l-10 16M120 94l10 16" stroke="${C.mist}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="146" cy="96" r="15" fill="${C.yellow}" stroke="${C.night}" stroke-width="4"/>
    <path d="M141 88l14 8-14 8z" fill="${C.night}"/>` },
  { id: 'louder-please', label: 'Louder please', bg: C.signal, tilt: 4, art: `
    <path d="M52 62l44-20v62L52 84z" fill="${C.yellow}" stroke="${C.night}" stroke-width="4" stroke-linejoin="round"/>
    <rect x="40" y="62" width="16" height="22" rx="5" fill="${C.night}"/>
    <path d="M110 58q12 14 0 28M122 48q20 24 0 48M134 38q28 34 0 68" fill="none" stroke="${C.night}" stroke-width="5" stroke-linecap="round"/>` },
  { id: 'need-a-break', label: 'Need a break', bg: C.yellow, tilt: -3, art: `
    <path d="M74 40q-8-8 0-16t0-14M98 40q-8-8 0-16t0-14M122 40q-8-8 0-16t0-14" fill="none" stroke="${C.deep}" stroke-width="4" stroke-linecap="round" transform="translate(-4 10)"/>
    <rect x="62" y="56" width="62" height="50" rx="12" fill="${C.mist}" stroke="${C.night}" stroke-width="5"/>
    <path d="M124 68q24 0 24 16t-24 16" fill="none" stroke="${C.night}" stroke-width="5" stroke-linecap="round"/>
    <path d="M70 70h46" stroke="${C.amber}" stroke-width="6" stroke-linecap="round"/>` },
  { id: 'thank-you', label: 'Thank you', bg: C.amber, tilt: 4, art: `
    <path d="M98 108C52 76 60 36 84 40c10 2 14 12 14 12s4-10 14-12c24-4 32 36-14 68z" fill="${C.mist}" stroke="${C.night}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M80 56q4-6 10-6" fill="none" stroke="${C.amber}" stroke-width="4" stroke-linecap="round"/>
    ${star(150, 44, 1.2)}${star(48, 90, 1, C.mist)}` },
  { id: 'ship-it', label: 'Ship it', bg: C.night, bar: C.signal, ink: C.night, tilt: -4, art: `
    <path d="M98 22c22 16 26 52 18 76H80c-8-24-4-60 18-76z" fill="${C.mist}" stroke="${C.signal}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="98" cy="58" r="10" fill="${C.blue}" stroke="${C.night}" stroke-width="3"/>
    <path d="M82 80L64 104l20-6zM114 80l18 24-20-6z" fill="${C.amber}"/>
    <path d="M88 100q10 32 20 0z" fill="${C.yellow}"/>
    <circle cx="48" cy="40" r="2.5" fill="${C.signal}"/><circle cx="150" cy="60" r="3" fill="${C.mist}"/><circle cx="140" cy="28" r="2" fill="${C.yellow}"/>` },
  { id: 'kabale-hills', label: 'Kabale hills', bg: C.blue, tilt: 3, clip: true, art: `
    <circle cx="146" cy="44" r="16" fill="${C.yellow}"/>
    <path d="M0 112Q50 56 98 100T200 92V190H0z" fill="${C.deep}"/>
    <path d="M0 134Q70 74 136 116T200 108V190H0z" fill="${C.signal}"/>
    <path d="M40 130q40-40 80-6M60 142q36-30 76-4" fill="none" stroke="${C.deep}" stroke-width="3" stroke-linecap="round" opacity=".6"/>` },
  { id: 'indabax', label: 'IndabaX', bg: C.deep, tilt: -3, art: `
    <path d="M30 40l8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8" fill="none" stroke="${C.amber}" stroke-width="4" stroke-linejoin="round" transform="translate(4 0)"/>
    <path d="M30 118l8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8" fill="none" stroke="${C.amber}" stroke-width="4" stroke-linejoin="round" transform="translate(4 -4)"/>
    <circle cx="98" cy="76" r="30" fill="none" stroke="${C.signal}" stroke-width="5"/>
    <rect x="72" y="58" width="9" height="36" rx="4.5" fill="${C.mist}"/>
    <path d="M92 60l32 32M124 60L92 92" stroke="${C.yellow}" stroke-width="9" stroke-linecap="round"/>` },
  { id: 'kab-ai', label: 'KAB AI', bg: C.blue, tilt: 4, art: `
    <path d="M78 34v12M98 34v12M118 34v12M78 98v12M98 98v12M118 98v12M56 54h12M56 72h12M56 90h12M128 54h12M128 72h12M128 90h12" stroke="${C.mist}" stroke-width="5" stroke-linecap="round"/>
    <rect x="66" y="46" width="64" height="54" rx="10" fill="${C.mist}" stroke="${C.night}" stroke-width="4"/>
    <rect x="80" y="58" width="36" height="30" rx="5" fill="${C.deep}"/>
    <circle cx="90" cy="73" r="4" fill="${C.signal}"/><circle cx="106" cy="66" r="3.5" fill="${C.yellow}"/><circle cx="106" cy="80" r="3.5" fill="${C.signal}"/>
    <path d="M90 73L106 66M90 73L106 80" stroke="${C.mist}" stroke-width="2"/>` },
  { id: 'cheers', label: 'Cheers', bg: C.signal, tilt: -4, art: `
    <g transform="translate(70 76) rotate(-16)"><path d="M-18-26H18L14 22Q0 30-14 22Z" fill="${C.yellow}" stroke="${C.night}" stroke-width="4" stroke-linejoin="round"/><ellipse cx="0" cy="-26" rx="18" ry="6" fill="${C.mist}" stroke="${C.night}" stroke-width="3"/></g>
    <g transform="translate(126 76) rotate(16)"><path d="M-18-26H18L14 22Q0 30-14 22Z" fill="${C.amber}" stroke="${C.night}" stroke-width="4" stroke-linejoin="round"/><ellipse cx="0" cy="-26" rx="18" ry="6" fill="${C.mist}" stroke="${C.night}" stroke-width="3"/></g>
    ${star(98, 34, 1.5, C.mist)}${star(98, 62, 0.8, C.night)}<circle cx="82" cy="30" r="3" fill="${C.mist}"/><circle cx="116" cy="26" r="2.5" fill="${C.mist}"/>` },
  { id: 'well-done', label: 'Well done', bg: C.yellow, tilt: 3, art: `
    <path d="M76 24l22 40 22-40z" fill="${C.deep}" stroke="${C.night}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M92 24l6 12 6-12z" fill="${C.signal}"/>
    <circle cx="98" cy="86" r="28" fill="${C.amber}" stroke="${C.night}" stroke-width="5"/>
    <circle cx="98" cy="86" r="19" fill="none" stroke="${C.mist}" stroke-width="3" stroke-dasharray="3 4"/>
    <path d="M85 86l9 9 17-20" fill="none" stroke="${C.night}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` },
];

mkdirSync('public/stickers', { recursive: true });
for (const s of stickers) {
  const bar = s.bar ?? C.night;
  const ink = s.ink ?? C.mist;
  const label = s.label.toUpperCase();
  const w = Math.min(128, Math.round(label.length * 11.5));
  const art = s.clip ? `<g clip-path="url(#c)">${s.art}</g>` : s.art;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="${s.label}">` +
    `<title>${s.label}</title>` +
    (s.clip ? `<clipPath id="c"><rect x="14.5" y="14.5" width="167" height="167" rx="39.5"/></clipPath>` : '') +
    `<g transform="rotate(${s.tilt} 98 98)">` +
    `<rect x="14" y="16" width="176" height="176" rx="44" fill="${C.night}" opacity=".22"/>` +
    `<rect x="10" y="10" width="176" height="176" rx="44" fill="${s.bg}" stroke="#fff" stroke-width="9"/>` +
    art +
    `<rect x="26" y="138" width="144" height="34" rx="17" fill="${bar}"/>` +
    `<text x="98" y="161" text-anchor="middle" font-family="Oswald,'Arial Narrow','Arial Black',Impact,sans-serif" font-weight="700" font-size="21" letter-spacing="1" fill="${ink}" textLength="${w}" lengthAdjust="spacingAndGlyphs">${label}</text>` +
    `</g></svg>`;
  writeFileSync(`public/stickers/${s.id}.svg`, svg.replace(/\n\s*/g, ''));
}
console.log(`wrote ${stickers.length} stickers`);
