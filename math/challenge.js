/* The Challenge path: 4th and 5th grade math only, with kinds of questions the usual quests do not ask.
   Six topics of four levels. Levels 1 and 2 are about 4th grade, 3 and 4 about 5th.
   It keeps its own ratings, in a progress slice named 'challenge', so nothing here moves a child's usual levels. */
import {ask, pick, fr, gcd, low, also, dc, comma, pics as old, svg, T, box, INK as K, RED as A, BLUE as B} from './upper.js';
export const TOPICS = {
  factor: {n: 'Factors and patterns', levels: ['Factors and multiples', 'Prime numbers', 'Number patterns', 'Sums with ( ) and [ ]']},
  mixed:  {n: 'Harder fractions',     levels: ['Add mixed numbers', 'Take away mixed numbers', 'Fraction of a mixed number', 'Mixed numbers, different bottom numbers']},
  places: {n: 'Harder decimals',      levels: ['Hundredths and tenths together', 'Round decimals', 'Different numbers of places', 'Divide by hundredths']},
  units:  {n: 'Measuring',            levels: ['Change to smaller units', 'Hours and minutes', 'Change to bigger units', 'Volume of two boxes']},
  grid:   {n: 'Graphs and shapes',    levels: ['Lines of symmetry', 'Name the four-sided shape', 'Points on a grid', 'Distance on a grid']},
  solve:  {n: 'Challenge stories',    levels: ['Two steps and a leftover', 'Compare and combine', 'What fraction is left', 'Prices and totals']},
};
export const TOP = 4;
// Children in 5th grade start at the 5th grade levels. Everyone else starts at the first level.
export const ratings = (saved, start) => Object.fromEntries(Object.keys(TOPICS).map(k => [k, saved[k]?.rate || (start === 'fifth' ? 3 : 1)]));
/* Who sees the path: children whose starting grade is 3rd or higher, and anyone who has worked up to the harder times tables. */
export const ready = (start, math) => ['third', 'fourth', 'fifth'].includes(start) || (math.mul || 0) >= 5;
// One row for each topic a child has tried, for the parents' reports.
export const standings = skills => Object.keys(TOPICS).filter(k => skills[k]?.t).map(k => { const x = skills[k], lv = Math.max(1, Math.min(TOP, Math.floor(x.rate || 1))), done = x.rate >= TOP + .9; return {n: TOPICS[k].n, lv, r: x.r, t: x.t, level: done ? '' : TOPICS[k].levels[lv - 1], boxes: TOPICS[k].levels.map((_, i) => done || i + 1 < lv ? 'on' : i + 1 === lv ? 'now' : '')}; });
// The topic asked longest ago comes first, with some luck, so every battle touches most of them.
export function nextTopic(lastAt, rnd = Math.random) { const l = Object.keys(TOPICS).sort((a, b) => (lastAt[a] || 0) - (lastAt[b] || 0) || rnd() - .5); return l[Math.floor(rnd() * 3)]; }
export function challengeQuestion(topic, rate, rnd = Math.random) {
  const lv = Math.max(1, Math.min(TOP, Math.floor(rate))), frac = rate - Math.floor(rate), R = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const q = MAKE[topic](lv, R, a => a[R(0, a.length - 1)], (o, wrong, slots) => ask(frac, o, wrong, slots));
  q.choices = q.choices.map(String); q.answer = String(q.answer);
  return {skill: topic, level: lv, showHint: false, ...q};
}

/* ---------- pictures ---------- */
const poly = (p, more = '') => `<polygon points="${p.map(x => x.join()).join(' ')}" fill="#ffe9b8" stroke="${K}" stroke-width="4" stroke-linejoin="round" ${more}/>`;
export const pics = {
  graph(dots, path) { // the first corner of the coordinate plane, 0 to 8 each way
    const u = 22, X = x => 30 + x * u, Y = y => 8 + (8 - y) * u; let o = '';
    for (let i = 0; i <= 8; i++) o += `<path d="M${X(i)} ${Y(0)}V${Y(8)}M${X(0)} ${Y(i)}H${X(8)}" stroke="${i ? '#b9c6d2' : K}" stroke-width="${i ? 1.2 : 3}"/>` + T(X(i), Y(0) + 18, i, 13) + (i ? T(X(0) - 13, Y(i) + 5, i, 13) : '');
    if (path) o += `<path d="M${path.map(p => `${X(p[0])} ${Y(p[1])}`).join('L')}" fill="none" stroke="${A}" stroke-width="4" stroke-dasharray="7 5"/>`;
    return svg(222, 210, o + dots.map(([x, y, n], i) => `<circle cx="${X(x)}" cy="${Y(y)}" r="6.500" fill="${i ? B : A}" stroke="#fff" stroke-width="2"/>` + T(X(x) + (x > 6 ? -13 : 13), Y(y) + (y > 6 ? 18 : -8), n, 17)).join(''), 'a grid with numbered lines and points marked by letters');
  },
  shape(k) {
    const S = {
      square: [[30, 20], [130, 20], [130, 120], [30, 120]], rectangle: [[10, 35], [150, 35], [150, 105], [10, 105]], rhombus: [[80, 8], [122, 70], [80, 132], [38, 70]], parallelogram: [[44, 36], [156, 36], [116, 106], [4, 106]], trapezoid: [[50, 30], [110, 30], [150, 110], [10, 110]],
      triangle: [[80, 14], [146, 128], [14, 128]], isosceles: [[80, 8], [120, 130], [40, 130]], pentagon: ring(5), hexagon: ring(6), octagon: ring(8),
    };
    return svg(160, 142, poly(S[k]), 'a shape');
  },
  twoBoxes(a, b, h, c, d) { // a and c across, b deep, h and d high
    const u = Math.min(20, 190 / (a + c), 84 / Math.max(h, d)), D = Math.min(46, b * u * .5), y = 10 + D + Math.max(h, d) * u, one = (x, w, t, f) => { const W = w * u, H = t * u; return `<path d="M${x} ${y - H}h${W}v${H}h-${W}z" fill="${f}"/><path d="M${x} ${y - H}l${D} -${D}h${W}l-${D} ${D}z" fill="#fff6dd"/><path d="M${x + W} ${y - H}l${D} -${D}v${H}l-${D} ${D}z" fill="#eef4f8"/>`; };
    const x2 = 34 + a * u, end = x2 + c * u, draw = h >= d ? one(x2, c, d, '#dcecfb') + one(34, a, h, '#ffe9b8') : one(34, a, h, '#ffe9b8') + one(x2, c, d, '#dcecfb');
    return svg(end + D + 46, y + 28, `<g stroke="${K}" stroke-width="2.500" stroke-linejoin="round">${draw}</g>` + T(34 + a * u / 2, y + 22, a) + T(x2 + c * u / 2, y + 22, c) + T(16, y - h * u / 2 + 6, h) + T(end + D / 2 + 18, y - D / 2 + 12, b) + T(end + D + 22, y - D - d * u / 2 + 8, d), 'two boxes side by side with their sides marked');
  },
};
function ring(n) { return [...Array(n)].map((_, i) => { const a = -Math.PI / 2 + (n % 2 ? 0 : Math.PI / n) + i * 2 * Math.PI / n; return [+(80 + 62 * Math.cos(a)).toFixed(1), +(71 + 62 * Math.sin(a)).toFixed(1)]; }); }

/* ---------- questions ---------- */
const NAMES = ['Mia', 'Leo', 'Asha', 'Sam', 'Tara', 'Ben', 'Noor', 'Eli'];
export const prime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const mix = (t, d) => t % d ? `${Math.floor(t / d)} ${low(t % d, d)}` : String(t / d); // t parts of size 1/d, in its simplest form
const whole = (w, n, d) => `${w} ${n}/${d}`, time = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, sorted = l => l.sort((a, b) => a - b);
const MAKE = {
  factor(lv, R, one, ask) {
    if (lv === 1) {
      const fact = R(0, 1), n = fact ? one([12, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 54, 60, 64, 72]) : R(3, 9), good = fact ? sorted([...Array(n - 2).keys()].map(i => i + 2).filter(i => n % i === 0 && i < n)) : [...Array(9).keys()].map(i => (i + 4) * n), a = one(good), bad = new Set();
      while (bad.size < 3) { const x = fact ? R(2, Math.min(n - 1, 16)) : a + R(-9, 9); if (x > 1 && (fact ? n % x : x % n)) bad.add(x); }
      return pick({text: fact ? `Which is a factor of ${n}?` : `Which is a multiple of ${n}?`, choices: sorted([a, ...bad]), answer: a, hintSay: fact ? `A factor divides ${n} with nothing left over.` : `A multiple of ${n} is a number you say when you count by ${n}s.`, tell: fact ? `${a} × ${n / a} = ${n}, so ${a} is a factor of ${n}.` : `${n} × ${a / n} = ${a}, so ${a} is a multiple of ${n}.`});
    }
    if (lv === 2) {
      const wantPrime = R(0, 1), P = [...Array(58).keys()].map(i => i + 2).filter(prime), C = [9, 15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57, 14, 26, 34, 38], from = (l, n) => { const s = new Set(); while (s.size < n) s.add(one(l)); return [...s]; };
      const good = from(wantPrime ? P : C, 1)[0], bad = from(wantPrime ? C : P.filter(x => x > 5), 3), split = n => { for (let i = 2; i < n; i++) if (n % i === 0) return `${i} × ${n / i} = ${n}`; };
      return pick({text: wantPrime ? 'Which number is prime?' : 'Which number is not prime?', choices: sorted([good, ...bad]), answer: good, hintSay: 'A prime number has only two factors: 1 and itself. Try dividing by 2, 3, 5 and 7.', tell: wantPrime ? `${good} is prime. Its only factors are 1 and ${good}.` : `${split(good)}, so ${good} is not prime.`});
    }
    if (lv === 3) {
      const k = R(0, 2); let s, a, rule, near;
      if (k === 0) { const x = R(2, 9), m = R(2, 3); s = [x, x * m, x * m * m, x * m ** 3]; a = x * m ** 4; rule = `Each number is ${m} times the one before.`; near = s[3] + (s[3] - s[2]); }
      else if (k === 1) { const x = R(3, 30), d = R(2, 6); s = [x]; for (let i = 0; i < 3; i++) s.push(s[i] + d + i); a = s[3] + d + 3; rule = `The jumps grow: + ${d}, + ${d + 1}, + ${d + 2}, then + ${d + 3}.`; near = s[3] + d + 2; }
      else { const x = R(2, 6), c = R(1, 3); s = [x]; for (let i = 0; i < 3; i++) s.push(s[i] * 2 + c); a = s[3] * 2 + c; rule = `Each time, double the number and add ${c}.`; near = s[3] * 2; }
      return ask({text: `${s.map(comma).join(', ')}, __`, ask: 'What comes next?', say: `${s.join(', ')}. What comes next?`, answer: a, hintSay: 'Look at how much each number changes. Is it adding, or multiplying?', tell: `${rule} Next is ${comma(a)}.`}, [near, a + 1, a - 2, a + 10]);
    }
    const k = R(0, 2), a = R(2, 6), b = R(2, 5), c = R(2, 6), d = R(2, 5); let t, v, w, h;
    if (k === 0) { t = `${a} × [${b} + (${c + d} − ${d})]`; v = a * (b + c); w = a * b + c; h = `Start inside the ( ): ${c + d} − ${d} = ${c}.`; }
    else if (k === 1) { const e = b * c + d; t = `[${e} − (${b} × ${c})] × ${a}`; v = d * a; w = (e - b) * c * a; h = `Start inside the ( ): ${b} × ${c} = ${b * c}.`; }
    else { t = `[(${a} + ${b}) × ${c}] − ${d}`; v = (a + b) * c - d; w = a + b * c - d; h = `Start inside the ( ): ${a} + ${b} = ${a + b}.`; }
    return ask({text: t, paper: true, answer: v, hintSay: `${h} Then do what is inside the [ ].`, tell: `${t} = ${v}`}, [w, v + c, v - a, v + 1]);
  },
  mixed(lv, R, one, ask) {
    if (lv <= 2) {
      const d = one([4, 5, 6, 8, 10]), plus = lv === 1; let a = R(1, 5), b = R(1, 4), n, m;
      if (plus) { n = R(1, d - 1); m = R(1, d - 1); if (n + m === d) m = m > 1 ? m - 1 : m + 1; } else { a = b + R(2, 4); n = R(1, d - 2); m = R(n + 1, d - 1); }
      if (plus && n + m === d) { n = 1; m = 1; } const t = plus ? (a + b) * d + n + m : (a - b) * d + n - m, w = Math.floor(t / d), r = t % d, o = plus ? '+' : '−';
      return ask({text: `${whole(a, n, d)} ${o} ${whole(b, m, d)}`, paper: true, answer: whole(w, r, d), hint: plus ? old.bars([[n, d], [m, d]]) : old.bars([[d, d], [n, d]]), hintSay: plus ? `Add the wholes, then the parts. ${d} parts make another whole.` : `There are not enough parts to take away ${fr(m, d)}. Cut one whole into ${fr(d, d)} first.`,
        tell: plus ? `${a} + ${b} = ${a + b}, and ${fr(n, d)} + ${fr(m, d)} = ${fr(n + m, d)}. That is ${whole(w, r, d)}${gcd(r, d) > 1 ? `, or ${mix(t, d)}` : ''}` : `${whole(a, n, d)} is the same as ${whole(a - 1, n + d, d)}. Take away ${whole(b, m, d)} and ${whole(w, r, d)} is left${gcd(r, d) > 1 ? `, or ${mix(t, d)}` : ''}.`},
      plus ? [n + m > d ? whole(a + b, r, d) : whole(a + b + 1, r, d), whole(w, r === 1 ? 2 : r - 1, d)] : [whole(a - b, m - n, d), whole(w + 1, r, d), whole(w, m - n, d)], 'mixed');
    }
    if (lv === 3) {
      let b, d, w, n, t, m; do { b = one([2, 3, 4]); w = R(1, 4); d = one([2, 3, 4, 5]); n = R(1, d - 1); t = w * d + n; m = b * d; } while (t % m === 0 || gcd(n, d) > 1); const top = one(b > 2 ? [1, b - 1] : [1]), T0 = top * t;
      if (T0 > m && T0 % m) return ask({text: `${fr(top, b)} × ${whole(w, n, d)}`, paper: true, answer: mix(T0, m), hintSay: `Write ${whole(w, n, d)} as one fraction first: ${w} × ${d} + ${n} parts.`, tell: `${whole(w, n, d)} = ${fr(t, d)}, and ${fr(top, b)} × ${fr(t, d)} = ${fr(T0, m)}. That is ${mix(T0, m)}`}, mixWrong(mix(T0, m)), 'mixed');
      if (T0 < m) return ask({text: `${fr(top, b)} × ${whole(w, n, d)}`, paper: true, answer: low(T0, m), hintSay: `Write ${whole(w, n, d)} as one fraction first: ${w} × ${d} + ${n} parts.`, tell: `${whole(w, n, d)} = ${fr(t, d)}, and ${fr(top, b)} × ${fr(t, d)} = ${fr(T0, m)}${also(T0, m)}`}, [], 'frac');
      return MAKE.mixed(3, R, one, ask);
    }
    let b, d, m, x, y, a, c, plus, t; do { b = one([2, 3, 4, 5]); d = one([3, 4, 6, 8, 10]); m = b * d / gcd(b, d); a = R(2, 5); c = R(1, 3); x = R(1, b - 1); y = R(1, d - 1); plus = R(0, 1); t = plus ? (a + c) * m + x * m / b + y * m / d : (a - c) * m + x * m / b - y * m / d; } while (b === d || gcd(x, b) > 1 || gcd(y, d) > 1 || m > 24 || t < m || t % m === 0);
    const v = mix(t, m), o = plus ? '+' : '−', left = whole(a, x * m / b, m), right = whole(c, y * m / d, m);
    return ask({text: `${whole(a, x, b)} ${o} ${whole(c, y, d)}`, paper: true, answer: v, hint: old.bars([[x, b], [y, d]]), hintSay: `Make the bottom numbers the same first. ${b} and ${d} both go into ${m}.`, tell: `${left} ${o} ${right} = ${whole(Math.floor(t / m), t % m, m)}${gcd(t % m, m) > 1 ? `, or ${v}` : ''}`}, mixWrong(v), 'mixed');
  },
  places(lv, R, one, ask) {
    if (lv === 1) { let a, b; do { a = R(1, 8); b = R(3, 89); } while (b % 10 === 0 || a * 10 + b > 99 || a === b); const s = a * 10 + b, sum = R(0, 1); // 4th grade: tenths and hundredths as one kind of part
      return sum ? ask({text: `${fr(a, 10)} + ${fr(b, 100)}`, ask: 'Write it as a decimal.', dot: true, answer: dc(s, 2), hint: old.hundred(s), hintSay: `${fr(a, 10)} is the same as ${fr(a * 10, 100)}.`, tell: `${fr(a * 10, 100)} + ${fr(b, 100)} = ${fr(s, 100)}, and that is ${dc(s, 2)}`}, [dc(a + b, 2), dc(a + b, 1), dc(s + 10, 2), dc(s, 3)])
        : ask({text: `${dc(a, 1)} + ${dc(b, 2)}`, dot: true, answer: dc(s, 2), hint: old.hundred(s), hintSay: `${dc(a, 1)} is the same as ${(a / 10).toFixed(2)}. Line up the points.`, tell: `${(a / 10).toFixed(2)} + ${dc(b, 2)} = ${dc(s, 2)}`}, [dc(a + b, 2), dc(a + b, 1), dc(s + 10, 2), dc(s - 1, 2)]); }
    if (lv === 2) { const p = R(0, 2), more = R(1, 2); let n; const u = 10 ** more; do n = R(1001, 98999) % (90 * 10 ** (p + more)); while (n < 10 ** (p + more) || n % 10 === 0 || n % u === 0); const lo = Math.floor(n / u), v = n % u >= u / 2 ? lo + 1 : lo, f = x => (x / 10 ** p).toFixed(p), was = (n / 10 ** (p + more)).toFixed(p + more), w = ['whole number', 'tenth', 'hundredth'][p];
      return ask({text: `Round ${was}`, ask: `To the nearest ${w}`, say: `Round ${was} to the nearest ${w}.`, dot: true, answer: f(v), hint: old.between(f(lo), f(lo + 1), was, (n % u) / u), hintSay: `Is it closer to ${f(lo)} or ${f(lo + 1)}? Look at the next digit. 5 or more goes up.`, tell: `${was} ${n % u === u / 2 ? 'is halfway, so it goes up to' : 'is closer to'} ${f(v)}.`}, [f(v === lo ? lo + 1 : lo), f(v + 2), f(v + 10), p ? f(Math.max(1, v - 1)) : f(v + 3)]); }
    if (lv === 3) { const plus = R(0, 1), a = R(12, 95), b = R(101, 899); if (b % 10 === 0 || a * 10 - b < 20) return MAKE.places(3, R, one, ask); const v = plus ? a * 10 + b : a * 10 - b, x = a % 10 ? dc(a, 1) : String(a / 10), y = dc(b, 2), o = plus ? '+' : '−';
      return ask({text: `${x} ${o} ${y}`, paper: true, dot: true, answer: dc(v, 2), hintSay: `Give both numbers two places: ${(a / 10).toFixed(2)} and ${y}. Then line up the points.`, tell: `${(a / 10).toFixed(2)} ${o} ${y} = ${dc(v, 2)}`}, [dc(Math.abs(plus ? a + b : b - a), 2), dc(v + 100, 2), dc(v + 10, 2), dc(v, 1)]); }
    const k = one([2, 3, 4, 5, 6, 8, 9, 25]), q = R(k === 25 ? 3 : 4, k === 25 ? 19 : 60), n = k * q, x = dc(n, 2), y = dc(k, 2);
    return ask({text: `${x} ÷ ${y}`, paper: true, dot: true, answer: q, hintSay: `Think in hundredths: how many groups of ${k} are in ${n}?`, tell: `${n} ÷ ${k} = ${q}, so ${x} ÷ ${y} = ${q}`}, [dc(q, 1), dc(q, 2), q * 10, q + 1]);
  },
  units(lv, R, one, ask) {
    const U = [['feet', 'inches', 12], ['yards', 'feet', 3], ['pounds', 'ounces', 16], ['gallons', 'quarts', 4], ['meters', 'centimeters', 100], ['kilometers', 'meters', 1000], ['kilograms', 'grams', 1000], ['liters', 'milliliters', 1000]];
    if (lv === 1) { const [big, small, n] = one(U), a = R(2, 9), extra = R(0, 1) ? R(1, Math.min(n - 1, 60)) : 0, v = a * n + extra; return ask({text: extra ? `${a} ${big} and ${extra} ${small}` : `${a} ${big}`, ask: `How many ${small} is that?`, answer: v, hintSay: `1 of the ${big} is ${comma(n)} ${small}.`, tell: `${a} × ${comma(n)} = ${comma(a * n)}${extra ? `, and ${comma(a * n)} + ${extra} = ${comma(v)}` : ''} ${small}`}, [a + n + extra, v + n, v - n, a * 10 + extra]); }
    if (lv === 2) { const s = R(13, 40) * 15 + R(0, 2) * 5, len = R(8, 34) * 5, e = s + len, clock = m => time((m + 720 - 60) % 720 + 60), h = Math.floor(len / 60), say = h ? `${h} hour${h > 1 ? 's' : ''}${len % 60 ? ` and ${len % 60} minutes` : ''}` : `${len} minutes`, n = one(NAMES);
      if (R(0, 1)) return ask({story: 1, text: `${n} starts reading at ${clock(s)} and stops at ${clock(e)}. How many minutes is that?`, answer: len, hintSay: `Count up to the next full hour first. An hour is 60 minutes.`, tell: `From ${clock(s)} to ${clock(e)} is ${len} minutes.`}, [len + 10, len > 40 ? len - 20 : len + 20, len + 60, len > 60 ? len - 60 : len + 40]);
      const c = [...new Set([clock(e), clock(e + 60), clock(e + 10), clock(e + 30), clock(e - 5)])].slice(0, 4); return pick({story: 1, text: `A movie starts at ${clock(s)}. It lasts ${say}. When does it end?`, choices: c.sort((x, y) => x.length - y.length || (x < y ? -1 : 1)), answer: clock(e), hintSay: h ? 'Add the hours first, then the minutes.' : 'Count up to the next full hour first.', tell: `${say} after ${clock(s)} is ${clock(e)}.`}); }
    if (lv === 3) { if (R(0, 1)) { const [big, small, n] = one(U.slice(4)), p = String(n).length - 1; let v; do v = R(12, 95) * n / 20; while (v % n === 0); v = Math.round(v); return ask({text: `${comma(v)} ${small}`, ask: `How many ${big} is that?`, dot: true, answer: dc(v, p), hintSay: `${comma(n)} ${small} make 1 of the ${big}. So divide by ${comma(n)}.`, tell: `${comma(v)} ÷ ${comma(n)} = ${dc(v, p)} ${big}`}, [dc(v, p - 1), dc(v, p + 1), comma(v * 10), dc(v + n, p)]); }
      const [big, small, n] = one(U.slice(0, 4)); let v; do v = R(n + 1, n * 7); while (v % n === 0); const w = Math.floor(v / n), r = v % n; return ask({text: `${v} ${small}`, ask: `How many ${big} is that? Write a mixed number.`, answer: whole(w, r, n), hintSay: `${n} ${small} make 1 of the ${big}. How many full ones are there, and how many ${small} are left?`, tell: `${v} ÷ ${n} = ${w} R ${r}, so it is ${whole(w, r, n)} ${big}${gcd(r, n) > 1 ? `, or ${mix(v, n)}` : ''}.`}, [whole(w + 1, r, n), n - r !== r ? whole(w, n - r, n) : whole(w + 2, r, n)], 'mixed'); }
    const a = R(3, 7), b = R(2, 5), h = R(4, 7), c = R(3, 6), d = R(2, 3), x = a * b * h, y = c * b * d, v = x + y, u = one(['feet', 'inches', 'meters']);
    return ask({text: `What is the volume of both boxes together, in cubic ${u}?`, paper: true, pic: pics.twoBoxes(a, b, h, c, d), answer: v, hintSay: `Find the volume of each box: length × width × height. Both are ${b} deep.`, tell: `${a} × ${b} × ${h} = ${x} and ${c} × ${b} × ${d} = ${y}. ${x} + ${y} = ${v} cubic ${u}`}, [x, (a + c) * b * h, v + y, v + b]);
  },
  grid(lv, R, one, ask) {
    if (lv === 1) { const S = {square: 4, rectangle: 2, rhombus: 2, parallelogram: 0, triangle: 3, isosceles: 1, pentagon: 5, hexagon: 6}, k = one(Object.keys(S)), v = S[k]; return pick({text: 'How many lines of symmetry?', pic: pics.shape(k), choices: v > 4 ? [3, 4, 5, 6] : v === 0 ? [0, 1, 2, 4] : [...new Set([0, 1, 2, 3, 4])].filter(x => x !== (v === 0 ? 3 : 0)), answer: v, hintSay: 'Think of folding the shape so both halves match. How many different folds work?', tell: k === 'parallelogram' ? 'No fold makes the halves match, so it has 0 lines of symmetry.' : `It can fold ${v} way${v > 1 ? 's' : ''}, so it has ${v} line${v > 1 ? 's' : ''} of symmetry.`}); }
    if (lv === 2) { const S = [['square', 'It has 4 equal sides and 4 right angles.', []], ['rectangle', 'It has 4 right angles, but its sides are not all equal.', []], ['rhombus', 'It has 4 equal sides, but no right angles.', []], ['parallelogram', 'It has 2 pairs of parallel sides, but no right angles, and its sides are not all equal.', []], ['trapezoid', 'It has only 1 pair of parallel sides.', []]], [k, t] = one(S), bad = S.map(x => x[0]).filter(x => x !== k); while (bad.length > 3) bad.splice(R(0, bad.length - 1), 1); const words = R(0, 1);
      return pick({text: words ? `${t} What is it?` : 'Which name fits this shape best?', ...(words ? {story: 1} : {pic: pics.shape(k)}), choices: [k, ...bad].sort(), answer: k, hintSay: words ? 'Draw it, or picture it. Parallel sides never meet.' : 'Look for right angles, equal sides and parallel sides.', tell: words ? `It is a ${k}.` : `It is a ${k}. ${t}`}); }
    if (lv === 3) { const names = ['A', 'B', 'C', 'D'], pts = []; let x, y; do { x = R(1, 8); y = R(1, 8); } while (Math.abs(x - y) < 2); pts.push([x, y], [y, x]); while (pts.length < 4) { const p = [R(1, 8), R(1, 8)]; if (pts.every(q => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) > 2)) pts.push(p); } for (let i = 3; i > 0; i--) { const j = R(0, i); [pts[i], pts[j]] = [pts[j], pts[i]]; } const i = pts.findIndex(p => p[0] === x && p[1] === y), all = pts.map((p, j) => [...p, names[j]]), s = p => `(${p[0]}, ${p[1]})`;
      const more = {pic: pics.graph(all), hintSay: 'The first number says how far to go right. The second says how far to go up.'}, tell = `Point ${names[i]} is ${x} to the right and ${y} up, so it is ${s([x, y])}.`;
      return R(0, 1) ? pick({text: `Where is point ${names[i]}?`, choices: pts.map(s).sort(), answer: s([x, y]), tell, ...more}) : pick({text: `Which point is at ${s([x, y])}?`, choices: names, answer: names[i], tell, ...more}); }
    const flat = R(0, 1), corner = R(0, 1); let a, b, c, d; do { a = R(1, 8); b = R(1, 8); c = R(1, 8); d = R(1, 8); } while (Math.abs(a - c) < 2 || Math.abs(b - d) < 2);
    if (!corner) { const p = flat ? [a, b] : [a, d], q = flat ? [c, b] : [a, b], v = flat ? Math.abs(a - c) : Math.abs(b - d), n = flat ? sorted([a, c]) : sorted([b, d]); return ask({text: `How far is it from (${p.join(', ')}) to (${q.join(', ')})?`, answer: v, hint: pics.graph([[...p, 'A'], [...q, 'B']], [p, q]), hintSay: `One number is the same in both points. How far apart are the other two?`, tell: `${n[1]} − ${n[0]} = ${v}`}, [n[0] + n[1], v + 1, v - 1, n[1]]); }
    const v = Math.abs(a - c) + Math.abs(b - d), h = Math.abs(a - c), u = Math.abs(b - d); return ask({text: 'How many steps is it from A to B along the lines?', pic: pics.graph([[a, b, 'A'], [c, d, 'B']]), answer: v, hintSay: 'Count the steps across. Then count the steps up or down.', tell: `${h} across and ${u} up or down: ${h} + ${u} = ${v}`}, [v + 1, v - 1, h * u, v + 2]);
  },
  solve(lv, R, one, ask) {
    const n = one(NAMES); let m; do m = one(NAMES); while (m === n); const story = (text, answer, wrong, hintSay, tell, more = {}, slots) => ask({story: 1, paper: true, text, answer, hintSay, tell, ...more}, wrong, slots);
    if (lv === 1) { const k = R(5, 9), a = R(4, 9), b = R(4, 9), c = R(3, 9); let t = a * b + c; const q = Math.floor(t / k), r = t % k; if (!r || a === b) return MAKE.solve(1, R, one, ask);
      return R(0, 1) ? story(`${n} has ${a} bags of ${b} beads and ${c} more beads. A necklace takes ${k} beads. How many full necklaces can ${n} make?`, q, [q + 1, r === q ? q + 2 : r, t, q - 1], `First find how many beads there are: ${a} × ${b} + ${c}.`, `${a} × ${b} + ${c} = ${t}, and ${t} ÷ ${k} = ${q} R ${r}. So ${q} full necklaces.`)
        : story(`${n} bakes ${a} trays of ${b} rolls, then ${c} more. A box holds ${k} rolls. How many boxes does it take to hold them all?`, q + 1, [q, q + 2, r === q + 1 ? q + 3 : r, t], `First find how many rolls there are: ${a} × ${b} + ${c}. The leftovers need a box too.`, `${a} × ${b} + ${c} = ${t}, and ${t} ÷ ${k} = ${q} R ${r}. The last ${r} need a box too, so ${q + 1}.`); }
    if (lv === 2) { const a = R(12, 48), k = R(3, 6), c = R(5, 29); return R(0, 1) ? story(`${n} read ${a} pages. ${m} read ${k} times as many. How many pages did they read together?`, a * (k + 1), [a * k, a + k, a * (k + 2), a * k + k], `First find how many ${m} read: ${k} × ${a}. Then add both.`, `${k} × ${a} = ${a * k}, and ${a * k} + ${a} = ${a * (k + 1)}`) : story(`A red rope is ${k} times as long as a blue rope. The blue rope is ${a} feet. ${n} cuts ${c} feet off the red rope. How many feet of red rope are left?`, a * k - c, [a * k + c, a * k, a + k - c > 0 ? a + k - c : a + k, a * k - c + 10], `First find how long the red rope is: ${k} × ${a}.`, `${k} × ${a} = ${a * k}, and ${a * k} − ${c} = ${a * k - c}`); }
    if (lv === 3) { let b, d, x, y, M, t; do { b = one([2, 3, 4, 5, 6]); d = one([2, 3, 4, 5, 8, 10]); x = R(1, b - 1); y = R(1, d - 1); M = b * d / gcd(b, d); t = M - x * M / b - y * M / d; } while (b === d || gcd(x, b) > 1 || gcd(y, d) > 1 || t <= 0 || M > 30); const p = x * M / b, q = y * M / d;
      return story(`${n} uses ${fr(x, b)} of a garden for beans and ${fr(y, d)} for corn. The rest is for flowers. What fraction is for flowers?`, low(t, M), [low(p + q, M) === low(t, M) ? fr(t + 1, M) : low(p + q, M), fr(t + 1, M), fr(Math.abs(b - x) || 1, b), fr(x + y, b + d)], `First add the two parts. ${b} and ${d} both go into ${M}. Then take that away from 1 whole.`, `${fr(p, M)} + ${fr(q, M)} = ${fr(p + q, M)}, and ${fr(M, M)} − ${fr(p + q, M)} = ${fr(t, M)}${also(t, M)}`, {}, 'frac'); }
    const $ = v => (v / 100).toFixed(2), a = R(2, 5), p = R(15, 70) * 5, b = R(2, 4), q = R(8, 45) * 5, t = a * p + b * q, bill = [2000, 5000].find(x => x > t); if (p === q) return MAKE.solve(4, R, one, ask);
    return R(0, 1) ? story(`${n} buys ${a} sandwiches for $${$(p)} each and ${b} drinks for $${$(q)} each. How much is it in all?`, $(t), [$(p + q), $(a * p), $(t + 100), $(t - 50)], `Find each part first: ${a} × $${$(p)}, and ${b} × $${$(q)}.`, `$${$(a * p)} + $${$(b * q)} = $${$(t)}`, {dollars: 1, ask: 'How many dollars?'})
      : story(`${n} buys ${a} plants for $${$(p)} each and ${b} pots for $${$(q)} each, and pays with $${bill / 100}. How much change does ${n} get?`, $(bill - t), [$(t), $(bill - t + 100), $(bill - t + 10), $(bill - a * p)], `First find the cost of everything. Then take it away from $${bill / 100}.`, `$${$(a * p)} + $${$(b * q)} = $${$(t)}, and $${$(bill)} − $${$(t)} = $${$(bill - t)}`, {dollars: 1, ask: 'How many dollars?'});
  },
};
function mixWrong(v) { const [, w, n, d] = v.match(/^(\d+) (\d+)\/(\d+)$/).map(Number); return [`${w + 1} ${n}/${d}`, n + 1 < d ? `${w} ${n + 1}/${d}` : `${w} ${n}/${d + 1}`, w > 1 ? `${w - 1} ${n}/${d}` : `${w + 2} ${n}/${d}`]; }
