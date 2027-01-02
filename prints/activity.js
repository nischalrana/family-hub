/* The activity sheet maker: the banner at the top of Printables, the checkboxes, and the pages. puzzles.js draws the puzzles.
   Nothing about a sheet is saved or sent. Only the ticked boxes are remembered, on this device. */
import {kids, local, progress} from '../shared/store.js';
import {SKILLS, STARTS, START_NAMES, openRatings, cap} from '../math/skills.js';
import * as reading from '../reading/logic.js';
import {STORIES} from '../reading/stories.js';
import * as memory from '../memory/logic.js';
import {COUNTRIES} from '../world/countries.js';
import {setOf} from '../chores/logic.js';
import {themeOf} from '../chores/themes.js';
import {KINDS, GROUPS, newCode, sheet} from './puzzles.js';
import {foot} from './foot.js';
import {mark, printNow} from './file.js';

let H; export const setUp = h => { H = h; };
export const GRADES = ['PreK', 'Kindergarten', ...Object.values(START_NAMES).slice(1)];
const within = (n, a, b) => Math.max(a, Math.min(b, n));

/* ---------- how hard ---------- */
// The grade, 1 to 6, that a child's Math Quest ratings are closest to: most of that grade's starting points are reached.
export function mathGrade(r) { let g = 1; Object.values(STARTS).forEach((s, i) => { const k = Object.keys(s); if (k.filter(x => (r[x] || 0) >= Math.min(s[x], Math.floor(s[x]) + .5)).length >= k.length * .6) g = i + 1; }); return g; }
/* Everything a sheet needs to know about one child. ease is -1 easier, 0 matched, 1 harder. Without a child, grade is 0 for PreK to 6 for 5th. */
export function levels(k, ease = 0, grade = 2) {
  if (!k?.id) return {lv: grade, read: grade, rates: {...Object.values(STARTS)[Math.max(0, grade - 1)]}, words: [], places: [], pieces: [], can: Object.keys(KINDS).filter(x => !KINDS[x].from), from: []};
  const saved = {}, p = progress('math', k.id); for (const s in p.skills) if (p.skills[s].rate) saved[s] = p.skills[s].rate;
  const r = openRatings(saved, k.start), math = mathGrade(r), mem = progress('memory', k.id), rd = reading.levelOf(k.id), all = [math, rd]; if (mem.skills.lv?.rate) all.push(within(Math.floor(memory.rateOf(mem, k.start)) - 1, 1, 6));
  // A child who starts at "Counting" and has not got past counting to 20 or level 1 stories yet gets PreK pages.
  const small = k.start === 'early' && (r.count || 0) < 3 && rd < 2, lv = small ? 0 : Math.round(all.reduce((a, b) => a + b) / all.length), rates = {}; for (const s in r) rates[s] = within(r[s] + ease, 1, cap(s, r));
  const stories = STORIES.filter(s => reading.readsOf(k.id)[s.id]), words = [...new Set(stories.flatMap(s => reading.words(s.text).filter(w => w.hi).map(w => w.w.toLowerCase())))].filter(w => /^[a-z]{3,11}$/.test(w)), seen = progress('world', k.id).skills, places = Object.values(COUNTRIES).filter(c => seen[c.id]?.r > 0);
  const chess = Object.keys(progress('chess', k.id).best).filter(b => b.startsWith('lv.')), pieces = Object.entries({R: '1-1', B: '1-3', Q: '1-5', K: '1-6', N: '1-7'}).filter(x => chess.includes('lv.' + x[1])).map(x => x[0]); if (chess.length && !pieces.length) pieces.push('R');
  const off = setOf(k.id).off, played = {chess: pieces.length, world: places.length > 3, piano: progress('piano', k.id).best.stars}, can = Object.keys(KINDS).filter(x => !KINDS[x].from || (played[KINDS[x].from] && !off.includes(KINDS[x].from)));
  return {lv: within(lv + ease, 0, 6), read: small ? within(ease, 0, 6) : within(rd + ease, 0, 6), rates, words: off.includes('reading') ? [] : words, places: off.includes('world') ? [] : places, pieces, can, math, stories: stories.length, played: !!(p.c.total || stories.length || mem.skills.lv), small};
}

/* ---------- what is on the screen now ---------- */
let opt = {kinds: [], copies: 1, ans: false, grade: 2}; try { opt = {...opt, ...JSON.parse(local.get('fam:activity') || '{}')}; } catch {} opt.kinds = Array.isArray(opt.kinds) ? opt.kinds.filter(k => Object.hasOwn(KINDS, k)) : [];
const keep = p => { Object.assign(opt, p); local.set('fam:activity', JSON.stringify(opt)); };
let who = 'all', ease = 0, any = false, codes = {}, map = null, coming = null; // any: a surprise, whatever is ticked
const fresh = () => { codes = {}; }, code = (id, i) => codes[`${id}.${i}`] ||= newCode();
const NOBODY = {id: '', name: ''}, chosen = () => { const ks = kids(), one = ks.find(k => k.id === who); return who === 'none' || !ks.length ? [NOBODY] : one ? [one] : ks; };
// The country shapes are a large file, so they load only for a child who has found some.
const wants = l => l.some(k => levels(k).can.includes('world'));
const load = () => coming ||= import('../world/map.js').then(m => { map = Object.fromEntries(m.PLACES.map(p => [p[0], {d: p[2], main: p[3]}])); }, () => { map = {}; });
export const open = kid => { who = kid || 'all'; any = false; ease = 0; fresh(); };

/* ---------- paper ---------- */
const art = k => { const own = H.pic('chore-' + k.id), t = themeOf(setOf(k.id).theme); return own ? `<img src="${own}" alt="">` : t.move; };
const head = (k, title, side = '') => `<header class="acttop"><h2>${k.name ? H.esc(k.name) : '<u class="pname"></u>'}</h2><p>${title}</p>${side || (k.id ? `<div class="acthead">${art(k)}</div>` : '')}</header>`;
const wrap = (k, cls, inside) => `<article class="sheet act ${cls}" ${mark('Activity sheet', k.name)} style="--t:${k.id ? themeOf(setOf(k.id).theme).main : '#1c6fa8'}" aria-label="Activity sheet for ${H.esc(k.name || 'any child')}">${inside}</article>`;
const one = (k, s, p, i) => wrap(k, '', `${head(k, 'Activity sheet')}<div class="actgrid">${p.map(a => `<section data-kind="${a.kind}" style="grid-area:${a.at[1] + 1}/${a.at[0] + 1}/span ${a.at[3]}/span ${a.at[2]}"><h3>${a.title}</h3><p>${a.how}</p><div class="actart">${a.html}</div></section>`).join('')}</div>${foot(`Sheet ${s.code}${s.pages.length > 1 ? `, page ${i + 1} of ${s.pages.length}` : ''}`)}`);
const answers = (k, l) => wrap(k, 'actans', `${head(k, 'Answers, for grown-ups', ' ')}${l.map(s => `<section><h3>Sheet ${s.code}</h3><div>${s.pages.flat().filter(a => a.ans).map(a => `<div><b>${a.title}</b>${a.ans.svg ? `<div class="actsol">${a.ans.svg}</div>` : `<p>${a.ans.text}</p>`}</div>`).join('') || '<p>Nothing here needs an answer page.</p>'}</div></section>`).join('')}${foot()}`);
let made = {}; // the last sheets drawn, so a redraw of the screen does not make them again
/* The number on a sheet says which answer page goes with it. So when what is on the sheet changes, it gets a new number too.
   More copies or an answer page leave it as it is. */
let last = {};
const number = (id, what) => { if (last[id] && last[id] !== what) for (const c in codes) if (c.slice(0, c.lastIndexOf('.')) === id) delete codes[c]; last[id] = what; };
function pagesFor(k) { const o = {...levels(k, ease, opt.grade), map}, kinds = any ? [] : opt.kinds.filter(x => o.can.includes(x)), id = k.id || 'none', away = setOf(id).off, can = o.can.filter(x => !(x === 'math' && away.includes('math'))), what = JSON.stringify([kinds, o.lv, o.read, o.rates, o.words, o.places.map(c => c.id), o.pieces, can]); number(id, what);
  const list = Array.from({length: opt.copies}, (_, i) => code(id, i)), key = list + what;
  if (made[id]?.key !== key) made[id] = {key, sheets: list.map(c => sheet(c, kinds, o, can))}; const l = made[id].sheets, out = l.flatMap((s, i) => s.pages.map((p, j) => ({k, i, first: !j, html: one(k, s, p, j)})));
  if (opt.ans) { const per = l[0].pages.length > 1 ? 1 : 2; for (let i = 0; i < l.length; i += per) out.push({k, html: answers(k, l.slice(i, i + per))}); } return out; }

/* ---------- the banner ---------- */
const paper = (x, y, a, s) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect width="92" height="116" rx="5" fill="#fff" stroke="#1f3a56" stroke-width="2.500"/><rect x="10" y="11" width="44" height="7" rx="3" fill="#1f3a56"/>${s}</g>`;
const PICTURE = `<svg class="actfan" viewBox="0 0 250 156" aria-hidden="true">${paper(8, 34, -9, '<g fill="none" stroke="#1c6fa8" stroke-width="4" stroke-linecap="round"><path d="M14 34h64M14 34v62M14 104h50M78 34v70M30 34v18h18M46 104V88H30V68M64 52v18H48M64 88h14"/></g>')}${paper(146, 18, 9, '<g stroke="#1f3a56" stroke-width="3" fill="none"><path d="M36 34v60M58 34v60M16 54h60M16 74h60"/></g><circle cx="26" cy="44" r="6" fill="none" stroke="#d62839" stroke-width="3.500"/><path d="M42 59l10 10m0-10L42 69M62 79l10 10m0-10L62 89" stroke="#1c6fa8" stroke-width="3.500"/>')}${paper(78, 14, 0, '<g stroke="#1f3a56" stroke-width="2.500" stroke-linejoin="round"><circle cx="46" cy="60" r="21" fill="#ffc72c"/><path fill="#ffc72c" d="M29 48l-3-19 16 11zM63 48l3-19-16 11z"/><path fill="none" d="M40 68q6 5 12 0"/></g><circle cx="38" cy="57" r="3" fill="#1f3a56"/><circle cx="54" cy="57" r="3" fill="#1f3a56"/><path d="M12 96h68M12 105h44" stroke="#b9c7d3" stroke-width="4" stroke-linecap="round"/>')}</svg>`;
export function banner() { const ks = kids(), go = (id, n, alt = '') => `<button class="btn ${alt}" id="act-go-${id || 'none'}" data-a="surprise" data-k="${H.esc(id)}">${n}</button>`;
  return `<section class="acthero" aria-labelledby="acth">${PICTURE}<div><h2 id="acth">A million printables with one click</h2><p><b>Each printable is different.</b> Coloring, mazes, math, word games and more, mixed fresh every time${ks.length ? ` and matched to ${ks.length > 1 ? 'each child' : H.esc(ks[0].name)}'s level` : ''}.</p>
  <div class="quick">${ks.length ? ks.map(k => go(k.id, `Print one for ${H.esc(k.name)}`)).join('') + (ks.length > 1 ? go('all', ks.length > 2 ? 'Print one each' : 'Print both') : '') : go('none', 'Print a surprise sheet')}<button class="btn alt" id="prc-activity" data-a="sheet" data-s="activity">Choose what goes on it</button></div></div></section>`; }

/* ---------- the maker ---------- */
const picks = (name, title, list, on) => `<fieldset><legend>${title}</legend><div class="picks">${list.map(([v, n], i) => `<label class="pick"><input type="radio" id="ac-${name}-${i}" name="ac-${name}" value="${H.esc(v)}" data-c="activity" data-n="${name}" ${String(on) === String(v) ? 'checked' : ''}><span class="tag plain">${H.esc(n)}</span></label>`).join('')}</div></fieldset>`;
function why(k) { const o = levels(k, 0, opt.grade); if (!k.id) return ''; const words = []; if (o.words.length > 5) words.push(`words from ${o.stories} ${o.stories === 1 ? 'story' : 'stories'} read`); if (o.places.length > 3) words.push(`${o.places.length} countries found`); if (o.pieces.length) words.push('chess'); if (o.can.includes('notes')) words.push('piano');
  return `<li><b>${H.esc(k.name)}:</b> ${o.small ? 'PreK level' : `math about ${GRADES[o.math]}, reading about ${GRADES[within(o.read, 1, 6)]}`}${words.length ? `, with ${words.join(', ')}` : ''}${o.played ? '' : '. Starting level, until some games are played'}</li>`; }
export function screen() { const ks = kids(), l = chosen(), none = !l[0].id;
  if (!map && wants(l)) { load().then(() => H.render()); return '<p role="status">Making the sheets…</p>'; }
  const can = new Set(l.flatMap(k => levels(k).can)), ticked = any ? [] : opt.kinds.filter(k => can.has(k)), sets = l.map(k => pagesFor(k)), count = sets.flat().length;
  return `<div class="quick actgo"><button type="button" class="btn" id="acnew" data-a="actnew">Make ${count > 1 ? 'new ones' : 'a new one'}</button><button type="button" class="btn alt" id="prprint" data-a="print">Print${count > 1 ? ` ${count} pages` : ''}</button></div><div class="shpage actpage"><form class="shopts">
  ${ks.length ? picks('who', 'Who', [...(ks.length > 1 ? [['all', ks.length > 2 ? 'Everyone' : 'Both']] : []), ...ks.map(k => [k.id, k.name]), ['none', 'Another child']], none ? 'none' : l.length > 1 ? 'all' : l[0].id) : ''}
  ${none ? picks('grade', 'Level', GRADES.map((g, i) => [i, g]), opt.grade) : picks('ease', 'Level', [[-1, 'Easier'], [0, 'Just right'], [1, 'Harder']], ease)}
  <fieldset class="actkinds"><legend>What goes on it</legend><p class="none" id="actsay">${ticked.length ? `${ticked.length} chosen.` : 'Nothing ticked, so it is a surprise mix.'}</p>${Object.entries(GROUPS).map(([g, n]) => { const x = Object.keys(KINDS).filter(k => KINDS[k].g === g && can.has(k)); return x.length ? `<div><b>${n}</b>${x.map(k => `<label class="plopt"><input type="checkbox" id="ac-k-${k}" data-c="activity" data-n="kind" value="${k}" ${ticked.includes(k) ? 'checked' : ''}>${KINDS[k].n}</label>`).join('')}</div>` : ''; }).join('')}${ticked.length ? '<button type="button" class="btn alt" id="acclear" data-a="actclear">Clear, and surprise me</button>' : ''}</fieldset>
  ${picks('copies', l.length > 1 ? 'Different sheets for each child' : 'How many different sheets', [1, 2, 3, 5].map(n => [n, n]), opt.copies)}
  <label class="plopt"><input type="checkbox" id="ac-ans" data-c="activity" data-n="ans" ${opt.ans ? 'checked' : ''}>Add an answer page</label>
  ${none ? '' : `<details><summary>How the level is set</summary><ul class="actwhy">${l.map(why).join('')}</ul><p>It follows Math Quest, Story Trail and Memory Mountain, so sheets get harder as your child does.</p></details>`}<p class="none">Use Letter paper at 100% scale. Then cut along the dashed lines for an 8 x 10 frame.</p></form>
  <div class="shviews">${sets.flat().map(({k, i, first, html}) => `<div class="shview">${count > 1 ? `<h2>${H.esc(k.name || 'Any child')}${i == null ? ', answers' : opt.copies > 1 ? `, sheet ${i + 1}` : ''}</h2>` : ''}<div class="shfit">${html}</div><p class="shfull" role="status" hidden>There is more here than fits on one page.</p>${count > 1 && first ? `<button class="btn alt" id="ac-one-${H.esc(k.id || 'none')}-${i}" data-a="actnew" data-k="${H.esc(k.id || 'none')}" data-i="${i}" aria-label="Change sheet ${i + 1} for ${H.esc(k.name || 'any child')}">Change this one</button>` : ''}</div>`).join('')}</div></div>`; }

const say = t => { const e = document.querySelector('#live'); if (e) e.textContent = t; };
const FONTS = ['600 20px "Baloo 2"', '800 20px "Baloo 2"', '400 20px Andika', '700 20px Andika'];
export const ACT = {
  // One click: a new sheet, straight to the printer. The sheet stays on the screen behind the print window.
  surprise: async d => { open(d.k); any = true; const l = chosen(); await Promise.all([wants(l) && load(), ...FONTS.map(f => document.fonts.load(f).catch(() => {}))]); H.sheet('activity'); requestAnimationFrame(() => setTimeout(() => { if (document.querySelector('#paper .act')) printNow(); }, 60)); },
  actnew: d => { if (d.k) codes[`${d.k}.${d.i}`] = newCode(); else fresh(); H.render(); say('New sheet made.'); },
  actclear: () => { keep({kinds: []}); any = false; fresh(); H.render(); },
};
export const CHG = {activity: e => { const v = e.value, n = e.dataset.n; if (n === 'who') who = v; else if (n === 'ease') ease = +v; else if (n === 'grade') keep({grade: +v}); else if (n === 'copies') keep({copies: +v}); else if (n === 'ans') keep({ans: e.checked});
  else { const now = (any ? [] : opt.kinds).filter(k => k !== v); any = false; keep({kinds: e.checked ? [...now, v] : now}); } H.render(); }};
