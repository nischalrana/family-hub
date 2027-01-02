// Question maker and difficulty engine. No page code in here, so it can be tested on its own.
// The skills here go up to about 2nd grade. upper.js has the ones for 3rd to 5th grade.
import {UPPER, UPPER_OPENS, NEEDS, upperQuestion} from './upper.js';
export {sameAnswer, spoken} from './upper.js';
export const SKILLS = {
  count:   {n:'Counting',          max:5, levels:['Count to 5','Count to 10','Count to 20','Missing numbers','Skip counting']},
  compare: {n:'Comparing',         max:5, levels:['Which has more','Numbers to 10','Numbers to 20','Numbers to 100','Numbers to 1,000']},
  add:     {n:'Adding',            max:9, levels:['Add within 5','Add within 10','Make 10','Add within 20','Add three numbers','Two digits plus ones','Two digits plus tens','Two digits, no regrouping','Two digits, regrouping']},
  sub:     {n:'Taking away',       max:8, levels:['Take away within 5','Take away within 10','Take away within 20','Find the missing part','Two digits minus ones','Two digits minus tens','Two digits, no regrouping','Two digits, regrouping']},
  place:   {n:'Tens and ones',     max:5, levels:['Teen numbers','Tens and ones','10 more, 10 less','What a digit is worth','Hundreds']},
  story:   {n:'Story problems',    max:5, levels:['Joining stories','Leaving stories','Stories within 20','How many more','Two-digit stories']},
  shapes:  {n:'Shapes and parts',  max:4, levels:['Name the shape','Count the sides','Halves and fourths','Solid shapes']},
  time:    {n:'Telling time',      max:4, levels:["O'clock",'Half past','Quarter hours','Five minutes']},
  money:   {n:'Money',             max:4, levels:['Coin values','Counting one kind','Mixed coins','Making change']},
  ...UPPER,
};
export const STARTS = {
  early: {count:1,compare:1,add:1,shapes:1},
  first: {count:4,compare:4,add:4,sub:3,place:2,story:2,shapes:2,time:1,money:1},
  second: {count:5,compare:4,add:7,sub:5,place:3,story:4,shapes:3,time:3,money:2},
  // From here on, .95 means an early skill is finished: it only comes back now and then.
  third: {count:5.95,compare:5.95,add:9.4,sub:8.4,place:5.6,story:5.6,shapes:4.95,time:4.3,money:4.3,mul:1,big:1,area:1,frac:1,word:1},
  fourth: {count:5.95,compare:5.95,add:9.95,sub:8.95,place:5.95,story:5.95,shapes:4.95,time:4.95,money:4.6,mul:5,div:4,big:4,frac:3,area:3,word:2},
  fifth: {count:5.95,compare:5.95,add:9.95,sub:8.95,place:5.95,story:5.95,shapes:4.95,time:4.95,money:4.95,mul:8,div:6,big:7,frac:6,dec:2,area:5,word:4},
};
// The names of the starting points, for every menu that offers them.
export const START_NAMES = {early: 'Counting', first: '1st grade', second: '2nd grade', third: '3rd grade', fourth: '4th grade', fifth: '5th grade'};
// When a skill opens up for a child who started without it.
const OPENS = {
  sub:   r => (r.add||0) >= 1.8, story: r => (r.add||0) >= 2, place: r => (r.count||0) >= 3.5 && (r.add||0) >= 2,
  time:  r => (r.count||0) >= 3.5, money: r => (r.count||0) >= 4,
  ...UPPER_OPENS,
};

/* ---------- difficulty ---------- */
// ratings: {skill: number}. Whole part = level, fraction = progress inside it.
export function openRatings(saved, start) {
  const r = {...(STARTS[start] || STARTS.first)};
  for (const k in saved) r[k] = saved[k];
  for (const k in OPENS) if (!(k in r) && OPENS[k](r)) r[k] = 1;
  return r;
}
/* An early skill is finished once its last level is solid and the harder skills have opened. One missed review brings it back. */
export const finished = (skill, r) => !UPPER[skill] && !!r.mul && (r[skill] || 0) >= SKILLS[skill].max + .9;
/* How a report describes one skill. "new" means the starting grade placed it, but the child has not answered any of it yet,
   so nothing counts as finished. boxes: one class for each level. */
export function standing(skill, r, tried) {
  const max = SKILLS[skill].max, lv = r[skill] ? Math.min(max, Math.floor(r[skill])) : 0, done = finished(skill, r), is = !lv ? 'later' : !tried ? 'new' : done ? 'done' : 'now';
  return {is, lv, level: lv && !done ? SKILLS[skill].levels[lv - 1] : '', label: is === 'new' ? 'Not checked yet' : `Level ${lv} of ${max}`,
    boxes: SKILLS[skill].levels.map((_, i) => is === 'done' || (is === 'now' && i + 1 < lv) ? 'on' : i + 1 === lv && !done ? 'now' : '')};
}
// The skills worth listing in a report. The harder ones stay out until the first of them opens.
export const listed = r => Object.keys(SKILLS).filter(k => !UPPER[k] || Object.keys(UPPER).some(u => r[u]));
// The highest a rating may go for now. Two-digit work waits until tens and ones are understood, and some harder levels wait for each other.
export function cap(skill, r) {
  const m = SKILLS[skill].max + .99, waits = (NEEDS[skill] || []).find(([, other, least]) => (r[other] || 0) < least);
  if (UPPER[skill]) return waits ? waits[0] - .01 : m;
  if ((r.place || 0) >= 2.6) return m;
  return skill === 'add' ? 5.99 : skill === 'sub' ? 4.99 : skill === 'story' ? 4.99 : m;
}
/* Weighted up-down rule: a right answer moves up by `u`, a miss moves down by u*t/(1-t).
   The two balance when the child is right `t` of the time, so difficulty settles there. */
export function nextRating(rate, {right, ms, seen = 99, streak = 0, target = .8, max = 9.99}) {
  let up = seen < 6 ? .4 : .13, down = seen < 6 ? .5 : up * target / (1 - target);
  if (right) {
    if (ms < 700) return rate;            // too fast to have read it
    if (streak >= 4) up *= 1.4;
    return Math.max(rate, Math.min(max, +(rate + up).toFixed(3))); // a right answer never lowers it
  }
  return Math.max(1, +(rate - down).toFixed(3));
}
// Mostly the quest's skill, with older skills mixed back in.
/* About 7 in 10 questions are from the path a child chose, and the rest are review. first: a round opens with what it is named after. */
export function pickSkill(focus, ratings, lastAt, first = false, rnd = Math.random) {
  const open = Object.keys(ratings);
  if (focus !== 'mix' && ratings[focus] && (first || rnd() < .7)) return focus;
  const review = open.filter(k => finished(k, ratings)), going = open.filter(k => k !== focus && !review.includes(k)), old = review.length && (!going.length || rnd() < .12);
  const others = (old ? review : going).sort((a, b) => (lastAt[a] || 0) - (lastAt[b] || 0));
  return others[Math.floor(rnd() * Math.min(3, others.length))] || open[0];
}

/* ---------- pictures ---------- */
const svg = (w, h, s, label) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" style="--w:${w}">${s}</svg>`;
const A = '#e4572e', B = '#2478c8', K = '#25304a';
export const pics = {
  dots(n, c = A) {
    const per = n <= 5 ? n : 5, rows = Math.ceil(n / per);
    let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${22 + (i % per) * 40}" cy="${22 + Math.floor(i / per) * 40}" r="15" fill="${c}"/>`;
    return svg(per * 40 + 4, rows * 40 + 4, s, 'dots to count');
  },
  frame(a, b = 0, cross = 0) { // ten frames: a in one colour, b in another, last `cross` crossed out
    const n = a + b, f = Math.max(1, Math.ceil(n / 10)); let s = '';
    for (let q = 0; q < f; q++) for (let i = 0; i < 10; i++) {
      const x = 4 + (i % 5) * 36 + q * 196, y = 4 + Math.floor(i / 5) * 36, k = q * 10 + i;
      s += `<rect x="${x}" y="${y}" width="36" height="36" fill="#fff" stroke="${K}" stroke-width="2"/>`;
      if (k < n) { s += `<circle cx="${x + 18}" cy="${y + 18}" r="12" fill="${k < a ? A : B}"/>`;
        if (k >= n - cross) s += `<path d="M${x + 6} ${y + 6}l24 24m0-24l-24 24" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`; }
    }
    return svg(f * 196 - 8, 80, s, 'ten frame');
  },
  blocks(h, t, o) {
    let s = '', x = 4;
    for (let i = 0; i < h; i++) { s += `<rect x="${x}" y="4" width="70" height="70" fill="#f4b52e" stroke="${K}" stroke-width="2"/>`;
      for (let j = 1; j < 10; j++) s += `<path d="M${x + j * 7} 4v70M${x} ${4 + j * 7}h70" stroke="${K}" stroke-width=".6"/>`; x += 78; }
    for (let i = 0; i < t; i++) { s += `<rect x="${x}" y="4" width="10" height="70" fill="${B}" stroke="${K}" stroke-width="1.5"/>`;
      for (let j = 1; j < 10; j++) s += `<path d="M${x} ${4 + j * 7}h10" stroke="${K}" stroke-width=".8"/>`; x += 15; }
    x += 6; for (let i = 0; i < o; i++) s += `<rect x="${x + (i % 2) * 15}" y="${62 - Math.floor(i / 2) * 14}" width="11" height="11" fill="${A}" stroke="${K}" stroke-width="1.5"/>`;
    return svg(x + (o ? 32 : 0), 78, s, `${h ? h + ' hundreds, ' : ''}${t} tens and ${o} ones`);
  },
  line(from, to, start, jumps, step) { // number line with hops
    const n = to - from, w = 420, X = v => 16 + (v - from) * (w - 32) / n; let s = `<path d="M8 60H${w - 8}" stroke="${K}" stroke-width="3"/>`;
    for (let v = from; v <= to; v++) if (n <= 22 || v % 5 === 0) s += `<path d="M${X(v)} 54v12" stroke="${K}" stroke-width="2"/>` + (n <= 12 || v % 5 === 0 || v === start ? `<text x="${X(v)}" y="82" text-anchor="middle" font-size="15" fill="${K}">${v}</text>` : '');
    let v = start; for (let i = 0; i < jumps; i++) { const z = v + step; s += `<path d="M${X(v)} 54Q${(X(v) + X(z)) / 2} 14 ${X(z)} 54" fill="none" stroke="${A}" stroke-width="3"/>`; v = z; }
    return svg(w, 90, s + `<circle cx="${X(start)}" cy="60" r="6" fill="${B}"/>`, 'number line');
  },
  clock(h, m) {
    let s = `<circle cx="80" cy="80" r="74" fill="#fff" stroke="${K}" stroke-width="5"/>`;
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; s += `<text x="${80 + 57 * Math.sin(a)}" y="${86 - 57 * Math.cos(a)}" text-anchor="middle" font-size="17" font-weight="700" fill="${K}">${i}</text>`; }
    const hand = (deg, len, w, c) => `<path d="M80 80L${80 + len * Math.sin(deg * Math.PI / 180)} ${80 - len * Math.cos(deg * Math.PI / 180)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    return svg(160, 160, s + hand(h * 30 + m / 2, 30, 8, A) + hand(m * 6, 44, 5, B) + `<circle cx="80" cy="80" r="6" fill="${K}"/>`, 'clock');
  },
  coins(list, show = true) {
    const R = {1: [22, '#c98246'], 5: [25, '#b9c0c9'], 10: [20, '#cfd5dc'], 25: [29, '#c3cad2']}; let x = 4, s = '';
    for (const c of list) { const [r, f] = R[c]; x += r; s += `<circle cx="${x}" cy="34" r="${r}" fill="${f}" stroke="${K}" stroke-width="2.5"/><circle cx="${x}" cy="34" r="${r - 4}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>` + (show ? `<text x="${x}" y="40" text-anchor="middle" font-size="16" font-weight="700" fill="${K}">${c}¢</text>` : ''); x += r + 6; }
    return svg(x, 68, s, 'coins');
  },
  shape(k) {
    const o = `fill="#f4b52e" stroke="${K}" stroke-width="4" stroke-linejoin="round"`, poly = n => { let p = ''; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; p += `${70 + 56 * Math.cos(a)},${70 + 56 * Math.sin(a)} `; } return `<polygon points="${p}" ${o}/>`; };
    const S = {circle: `<circle cx="70" cy="70" r="54" ${o}/>`, triangle: poly(3), square: `<rect x="22" y="22" width="96" height="96" ${o}/>`, rectangle: `<rect x="6" y="36" width="128" height="68" ${o}/>`, pentagon: poly(5), hexagon: poly(6),
      cube: `<path d="M20 48h70v70H20zM20 48l28-26h70L90 48zM90 48l28-26v70l-28 26z" ${o}/>`, sphere: `<circle cx="70" cy="70" r="54" ${o}/><path d="M16 70q54 28 108 0" fill="none" stroke="${K}" stroke-width="3"/><ellipse cx="50" cy="46" rx="14" ry="9" fill="#fff" opacity=".6"/>`,
      cone: `<path d="M70 12L116 108Q70 134 24 108Z" ${o}/><path d="M24 108Q70 84 116 108" fill="none" stroke="${K}" stroke-width="3" stroke-dasharray="6 5"/>`, cylinder: `<path d="M26 34v76q44 26 88 0V34" ${o}/><ellipse cx="70" cy="34" rx="44" ry="16" ${o}/>`};
    return svg(140, 140, S[k], 'a shape');
  },
  parts(n, on) { // circle cut into n equal parts
    let s = ''; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n - Math.PI / 2, b = a + 2 * Math.PI / n; s += `<path d="M70 70L${70 + 58 * Math.cos(a)} ${70 + 58 * Math.sin(a)}A58 58 0 ${n === 1 ? 1 : 0} 1 ${70 + 58 * Math.cos(b)} ${70 + 58 * Math.sin(b)}Z" fill="${i < on ? A : '#fff'}" stroke="${K}" stroke-width="4"/>`; }
    return svg(140, 140, s, `circle in ${n} equal parts`);
  },
};

/* ---------- questions ---------- */
export function makeQuestion(skill, rate, rnd = Math.random) {
  const lv = Math.max(1, Math.min(SKILLS[skill].max, Math.floor(rate))), frac = rate - Math.floor(rate);
  const R = (a, b) => a + Math.floor(rnd() * (b - a + 1)), one = a => a[R(0, a.length - 1)];
  const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const near = (n, big) => { const s = new Set([n]), d = big ? [1, -1, 10, -10, 2, -2, 9, 11] : [1, -1, 2, -2, 3, -3, 4]; for (const x of shuf(d.slice(0, 4)).concat(d.slice(4))) { if (s.size === 4) break; if (n + x >= 0) s.add(n + x); } let k = 1; while (s.size < 4) s.add(n + 4 + k++); return [...s].sort((a, b) => a - b); };
  // num(): a number answer. Later in a level it becomes a type-it-in question.
  const num = (o, big) => ({type: frac >= .66 && lv > 1 ? 'pad' : 'pick', choices: near(o.answer, big), ...o});
  const q = UPPER[skill] ? upperQuestion(skill, lv, frac, R) : GEN[skill]({lv, R, one, shuf, num});
  q.choices = q.choices.map(String); q.answer = String(q.answer);
  return {skill, level: lv, showHint: frac < .34 && !!q.hint && !q.noEarly, ...q};
}
const NAMES = ['Mia', 'Leo', 'Asha', 'Sam', 'Tara', 'Ben'], THINGS = ['apples', 'shells', 'stickers', 'marbles', 'berries', 'rocks'];
const GEN = {
  count({lv, R, one, num}) {
    if (lv <= 3) { const n = lv === 1 ? R(1, 5) : lv === 2 ? R(5, 10) : R(11, 20);
      return num({text: 'How many dots?', pic: lv === 3 ? pics.frame(n) : pics.dots(n), answer: n, hint: lv === 3 ? pics.frame(10, n - 10) : pics.frame(n), noEarly: true, tell: `There are ${n}.`, hintSay: 'Touch each dot as you count.'}); }
    const step = lv === 4 ? 1 : one([2, 5, 10]), a = lv === 4 ? R(8, 115) : step * R(1, 8), gap = R(1, 3), s = [0, 1, 2, 3].map(i => a + i * step), ans = s[gap];
    return num({text: s.map((v, i) => i === gap ? '__' : v).join(', '), say: 'Which number is missing?', ask: 'Which number is missing?', answer: ans, hint: pics.line(a - step, a + 4 * step, a, 3, step), hintSay: step === 1 ? 'Count up by one.' : `Count up by ${step}s.`, tell: `The missing number is ${ans}.`}, step === 10);
  },
  compare({lv, R, one}) {
    const m = [0, 9, 10, 20, 99, 999][lv], lo = [0, 1, 0, 5, 11, 101][lv]; let a = R(lo, m), b; do b = lv >= 4 && R(0, 1) ? Math.max(lo, Math.min(m, a + one([-10, 10, 1, -1, 9, -9]))) : R(lo, m); while (b === a);
    const more = R(0, 1), ans = more ? Math.max(a, b) : Math.min(a, b);
    const h = lv === 1 ? `<div class="two">${pics.dots(a)}${pics.dots(b, B)}</div>` : lv <= 3 ? `<div class="two">${pics.frame(a)}${pics.frame(b)}</div>` : `<div class="two">${[a, b].map(v => pics.blocks(Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10)).join('')}</div>`;
    return {type: 'pick', text: `${a}  or  ${b}`, ask: more ? 'Which number is greater?' : 'Which number is less?', say: `Which is ${more ? 'greater' : 'less'}, ${a} or ${b}?`, pic: lv === 1 ? h : '', choices: [a, b], answer: ans, hint: h, noEarly: lv === 1, hintSay: lv >= 4 ? 'Look at the biggest blocks first.' : 'Match them up. Which has extra?', tell: `${ans} is ${more ? 'greater' : 'less'}.`};
  },
  add({lv, R, one, num}) {
    let a, b;
    if (lv === 3) { a = R(1, 9); return num({text: `${a} + __ = 10`, say: `${a} plus what makes 10?`, answer: 10 - a, hint: pics.frame(a), hintSay: 'Count the empty boxes.', tell: `${a} + ${10 - a} = 10`}); }
    if (lv === 5) { const x = R(1, 9), y = R(0, 1) ? 10 - x : R(1, 6), z = R(1, 7), s = x + y + z; return num({text: `${x} + ${y} + ${z}`, say: `What is ${x} plus ${y} plus ${z}?`, answer: s, hint: pics.frame(x + y, z), hintSay: `Start with ${x} + ${y}. That is ${x + y}.`, tell: `${x} + ${y} + ${z} = ${s}`}); }
    if (lv === 1) { a = R(1, 4); b = R(1, 5 - a); } else if (lv === 2) { a = R(2, 8); b = R(1, 10 - a); } else if (lv === 4) { a = R(4, 9); b = R(11 - a, 9); }
    else if (lv === 6) { a = R(2, 8) * 10 + R(1, 7); b = R(1, 9 - a % 10); } else if (lv === 7) { a = R(1, 6) * 10 + R(1, 9); b = R(1, 9 - Math.floor(a / 10)) * 10; }
    else if (lv === 8) { a = R(1, 5) * 10 + R(1, 6); b = R(1, 9 - Math.floor(a / 10)) * 10 + R(1, 9 - a % 10); } else { a = R(1, 5) * 10 + R(4, 9); b = R(1, 8 - Math.floor(a / 10)) * 10 + R(10 - a % 10, 9); }
    const s = a + b, big = lv >= 6;
    return num({text: `${a} + ${b}`, say: `What is ${a} plus ${b}?`, answer: s, tell: `${a} + ${b} = ${s}`,
      hint: big ? `<div class="two">${pics.blocks(0, Math.floor(a / 10), a % 10)}${pics.blocks(0, Math.floor(b / 10), b % 10)}</div>` : pics.frame(a, b),
      hintSay: big ? (lv === 9 ? 'Add the ones first. Trade 10 ones for a ten.' : 'Add the tens, then the ones.') : lv === 4 ? `Fill up to 10 first. ${a} needs ${10 - a}.` : 'Count all the circles.'}, big);
  },
  sub({lv, R, num}) {
    let a, b;
    if (lv === 4) { const w = R(6, 18), p = R(Math.max(1, w - 9), Math.min(9, w - 1)); return num({text: `${p} + __ = ${w}`, say: `${p} plus what makes ${w}?`, answer: w - p, hint: pics.line(0, 20, p, w - p, 1), hintSay: `Hop from ${p} to ${w}. Count the hops.`, tell: `${p} + ${w - p} = ${w}`}); }
    if (lv === 1) { a = R(2, 5); b = R(1, a - 1); } else if (lv === 2) { a = R(5, 10); b = R(1, a - 1); } else if (lv === 3) { a = R(11, 18); b = R(a - 9, 9); }
    else if (lv === 5) { a = R(2, 9) * 10 + R(2, 9); b = R(1, a % 10); } else if (lv === 6) { a = R(3, 9) * 10 + R(0, 9); b = R(1, Math.floor(a / 10) - 1) * 10; }
    else if (lv === 7) { a = R(3, 9) * 10 + R(2, 9); b = R(1, Math.floor(a / 10) - 1) * 10 + R(1, a % 10); } else { a = R(3, 9) * 10 + R(0, 7); b = R(1, Math.floor(a / 10) - 1) * 10 + R(a % 10 + 1, 9); if (b >= a) b -= 10; }
    const d = a - b;
    return num({text: `${a} − ${b}`, say: `What is ${a} take away ${b}?`, answer: d, tell: `${a} − ${b} = ${d}`, hint: lv >= 5 ? pics.blocks(0, Math.floor(a / 10), a % 10) : pics.frame(a, 0, b),
      hintSay: lv >= 5 ? (lv === 8 ? `You need more ones. Trade a ten for 10 ones, then take away ${b}.` : `Start with ${a}. Take away ${b}.`) : 'Count the circles with no cross.'}, lv >= 5);
  },
  place({lv, R, one, num}) {
    if (lv === 1) { const o = R(1, 9); return num({text: `10 + ${o}`, say: `What is 10 and ${o} more?`, answer: 10 + o, hint: pics.frame(10, o), hintSay: 'One full ten, and some more.', tell: `10 + ${o} = ${10 + o}`}); }
    if (lv === 2) { const t = R(2, 9), o = R(1, 9), n = t * 10 + o; const c = [...new Set([n, o * 10 + t, n + 10, n - 10, n + 1, t + o])].slice(0, 4); return {type: 'pick', text: 'What number is this?', pic: pics.blocks(0, t, o), choices: c.sort((a, b) => a - b), answer: n, hintSay: `Count the tens: ${t} tens is ${t * 10}. Then the ones.`, hint: pics.blocks(0, t, o), noEarly: true, tell: `${t} tens and ${o} ones is ${n}.`}; }
    if (lv === 3) { const m = R(0, 1), n = R(12, 88), a = m ? n + 10 : n - 10; return num({text: `10 ${m ? 'more' : 'less'} than ${n}`, answer: a, hint: pics.blocks(0, Math.floor(n / 10), n % 10), hintSay: m ? 'Add one more ten stick.' : 'Take away one ten stick.', tell: `10 ${m ? 'more' : 'less'} than ${n} is ${a}.`}, true); }
    if (lv === 4) { let t = R(1, 9), o = R(1, 9); if (t === o) o = t % 9 + 1; const w = R(0, 1), d = w ? t : o, a = w ? t * 10 : o; return {type: 'pick', text: `${t * 10 + o}`, ask: `How much is the ${d} worth?`, say: `In ${t * 10 + o}, how much is the ${d} worth?`, choices: [t, o, t * 10, o * 10].sort((x, y) => x - y), answer: a, hint: pics.blocks(0, t, o), hintSay: `${t} tens and ${o} ones.`, tell: `The ${d} is worth ${a}.`}; }
    const h = R(1, 5), t = R(0, 9), o = R(0, 9), n = h * 100 + t * 10 + o; return num({text: 'What number is this?', pic: pics.blocks(h, t, o), answer: n, hint: pics.blocks(h, t, o), noEarly: true, hintSay: 'Count hundreds, then tens, then ones.', tell: `${h} hundreds, ${t} tens and ${o} ones is ${n}.`}, true);
  },
  story({lv, R, one, num}) {
    const n = one(NAMES), t = one(THINGS); let a, b;
    if (lv === 4) { a = R(8, 18); b = R(3, a - 2); let m = one(NAMES); while (m === n) m = one(NAMES); return num({story: 1, text: `${n} has ${a} ${t}. ${m} has ${b}. How many more does ${n} have?`, answer: a - b, hint: pics.line(0, 20, b, a - b, 1), hintSay: `Hop from ${b} to ${a}.`, tell: `${a} − ${b} = ${a - b}`}); }
    const big = lv === 5, join = lv === 1 || (lv !== 2 && R(0, 1));
    if (join) { a = big ? R(12, 45) : lv === 1 ? R(2, 6) : R(5, 9); b = big ? R(11, 40) : lv === 1 ? R(1, 10 - a) : R(3, 9); } else { a = big ? R(35, 90) : lv === 2 ? R(4, 10) : R(11, 18); b = big ? R(11, a - 10) : lv === 2 ? R(1, a - 1) : R(3, 9); }
    const s = join ? a + b : a - b;
    return num({story: 1, text: join ? `${n} has ${a} ${t}. ${n} finds ${b} more. How many ${t} now?` : `${n} has ${a} ${t}. ${n} gives away ${b}. How many are left?`, answer: s,
      hint: big ? `<div class="two">${pics.blocks(0, Math.floor(a / 10), a % 10)}${pics.blocks(0, Math.floor(b / 10), b % 10)}</div>` : join ? pics.frame(a, b) : pics.frame(a, 0, b), hintSay: join ? 'Finding more means adding.' : 'Giving away means taking away.', tell: `${a} ${join ? '+' : '−'} ${b} = ${s}`}, big);
  },
  shapes({lv, R, one, shuf}) {
    const flat = {circle: 0, triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6};
    if (lv === 1 || lv === 4) { const all = lv === 1 ? ['circle', 'triangle', 'square', 'rectangle'] : ['cube', 'sphere', 'cone', 'cylinder'], k = one(all), H = {circle: 'It is round.', triangle: 'It has 3 sides.', square: 'It has 4 sides, all the same.', rectangle: 'It has 2 long sides and 2 short sides.', cube: 'It looks like a block.', sphere: 'It looks like a ball.', cone: 'It has a point at the top.', cylinder: 'It looks like a can.'};
      return {type: 'pick', text: 'What shape is this?', pic: pics.shape(k), choices: shuf(all), answer: k, hintSay: H[k], tell: `It is a ${k}.`}; }
    if (lv === 2) { const k = one(['triangle', 'square', 'rectangle', 'pentagon', 'hexagon']); return {type: 'pick', text: 'How many sides?', pic: pics.shape(k), choices: [3, 4, 5, 6], answer: flat[k], hintSay: 'Trace each straight side with your finger.', tell: `A ${k} has ${flat[k]} sides.`}; }
    const n = one([2, 3, 4]), N = {2: 'one half', 3: 'one third', 4: 'one fourth'}; return {type: 'pick', text: 'How much is colored?', pic: pics.parts(n, 1), choices: Object.values(N), answer: N[n], hintSay: `Count the equal parts. There are ${n}.`, tell: `1 of ${n} equal parts is ${N[n]}.`};
  },
  time({lv, R, one, shuf}) {
    const h = R(1, 12), m = lv === 1 ? 0 : lv === 2 ? 30 : lv === 3 ? one([15, 45]) : R(1, 11) * 5, f = (h, m) => `${h}:${String(m).padStart(2, '0')}`, nx = h % 12 + 1, pv = (h + 10) % 12 + 1;
    const c = [...new Set([f(h, m), f(nx, m), f(pv, m), f(h, (m + 30) % 60), f(nx, (m + 15) % 60)])].slice(0, 4);
    return {type: 'pick', text: 'What time is it?', pic: pics.clock(h, m), choices: shuf(c), answer: f(h, m), hintSay: `The short red hand shows the hour. ${lv === 1 ? 'The long hand on 12 means o\u2019clock.' : `The long blue hand points to ${m / 5}. Count by fives.`}`, tell: `It is ${f(h, m)}.`};
  },
  money({lv, R, one, num}) {
    const N = {1: 'penny', 5: 'nickel', 10: 'dime', 25: 'quarter'}, P = {1: 'pennies', 5: 'nickels', 10: 'dimes', 25: 'quarters'};
    if (lv === 1) { const c = one([1, 5, 10, 25]); return {type: 'pick', text: `How many cents is a ${N[c]}?`, pic: pics.coins([c], false), choices: [1, 5, 10, 25], answer: c, hint: pics.coins([1, 5, 10, 25]), hintSay: 'Penny 1, nickel 5, dime 10, quarter 25.', tell: `A ${N[c]} is ${c}¢.`}; }
    if (lv === 4) { const p = R(1, 9) * 10 + one([0, 5]); return num({text: `You have $1.00. A toy costs ${p}¢. How many cents back?`, story: 1, say: `You have one dollar. A toy costs ${p} cents. How many cents do you get back?`, answer: 100 - p, hint: pics.line(0, 100, p, (100 - p) / 5, 5), hintSay: `Count up by fives from ${p} to 100.`, tell: `100 − ${p} = ${100 - p}`}, true); }
    const l = lv === 2 ? Array(R(2, 6)).fill(one([1, 5, 10])) : [...Array(R(0, 2)).fill(25), ...Array(R(1, 2)).fill(10), ...Array(R(0, 2)).fill(5), ...Array(R(1, 3)).fill(1)], s = l.reduce((a, b) => a + b, 0);
    return num({text: 'How many cents?', pic: pics.coins(l), answer: s, hintSay: lv === 2 ? `Count by ${l[0]}s. These are ${P[l[0]]}.` : 'Start with the biggest coin and count on.', tell: `That makes ${s}¢.`}, true);
  },
};
