/* Country Quest: which country comes next, and which names to choose from. No screens here, so it can be tested.
   Progress uses the hub's usual slices: skills.lv is the child's level, and skills.<code> is one country, where
   rate counts first-try right answers in a row (0 to 3) and at is when it was last asked.
   The capitals mode keeps its own: skills['cap-lv'] and skills['cap-<code>'], so it never moves the level for countries. */
import {COUNTRIES, LEVELS} from './countries.js';
import {CAPITALS} from './capitals.js';
import {nextRating} from '../math/skills.js';
export const ALL = Object.values(COUNTRIES);
export const levelOf = (skills, start) => skills.lv?.rate || (start === 'early' ? 1 : ['third', 'fourth', 'fifth'].includes(start) ? 3 : 2);
export const found = skills => ALL.filter(c => skills[c.id]?.r > 0).length;
export const nextLevel = (lv, o) => nextRating(lv, {...o, max: LEVELS + .99});
const roll = (list, weight, rnd) => { let n = rnd() * list.reduce((a, x) => a + weight(x), 0); return list.find(x => (n -= weight(x)) < 0) || list.at(-1); };

// New countries first, then ones that were missed. Countries a child knows well still return now and then, so it never runs out.
export function pick(skills, lv, recent = [], rnd = Math.random, from = ALL) {
  const L = Math.floor(lv), pool = from.filter(c => c.level <= L && !recent.slice(-8).includes(c.id));
  return roll(pool, c => { const s = skills[c.id]; return !s?.t ? (c.level === L ? 6 : 4) : [5, 2, .8, .3][s.rate || 0]; }, rnd).id;
}
// Early on the wrong names are from far away. Later they are from the same part of the world, then from next door.
export function choices(id, lv, near = [], rnd = Math.random, from = ALL) {
  const c = COUNTRIES[id], L = Math.max(2, Math.floor(lv)), side = x => x.part.replace(' and Asia', ''), out = [c], size = L < 3 && lv < 2 ? 3 : 4;
  while (out.length < size) { const pool = from.filter(x => !out.includes(x) && x.level <= Math.max(L, c.level) + (L > 2 ? 1 : 0));
    out.push(roll(pool, x => L < 3 ? (out.some(y => side(y) === side(x)) ? .05 : 1) : side(x) !== side(c) ? .02 : L > 4 && near.includes(x.id) ? 5 : 1, rnd)); }
  return out.map(x => [rnd(), x.id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
const list = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0];
export const partText = p => p === 'Oceania' ? 'Oceania, in the Pacific Ocean' : p;
// The clue after a first miss. It never names a country that is still one of the choices.
export function clue(id, near, shown) {
  const by = near.filter(n => !shown.includes(n)).sort((a, b) => COUNTRIES[a].level - COUNTRIES[b].level).slice(0, 2);
  return {by, text: `This country is in ${partText(COUNTRIES[id].part)}.${by.length ? ` It is next to ${list(by.map(n => COUNTRIES[n].name))}.` : near.length ? '' : ' It has water all around it.'}`};
}

/* ---------- countries and capitals: the harder mode ----------
   The child names the country, then picks its capital. It opens once a child reaches level 4 with countries, and stays open. */
export const CAPS_OPEN = 4, ASKED = ALL.filter(c => CAPITALS[c.id]);
export const capsOpen = skills => Math.max(skills.lv?.best || 0, skills.lv?.rate || 0) >= CAPS_OPEN;
export const capLevel = skills => skills['cap-lv']?.rate || 1; // from the best known countries, whatever the child's level with maps
export const capsFound = skills => ASKED.filter(c => skills['cap-' + c.id]?.r > 0).length;
export const pickCap = (skills, lv, recent, rnd = Math.random) => pick(Object.fromEntries(ASKED.map(c => [c.id, skills['cap-' + c.id]])), lv, recent, rnd, ASKED);
// The choices are country codes, shown as their capitals. 'f0' and 'f1' are famous cities of the country that are not its capital.
export const cityOf = (choice, id) => choice[0] === 'f' ? {name: CAPITALS[id].famous[choice[1]], say: CAPITALS[id].famous[choice[1]]} : CAPITALS[choice];
export function capChoices(id, lv, near = [], rnd = Math.random) {
  const out = choices(id, lv, near, rnd, ASKED), n = CAPITALS[id].famous.length;
  if (lv >= 1.5 && n && rnd() < .7) { const wrong = out.map((x, i) => i).filter(i => out[i] !== id); out[wrong[Math.floor(rnd() * wrong.length)]] = 'f' + Math.floor(rnd() * n); }
  return out;
}
// The clue after a first miss: as many first letters as it takes to tell the capital from the other choices still open.
export function capClue(id, open) { const own = CAPITALS[id].name, rest = open.filter(x => x !== id).map(x => cityOf(x, id).name.toLowerCase()); let n = 1; while (n < own.length && (own[n - 1] === ' ' || rest.some(x => x.startsWith(own.slice(0, n).toLowerCase())))) n++; return `It starts with ${own.slice(0, n)}.`; }
