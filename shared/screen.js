/* Screen time: how long each child has a game open with their name picked, on every device. For parents only.
   Each device writes one document for each child: {kid, days: {day: {game: seconds}}}. Reading adds the devices together.
   This also covers maps, badges and menus. The play time that daily limits use (`s` in each game's progress) is only the
   playing itself, so it is a little less. Key Steps counts through this file too, from its sync.js. */
import {store, device, today} from './store.js';

export const GAMES = [['math', 'Math Quest'], ['piano', 'Key Steps'], ['chess', 'Kingdom of 64'], ['world', 'Country Quest'], ['checkers', 'Frog Pond'], ['mancala', 'Mancala Garden'], ['reading', 'Story Trail']];
export const SHARED = 'shared'; // the hub's Kids tab, which cannot tell who is looking
const IDLE = 6e4, KEEP = 60;    // a screen nobody has touched for a minute stops counting; days are kept for about two months
const back = n => { const d = new Date(); d.setDate(d.getDate() - n); return today(d); };

/* Counts from now on. who() gives the children playing at this moment, or an empty list.
   touched() is for playing that never touches the screen, such as a real piano. */
export function track(game, who, touched = () => 0) {
  let last = 0, owed = {};
  const bank = () => { const now = today(), old = back(KEEP); for (const kid in owed) { const id = `time.${kid}.${device}`, days = structuredClone(store.get(id)?.days || {}), d = days[now] ||= {};
    d[game] = (d[game] || 0) + owed[kid]; for (const k in days) if (k < old) delete days[k]; store.set(id, 'time', {kid, days}); } owed = {}; };
  for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { last = Date.now(); }, {capture: true, passive: true});
  setInterval(() => { const ids = who(), on = !document.hidden && Date.now() - Math.max(last, touched()) < IDLE && !document.querySelector('.unlock'); // .unlock: a grown-up is typing the PIN
    if (on) for (const k of ids) owed[k] = (owed[k] || 0) + 1;
    if (Object.keys(owed).some(k => owed[k] >= 20 || !ids.includes(k))) bank(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) bank(); }); addEventListener('pagehide', bank);
}

/* Seconds for one child as {day: {game: seconds}}. Days from before this was counted, and games still open in an
   older version, only have play time, so each device's larger number is used. */
export function timeOf(kid) {
  const by = {}, out = {}, most = (id, day, game, n) => { const t = (by[id.split('.').pop()] ||= {})[day] ||= {}; t[game] = Math.max(t[game] || 0, n || 0); };
  for (const t of store.all('time')) if (t.kid === kid) for (const d in t.days) for (const g in t.days[d]) most(t.id, d, g, t.days[d][g]);
  for (const p of store.all('prog')) if (p.kid === kid) for (const d in p.days) most(p.id, d, p.game, p.days[d].s);
  for (const dev in by) for (const d in by[dev]) for (const g in by[dev][d]) { const t = out[d] ||= {}; t[g] = (t[g] || 0) + by[dev][d][g]; }
  return out;
}
/* Adds up some days, for one game or for all of them. */
export const total = (time, days, game) => days.reduce((n, d) => n + (game ? time[d]?.[game] || 0 : Object.values(time[d] || {}).reduce((a, b) => a + b, 0)), 0);
export const say = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : s && !m ? 'Under 1 min' : `${m} min`; };
