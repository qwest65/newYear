'use strict';
/* Дети-музыканты для «Музыкальной минутки»: рисуются кодом (SVG 400×620), в сказочном стиле карты.
   Один общий «ребёнок» + костюм, головной убор и инструмент своего народа. */

const SKIN = '#f6d2b8', HAIR = '#6b4226', FUR = '#f3ece0';

/* узоры для каймы: повторяющаяся полоса */
function band(x, y, w, h, kind, c1, c2) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c2}"/>`;
  const step = h * 1.1;
  for (let i = 0, cx = x + step / 2; cx < x + w; i++, cx += step) {
    const cy = y + h / 2, r = h * 0.36;
    if (kind === 'rhomb') s += `<path d="M${cx} ${cy - r} L${cx + r} ${cy} L${cx} ${cy + r} L${cx - r} ${cy}Z" fill="${c1}"/><circle cx="${cx}" cy="${cy}" r="${r * .3}" fill="#f2b632"/>`;
    else if (kind === 'cross') s += `<path d="M${cx - r} ${cy - r} L${cx + r} ${cy + r} M${cx + r} ${cy - r} L${cx - r} ${cy + r}" stroke="${c1}" stroke-width="${h * .16}"/>`;
    else if (kind === 'tulip') s += `<path d="M${cx} ${cy + r} C${cx - r} ${cy} ${cx - r} ${cy - r} ${cx - r * .7} ${cy - r} L${cx} ${cy - r * .4} L${cx + r * .7} ${cy - r} C${cx + r} ${cy - r} ${cx + r} ${cy} ${cx} ${cy + r}Z" fill="${c1}"/>`;
    else if (kind === 'flake') s += `<path d="M${cx} ${cy - r} V${cy + r} M${cx - r} ${cy} H${cx + r} M${cx - r * .7} ${cy - r * .7} L${cx + r * .7} ${cy + r * .7} M${cx + r * .7} ${cy - r * .7} L${cx - r * .7} ${cy + r * .7}" stroke="${c1}" stroke-width="${h * .1}" stroke-linecap="round"/>`;
    else if (kind === 'curl') s += `<path d="M${cx - r} ${cy + r * .4} Q${cx - r} ${cy - r} ${cx} ${cy - r * .2} Q${cx + r} ${cy + r * .6} ${cx + r} ${cy - r * .6}" fill="none" stroke="${c1}" stroke-width="${h * .12}" stroke-linecap="round"/>`;
  }
  return s;
}

/* рука: плечо → локоть → кисть, рукав цвета костюма с меховой/узорной манжетой */
function arm(sx, sy, ex, ey, hx, hy, coat, cuff) {
  const ang = Math.atan2(hy - ey, hx - ex), cx = hx - Math.cos(ang) * 16, cy = hy - Math.sin(ang) * 16;
  return `<path d="M${sx} ${sy} Q${ex} ${ey} ${cx} ${cy}" fill="none" stroke="${coat}" stroke-width="32" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="17" fill="${cuff}"/>
    <circle cx="${hx}" cy="${hy}" r="13" fill="${SKIN}" stroke="#d9a98a" stroke-width="1.5"/>`;
}

/* ---------- инструменты ---------- */
const INSTR = {
  balalaika: () => `<g transform="translate(232 420) rotate(-48)">
      <rect x="-7" y="-215" width="14" height="150" rx="3" fill="#8a5a2b"/>
      <rect x="-11" y="-232" width="22" height="24" rx="4" fill="#6e4520"/>
      <g fill="#e0c08a"><circle cx="-12" cy="-226" r="3"/><circle cx="12" cy="-226" r="3"/><circle cx="-12" cy="-214" r="3"/></g>
      <path d="M0 -75 L62 42 Q0 56 -62 42Z" fill="#e3a44f" stroke="#9a5f22" stroke-width="3" stroke-linejoin="round"/>
      <path d="M0 -60 L50 36" stroke="#c98a3c" stroke-width="2"/><path d="M0 -60 L-50 36" stroke="#c98a3c" stroke-width="2"/>
      <circle cx="0" cy="8" r="9" fill="#5a3415"/>
      <g stroke="#f7f1e3" stroke-width="1.4"><line x1="-3" y1="-212" x2="-3" y2="36"/><line x1="0" y1="-212" x2="0" y2="36"/><line x1="3" y1="-212" x2="3" y2="36"/></g>
      <rect x="-14" y="26" width="28" height="6" fill="#5a3415"/></g>`,
  garmon: () => `<g transform="translate(200 372)">
      <rect x="-118" y="-42" width="56" height="84" rx="8" fill="#b3262b" stroke="#7a1418" stroke-width="3"/>
      <rect x="62" y="-42" width="56" height="84" rx="8" fill="#b3262b" stroke="#7a1418" stroke-width="3"/>
      <path d="M-62 -38 ${Array.from({ length: 12 }, (_, i) => `L${-62 + (i + .5) * 10.3} ${i % 2 ? -38 : -30} `).join('')} L62 -38 L62 38 ${Array.from({ length: 12 }, (_, i) => `L${62 - (i + .5) * 10.3} ${i % 2 ? 38 : 30} `).join('')} L-62 38Z" fill="#2d2f3a"/>
      ${Array.from({ length: 12 }, (_, i) => `<line x1="${-62 + i * 10.3}" y1="-36" x2="${-62 + i * 10.3}" y2="36" stroke="#e6c35c" stroke-width="2"/>`).join('')}
      <g fill="#f7f1e3">${[-26, -8, 10, 28].map(y => `<circle cx="80" cy="${y}" r="5"/><circle cx="100" cy="${y}" r="5"/>`).join('')}${[-14, 14].map(y => `<circle cx="-90" cy="${y}" r="5"/>`).join('')}</g>
      <g fill="#f2c14e" stroke="#a67c12" stroke-width="1.5"><path d="M-108 -42 l-8 -14 h16z"/><circle cx="-108" cy="-38" r="5"/><path d="M108 -42 l-8 -14 h16z"/><circle cx="108" cy="-38" r="5"/></g>
      <path d="M-96 -40 q8 -12 16 0 M84 -40 q8 -12 16 0" fill="none" stroke="#f2c14e" stroke-width="2"/></g>`,
  shapar: () => `<g>
      <ellipse cx="160" cy="355" rx="62" ry="44" fill="#9b6b3f" stroke="#6a4321" stroke-width="3" transform="rotate(-18 160 355)"/>
      <path d="M120 340 Q150 320 190 335" fill="none" stroke="#b98a5c" stroke-width="5" opacity=".7"/>
      <path d="M178 322 L203 236" stroke="#5a3415" stroke-width="9" stroke-linecap="round"/>
      <rect x="198" y="226" width="10" height="16" rx="3" fill="#2d2f3a"/>
      <g transform="translate(205 378) rotate(-12)"><rect x="-10" y="0" width="9" height="120" rx="3" fill="#c98a3c"/><rect x="3" y="0" width="9" height="110" rx="3" fill="#c98a3c"/>
        <path d="M-14 118 q9 14 18 0 M0 108 q9 14 18 0" fill="#9a5f22"/><g fill="#5a3415">${[30, 50, 70, 90].map(y => `<circle cx="-5.5" cy="${y}" r="2.2"/><circle cx="7.5" cy="${y - 4}" r="2.2"/>`).join('')}</g></g></g>`,
  kurai: () => `<g><path d="M222 236 L330 520" stroke="#d9b66a" stroke-width="11" stroke-linecap="round"/>
      <path d="M222 236 L330 520" stroke="#b8933f" stroke-width="2" stroke-dasharray="40 3"/>
      <g fill="#5a3415">${[0.5, 0.6, 0.7, 0.8].map(t => `<circle cx="${222 + 108 * t}" cy="${236 + 284 * t}" r="2.6"/>`).join('')}</g></g>`,
  gusli: (dark) => `<g transform="translate(200 405)">
      <path d="M-130 -14 L130 -34 L126 30 L-126 30Z" fill="${dark ? '#8a5a2b' : '#c98a3c'}" stroke="${dark ? '#5a3415' : '#8a5a2b'}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-118 -6 L118 -24 L114 22 L-114 22Z" fill="${dark ? '#a8733d' : '#e3b06a'}"/>
      <ellipse cx="-10" cy="4" rx="22" ry="9" fill="#5a3415"/>
      <g stroke="#fffbea" stroke-width="1.4">${Array.from({ length: 9 }, (_, i) => `<line x1="-112" y1="${-4 + i * 2.8}" x2="112" y2="${-22 + i * 4.6}"/>`).join('')}</g>
      ${band(-126, 24, 252, 10, 'rhomb', '#c0392b', dark ? '#5a3415' : '#8a5a2b')}</g>`,
};

/* ---------- костюмы шести народов ---------- */
const KIDS = {
  rus: { coat: '#8a5a3c', cuff: FUR, trim: ['flake', '#c0392b', FUR], belt: '#c0392b', boots: '#e9e1d2', hat: 'ushanka', girl: false, instr: 'balalaika',
    arms: [[158, 268, 112, 300, 108, 318], [246, 268, 268, 340, 236, 396]] },
  tat: { coat: '#1f6b45', cuff: '#e6c35c', trim: ['tulip', '#e6c35c', '#174f33'], belt: '#e6c35c', boots: '#1f6b45', hat: 'tubeteika', girl: false, instr: 'garmon',
    arms: [[160, 268, 104, 322, 90, 372], [240, 268, 296, 322, 310, 372]] },
  chu: { coat: '#f5f0e6', cuff: '#f5f0e6', trim: ['rhomb', '#c62d24', '#f5f0e6'], belt: '#c62d24', boots: '#e9e1d2', hat: 'chuvash', girl: false, instr: 'shapar',
    arms: [[160, 268, 110, 320, 130, 352], [240, 268, 252, 330, 212, 430]] },
  bash: { coat: '#7d1f33', cuff: '#e6c35c', trim: ['curl', '#e6c35c', '#7d1f33'], belt: '#e6c35c', boots: '#7d1f33', hat: 'burek', girl: false, instr: 'kurai',
    arms: [[160, 268, 196, 330, 252, 312], [240, 268, 300, 350, 292, 420]] },
  mari: { coat: '#f5f0e6', cuff: '#f5f0e6', trim: ['cross', '#a8202f', '#f5f0e6'], trim2: '#26408b', belt: '#a8202f', boots: '#e9e1d2', hat: 'scarf', scarf: '#fbf8f1', scarfBand: ['cross', '#a8202f', '#fbf8f1'], girl: true, instr: 'gusli',
    arms: [[160, 268, 104, 350, 128, 398], [240, 268, 290, 350, 262, 392]] },
  udm: { coat: '#24305e', cuff: '#f5f0e6', trim: ['rhomb', '#c62d24', '#f5f0e6'], belt: '#c62d24', boots: '#e9e1d2', hat: 'scarf', scarf: '#f5f0e6', scarfBand: ['rhomb', '#c62d24', '#f5f0e6'], girl: true, coins: true, instr: 'gusliDark',
    arms: [[160, 268, 104, 350, 128, 398], [240, 268, 290, 350, 262, 392]] },
};

function hat(k) {
  if (k.hat === 'ushanka') return `<path d="M136 178 Q136 104 200 100 Q264 104 264 178Z" fill="#b5413a"/>
      <ellipse cx="200" cy="170" rx="70" ry="20" fill="${FUR}"/><ellipse cx="138" cy="200" rx="16" ry="30" fill="${FUR}"/><ellipse cx="262" cy="200" rx="16" ry="30" fill="${FUR}"/>`;
  if (k.hat === 'tubeteika') return `<path d="M146 150 L254 150 L246 114 Q200 102 154 114Z" fill="#1f6b45" stroke="#e6c35c" stroke-width="3"/>
      ${band(150, 136, 100, 12, 'tulip', '#e6c35c', '#1f6b45')}`;
  if (k.hat === 'chuvash') return `<path d="M148 156 L154 96 Q200 86 246 96 L252 156Z" fill="#f5f0e6" stroke="#d8cfbf" stroke-width="3"/>
      ${band(150, 134, 100, 16, 'rhomb', '#c62d24', '#f5f0e6')}<ellipse cx="200" cy="157" rx="62" ry="9" fill="#e9e1d2"/>`;
  if (k.hat === 'burek') return `<path d="M150 150 Q150 90 200 86 Q250 90 250 150Z" fill="#7d1f33"/><circle cx="200" cy="88" r="8" fill="#e6c35c"/>
      <ellipse cx="200" cy="156" rx="76" ry="26" fill="#e3d2b0"/><ellipse cx="200" cy="150" rx="70" ry="16" fill="#efe2c6"/>`;
  return '';
}

function musicianSVG(id) {
  const k = KIDS[id], wind = k.instr === 'kurai' || k.instr === 'shapar';
  const [tk, tc1, tc2] = k.trim;
  let s = `<svg viewBox="0 0 400 620" class="kid">
    <defs><clipPath id="coat-${id}"><path d="M150 250 Q200 236 250 250 L294 548 Q200 566 106 548Z"/></clipPath></defs>
    <ellipse cx="200" cy="590" rx="150" ry="22" fill="#fff"/><ellipse cx="200" cy="590" rx="120" ry="14" fill="#dbe8f6"/>`;
  /* косы девочки — за спиной, видны по бокам */
  if (k.girl) s += `<g fill="${HAIR}">${[0, 1, 2, 3, 4].map(i => `<ellipse cx="146" cy="${262 + i * 22}" rx="11" ry="13"/><ellipse cx="254" cy="${262 + i * 22}" rx="11" ry="13"/>`).join('')}</g>`;
  if (k.hat === 'scarf') s += `<path d="M128 205 Q120 104 200 98 Q280 104 272 205 L286 300 L114 300Z" fill="${k.scarf}" stroke="#d8cfbf" stroke-width="2"/>`;
  /* валенки / сапожки */
  s += `<path d="M156 540 L156 582 Q156 590 166 590 L198 590 L198 540Z" fill="${k.boots}" stroke="#b9ad97" stroke-width="2"/>
    <path d="M202 540 L202 590 L234 590 Q244 590 244 582 L244 540Z" fill="${k.boots}" stroke="#b9ad97" stroke-width="2"/>`;
  /* кафтан / шуба */
  s += `<path d="M150 250 Q200 236 250 250 L294 548 Q200 566 106 548Z" fill="${k.coat}" stroke="rgba(0,0,0,.18)" stroke-width="3"/>
    <g clip-path="url(#coat-${id})">${band(100, 512, 200, 34, tk, tc1, tc2)}${k.trim2 ? `<rect x="100" y="508" width="200" height="4" fill="${k.trim2}"/><rect x="100" y="546" width="200" height="4" fill="${k.trim2}"/>` : ''}
      <g transform="translate(214 250) rotate(90)">${band(0, 0, 262, 28, tk, tc1, tc2)}</g></g>
    <rect x="128" y="366" width="144" height="16" rx="4" fill="${k.belt}"/>
    <path d="M232 380 l-6 44 M244 380 l6 44" stroke="${k.belt}" stroke-width="6" stroke-linecap="round"/>`;
  if (k.coins) s += `<g fill="#d9dde3" stroke="#9aa3ad" stroke-width="1.5">${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${170 + i * 10}" cy="${278 + Math.abs(i - 3) * -3 + 10}" r="6"/>`).join('')}</g>`;
  /* голова */
  s += `<rect x="186" y="230" width="28" height="24" fill="${SKIN}"/>
    <circle cx="200" cy="190" r="60" fill="${SKIN}"/>`;
  if (k.hat !== 'scarf') s += `<path d="M140 186 Q142 124 200 122 Q258 124 260 186 Q242 152 200 150 Q158 152 140 186Z" fill="${HAIR}"/>`;
  else s += `<path d="M138 184 Q140 112 200 110 Q260 112 262 184 Q236 146 200 146 Q164 146 138 184Z" fill="${k.scarf}"/>
    <g transform="translate(140 136)">${band(0, 0, 120, 14, k.scarfBand[0], k.scarfBand[1], k.scarfBand[2])}</g>`;
  /* лицо: у кого дудочка — щёки надуты, глаза прикрыты */
  s += wind
    ? `<path d="M170 192 q8 -7 16 0 M214 192 q8 -7 16 0" stroke="#3a2a20" stroke-width="4" fill="none" stroke-linecap="round"/>
       <circle cx="166" cy="214" r="13" fill="#f4a3a3" opacity=".7"/><circle cx="234" cy="214" r="13" fill="#f4a3a3" opacity=".7"/>
       <circle cx="210" cy="226" r="7" fill="#c0605a"/>`
    : `<ellipse cx="178" cy="194" rx="7" ry="9" fill="#3a2a20"/><ellipse cx="222" cy="194" rx="7" ry="9" fill="#3a2a20"/>
       <circle cx="180" cy="190" r="2.5" fill="#fff"/><circle cx="224" cy="190" r="2.5" fill="#fff"/>
       <circle cx="164" cy="214" r="10" fill="#f4a3a3" opacity=".6"/><circle cx="236" cy="214" r="10" fill="#f4a3a3" opacity=".6"/>
       <path d="M184 220 Q200 236 216 220" stroke="#a0453c" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  s += hat(k);
  /* инструмент и руки: что ближе к зрителю — рисуется позже */
  const instr = k.instr === 'gusliDark' ? INSTR.gusli(true) : INSTR[k.instr]();
  const [a1, a2] = k.arms.map(a => arm(...a, k.coat, k.cuff));
  if (k.instr === 'gusli' || k.instr === 'gusliDark') {
    /* гусли перед телом, пальцы щиплют струны поверх */
    s += a1 + a2 + instr + [[150, 400], [242, 392]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${SKIN}" stroke="#d9a98a" stroke-width="1.5"/>`).join('');
  } else s += instr + a1 + a2;
  s += `</svg>`;
  return s;
}
