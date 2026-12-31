/* Math for about 3rd to 5th grade: the skills, their pictures and their questions. skills.js joins them to the early skills.
   Answers are text: "42", "1,250", "0.75", "3/4", "1 3/4" or "7 R 2". valueOf() compares them, so 2/4 counts as 1/2 and 0.50 as 0.5. */
export const UPPER = {
  mul:  {n:'Multiplying',      max:10, levels:['Equal groups','Times 2, 5 and 10','Times 3 and 4','Times 6 to 9','Find the missing number','Times tens','Two digits times one','Bigger numbers times one digit','Two digits times two digits','Three digits times two digits']},
  div:  {n:'Dividing',         max:8,  levels:['Fair shares','Divide by 2, 5 and 10','Divide by 3 and 4','Divide by 6 to 9','Remainders','Two digits divided by one','Bigger numbers divided by one digit','Divide by two digits']},
  big:  {n:'Bigger numbers',   max:9,  levels:['Round to the nearest ten','Round to the nearest hundred','Add within 1,000','Take away within 1,000','What a digit is worth','Round big numbers','Add big numbers','Take away big numbers','Order of operations']},
  frac: {n:'Fractions',        max:11, levels:['Name the fraction','Fractions on a number line','Equal fractions','Compare, one part the same','Compare any fractions','Add and take away, same bottom number','Mixed numbers','Whole number times a fraction','Add and take away, different bottom numbers','Multiply fractions','Divide with fractions']},
  dec:  {n:'Decimals',         max:8,  levels:['Tenths','Hundredths','Compare decimals','Add and take away tenths','Add and take away hundredths','Times and divided by 10 and 100','Multiply decimals','Divide decimals']},
  area: {n:'Area and shapes',  max:8,  levels:['Count the squares','Area of a rectangle','Perimeter','Find the missing side','Two rectangles together','Kinds of angles','Find the missing angle','Volume of a box']},
  word: {n:'Word problems',    max:8,  levels:['Equal groups stories','Sharing stories','Two-step stories','Times as many','What to do with leftovers','Fraction stories','Money stories','Many-step stories']},
};
// A skill opens for a child who started without it once the skills under it are solid.
export const UPPER_OPENS = {
  mul:  r => (r.add||0) >= 8.5 && (r.sub||0) >= 7 && (r.count||0) >= 5.5,
  big:  r => (r.place||0) >= 5.5 && (r.add||0) >= 9.3 && (r.sub||0) >= 8.3,
  div:  r => (r.mul||0) >= 4, area: r => (r.mul||0) >= 3 && (r.shapes||0) >= 4, frac: r => (r.mul||0) >= 3 && (r.shapes||0) >= 4,
  word: r => (r.mul||0) >= 3 && (r.story||0) >= 5.5, dec: r => (r.frac||0) >= 5 && (r.big||0) >= 4,
};
// [level, skill, rating]: this level waits until that other skill has reached that rating.
export const NEEDS = {
  mul: [[7,'add',9]], div: [[6,'mul',5],[8,'mul',9]], big: [[9,'mul',4]], frac: [[5,'mul',4],[9,'mul',5]], dec: [[7,'mul',7],[8,'div',6]],
  area: [[2,'mul',3],[4,'div',3],[8,'mul',6]], word: [[2,'div',2],[5,'div',5],[6,'frac',8],[7,'dec',5],[8,'div',6]],
};

/* ---------- answers ---------- */
export const comma = n => String(n).replace(/^\d{4,}/, d => d.replace(/\B(?=(\d{3})+$)/g, ','));
export function valueOf(s) {
  const t = String(s).trim().replace(/,/g, ''); let m;
  if ((m = t.match(/^(?:(\d+) )?(\d+)\/(\d+)$/))) return +m[3] ? +(m[1] || 0) + m[2] / m[3] : NaN;
  if ((m = t.match(/^(\d+) R (\d+)$/))) return `${+m[1]} R ${+m[2]}`;
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? +t : t;
}
export const sameAnswer = (a, b) => { const x = valueOf(a), y = valueOf(b); return typeof x === 'number' && typeof y === 'number' ? Math.abs(x - y) < 1e-9 : x === y; };
// Reading math aloud
const PART = {2:'half',3:'third',4:'fourth',5:'fifth',6:'sixth',7:'seventh',8:'eighth',9:'ninth',10:'tenth',12:'twelfth',100:'hundredth'};
export const spoken = s => String(s).replace(/(\d+) (?=\d+\/\d)/g, '$1 and ').replace(/(\d+|__)\/(\d+)/g, (_, n, d) => PART[d] ? `${n} ${n === '1' ? PART[d] : d === '2' ? 'halves' : PART[d] + 's'}` : `${n} over ${d}`)
  .replace(/×/g, 'times').replace(/÷/g, 'divided by').replace(/(\d) R (\d)/g, '$1 remainder $2').replace(/(\d)°/g, '$1 degrees').replace(/__/g, 'what');

/* ---------- pictures ---------- */
const A = '#e4572e', B = '#2478c8', K = '#25304a';
export {A as RED, B as BLUE, K as INK};
export const svg = (w, h, s, label) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" style="--w:${w}">${s}</svg>`;
export const T = (x, y, t, size = 18, more = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${K}" ${more}>${t}</text>`;
export const box = (x, y, w, h, f = '#fff', more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${K}" stroke-width="2" ${more}/>`;
export const pics = {
  groups(g, s) { // g boxes with s dots in each
    const cols = s > 4 ? 3 : 2, w = cols * 24 + 14, h = Math.ceil(s / cols) * 24 + 14, per = Math.min(g, 5); let o = '';
    for (let i = 0; i < g; i++) { const x = 4 + (i % per) * (w + 10), y = 4 + Math.floor(i / per) * (h + 10); o += box(x, y, w, h, '#fff', 'rx="12"'); for (let j = 0; j < s; j++) o += `<circle cx="${x + 19 + (j % cols) * 24}" cy="${y + 19 + Math.floor(j / cols) * 24}" r="9" fill="${A}"/>`; }
    return svg(per * (w + 10) - 2, Math.ceil(g / per) * (h + 10) - 2, o, `${g} equal groups`);
  },
  array(r, c) { let o = ''; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) o += `<circle cx="${14 + j * 22 + (j > 4 ? 8 : 0)}" cy="${14 + i * 22 + (i > 4 ? 8 : 0)}" r="8.500" fill="${i > 4 === j > 4 ? A : B}"/>`; return svg(c * 22 + 14, r * 22 + 14, o, `${r} rows of ${c} dots`); },
  split(top, side) { // a rectangle cut by place value; each piece shows what to multiply
    const long = Math.max(...side.map(v => comma(v).length)), ws = top.map(v => 48 + 10 * (comma(v).length + long)), h = 46; let o = '', y = 30;
    let x = 60; top.forEach((v, i) => { o += T(x + ws[i] / 2, 22, comma(v)); x += ws[i]; });
    side.forEach((v, j) => { x = 60; o += T(30, y + 30, comma(v)); top.forEach((u, i) => { o += box(x, y, ws[i], h, (i + j) % 2 ? '#dcecfb' : '#ffe9b8') + T(x + ws[i] / 2, y + 30, `${comma(u)} × ${comma(v)}`, 16); x += ws[i]; }); y += h; });
    return svg(x + 4, y + 4, o, 'the numbers split into easier parts');
  },
  column(a, b, op) { // stacked, digits lined up
    const f = [comma(a), comma(b)], n = Math.max(f[0].length, f[1].length); let o = '';
    f.forEach((s, i) => { for (let j = 0; j < s.length; j++) o += T(60 + (n - s.length + j) * 20, 28 + i * 32, s[j], 26); });
    return svg(60 + n * 20 + 4, 76, o + T(22, 60, op, 26) + `<path d="M8 70H${50 + n * 20}" stroke="${K}" stroke-width="3"/>`, 'the two numbers lined up');
  },
  between(lo, hi, v, part) { if (part != null) return svg(420, 84, `<path d="M30 46H390" stroke="${K}" stroke-width="3"/><path d="M210 38V54" stroke="${K}" stroke-width="3"/>` + [lo, hi].map((n, i) => `<path d="M${50 + i * 320} 34V58" stroke="${K}" stroke-width="3"/>` + T(50 + i * 320, 78, n)).join('') + `<circle cx="${50 + part * 320}" cy="46" r="8" fill="${A}"/>`, 'where the number sits between two round numbers');
    const X = n => 50 + (n - lo) * 320 / (hi - lo), mid = (lo + hi) / 2; return svg(420, 84, `<path d="M30 46H390" stroke="${K}" stroke-width="3"/>` + [lo, mid, hi].map((n, i) => `<path d="M${X(n)} ${i === 1 ? 38 : 34}V${i === 1 ? 54 : 58}" stroke="${K}" stroke-width="3"/>` + T(X(n), 78, comma(n), i === 1 ? 14 : 18)).join('') + `<circle cx="${X(v)}" cy="46" r="8" fill="${A}"/>`, 'where the number sits between two round numbers'); },
  chart(n) { const names = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'], d = String(n).split(''); return svg(d.length * 78 + 8, 84, d.map((c, i) => { const w = names[d.length - 1 - i].split(' '); return box(4 + i * 78, 4, 78, 76, i % 2 ? '#dcecfb' : '#ffe9b8') + T(43 + i * 78, 38, c, 28) + w.map((t, j) => T(43 + i * 78, w.length > 1 ? 56 + j * 15 : 63, t, 13)).join(''); }).join(''), 'each digit with the name of its place'); },
  bars(list) { return svg(368, list.length * 46 + 2, list.map(([n, d], i) => { let o = ''; for (let j = 0; j < d; j++) o += box(4 + j * 360 / d, 4 + i * 46, 360 / d, 38, j < n ? (i ? B : A) : '#fff'); return o; }).join(''), 'fraction bars cut into equal parts'); },
  fline(d, to, n) { const X = k => 24 + k * 372 / (d * to); let o = `<path d="M10 40H410" stroke="${K}" stroke-width="3"/>`; for (let k = 0; k <= d * to; k++) o += `<path d="M${X(k)} ${k % d ? 32 : 26}V${k % d ? 48 : 54}" stroke="${K}" stroke-width="${k % d ? 2 : 3.500}"/>` + (k % d ? '' : T(X(k), 76, k / d)); return svg(420, 82, o + `<circle cx="${X(n)}" cy="40" r="9" fill="${A}"/>`, 'a number line with a dot'); },
  hundred(n, tens) { let o = ''; for (let i = 0; i < 10; i++) for (let j = 0; j < (tens ? 1 : 10); j++) o += `<rect x="${4 + i * 15}" y="${4 + j * 15}" width="15" height="${tens ? 150 : 15}" fill="${i * (tens ? 1 : 10) + j < n ? A : '#fff'}" stroke="${K}" stroke-width="1.200"/>`; return svg(158, 158, o, `a square cut into ${tens ? 10 : 100} equal parts`); },
  rect(w, h, {grid, a = w, b = h} = {}) { // w across, h down
    const u = Math.min(28, 260 / w, 130 / h), W = w * u, H = h * u; let o = box(8, 8, W, H, '#ffe9b8'); if (grid) { for (let i = 1; i < w; i++) o += `<path d="M${8 + i * u} 8v${H}" stroke="${K}"/>`; for (let i = 1; i < h; i++) o += `<path d="M8 ${8 + i * u}h${W}" stroke="${K}"/>`; }
    return svg(W + (grid ? 16 : 56), H + (grid ? 16 : 36), o + (grid ? '' : T(8 + W / 2, H + 28, a) + T(W + 32, 14 + H / 2, b)), grid ? 'a rectangle made of unit squares' : 'a rectangle with its sides marked');
  },
  ell(a, b, c, d) { // a across, b down, with a c by d rectangle standing on its right
    const u = Math.min(22, 200 / (a + c), 120 / b), x = 40, y = 8, W = a * u, H = b * u, w = c * u, h = d * u;
    return svg(x + W + w + 44, H + 40, box(x, y, W, H, '#ffe9b8') + box(x + W, y + H - h, w, h, '#dcecfb') + T(x + W / 2, y + H + 22, a) + T(20, y + H / 2 + 6, b) + T(x + W + w / 2, y + H + 22, c) + T(x + W + w + 20, y + H - h / 2 + 6, d), 'two rectangles joined together');
  },
  angle(deg, part) { // one angle, or an angle cut in two when `part` is given
    const p = (g, r) => [110 + r * Math.cos(g * Math.PI / 180), 120 - r * Math.sin(g * Math.PI / 180)], ray = g => `<path d="M110 120L${p(g, 98).join(' ')}" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`, arc = (g, h, r, c) => `<path d="M${p(g, r).join(' ')}A${r} ${r} 0 0 0 ${p(h, r).join(' ')}" fill="none" stroke="${c}" stroke-width="4"/>`;
    if (part == null) return svg(220, 134, arc(0, deg, 30, A) + ray(0) + ray(deg), 'an angle');
    const a = p(part / 2, 66), b = p((part + deg) / 2, 66); return svg(220, 134, arc(0, part, 34, B) + arc(part, deg, 34, A) + ray(0) + ray(part) + ray(deg) + T(a[0], a[1] + 6, part + '°', 16) + T(b[0], b[1] + 6, '?', 20), 'an angle cut into two parts');
  },
  solid(l, w, h) { const u = Math.min(24, 170 / l, 100 / h), W = l * u, H = h * u, D = Math.min(70, w * u * .5), y = 8 + D; return svg(W + D + 70, H + D + 40, `<g stroke="${K}" stroke-width="2.500" stroke-linejoin="round"><path d="M8 ${y}h${W}v${H}h-${W}z" fill="#ffe9b8"/><path d="M8 ${y}l${D} -${D}h${W}l-${D} ${D}z" fill="#fff6dd"/><path d="M${8 + W} ${y}l${D} -${D}v${H}l-${D} ${D}z" fill="#dcecfb"/></g>` + T(8 + W / 2, y + H + 24, l) + T(W + D / 2 + 26, y + H - D / 2 + 16, w) + T(W + D + 32, 14 + H / 2, h), 'a box with its length, width and height marked'); },
};
const parts = n => [...String(n)].map((d, i, a) => +d * 10 ** (a.length - 1 - i)).filter(Boolean);
export const fr = (n, d) => `${n}/${d}`, gcd = (a, b) => b ? gcd(b, a % b) : a, dc = (n, p) => String(+(n / 10 ** p).toFixed(p));
export const low = (n, d) => { const g = gcd(n, d); return d === g ? String(n / g) : fr(n / g, d / g); };
export const also = (n, d) => gcd(n, d) > 1 ? `, or ${low(n, d)}` : ''; // the simpler name, when there is one

/* ---------- questions ---------- */
const NAMES = ['Mia', 'Leo', 'Asha', 'Sam', 'Tara', 'Ben', 'Noor', 'Eli'], THINGS = ['stickers', 'marbles', 'shells', 'cards', 'beads', 'stamps'];
const num = v => typeof v === 'number' ? comma(v) : v;
export const pick = o => ({type: 'pick', ...o});
/* ask(): one answer with wrong answers a child might really reach. Early in a level it is a choice, later it is typed.
   slots: '' one number, 'frac' top and bottom, 'mixed' whole, top and bottom, 'rem' answer and remainder. */
export const ask = (frac, o, wrong = [], slots = '', dot = false) => {
  const answer = num(o.answer), choices = [answer], add = v => { v = num(v); const x = valueOf(v); if (choices.length < 4 && (typeof x === 'string' ? / R /.test(x) : x > 0 || valueOf(answer) === 0) && !/NaN|Infinity|undefined/.test(v) && !choices.some(c => sameAnswer(c, v))) choices.push(v); };
  wrong.forEach(add); const v = valueOf(answer), p = (String(answer).split('.')[1] || '').length;
  for (let i = 1; choices.length < 4; i++) { if (slots === 'frac') { const [n, d] = answer.split('/').map(Number); add(fr(n + i, d)); add(fr(n, d + i)); } else if (slots === 'mixed') { const [, w, n, d] = answer.match(/^(\d+) (\d+)\/(\d+)$/).map(Number); add(`${w + i} ${n}/${d}`); } else if (slots === 'rem') { const [q, r] = answer.split(' R ').map(Number); add(`${q + i} R ${r}`); } else { add(dc(Math.round(v * 10 ** p) + i, p)); add(dc(Math.round(v * 10 ** p) - i, p)); } }
  choices.sort((a, b) => { const x = valueOf(a), y = valueOf(b); return typeof x === 'number' ? x - y : parseInt(x) - parseInt(y); });
  return {type: frac >= .66 ? 'pad' : 'pick', slots, dot: dot || !!o.dollars, ...o, answer, choices};
};
const makeAsk = ask;
export function upperQuestion(skill, lv, frac, R) {
  const one = a => a[R(0, a.length - 1)];
  const ask = (o, wrong, slots) => makeAsk(frac, o, wrong, slots, skill === 'dec');
  const G = {
    mul() {
      let a, b;
      if (lv === 1) { a = R(2, 5); b = R(2, 5); return ask({text: `${a} groups of ${b}`, ask: 'How many in all?', pic: pics.groups(a, b), answer: a * b, hintSay: `Add ${b} again and again: ${Array(a).fill(b).join(' + ')}.`, tell: `${a} × ${b} = ${a * b}`}, [a + b, a * b + b, a * b - b, a * b + 1]); }
      if (lv === 5) { a = R(2, 9); b = R(3, 9); return ask({text: `${a} × __ = ${a * b}`, answer: b, hint: pics.array(Math.min(b, a), Math.max(b, a)), hintSay: `Count up by ${a}s until you reach ${a * b}. How many ${a}s did you need?`, tell: `${a} × ${b} = ${a * b}`}, [b + 1, b - 1, b + 2, a * b - a]); }
      if (lv === 6) { a = R(3, 9); b = R(2, 9) * 10; const p = a * b / 10; return ask({text: `${a} × ${b}`, answer: a * b, hintSay: `First do ${a} × ${b / 10}. Then make it ten times bigger.`, tell: `${a} × ${b / 10} = ${p}, so ${a} × ${b} = ${comma(a * b)}`}, [p, p * 100, (p + a) * 10, (p - a) * 10]); }
      if (lv >= 7) { a = lv === 7 ? R(1, 9) * 10 + R(2, 9) : lv === 8 ? (R(0, 1) ? R(112, 989) : R(1012, 4989)) : lv === 9 ? R(1, 9) * 10 + R(2, 9) : R(112, 489); b = lv < 9 ? R(3, 9) : R(1, lv === 9 ? 6 : 4) * 10 + R(2, 9); const p = parts(a), s = parts(b);
        return ask({text: `${comma(a)} × ${b}`, paper: lv > 7, answer: a * b, hint: pics.split(p, s), hintSay: 'Multiply each part, then add the parts together.', tell: `${p.flatMap(x => s.map(y => comma(x * y))).join(' + ')} = ${comma(a * b)}`}, [a * b + 10, a * b - (b > 9 ? 100 : 10), p[0] * s[0] + (p.at(-1) * s.at(-1)), a * b + a]); }
      b = R(lv === 4 ? 3 : 2, lv === 4 ? 9 : 10); a = lv === 2 ? one([2, 5, 10]) : lv === 3 ? one([3, 4]) : R(6, 9); const swap = R(0, 1), s = a * b;
      const tip = a === 2 ? `Double ${b}.` : a === 10 ? `Count by tens, ${b} times.` : a === 5 ? `Count by fives, ${b} times.` : a === 3 ? `Double ${b}, then add one more ${b}.` : a === 4 ? `Double ${b}, then double it again.` : a === 9 ? `Do 10 × ${b}, then take away one ${b}.` : `Start with 5 × ${b} = ${5 * b}. Then add ${a - 5} more ${b}${a > 6 ? 's' : ''}.`;
      return ask({text: swap ? `${b} × ${a}` : `${a} × ${b}`, answer: s, hint: pics.array(Math.min(a, b), Math.max(a, b)), hintSay: tip, tell: `${a} × ${b} = ${s}`}, [s + b, s - b, s + a, a + b, s + 1]);
    },
    div() {
      let b, q;
      if (lv === 1) { b = R(2, 5); q = R(2, 6); return ask({text: `Share ${b * q} equally among ${b}`, ask: 'How many does each one get?', answer: q, hint: pics.groups(b, q), hintSay: `Give one to each of the ${b}, and keep going until they are gone.`, tell: `${b * q} ÷ ${b} = ${q}`}, [q + 1, q - 1, q + 2, b * q - b]); }
      if (lv === 5) { b = R(3, 9); q = R(2, 9); const r = R(1, b - 1), n = b * q + r; return ask({text: `${n} ÷ ${b}`, ask: 'R is the remainder, what is left over.', say: `What is ${n} divided by ${b}? Give the remainder too.`, answer: `${q} R ${r}`, hintSay: `Find the biggest number in the ${b}s that is not more than ${n}. What is left over?`, tell: `${b} × ${q} = ${b * q}, and ${n} − ${b * q} = ${r}. So ${n} ÷ ${b} = ${q} R ${r}`}, [`${q + 1} R ${r}`, `${q} R ${r === 1 ? 2 : r - 1}`, `${q - 1} R ${r}`, `${q} R ${r + 1}`], 'rem'); }
      if (lv >= 6) { if (lv === 6) { b = R(2, 6); do q = R(11, Math.floor(99 / b)); while (q % 10 === 0); } else if (lv === 7) { b = R(3, 9); q = R(41, 480); } else { b = R(12, 45); q = R(11, 39); }
        const n = b * q, t = lv === 7 && q > 99 ? Math.floor(q / 100) * 100 : Math.floor(q / 10) * 10, left = n - t * b;
        return ask({text: `${comma(n)} ÷ ${b}`, paper: lv > 6, answer: q, hint: left ? pics.split([t], [b]) : '', hintSay: `Take out the big part first: ${b} × ${t} = ${comma(b * t)}. Then divide the ${comma(left)} that is left.`, tell: `${b} × ${t} = ${comma(b * t)} and ${b} × ${q - t} = ${left}. So ${comma(n)} ÷ ${b} = ${q}`}, [q + 10, q - 1, q + 1, q - 10, t]); }
      b = lv === 2 ? one([2, 5, 10]) : lv === 3 ? one([3, 4]) : R(6, 9); q = R(lv === 4 ? 3 : 2, 10); const n = b * q;
      return ask({text: `${n} ÷ ${b}`, answer: q, hint: pics.array(Math.min(q, b), Math.max(q, b)), hintSay: `Think: ${b} times what makes ${n}?`, tell: `${b} × ${q} = ${n}, so ${n} ÷ ${b} = ${q}`}, [q + 1, q - 1, q + 2, q - 2]);
    },
    big() {
      if (lv <= 2 || lv === 6) { const u = lv === 1 ? 10 : lv === 2 ? 100 : one([1000, 10000]); let n; do n = lv === 1 ? R(11, R(0, 1) ? 99 : 989) : lv === 2 ? R(101, 989) : R(u + 1, u * 10 - 1 + (u === 1000 ? 80000 : 0)); while (n % u === 0);
        const lo = Math.floor(n / u) * u, hi = lo + u, a = n - lo >= u / 2 ? hi : lo, w = {10: 'ten', 100: 'hundred', 1000: 'thousand', 10000: 'ten thousand'}[u];
        return ask({text: `Round ${comma(n)}`, ask: `To the nearest ${w}`, say: `Round ${n} to the nearest ${w}.`, answer: a, hint: pics.between(lo, hi, n), hintSay: `Is it closer to ${comma(lo)} or ${comma(hi)}? Halfway goes up.`, tell: `${comma(n)} is closer to ${comma(a)}.`.replace('is closer', n - lo === u / 2 ? 'is halfway, so it goes up' : 'is closer')}, [a === lo ? hi : lo, a + u, a - u, Math.round(n / (u / 10)) * (u / 10), a + 2 * u]); }
      if (lv === 5) { const n = [...Array(R(4, 6))].reduce((s, _, i, a) => { let d; do d = String(R(1, 9)); while (s.includes(d)); return s + d; }, ''), i = R(0, n.length - 2), v = +n[i] * 10 ** (n.length - 1 - i);
        return ask({text: comma(n), ask: `How much is the ${n[i]} worth?`, say: `In ${comma(n)}, how much is the ${n[i]} worth?`, answer: v, hint: pics.chart(n), hintSay: 'Find the name of its place.', tell: `The ${n[i]} is worth ${comma(v)}.`}, [v / 10, v * 10, v / 100 >= 1 ? v / 100 : v * 100, +n[i]]); }
      if (lv === 9) { const k = R(0, 3), a = R(2, 9), b = R(2, 9), c = R(2, 6); let t, v, w, h;
        if (k === 0) { t = `${a} × (${b} + ${c})`; v = a * (b + c); w = a * b + c; h = `Do what is inside ( ) first: ${b} + ${c}.`; } else if (k === 1) { t = `${a} + ${b} × ${c}`; v = a + b * c; w = (a + b) * c; h = `Multiply before you add: ${b} × ${c}.`; } else if (k === 2) { const d = b * c + a; t = `${d} − ${b} × ${c}`; v = a; w = (d - b) * c; h = `Multiply before you take away: ${b} × ${c}.`; } else { const d = (b + c) * a; t = `${d} ÷ (${b} + ${c})`; v = a; w = a + 1; h = `Do what is inside ( ) first: ${b} + ${c}.`; }
        return ask({text: t, answer: v, hintSay: h, tell: `${t} = ${v}`}, [w, v + 1, v + c, v - 1]); }
      const plus = lv === 3 || lv === 7; let a, b;
      if (lv === 3) { a = R(125, 780); b = R(105, 999 - a); } else if (lv === 4) { a = R(310, 998); b = R(105, a - 60); } else if (lv === 7) { a = R(1250, 58900); b = R(1105, 38900); } else { a = R(4200, 90500); b = R(1105, a - 700); }
      const v = plus ? a + b : a - b, o = plus ? '+' : '−', x = lv > 4 ? 1000 : 100;
      return ask({text: `${comma(a)} ${o} ${comma(b)}`, paper: true, answer: v, hint: pics.column(a, b, o), hintSay: plus ? 'Line up the places. Start with the ones, and carry when a place makes 10 or more.' : 'Line up the places. Start with the ones, and trade from the next place when you need more.', tell: `${comma(a)} ${o} ${comma(b)} = ${comma(v)}`}, [v + 10, v - x, v + x, v - 10]);
    },
    frac() {
      const D = [2, 3, 4, 5, 6, 8];
      if (lv <= 2) { const d = one([3, 4, 6, 8]), to = lv === 2 && d < 6 ? 2 : 1; let n; do n = R(1, d * to - 1); while (n === d); return ask({text: lv === 1 ? 'What fraction is colored?' : 'What fraction is at the dot?', pic: lv === 1 ? pics.bars([[n, d]]) : pics.fline(d, to, n), answer: fr(n, d), hintSay: `Bottom number: the equal parts in one whole. Top number: the parts ${lv === 1 ? 'colored' : 'from 0 to the dot'}.`, tell: `${n} part${n > 1 ? 's' : ''}, and ${d} parts make one whole. It is ${fr(n, d)}.`}, [fr(n, d + 1), n < d ? fr(d - n, d) : fr(n - d, d), fr(n + 1, d), fr(d, n)], 'frac'); }
      if (lv === 3) { const d = one([2, 3, 4, 5, 6]), n = R(1, d - 1), k = R(2, d < 4 ? 4 : 2), up = R(0, 2), a = up ? n * k : n; return ask({text: up ? `${fr(n, d)} = __/${d * k}` : `${fr(n * k, d * k)} = __/${d}`, ask: 'Which top number makes them equal?', say: up ? `${fr(n, d)} equals how many ${PART[d * k] ? PART[d * k] + 's' : 'parts out of ' + d * k}?` : `${fr(n * k, d * k)} equals how many ${PART[d]}s?`, answer: a, hint: pics.bars([[n, d], [0, d * k]]), hintSay: up ? `${d} times what makes ${d * k}? Do the same to the top.` : `${d * k} divided by what makes ${d}? Do the same to the top.`, tell: `${fr(n, d)} = ${fr(n * k, d * k)}`}, [a + 1, a + k, up ? n + d * (k - 1) : n * k, a - 1, a + 2]); }
      if (lv <= 5) { let a, b, c, d; do { b = one(D); d = one(D); a = R(1, b); c = R(1, d); if (lv === 4) R(0, 1) ? d = b : c = a; } while (a * d === c * b || a > b || c > d || (lv === 5 && (a === c || b === d || a === b || c === d))); const more = R(0, 1), first = (a * d > c * b) === !!more, v = first ? fr(a, b) : fr(c, d);
        return pick({text: `${fr(a, b)}  or  ${fr(c, d)}`, ask: more ? 'Which is greater?' : 'Which is less?', say: `Which is ${more ? 'greater' : 'less'}, ${fr(a, b)} or ${fr(c, d)}?`, choices: [fr(a, b), fr(c, d)], answer: v, hint: pics.bars([[a, b], [c, d]]), noEarly: lv === 5, hintSay: b === d ? 'The parts are the same size. Which has more parts?' : a === c ? 'They have the same number of parts. Which parts are bigger?' : 'Is each one more or less than a half? Or look at the bars.', tell: `${v} is ${more ? 'greater' : 'less'}.`}); }
      if (lv === 6) { const d = one([4, 5, 6, 8, 10, 12]), plus = R(0, 1), a = R(plus ? 1 : 2, d - 1), b = plus ? R(1, d - 1) : R(1, a - 1), v = plus ? a + b : a - b; return ask({text: `${fr(a, d)} ${plus ? '+' : '−'} ${fr(b, d)}`, answer: fr(v, d), hint: pics.bars(plus ? [[a, d], [b, d]] : [[a, d]]), hintSay: `The parts are all the same size, so the bottom number stays ${d}.`, tell: `${fr(a, d)} ${plus ? '+' : '−'} ${fr(b, d)} = ${fr(v, d)}${also(v, d)}`}, [fr(v, d * 2), fr(v + 1, d), fr(plus ? Math.abs(a - b) : a + b, d), fr(v + 2, d)], 'frac'); }
      if (lv === 7) { const d = one([2, 3, 4, 5, 6]), w = R(1, 3), n = R(1, d - 1), t = w * d + n; return R(0, 1) ? ask({text: fr(t, d), ask: 'Write it as a mixed number.', answer: `${w} ${n}/${d}`, hint: pics.bars([...Array(w).fill([d, d]), [n, d]]), noEarly: true, hintSay: `${d} parts make one whole. How many wholes are in ${t} parts?`, tell: `${fr(t, d)} = ${w} ${n}/${d}`}, [`${w + 1} ${n}/${d}`, d - n !== n ? `${w} ${d - n}/${d}` : `${w + 2} ${n}/${d}`, w > 1 ? `${w - 1} ${n}/${d}` : `${w + 3} ${n}/${d}`], 'mixed')
        : ask({text: `${w} ${n}/${d}`, ask: 'Write it as one fraction.', answer: fr(t, d), hintSay: `Each whole is ${d} parts. ${w} whole${w > 1 ? 's' : ''} and ${n} more part${n > 1 ? 's' : ''}.`, tell: `${w} × ${d} + ${n} = ${t}, so it is ${fr(t, d)}`}, [fr(w + n, d), fr(w * n, d), fr(t + 1, d), fr(t - d, d)], 'frac'); }
      if (lv === 8) { const d = one([3, 4, 5, 6, 8]), n = R(1, d - 1), k = R(2, 5), v = k * n; return ask({text: `${k} × ${fr(n, d)}`, answer: fr(v, d), hint: pics.bars(Array(k).fill([n, d])), hintSay: `It means ${k} groups of ${fr(n, d)}. Multiply only the top number.`, tell: `${k} × ${n} = ${v}, so it is ${fr(v, d)}${also(v, d)}`}, [fr(v, k * d), fr(k + n, d), fr(v + n, d), fr(n, k * d)], 'frac'); }
      if (lv === 9) { let b, d; do { b = one([2, 3, 4, 5, 6, 8]); d = one([2, 3, 4, 5, 6, 10]); } while (b === d); const m = b * d / gcd(b, d); let a = R(1, b - 1), c = R(1, d - 1), plus = R(0, 1); if (a * d === c * b) plus = 1; if (!plus && a * d < c * b) [a, b, c, d] = [c, d, a, b]; const x = a * m / b, y = c * m / d, v = plus ? x + y : x - y, o = plus ? '+' : '−';
        return ask({text: `${fr(a, b)} ${o} ${fr(c, d)}`, paper: true, answer: fr(v, m), hint: pics.bars([[a, b], [c, d]]), hintSay: `Make the bottom numbers the same first. ${b} and ${d} both go into ${m}.`, tell: `${fr(x, m)} ${o} ${fr(y, m)} = ${fr(v, m)}${also(v, m)}`}, [plus ? fr(a + c, b + d) : fr(v + 2, m), fr(v + 1, m), v > 1 ? fr(v - 1, m) : fr(v + 3, m), fr(v, m * 2)], 'frac'); }
      if (lv === 10) { const b = one(D), d = one(D), a = R(1, b - 1), c = R(1, d - 1), t = a * c, m = b * d; return ask({text: `${fr(a, b)} × ${fr(c, d)}`, answer: fr(t, m), hintSay: 'Multiply the tops. Then multiply the bottoms.', tell: `${a} × ${c} = ${t} and ${b} × ${d} = ${m}, so it is ${fr(t, m)}${also(t, m)}`}, [fr(a + c, b + d), fr(t, b + d), fr(t + 1, m), fr(a * d, b * c)], 'frac'); }
      const d = R(2, 8), k = R(2, 5), flip = R(0, 1); return flip ? ask({text: `${fr(1, d)} ÷ ${k}`, answer: fr(1, d * k), hintSay: `Cut one ${PART[d]} into ${k} equal pieces. How many of those pieces fill a whole?`, tell: `${d} × ${k} = ${d * k}, so it is ${fr(1, d * k)}`}, [fr(k, d), fr(1, d + k), fr(1, d * k + d), fr(1, d)], 'frac')
        : ask({text: `${k} ÷ ${fr(1, d)}`, answer: k * d, hint: pics.bars(Array(k).fill([0, d])), noEarly: true, hintSay: `How many ${d === 2 ? 'halves' : PART[d] + 's'} fit in ${k} wholes? Each whole has ${d}.`, tell: `${k} × ${d} = ${k * d}`}, [k * d + d, k + d, k * d - k, d]);
    },
    dec() {
      if (lv <= 2) { const p = lv, m = 10 ** p; let n; do n = lv === 1 ? R(1, 9) : R(0, 3) ? R(11, 99) : R(1, 9); while (lv === 2 && n % 10 === 0); const pic = pics.hundred(n, lv === 1); return ask({text: fr(n, m), ask: 'Write it as a decimal.', pic, answer: dc(n, p), hintSay: lv === 1 ? 'The first place after the point is tenths.' : 'The first place after the point is tenths. The second is hundredths.', tell: `${fr(n, m)} = ${dc(n, p)}`}, [dc(n, p + 1), n > 9 ? dc(n, 1) : dc(n, lv === 1 ? 0 : 1), dc(n + 1, p), dc(m - n, p)]); }
      if (lv === 3) { let a, b; do { a = R(1, 9) * 10; b = R(0, 1) ? R(1, 99) : R(1, 9); } while (a === b || b % 10 === 0); if (R(0, 1)) [a, b] = [b, a]; const more = R(0, 1), v = more ? Math.max(a, b) : Math.min(a, b), s = x => dc(x, 2);
        return pick({text: `${s(a)}  or  ${s(b)}`, ask: more ? 'Which is greater?' : 'Which is less?', say: `Which is ${more ? 'greater' : 'less'}, ${s(a)} or ${s(b)}?`, choices: [s(a), s(b)], answer: s(v), hint: `<div class="two">${pics.hundred(a)}${pics.hundred(b)}</div>`, hintSay: 'Look at the tenths first. Then the hundredths.', tell: `${s(v)} is ${more ? 'greater' : 'less'}.`}); }
      if (lv <= 5) { const p = lv - 3, m = 10 ** p, plus = R(0, 1); let a, b; do { a = R(m + 1, 9 * m); b = R(Math.ceil(m / 5), 6 * m); } while (a % 10 === 0 || b % 10 === 0 || a <= b + 1); const v = plus ? a + b : a - b, o = plus ? '+' : '−', s = x => dc(x, p);
        return ask({text: `${s(a)} ${o} ${s(b)}`, paper: lv === 5, answer: s(v), hintSay: `Line up the points. Then ${plus ? 'add' : 'take away'} like whole numbers.`, tell: `${s(a)} ${o} ${s(b)} = ${s(v)}`}, [s(v + m), s(v - m), dc(v, p + 1), s(v + 1), s(v + 10)]); }
      if (lv === 6) { const p = R(1, 2), n = R(11, 989), m = one([10, 100]), times = R(0, 1), e = m === 10 ? 1 : 2; if (times) { const v = dc(n * m, p); return ask({text: `${dc(n, p)} × ${m}`, answer: comma(v), hintSay: `Each digit moves ${e} place${e > 1 ? 's' : ''} bigger.`, tell: `${dc(n, p)} × ${m} = ${comma(v)}`}, [comma(dc(n * m * 10, p)), dc(n * m, p + 1), dc(n * m, p + 2)]); } const q = R(2, 989); return ask({text: `${q} ÷ ${m}`, answer: dc(q, e), hintSay: `Each digit moves ${e} place${e > 1 ? 's' : ''} smaller.`, tell: `${q} ÷ ${m} = ${dc(q, e)}`}, [dc(q, e + 1), dc(q, e - 1), comma(q * 10)]); }
      if (lv === 7) { const both = R(0, 1), a = both ? R(2, 9) : R(1, 6) * 10 + R(1, 9), b = both ? R(2, 9) : R(3, 9), p = both ? 2 : 1, v = a * b, x = dc(a, 1), y = both ? dc(b, 1) : String(b); return ask({text: `${x} × ${y}`, paper: !both, answer: dc(v, p), hint: both ? '' : pics.split([Math.floor(a / 10), dc(a % 10, 1)].filter(z => +z), [b]), hintSay: `Think ${a} × ${b} = ${v}. ${both ? 'Tenths times tenths makes hundredths.' : `${x} is ${a} tenths, so the answer is ${v} tenths.`}`, tell: `${x} × ${y} = ${dc(v, p)}`}, [dc(v, p + 1), dc(v, p - 1), dc(v + b, p), dc(v + 1, p)]); }
      const k = R(2, 9), q = R(2, 9), byTenth = R(0, 1), n = k * q; return byTenth ? ask({text: `${dc(n, 1)} ÷ ${dc(k, 1)}`, answer: q, hintSay: `${dc(n, 1)} is ${n} tenths. How many groups of ${k} tenths is that?`, tell: `${n} tenths ÷ ${k} tenths = ${q}`}, [dc(q, 1), q * 10, q + 1, q - 1]) : ask({text: `${dc(n, 1)} ÷ ${k}`, answer: dc(q, 1), hintSay: `${dc(n, 1)} is ${n} tenths. Share ${n} tenths among ${k}.`, tell: `${n} tenths ÷ ${k} = ${q} tenths, or ${dc(q, 1)}`}, [q, dc(q, 2), dc(q + 1, 1), dc(q - 1, 1)]);
    },
    area() {
      const u = one(['feet', 'inches', 'meters']); let a = R(3, 9), b = R(2, 6); if (a === b) a++;
      if (lv === 1) return ask({text: 'What is the area?', ask: 'Count the unit squares.', pic: pics.rect(a, b, {grid: 1}), answer: a * b, hintSay: `Each row has ${a} squares. How many rows?`, tell: `${b} rows of ${a} is ${a * b} square units.`}, [2 * (a + b), a + b, a * b + a, a * b - 1]);
      if (lv === 2 || lv === 3) { a = R(4, 12); b = R(3, 9); if (a === b) a++; const ar = a * b, pe = 2 * (a + b), v = lv === 2 ? ar : pe; return ask({text: lv === 2 ? `What is the area, in square ${u}?` : `What is the perimeter, in ${u}?`, pic: pics.rect(a, b), answer: v, hintSay: lv === 2 ? 'Area is the space inside. Multiply the two sides.' : 'Perimeter is the whole way around. Add all 4 sides.', tell: lv === 2 ? `${a} × ${b} = ${ar} square ${u}` : `${a} + ${b} + ${a} + ${b} = ${pe} ${u}`}, [lv === 2 ? pe : ar, a + b, v + a, v + 2]); }
      if (lv === 4) { a = R(3, 12); b = R(3, 9); if (a === b) a++; const p = R(0, 1); return p ? ask({text: `The perimeter is ${2 * (a + b)} ${u}. What is the missing side?`, pic: pics.rect(a, b, {a: '?'}), answer: a, hintSay: `Two sides are ${b} and ${b}. Take them away from ${2 * (a + b)}. What is left is two equal sides.`, tell: `${2 * (a + b)} − ${2 * b} = ${2 * a}, and half of ${2 * a} is ${a}.`}, [2 * a, 2 * a + b, a + 1, a - 1]) : ask({text: `The area is ${a * b} square ${u}. What is the missing side?`, pic: pics.rect(a, b, {a: '?'}), answer: a, hintSay: `${b} times what makes ${a * b}?`, tell: `${a * b} ÷ ${b} = ${a}`}, [a * b - b, a + 1, a - 1, a + 2]); }
      if (lv === 5) { a = R(3, 7); b = R(5, 9); const c = R(3, 6), d = R(2, b - 2), v = a * b + c * d; return ask({text: `What is the area of the whole shape, in square ${u}?`, pic: pics.ell(a, b, c, d), answer: v, hintSay: 'Find the area of each rectangle. Then add them.', tell: `${a} × ${b} = ${a * b} and ${c} × ${d} = ${c * d}. ${a * b} + ${c * d} = ${v} square ${u}`}, [a * b, (a + c) * b, a + b + c + d, v + c]); }
      if (lv === 6) { const k = one(['acute', 'right', 'obtuse']), deg = k === 'right' ? 90 : k === 'acute' ? R(4, 14) * 5 : R(22, 33) * 5; return pick({text: 'What kind of angle is this?', pic: pics.angle(deg), choices: ['acute', 'right', 'obtuse'], answer: k, hintSay: 'A right angle is a square corner. Acute is smaller. Obtuse is bigger.', tell: `It is ${k === 'right' ? 'a right' : k === 'acute' ? 'an acute' : 'an obtuse'} angle.`}); }
      if (lv === 7) { const t = one([90, 180]), p = t === 90 ? R(4, 13) * 5 : R(7, 28) * 5; return ask({text: 'How many degrees is the missing angle?', ask: t === 90 ? 'Together they make a right angle.' : 'Together they make a straight line.', pic: pics.angle(t, p), answer: t - p, hintSay: `${t === 90 ? 'A right angle' : 'A straight line'} is ${t} degrees.`, tell: `${t} − ${p} = ${t - p}`}, [270 - t - p, t - p + 10, t - p - 10, p]); }
      const l = R(4, 12), w = R(2, 6), h = R(2, 8), v = l * w * h; return ask({text: `What is the volume, in cubic ${u}?`, pic: pics.solid(l, w, h), answer: v, hintSay: 'Multiply the length, the width and the height.', tell: `${l} × ${w} = ${l * w}, and ${l * w} × ${h} = ${comma(v)} cubic ${u}`}, [l + w + h, l * w + h, l * w, v + l * w]);
    },
    word() {
      const n = one(NAMES), t = one(THINGS); let m; do m = one(NAMES); while (m === n); const story = (text, answer, wrong, hintSay, tell, more = {}, slots) => ask({story: 1, text, answer, hintSay, tell, ...more}, wrong, slots);
      let a, b, c;
      if (lv === 1) { a = R(3, 9); b = R(3, 9); return story(`${n} has ${a} bags. Each bag has ${b} ${t}. How many ${t} is that in all?`, a * b, [a + b, a * b + b, a * b - b], `It is ${a} equal groups of ${b}, so multiply.`, `${a} × ${b} = ${a * b}`); }
      if (lv === 2) { a = R(3, 8); b = R(3, 9); return story(`${n} shares ${a * b} ${t} equally among ${a} friends. How many does each friend get?`, b, [b + 1, a * b - a, b - 1, a * b + a], 'Sharing equally means dividing.', `${a * b} ÷ ${a} = ${b}`); }
      if (lv === 3) { a = R(3, 9); b = R(4, 9); const more = R(0, 1); c = more ? R(5, 25) : R(3, a * b - 3); const v = more ? a * b + c : a * b - c; return story(`${n} buys ${a} packs of ${b} ${t}, then ${more ? `finds ${c} more` : `gives away ${c}`}. How many ${t} does ${n} have now?`, v, [a * b, more ? a * b - c : a * b + c, more ? a + b + c : Math.abs(a + b - c), v + 10], `First find how many are in the packs: ${a} × ${b}. Then ${more ? 'add' : 'take away'} ${c}.`, `${a} × ${b} = ${a * b}, and ${a * b} ${more ? '+' : '−'} ${c} = ${v}`); }
      if (lv === 4) { a = R(4, 12); b = R(3, 9); return R(0, 1) ? story(`${n} has ${a} ${t}. ${m} has ${b} times as many. How many does ${m} have?`, a * b, [a + b, a * b + a, a * b - a], `${b} times as many means ${b} groups of ${a}.`, `${b} × ${a} = ${a * b}`) : story(`${m} has ${a * b} ${t}. That is ${b} times as many as ${n} has. How many does ${n} have?`, a, [a * b - b, a + 1, a * b + b, a - 1], `${b} times what makes ${a * b}?`, `${a * b} ÷ ${b} = ${a}`); }
      if (lv === 5) { b = R(4, 9); const q = R(3, 9), r = R(1, b - 1), T0 = b * q + r, k = R(0, 2), work = `${T0} ÷ ${b} = ${q} R ${r}`; return k === 0 ? story(`${T0} children are going to the zoo. Each van holds ${b} children. How many vans do they need?`, q + 1, [q, q + 2, r], 'Everyone needs a seat, even the ones left over.', `${work}. The last ${r === 1 ? 'child needs' : r + ' children need'} one more van, so ${q + 1}.`) : k === 1 ? story(`${n} puts ${T0} ${t} into boxes of ${b}. How many boxes are full?`, q, [q + 1, r === q ? q + 2 : r, q - 1], 'Count only the boxes that are full.', `${work}, so ${q} boxes are full.`) : story(`${n} puts ${T0} ${t} into boxes of ${b} and fills as many as possible. How many ${t} are left over?`, r, [q, r + 1, b - r, r + 2], `How many ${b}s fit in ${T0}? What is left?`, `${work}, so ${r} ${r === 1 ? 'is' : 'are'} left over.`); }
      if (lv === 6) { if (R(0, 1)) { b = one([3, 4, 5, 6, 8]); a = R(1, b - 1); c = R(2, 8); return story(`${n} has ${b * c} ${t}, and ${fr(a, b)} of them are blue. How many are blue?`, a * c, [c, b * c - a * c, b * c - a, a * c + a], `First split ${b * c} into ${b} equal parts. Then take ${a} of them.`, `${b * c} ÷ ${b} = ${c}, and ${a} × ${c} = ${a * c}`); }
        b = one([4, 5, 6, 8, 10]); a = R(1, b - 2); c = R(1, b - 1 - a); return story(`${n} walks ${fr(a, b)} of a mile, then ${fr(c, b)} of a mile more. How many miles is that in all?`, fr(a + c, b), [fr(a + c, b * 2), fr(a + c + 1, b), fr(Math.abs(a - c) || a + c + 2, b)], `The parts are the same size, so add the top numbers.`, `${fr(a, b)} + ${fr(c, b)} = ${fr(a + c, b)}${also(a + c, b)}`, {}, 'frac'); }
      if (lv === 7) { const $ = v => (v / 100).toFixed(2), more = {dollars: 1, paper: true, ask: 'How many dollars?'}; if (R(0, 1)) { a = R(2, 6); b = R(5, 90) * 5 + 100; return story(`${n} buys ${a} notebooks. Each one costs $${$(b)}. How much do they cost in all?`, $(a * b), [$(a * b + 100), $(a * b - 50), $(b + a * 100)], `Multiply the dollars, then the cents, and put them together.`, `${a} × $${$(b)} = $${$(a * b)}`, more); }
        b = R(23, 390) * 5; c = b < 1000 ? 1000 : 2000; return story(`${n} buys lunch for $${$(b)} and pays with $${c / 100}. How much change does ${n} get?`, $(c - b), [$(c - b + 100), $(c - b + 10), $(Math.abs(c - b - 100) || 5)], `Count up from $${$(b)} to $${c / 100}.`, `$${c / 100}.00 − $${$(b)} = $${$(c - b)}`, more); }
      const k = R(0, 2);
      if (k === 0) { c = one([4, 5, 6, 8, 10]); a = c * R(2, 6); b = R(2, 5); return story(`${a} students each need ${b} sheets of paper. Paper comes in packs of ${c}. How many packs do they need?`, a * b / c, [a * b, a / c, a * b / c + 1, a * b / c + b], `First find how many sheets they need: ${a} × ${b}.`, `${a} × ${b} = ${a * b}, and ${a * b} ÷ ${c} = ${a * b / c}`, {paper: true}); }
      if (k === 1) { a = R(6, 15); b = R(4, 12); c = R(2, 6); const p = 2 * (a + b); return story(`A garden is ${a} feet long and ${b} feet wide. A fence costs $${c} for each foot. How many dollars does it cost to go all the way around?`, p * c, [a * b * c, (a + b) * c, p, p * c + c], `First find the perimeter: ${a} + ${b} + ${a} + ${b}.`, `The perimeter is ${p} feet. ${p} × ${c} = ${p * c}`, {paper: true}); }
      a = R(6, 18); b = R(4, 9); c = R(12, a * b - 6); return story(`${n} saves $${a} each week for ${b} weeks, then spends $${c}. How many dollars are left?`, a * b - c, [a * b, a * b + c, a * b - c + 10, a * b - c - a], `First find how much ${n} saves: ${a} × ${b}.`, `${a} × ${b} = ${a * b}, and ${a * b} − ${c} = ${a * b - c}`, {paper: true});
    },
  };
  return G[skill]();
}
