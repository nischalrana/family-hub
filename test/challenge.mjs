// Checks the Math Quest Challenge: every answer is worked out again here, apart from the code that wrote the question.
import {TOPICS, TOP, challengeQuestion, ratings, ready, nextTopic, standings, prime} from '../math/challenge.js';
import {sameAnswer, spoken, openRatings, nextRating} from '../math/skills.js';
let bad = 0, n = 0; const fail = (...x) => { if (bad++ < 25) console.log(...x); }, ok = (m, v, ...x) => { if (!v) fail('FAIL', m, ...x); };
const calc = t => { const x = t.replace(/,(?=\d{3})/g, '').replace(/(\d+) (\d+)\/(\d+)/g, '($1+$2/$3)').replace(/(\d+)\/(\d+)/g, '($1/$2)').replace(/\$/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\[/g, '(').replace(/\]/g, ')'); return /^[\d+\-*/(). ]+$/.test(x) ? Function('return ' + x)() : null; };
const near = (a, b) => Math.abs(a - b) < 1e-9, big = {feet: 12, yards: 3, pounds: 16, gallons: 4, meters: 100, kilometers: 1000, kilograms: 1000, liters: 1000}, nums = t => (t.match(/[\d.]+/g) || []).map(Number), mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
// Lines of symmetry, by really folding the drawn shape along every line through its middle and a corner or the middle of a side.
function folds(p) { const c = [0, 1].map(i => p.reduce((a, x) => a + x[i], 0) / p.length), seen = new Set(); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; for (const q of [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]]) { const g = Math.atan2(q[1] - c[1], q[0] - c[0]), flip = p.map(([x, y]) => { const r = Math.hypot(x - c[0], y - c[1]), t = 2 * g - Math.atan2(y - c[1], x - c[0]); return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; });
  if (flip.every(f => p.some(x => Math.hypot(f[0] - x[0], f[1] - x[1]) < 3))) seen.add(Math.round((g * 180 / Math.PI + 360) % 180 / 3) % 60); } }); return seen.size; }
// What the answer should be, read from the words of the question.
function solve(topic, lv, q) { const t = q.text, a = q.answer, N = nums(t.replace(/,(?=\d{3})/g, '')); let m;
  if (topic === 'factor' && lv === 1) return q.choices.filter(c => /factor/.test(t) ? N[0] % c === 0 : c % N[0] === 0).join();
  if (topic === 'factor' && lv === 2) return q.choices.filter(c => prime(+c) !== /not/.test(t)).join();
  if (topic === 'factor' && lv === 3) { const [w, x, y, z] = N; const r = new Set(); if (y / x === x / w && z / y === y / x) r.add(z * z / y); else if (z - y - (y - x) === y - x - (x - w) && z - y - (y - x) === 1) r.add(z + z - y + 1); else r.add(z * 2 + x - 2 * w); return String([...r][0]); }
  if (m = t.match(/^Round ([\d.]+)$/)) { const u = {'whole number': 0, tenth: 1, hundredth: 2}[q.ask.replace('To the nearest ', '')], d = m[1].replace('.', ''), cut = m[1].split('.')[1].length - u, k = 10 ** cut; return (Math.floor(+d / k + .5) / 10 ** u).toFixed(u); }
  if (topic === 'units' && lv === 1) { m = t.match(/^(\d+) (\w+)(?: and (\d+))?/); return String(m[1] * big[m[2]] + +(m[3] || 0)); }
  if (topic === 'units' && lv === 2) { const h = t.match(/\d+:\d\d/g).map(mins), wrap = x => (x + 1440) % 720; if (h.length === 2) return String(wrap(h[1] - h[0])); const len = +(t.match(/(\d+) hour/)?.[1] || 0) * 60 + +(t.match(/(\d+) minutes/)?.[1] || 0); return q.choices.filter(c => wrap(mins(c)) === wrap(h[0] + len)).join(); }
  if (topic === 'units' && lv === 3) return N[0] / big[q.ask.match(/How many (\w+)/)[1]];
  if (topic === 'units') { const p = [...q.pic.matchAll(/font-size="18"[^>]*>(\d+)</g)].map(x => +x[1]); return p[0] * p[2] * p[3] + p[1] * p[3] * p[4]; } // the numbers drawn on the boxes: across, across, high, deep, high
  if (topic === 'grid' && lv === 1) return String(folds(q.pic.match(/points="([^"]+)"/)[1].split(' ').map(p => p.split(',').map(Number))));
  if (topic === 'grid' && lv === 2) return a;
  if (topic === 'grid' && lv === 3) { const at = {}; const c = [...q.pic.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)], l = [...q.pic.matchAll(/font-size="17"[^>]*>(\w)</g)]; c.forEach((x, i) => at[l[i][1]] = `(${(x[1] - 30) / 22}, ${8 - (x[2] - 8) / 22})`); return (m = t.match(/point (\w)\?/)) ? at[m[1]] : Object.keys(at).filter(k => t.includes(at[k])).join(); }
  if (topic === 'grid') { if (/A to B/.test(t)) { const c = [...q.pic.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)].map(x => [x[1] / 22, x[2] / 22]); return Math.abs(c[0][0] - c[1][0]) + Math.abs(c[0][1] - c[1][1]); } return Math.abs(N[0] - N[2]) + Math.abs(N[1] - N[3]); }
  if (topic === 'solve') { const f = t.match(/\d+\/\d+/g)?.map(calc), w = nums(t.replace(/\.(?=\s|$)/g, ''));
    if (/necklace/.test(t)) return Math.floor((w[0] * w[1] + w[2]) / w[3]); if (/rolls/.test(t)) return Math.ceil((w[0] * w[1] + w[2]) / w[3]); if (/pages/.test(t)) return w[0] + w[0] * w[1]; if (/rope/.test(t)) return w[0] * w[1] - w[2]; if (f) return 1 - f[0] - f[1]; const s = w[0] * w[1] + w[2] * w[3]; return /change/.test(t) ? w[4] - s : s; }
  return calc(t); }
for (const k in TOPICS) { ok('level names', TOPICS[k].levels.length === TOP); for (let lv = 1; lv <= TOP; lv++) { const types = new Set(), kinds = new Set(); for (let i = 0; i < 2500; i++) { const q = challengeQuestion(k, lv + Math.random() * .99), e = []; n++; types.add(q.type); kinds.add(q.text + q.pic + q.choices);
  const want = solve(k, lv, q), v = calc(q.answer); if (want == null) e.push('not checked'); else if (typeof want === 'number' ? !near(want, v) : !sameAnswer(want, q.answer)) e.push('wrong answer, should be ' + want);
  if (q.choices.filter(c => sameAnswer(c, q.answer)).length !== 1 || !q.choices.includes(q.answer)) e.push('one right choice'); if (new Set(q.choices).size !== 4) e.push('four choices');
  if (/NaN|undefined|Infinity|\/0\b/.test(JSON.stringify(q)) || q.choices.some(c => /^-|\.\d{4}/.test(c))) e.push('bad text'); if (!q.hintSay || !q.tell) e.push('no help'); if (q.type === 'pad' && q.answer.replace(',', '').length > 8) e.push('too long to type');
  if (q.type === 'pad' && /\./.test(q.answer) && !q.dot) e.push('no point key'); if (q.type === 'pad' && !/^[\d.,/ ]+$/.test(q.answer)) e.push('cannot be typed'); if (/\d\/\d|[×÷]|__/.test(spoken(q.say || q.text).replace(/\d+\/(\d+)/g, (m, d) => d > 12 && d < 100 ? '' : m)) && !/, __/.test(q.text)) e.push('not read well');
  for (const w of q.tell.replace(/\$/g, '').split(/, and |, so |, or |, then |\. | and (?=\d+ × )|\.$/).filter(x => / = /.test(x))) { const c = w.replace(/^So /, '').replace(/ (cubic )?[a-z]+$/, '').replace(/^.*: /, '').split(' = ').map(calc); if (c.includes(null)) { if (!/ R /.test(w)) e.push('explanation not checked: ' + w); } else if (!near(c[0], c.at(-1))) e.push('explanation: ' + w); }
  if (!/__|more|lines? of symmetry|Next is/.test(q.tell) && !q.tell.replace(/\$/g, '').includes(q.answer)) { const last = q.tell.match(/(\d+ )?\d+\/\d+(?=\D*$)/); if (!last || !sameAnswer(last[0], q.answer)) e.push('explanation never says the answer'); }
  if (e.length) fail(k, lv, e.join('; '), '|', q.text, '|', q.choices.join('  '), '| =', q.answer, '|', q.tell); }
  ok(`${k} ${lv} can be tapped`, types.has('pick')); ok(`${k} ${lv} has enough different questions`, kinds.size > 7, kinds.size); } }
// Its levels stay apart from the usual ones.
ok('starts', ratings({}, 'fourth').factor === 1 && ratings({}, 'fifth').factor === 3 && ratings({factor: {rate: 2.4}}, 'fifth').factor === 2.4);
ok('who sees it', ready('third', {}) && ready('fourth', {}) && !ready('early', openRatings({}, 'early')) && !ready('first', openRatings({}, 'first')) && ready('first', {mul: 5}) && !ready('second', {mul: 4.9}));
{ const at = {}, seen = {}; for (let i = 0; i < 600; i++) { const k = nextTopic(at); at[k] = i + 1; seen[k] = (seen[k] || 0) + 1; } ok('every topic comes up', Object.keys(TOPICS).every(k => seen[k] > 60), seen); }
{ let r = 1; for (let i = 0; i < 80; i++) r = nextRating(r, {right: true, ms: 4000, seen: 99, max: TOP + .99}); const s = standings({factor: {r: 80, t: 80, rate: r}}); ok('the top can be reached', s.length === 1 && s[0].boxes.every(b => b === 'on') && !s[0].level, s); }
console.log(n, 'challenge questions,', bad, 'bad'); process.exit(bad ? 1 : 0);
