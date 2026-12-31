/* Story Trail: how a story is cut into pieces, which story comes next, and each child's level. No screens here. */
import {STORIES, LEVELS} from './stories.js';
import {kids, prefs, savePrefs, progress} from '../shared/store.js';
export const TOP = LEVELS.length;
export const POINTS = 10, COINS = 3; // points for finishing a story, and Math Quest coins the first time

/* ---------- a story as words ----------
   Each word is {pre, w, post, hi, br}: marks before and after it, whether it is highlighted, and whether a paragraph starts there. */
export function words(text) {
  const out = []; let br = false;
  for (const t of text.split(/\s+/)) { if (t === '/') { br = true; continue; }
    const hi = t.match(/^([^*]*)\*([^*]+)\*(.*)$/), [, pre, w, post] = hi || t.match(/^(["(]*)(.*?)([.,!?:;")]*)$/);
    out.push({pre, w, post, hi: !!hi, br}); br = false; }
  return out;
}
// A short mark of a story's title and text. Recordings carry the mark of the text they were made from, so an edited story is never read from an old one.
export const textMark = s => { let h = 0; for (const c of s.title + '|' + s.text) h = Math.imul(h, 31) + c.codePointAt(0) >>> 0; return h.toString(36); };
/* Where the voice stops after starting at word i: before the next highlighted word, or after the end of a sentence.
   Short pieces sound natural, and some browsers cut off long ones. */
export function pieceEnd(ws, i) { let j = i; do { if (/[.!?]/.test(ws[j++].post)) break; } while (j < ws.length && !ws[j].hi); return j; }

/* ---------- levels ----------
   The number inside a level fills up with good readings and drains with hard ones, starting at .4. Four good readings in a
   row open the next level. Two hard ones in a row go back one. Reading a hard story again without mistakes makes up for it. */
const fresh = lv => lv + .4;
export function nextRate(rate, result) { const lv = Math.min(TOP, Math.floor(rate)), r = +(rate + {good: .15, hard: -.3, fixed: .3}[result]).toFixed(2);
  return r >= lv + .999 ? (lv < TOP ? fresh(lv + 1) : lv + .99) : r < lv ? (lv > 1 ? fresh(lv - 1) : 1) : r; }
/* A grown-up's choice is kept with the child's settings as {lv, auto, at}. It wins until the child reads something later,
   and always wins when "auto" is off. The times never run backward, even if two devices' clocks disagree. */
export function rateOf(kid) { const own = progress('reading', kid).skills.lv, set = prefs(kid).reading;
  if (set?.lv && (set.auto === false || !(own?.at > set.at))) return fresh(Math.min(TOP, Math.max(1, set.lv)));
  return own?.rate || fresh({early: 1, second: 3, third: 4, fourth: 5, fifth: 6}[kids().find(k => k.id === kid)?.start] || 2); } // near the child's grade
export const levelOf = kid => Math.min(TOP, Math.floor(rateOf(kid)));
export const auto = kid => prefs(kid).reading?.auto !== false;
export function setLevel(kid, {lv = levelOf(kid), on = auto(kid)}) { savePrefs(kid, {reading: {lv: Math.min(TOP, Math.max(1, lv)), auto: on, at: Math.max(Date.now(), (progress('reading', kid).skills.lv?.at || 0) + 1)}}); }

/* ---------- which story ---------- */
export const readsOf = kid => progress('reading', kid).map;            // {story: times finished}
export const found = kid => STORIES.filter(s => readsOf(kid)[s.id]).length;
// The next one is the least read at this level, in order, and never the one just finished.
export const nextStory = (reads, lv, last) => STORIES.filter(s => s.lv === lv && s.id !== last).sort((a, b) => (reads[a.id] || 0) - (reads[b.id] || 0))[0];
export const BADGES = [
  {id: 'first', name: 'First story', test: c => c.done >= 1}, {id: 's5', name: '5 stories', test: c => c.found >= 5}, {id: 's15', name: '15 stories', test: c => c.found >= 15},
  {id: 's30', name: '30 stories', test: c => c.found >= 30}, {id: 'all', name: 'Every story', test: c => c.found >= STORIES.length}, {id: 'again', name: 'Tried again', test: c => c.fixed >= 1},
];
