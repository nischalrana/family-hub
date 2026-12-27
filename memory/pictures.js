/* The pictures for Memory Mountain, drawn here so they look the same on every device. No screens here.
   SETS[set].list is [name, picture, twin]. A twin is the same picture with one clear change that does not depend on color
   alone (or '' if there is none), for the look-alike levels: glasses, a flag, a hollow shape, or light and dark swapped. */
const O = '#2b2340', S = `stroke="${O}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const e = (x, y, rx, ry, f, o = S) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${o}/>`, c = (x, y, r, f, o) => e(x, y, r, r, f, o);
const p = (d, f, o = S) => `<path d="${d}" fill="${f}" ${o}/>`, line = (d, w = 3, k = O) => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const r = (x, y, w, h, f, rx = 4, o = S) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${o}/>`;
const both = s => `<g>${s}</g><g transform="matrix(-1 0 0 1 100 0)">${s}</g>`; // mirrored left to right
const N = 'stroke="none"';

/* ---------- animals ---------- */
const eyes = (y = 50, x = 36, z = 4.5) => both(c(x, y, z, O, N) + c(x - 1.3, y - 1.6, z * .33, '#fff', N));
const nose = (y = 61, f = O) => p(`M45 ${y}h10l-5 6z`, f, N) + line(`M43 ${y + 10}q3.500 3.500 7 -1q3.500 4.500 7 1`, 2.5);
const glasses = (y = 50, x = 36) => both(c(x, y, 11.5, 'none', 'stroke="#fff" stroke-width="8"') + c(x, y, 11.5, 'none', 'stroke="#d81e5b" stroke-width="4.500"')) + line(`M${x + 11} ${y}H${89 - x}`, 4.5, '#d81e5b');
const whisk = both(line('M30 63l-17-4M30 67l-17 3', 2));
const ANIMALS = [
  ['cat', both(p('M18 48L18 14L44 28Z', '#f59e42') + p('M24 36V24l11 6z', '#ffc9d6', N)) + e(50, 56, 35, 31, '#f59e42') + line('M50 27v9M42 28v6M58 28v6', 3, '#b85f12') + eyes() + nose(60, '#e0526e') + whisk],
  ['dog', e(50, 54, 32, 33, '#e8c39a') + both(p('M27 25Q6 26 10 58Q17 70 27 60Q30 44 34 27Z', '#8a5a33')) + e(50, 66, 17, 14, '#fff6e8', N) + eyes() + e(50, 60, 6.5, 4.5, O, N) + line('M50 64v5q-6 6-11 1M50 69q6 6 11 1') + p('M46 73q4 12 9 0z', '#ff7a90')],
  ['bear', both(c(23, 28, 12, '#8a5a33') + c(23, 28, 5.5, '#d9a066', N)) + c(50, 54, 33, '#8a5a33') + e(50, 66, 15, 12, '#e8c39a', N) + eyes() + nose(60)],
  ['panda', both(c(23, 27, 12, O)) + e(50, 54, 35, 32, '#fff') + both(e(35, 50, 10, 12, O, N + ' transform="rotate(24 35 50)"') + c(36, 50, 4, '#fff', N)) + nose(60)],
  ['fox', both(p('M15 46L15 10L44 28Z', '#e4572e') + p('M21 32V20l11 7z', O, N)) + p('M12 44Q50 8 88 44Q82 74 50 88Q18 74 12 44Z', '#e4572e') + both(p('M14 50Q34 48 49 86Q20 74 14 50Z', '#fff', N)) + eyes(50) + c(50, 80, 6, O, N)],
  ['rabbit', both(e(36, 24, 9.5, 21, '#f1edf7', S + ' transform="rotate(-8 36 24)"') + e(36, 25, 4, 14, '#ffb3c6', N + ' transform="rotate(-8 36 25)"')) + e(50, 62, 31, 27, '#f1edf7') + eyes(56) + nose(65, '#ff7a90') + p('M46 77h8v7h-8z', '#fff', S)],
  ['frog', both(c(29, 32, 14, '#58b04a') + c(29, 32, 9, '#fff') + c(30, 33, 4.5, O, N)) + e(50, 60, 38, 26, '#58b04a') + line('M24 62Q50 84 76 62', 3.5) + both(c(45, 50, 1.8, O, N) + c(22, 58, 4, '#f49fb6', N))],
  ['pig', both(p('M18 42L16 16L42 28Z', '#f58ba8')) + e(50, 56, 35, 31, '#ffb0c4') + eyes(48) + e(50, 64, 14, 10, '#f58ba8') + both(e(45, 64, 2.6, 4, O, N)) + line('M42 80q8 5 16 0')],
  ['lion', p('M50 6l11 8 14-3 5 13 13 6-2 14 6 12-10 10-2 14-14 2-9 10-12-6-12 6-9-10-14-2-2-14-10-10 6-12-2-14 13-6 5-13 14 3z', '#b85f12') + c(50, 54, 28, '#ffcc57') + eyes(50, 39) + nose(60) + both(line('M37 66l-6-1', 2))],
  ['koala', both(c(19, 40, 16, '#9aa5b8') + c(19, 41, 8, '#ffd3de', N)) + e(50, 54, 31, 31, '#9aa5b8') + eyes(47, 35) + e(50, 58, 8, 12, O, N) + line('M43 76q7 5 14 0')],
  ['mouse', both(c(22, 30, 18, '#c3b3d9') + c(22, 30, 10, '#ffc9d6', N)) + p('M20 50Q50 22 80 50Q76 78 50 86Q24 78 20 50Z', '#c3b3d9') + eyes(54, 38) + c(50, 78, 5.5, '#e0526e', N) + both(line('M40 74l-16-2M40 78l-15 5', 2))],
  ['tiger', both(c(23, 28, 11, '#ff9b3d') + c(23, 28, 5, '#fff', N)) + e(50, 55, 35, 32, '#ff9b3d') + e(50, 70, 19, 14, '#fff', N) + line('M50 24v14M41 25l3 10M59 25l-3 10', 5) + both(line('M16 50l12 3M17 62l11-1', 5)) + eyes(52) + nose(61, '#e0526e')],
  ['cow', both(p('M31 24Q18 22 18 8Q32 10 40 20Z', '#e8d9b5') + e(15, 42, 12, 7, '#fff', S + ' transform="rotate(16 15 42)"')) + p('M26 26Q50 14 74 26L74 66Q50 88 26 66Z', '#fff') + p('M27 27Q40 20 46 22Q48 44 34 48Q26 46 27 27Z', O, N) + c(39, 44, 6.5, '#fff', N) + eyes(45, 39, 4) + e(50, 71, 24, 14, '#ffb0c4') + both(e(41, 70, 3, 4, O, N))],
  ['elephant', both(p('M34 26Q2 10 6 46Q10 70 32 64Z', '#8fa7c4') + p('M28 34Q12 28 13 47Q16 60 28 56Z', '#ffc9d6', N)) + p('M28 44Q28 18 50 18Q72 18 72 44Q70 60 60 62L60 80Q60 92 74 86Q72 98 58 95Q42 92 41 76L40 62Q30 58 28 44Z', '#8fa7c4') + eyes(42, 40, 4) + line('M42 70h13M42 78h13', 2)],
  ['monkey', both(c(15, 52, 12, '#8a5a33') + c(15, 52, 6, '#f2c79b', N)) + c(50, 50, 33, '#8a5a33') + both(e(39, 46, 13, 14, '#f2c79b', N)) + e(50, 66, 22, 16, '#f2c79b', N) + eyes(47, 39) + both(c(47, 60, 1.6, O, N)) + line('M36 69Q50 82 64 69')],
  ['owl', p('M18 18Q32 24 50 24Q68 24 82 18Q88 44 82 68Q70 90 50 90Q30 90 18 68Q12 44 18 18Z', '#7a5cc0') + both(c(34, 46, 16, '#fff') + c(35, 46, 7, O, N) + c(33, 44, 2.2, '#fff', N)) + p('M43 58h14l-7 13z', '#ffb020') + line('M38 78l4 4 4-4M54 78l4 4 4-4', 2.5, '#fff')],
  ['penguin', e(50, 52, 34, 40, '#27364f') + both(e(39, 50, 16, 20, '#fff', N)) + e(50, 70, 24, 19, '#fff', N) + eyes(48, 38) + p('M41 58h18l-9 11z', '#ffb020') + both(c(29, 62, 4, '#f49fb6', N))],
  ['chick', line('M50 20q-8-12-2-15M50 20q4-12 10-12', 4) + c(50, 55, 35, '#ffd94a') + eyes(50, 34) + p('M40 58L50 52L60 58L50 70Z', '#ff8c2b') + both(c(25, 62, 5, '#ff9f8a', N) + p('M17 60Q2 60 6 74Q14 76 20 70Z', '#ffc21f'))],
];
const EYES = {frog: [32, 30], rabbit: [56, 36], pig: [48, 36], koala: [47, 35], mouse: [54, 38], tiger: [52, 36], cow: [45, 39], elephant: [42, 40], monkey: [47, 39], owl: [46, 34], penguin: [48, 38], chick: [50, 34], lion: [50, 39]};

/* ---------- cars and trucks: they all stand on y = 82 and face right ---------- */
const wheel = (x, z = 10) => c(x, 82 - z, z, '#2b2340') + c(x, 82 - z, z * .42, '#dfe5ee', N), glass = '#bfe6fa', win = (x, y, w, h) => r(x, y, w, h, glass, 3);
const lamp = (y, x = 91) => c(x, y, 3.2, '#ffe27a'), wheels = (...x) => x.map(v => wheel(v)).join('');
const sedan = f => p('M8 72V56Q9 50 20 49L30 34Q32 31 37 31H60Q65 31 68 35L77 49Q92 51 93 60V72Z', f) + p('M28 49l8-12h11v12zM52 49V37h8q3 0 4 2l7 10z', glass) + lamp(59), box = f => p('M7 72V30Q7 26 11 26H64V72ZM64 72V38H78Q82 38 84 42L93 56V72Z', f) + p('M69 44h9l7 12H69z', glass) + lamp(64);
const CARS = [
  ['car', sedan('#e4402f') + wheels(27, 74)],
  ['taxi', r(40, 21, 18, 10, '#fff', 3) + sedan('#ffc72c') + [12, 24, 36, 48, 60, 72].map(x => `<rect x="${x}" y="54" width="6" height="6" fill="${O}"/><rect x="${x + 6}" y="60" width="6" height="6" fill="${O}"/>`).join('') + wheels(27, 74)],
  ['police car', r(38, 23, 11, 8, '#e4402f', 2) + r(49, 23, 11, 8, '#2478c8', 2) + sedan('#fff') + p('M8 72V57H93V72Z', '#27364f') + p('M50 58l2 4 5 .5-4 3 1 5-4-2.500-4 2.500 1-5-4-3 5-.5z', '#ffd94a', N) + lamp(58) + wheels(27, 74)],
  ['race car', p('M6 48h16v6H6zM12 54h5v12h-5z', '#27364f') + p('M10 70V62L36 58Q42 48 54 50L62 58L95 66V72H10Z', '#1f9d63') + c(49, 46, 7, '#ffd94a') + c(38, 65, 6, '#fff', N) + line('M38 62v6', 2.5) + wheel(24, 12) + wheel(76, 12)],
  ['convertible', p('M8 72V56Q9 51 18 51H86Q93 53 93 62V72Z', '#f277a6') + line('M58 51L66 34', 4) + p('M24 51q2-10 12-9l4 9z', '#8a5a33') + line('M50 51q2-7 7-7', 3) + r(16, 60, 58, 4, '#fff', 2, N) + lamp(60) + wheels(27, 74)],
  ['jeep', p('M8 72V46H24V26H62L68 46H92V72Z', '#6b8e3d') + win(29, 31, 14, 15) + p('M48 31h11l5 15H48z', glass) + c(9, 52, 9, O) + c(9, 52, 3.5, '#dfe5ee', N) + lamp(54, 89) + wheel(29, 12) + wheel(75, 12)],
  ['pickup truck', p('M6 72V50H46V32Q46 29 50 29H66L77 49Q93 51 94 60V72Z', '#2478c8') + p('M51 34h13l8 15H51z', glass) + line('M10 56h32', 3, '#fff') + lamp(59) + wheels(25, 75)],
  ['van', p('M7 72V34Q7 28 14 28H66Q73 28 78 36L92 52V72Z', '#18a2a8') + win(14, 35, 16, 13) + win(35, 35, 16, 13) + p('M56 35h12l12 14H56z', glass) + lamp(60) + wheels(26, 74)],
  ['ambulance', r(66, 28, 10, 8, '#2478c8', 2) + box('#fff') + r(8, 58, 56, 5, '#e4402f', 0, N) + p('M31 32h8v7h7v8h-7v7h-8v-7h-7v-8h7z', '#e4402f', N) + wheels(25, 75)],
  ['school bus', p('M5 72V30Q5 24 11 24H72Q77 24 78 30V48H90Q95 49 95 55V72Z', '#ffb020') + [10, 24, 38].map(x => win(x, 31, 11, 12)).join('') + r(54, 31, 17, 34, glass, 3) + r(6, 51, 45, 5, O, 0, N) + lamp(60) + wheels(24, 76)],
  ['fire truck', r(72, 24, 10, 8, '#2478c8', 2) + p('M5 72V46H58V32H84Q88 32 90 38L94 54V72Z', '#e4402f') + win(65, 38, 20, 13) + line('M8 34L56 26M8 42L56 34M14 33v8M26 31v8M38 29v8M50 27v8', 3.5, '#8f98a8') + r(10, 55, 42, 5, '#fff', 0, N) + lamp(62) + wheels(23, 76)],
  ['dump truck', p('M4 34H58L52 60H12Z', '#ffb020') + p('M8 34Q20 20 32 26Q44 18 54 34Z', '#8a5a33') + p('M8 60H60V34H76Q80 34 82 38L92 54V72H8Z', '#d9641e') + p('M66 40h9l8 13H66z', glass) + lamp(62) + wheels(22, 40, 78)],
  ['tractor', line('M70 44V24', 5) + p('M44 60V24H16V58ZM44 46H84Q90 47 90 54V68H40Z', '#1f9d63') + win(21, 30, 18, 18) + line('M60 53h22M60 59h22', 3, '#ffd94a') + wheel(28, 20) + wheel(78, 11)],
  ['motorcycle', line('M22 66L40 48L62 66L70 40L62 34', 5) + p('M28 48Q42 40 54 46L66 44Q66 58 54 60H40Z', '#7a5cc0') + p('M18 42Q30 40 40 46L34 52Q22 50 18 42Z', O) + line('M22 66L74 66', 0) + c(72, 40, 5, '#ffe27a') + line('M70 40L80 68', 5) + wheel(20, 14) + wheel(80, 14)],
  ['camper', p('M6 72V28Q6 22 13 22H84Q92 22 90 30L84 38H78L92 54V72Z', '#fff6e0') + p('M6 50H90L92 54V72H6Z', '#f59e42') + win(13, 30, 17, 14) + r(37, 32, 15, 40, '#18a2a8', 2) + p('M60 38h16l10 12H60z', glass) + lamp(62) + wheels(23, 74)],
  ['ice cream truck', p('M24 26l8 0-4-14z', '#d9a066') + c(28, 12, 6, '#ffb0c4') + box('#c9f0e2') + r(12, 40, 44, 16, '#fff', 2) + p('M9 40H59L56 30H12Z', '#fff') + [15, 29, 43].map(x => p(`M${x} 30h7l1 10h-8z`, '#f277a6', N)).join('') + p('M22 46h6l-3 9z', '#d9a066', N) + c(25, 46, 3.5, '#f277a6', N) + wheels(25, 75)],
  ['cement mixer', p('M10 40L24 22Q46 20 56 34L58 54Q38 64 16 54Z', '#f1edf7') + line('M24 24L34 58M40 23L48 58', 6, '#e4402f') + p('M6 60H60V34H76Q80 34 82 38L92 54V72H6Z', '#2478c8') + p('M66 40h9l8 13H66z', glass) + lamp(62) + wheels(22, 40, 78)],
  ['monster truck', p('M12 54V42H36L44 26H64L72 40Q88 41 88 50V54Z', '#7a5cc0') + p('M47 31h6v9H42zM58 31h4l5 9h-9z', glass) + p('M18 46l10 5-10 2zM30 45l12 6-12 2z', '#ffd94a', N) + line('M24 56L34 64M76 56L66 64', 5, '#8f98a8') + wheel(25, 17) + wheel(75, 17)],
];
const ROOF = {'race car': [49, 39], convertible: [30, 43], 'pickup truck': [58, 29], 'dump truck': [70, 34], tractor: [26, 24], motorcycle: [27, 44], 'cement mixer': [70, 34], 'ice cream truck': [52, 26], 'fire truck': [64, 32], ambulance: [36, 26], 'monster truck': [54, 26], 'police car': [34, 32], taxi: [34, 32]};
const flag = n => { const [x, y] = ROOF[n] || [48, {car: 31, jeep: 26, van: 28, 'school bus': 24, camper: 22}[n]]; return line(`M${x} ${y}V5`, 3.5) + p(`M${x} 4h24l-7 7 7 7H${x}z`, '#ff4fa3'); };

/* ---------- shapes: a twin is hollow ---------- */
const ring = (n, z, a0 = -90, z2) => Array.from({length: z2 ? n * 2 : n}, (_, i) => { const a = (a0 + i * 360 / (z2 ? n * 2 : n)) * Math.PI / 180, q = z2 && i % 2 ? z2 : z; return `${i ? 'L' : 'M'}${(50 + q * Math.cos(a)).toFixed(1)} ${(50 + q * Math.sin(a)).toFixed(1)}`; }).join('') + 'Z';
const SHAPES = [
  ['circle', 'M50 12a38 38 0 1 0 .01 0z', '#e4402f'], ['square', 'M16 16H84V84H16Z', '#2478c8'], ['triangle', 'M50 12L90 84H10Z', '#1f9d63'], ['rectangle', 'M8 28H92V72H8Z', '#d9641e'],
  ['star', ring(5, 44, -90, 18), '#ffc21f'], ['heart', 'M50 86Q6 56 12 32Q18 12 36 16Q46 18 50 30Q54 18 64 16Q82 12 88 32Q94 56 50 86Z', '#e83e7b'], ['diamond', 'M50 8L82 50L50 92L18 50Z', '#18a2a8'], ['oval', 'M50 24a42 26 0 1 0 .01 0z', '#7a5cc0'],
  ['pentagon', ring(5, 42), '#6b8e3d'], ['hexagon', ring(6, 42, 0), '#ff8c2b'], ['octagon', ring(8, 42, 22.5), '#c0303b'], ['moon', 'M62 10A41 41 0 1 0 88 66A34 34 0 0 1 62 10Z', '#f0b429'],
  ['cross', 'M36 12H64V36H88V64H64V88H36V64H12V36H36Z', '#3f8fd9'], ['arrow', 'M8 38H50V16L92 50L50 84V62H8Z', '#27364f'], ['trapezoid', 'M30 24H70L92 76H8Z', '#b5478f'], ['parallelogram', 'M30 26H94L70 74H6Z', '#2aa57a'],
  ['half circle', 'M8 66A42 42 0 0 1 92 66Z', '#e8703a'], ['drop', 'M50 8Q82 48 78 64A29 29 0 0 1 22 64Q18 48 50 8Z', '#3aa0e0'],
];
const shape = ([, d, f], hollow) => hollow ? `<path d="${d}" fill="#fff" stroke="${f}" stroke-width="9" stroke-linejoin="round" transform="translate(5 5) scale(.9)"/>` : `<path d="${d}" fill="${f}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>`;

/* ---------- patterns: a twin has light and dark swapped ---------- */
const span = (f, a = [10, 30, 50, 70, 90]) => a.map(f).join(''), grid = (f, a = [18, 50, 82]) => span(y => span(x => f(x, y), a), a), ink = 'stroke="currentColor" fill="none"';
const PATTERNS = [
  ['stripes going down', '#1f5fa8', span(x => `<path d="M${x} 0V100" ${ink} stroke-width="10"/>`)], ['stripes going across', '#b3362a', span(y => `<path d="M0 ${y}H100" ${ink} stroke-width="10"/>`)], ['slanted stripes', '#1c7a4c', span(x => `<path d="M${x} 110L${x + 120} -10" ${ink} stroke-width="11"/>`, [-110, -80, -50, -20, 10, 40, 70])],
  ['dots', '#8a3aa0', grid((x, y) => `<circle cx="${x}" cy="${y}" r="9.500" fill="currentColor"/>`)], ['checkers', '#27364f', span(y => span(x => (x + y) / 25 % 2 ? '' : `<path d="M${x} ${y}h25v25h-25z" fill="currentColor"/>`, [0, 25, 50, 75]), [0, 25, 50, 75])], ['zigzags', '#c4530f', span(y => `<path d="M-5 ${y + 8}L12 ${y - 8}L31 ${y + 8}L50 ${y - 8}L69 ${y + 8}L88 ${y - 8}L107 ${y + 8}" ${ink} stroke-width="8"/>`, [14, 38, 62, 86])],
  ['waves', '#127c86', span(y => `<path d="M-6 ${y}q14-20 28 0t28 0t28 0t28 0" ${ink} stroke-width="8"/>`, [14, 38, 62, 86])], ['plaid', '#a3214f', span(x => `<path d="M${x} 0V100M0 ${x}H100" ${ink} stroke-width="14" opacity=".55"/>`, [25, 75]) + '<path d="M50 0V100M0 50H100" ' + ink + ' stroke-width="4"/>'], ['net', '#4a4fb0', span(x => `<path d="M${x} -10L${x + 120} 110M${x + 120} -10L${x} 110" ${ink} stroke-width="5"/>`, [-110, -70, -30, 10, 50])],
  ['rings', '#b8691a', [8, 22, 36, 50].map(z => `<circle cx="50" cy="50" r="${z}" ${ink} stroke-width="7"/>`).join('')], ['bricks', '#a8452c', span(y => `<path d="M0 ${y}H100M${y / 20 % 2 ? 25 : 50} ${y}v20M${y / 20 % 2 ? 75 : 0} ${y}v20" ${ink} stroke-width="5"/>`, [0, 20, 40, 60, 80])], ['scales', '#1a7f6b', span(y => span(x => `<path d="M${x + (y / 20 % 2 ? 0 : 16)} ${y}a16 16 0 0 1 -32 0" ${ink} stroke-width="5"/>`, [0, 32, 64, 96, 128]), [0, 20, 40, 60, 80])],
  ['little triangles', '#6a7d14', grid((x, y) => `<path d="M${x} ${y - 11}l12 21h-24z" fill="currentColor"/>`)], ['little stars', '#3a56b8', grid((x, y) => `<path transform="translate(${x} ${y}) scale(.32) translate(-50 -50)" d="${ring(5, 46, -90, 19)}" fill="currentColor"/>`)], ['little hearts', '#c42b62', grid((x, y) => `<path transform="translate(${x} ${y}) scale(.28) translate(-50 -50)" d="${SHAPES[5][1]}" fill="currentColor"/>`)],
  ['plus signs', '#356b2c', grid((x, y) => `<path d="M${x - 11} ${y}h22M${x} ${y - 11}v22" ${ink} stroke-width="7"/>`)], ['flowers', '#9a2f8f', grid((x, y) => [0, 72, 144, 216, 288].map(a => `<circle cx="${x}" cy="${y - 8}" r="5.500" fill="currentColor" transform="rotate(${a} ${x} ${y})"/>`).join(''), [25, 75]) + `<g>${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="50" cy="42" r="5" fill="currentColor" transform="rotate(${a} 50 50)"/>`).join('')}</g>`], ['sunshine', '#b07a00', Array.from({length: 10}, (_, i) => `<path d="M50 50L${(50 + 90 * Math.cos(i * Math.PI / 5)).toFixed(1)} ${(50 + 90 * Math.sin(i * Math.PI / 5)).toFixed(1)}L${(50 + 90 * Math.cos((i + .5) * Math.PI / 5)).toFixed(1)} ${(50 + 90 * Math.sin((i + .5) * Math.PI / 5)).toFixed(1)}Z" fill="currentColor"/>`).join('')],
];
// Half light and half dark already, so swapping them would look the same. These never get a twin.
const EVEN = ['stripes going down', 'stripes going across', 'slanted stripes', 'checkers', 'zigzags', 'waves', 'rings', 'sunshine'];
const LIGHT = '#fff3cf', pattern = ([, dark, d], swap) => `<g color="${swap ? LIGHT : dark}"><path d="M0 0H100V100H0Z" fill="${swap ? dark : LIGHT}"/>${d}</g>`;

export const SETS = {
  animals: {name: 'Animals', color: '#ffd9a3', fill: false, twin: n => `${n} with glasses`, list: ANIMALS.map(([n, d]) => [n, d, d + glasses(...(EYES[n] || []))])},
  cars: {name: 'Cars and trucks', color: '#a9d6f2', fill: false, twin: n => `${n} with a flag`, list: CARS.map(([n, d]) => [n, d, flag(n) + d])},
  shapes: {name: 'Shapes', color: '#bfe5b8', fill: false, twin: n => `hollow ${n}`, list: SHAPES.map(s => [s[0], shape(s), shape(s, true)])},
  patterns: {name: 'Patterns', color: '#e6c6ee', fill: true, twin: n => `dark ${n}`, list: PATTERNS.map(s => [s[0], pattern(s), EVEN.includes(s[0]) ? '' : pattern(s, true)])},
};
/* A picture's key is its place in the list, with a "t" after it for the twin. */
const at = (set, key) => [SETS[set].list[parseInt(key)], key.endsWith('t')];
export const nameOf = (set, key) => { const [x, t] = at(set, key); return t ? SETS[set].twin(x[0]) : x[0]; };
export const draw = (set, key) => { const [x, t] = at(set, key); return `<svg viewBox="0 0 100 100" aria-hidden="true">${t ? x[2] : x[1]}</svg>`; };
