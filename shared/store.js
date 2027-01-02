/* Saves everything on this device first, so the apps work offline and before a database is set up.
   cloud.js then keeps these documents matched across the family's devices.
   Each document: {k: kind, d: data, u: time of last change, x: deleted?, n: still needs sending?} */
import * as paid from './paid.js';
const PRE0 = 'fam:doc:', mem = new Map(), subs = new Set();
let full = false; // the last save failed because this browser has no room left
const disk = {get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { full = false; try { localStorage.setItem(k, v); return true; } catch (e) { full = /quota/i.test(e?.name) || e?.code === 22 || e?.code === 1014; return false; } }, del(k) { try { localStorage.removeItem(k); } catch {} }};

/* ---------- demo families ----------
   A demo is a made-up family on this device only. While one is running, every page reads and writes keys that
   start with "demo:", and cloud.js never starts. The family's own data is not loaded, changed or sent.
   Key Steps (its own repository) reads the same FLAG and uses the same "demo:" keys.
   FLAG       {id, at, until, setup}: the demo that is running
   A trial is a demo a new family fills with its own choices. FLAG then also has trial: {ask, to}. ask is when the hub asks
   whether to go on, and to is where feedback goes. A trial has no last day, because it is never erased without asking.
   When FridgeFort is sold, trial also says when the hub pauses and whether it was paid for (shared/paid.js). A paid hub stays
   right where its trial saved it.
   Guest play (guest/guest.js) is a demo with guest: true. It also lasts until a parent ends it.
   FLAG.sets  saved setups: the choices made in the form, without what was done during a demo */
const FOREVER = 8e15, PAID = 'hubpaid', FLAG = 'hubdemo', SETS = 'hubdemo.sets', DEMO = 'demo:', DAY = 864e5, TRIAL = 14 * DAY;
const parse = (k, or) => { try { return JSON.parse(disk.get(k)) ?? or; } catch { return or; } };
const running = () => { const d = parse(FLAG, null); return d?.id && d.setup && (d.trial || d.until > Date.now()) ? d : null; };
function sweep() { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(DEMO)) out.push(k); } } catch {} out.forEach(disk.del); }
const mine = running(), was = mine?.id || '', moved = () => (running()?.id || '') !== was;
if (!mine) { if (disk.get(FLAG)) disk.del(FLAG); sweep(); }   // a finished or day-old demo leaves nothing behind
// Changes the trial record of the family that is running, and nothing else.
const patch = p => { const d = running(); return !!(mine && d?.trial && d.id === was) && disk.set(FLAG, JSON.stringify({...d, until: FOREVER, trial: {...d.trial, ...p}})); };
// Trials from before FridgeFort was sold get a number too. They were told they could keep going, so they never pause. The same goes for one that began while families could only try the payment step.
if (mine?.trial) { const t = mine.trial, old = (paid.selling() || paid.trying()) && !t.hub, free = paid.selling() && !old && !t.end && !t.early && !t.key; if (old || free || mine.until !== FOREVER || (t.test && !paid.trying())) patch({...(old ? {hub: paid.newHub(), early: true} : free ? {early: true} : {}), ...(paid.trying() ? {} : {test: undefined})}); }
// The hub's page and Sync devices (nearby/) say themselves what is running, and open also while the hub is paused or not set up yet.
const ownPage = !!globalThis.document && (!!document.getElementById('hero') || 'sync' in document.documentElement.dataset);
const remember = () => { const t = running()?.trial, at = paid.later(t); if (at) patch({seen: at}); };
remember(); const wasPaused = paid.paused(mine && running()?.trial);
// Every open page of the hub and the games changes over together when a demo starts or ends.
const follow = () => { if (moved()) { location.reload(); return true; } };
if (globalThis.document) {
  addEventListener('storage', e => { if (e.key === FLAG || e.key === null) follow(); }); addEventListener('pageshow', e => { if (e.persisted && !follow()) wasPaused !== demo.paused() ? location.reload() : reread(); });
  // A hub that paused overnight closes when someone next picks the device up, never in the middle of a game.
  document.addEventListener('visibilitychange', () => { if (document.hidden || follow()) return; remember(); if (wasPaused !== demo.paused()) location.reload(); }); setInterval(() => { follow() || remember(); }, 3e4);
  // Key Steps must have opened the same family as this file, or a demo could mix with a child's real piano progress.
  const piano = globalThis.KeySteps;
  if (piano && (piano.demo || '') !== was) { if (piano.demo === undefined) location.replace(new URL('../#piano', import.meta.url)); else location.reload(); throw Error('Key Steps is not showing the same family.'); }
  if (mine && !mine.trial?.key && !ownPage) { const b = document.createElement('div'); b.textContent = mine.guest ? 'Guest' : mine.trial ? 'Trial' : 'Demo'; b.style.cssText = 'position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:99;pointer-events:none;background:#6a3fb0;color:#fff;font:700 13px/1.5 sans-serif;padding:0 12px;border-radius:0 0 9px 9px'; document.body.append(b); }
}
// Guests open only the games a grown-up picked, also from a bookmark.
if (mine?.guest && globalThis.document && !document.getElementById('hero')) { const at = location.pathname.split('/').at(-2), game = at === 'key-steps-piano' ? 'piano' : at; if (!mine.setup.games?.includes(game)) { location.replace(new URL('../', import.meta.url)); throw Error('This game is not turned on for guests.'); } }
// A paused hub opens no game or other page, also from a bookmark. The hub's own page says so.
if (wasPaused && globalThis.document && !ownPage) { location.replace(new URL('../', import.meta.url)); throw Error('FridgeFort is paused.'); }
// A receipt is looked at once on each page. One that was not made for this hub is taken off.
if (mine?.trial?.key && globalThis.crypto?.subtle && paid.selling()) paid.genuine(mine.trial.key, mine.trial.hub).then(ok => { if (!ok && patch({key: undefined, ...(mine.trial.early || mine.trial.end ? {} : {end: Date.now()})}) && globalThis.document) location.reload(); });
/* Saved data can come from a backup file, so it is checked every time it comes in, whatever way it came. Only the words a
   family types (TEXT) may hold < > " ' or `, and every page escapes those before showing them. Everything else is a number,
   a date, a code or a menu choice, which never needs them, so they are taken out.
   A new kind of data with typed words in it needs a line here, or its quotes and apostrophes disappear. */
const TEXT = {todo: /^(text|who|type)$/, msg: /^(text|from)$/, pmsg: /^(text|from)$/, kid: /^name$/, settings: /^(title|grownups|cal|feedback|links\.[tu])$/, chset: /^(label|rewards)$/,
  chore: /^(text|how|icon|steps\.[ti])$/, chw: /^m\.((pick|say\.[\d-]+)\.v|t\..+\.v\.n)$/, event: /^(text|by|where|note|folks)$/, care: /./};
const MARKS = /[<>"'`]/g, plain = s => s.search(MARKS) < 0;
export function checked(kind, v, path = '') {
  if (typeof v === 'string') return TEXT[kind]?.test(path) ? v : v.replace(MARKS, '');
  if (Array.isArray(v)) return v.map(x => checked(kind, x, path));
  if (!v || typeof v !== 'object') return v;
  return Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__' && plain(k)).map(([k, x]) => [k, checked(kind, x, path ? path + '.' + k : k)]));
}
const keep = (id, r) => { if (r && typeof r.k === 'string' && plain(id + r.k)) mem.set(id, {...r, d: checked(r.k, r.d)}); };
const write = (id, r) => disk.set(DEMO + PRE0 + id, JSON.stringify(r));
export const demo = {
  on: !!mine, guest: !!mine?.guest, now: () => (mine && running()) || null,
  trial: () => demo.now()?.trial || null, word: mine?.trial ? mine.trial.key ? 'hub' : 'trial' : 'demo',
  paid: () => !!demo.trial()?.key, paused: () => paid.paused(demo.trial()), ending: () => paid.ending(demo.trial()),
  shut: wasPaused, // stays as it was when the page opened, so midnight never closes a page someone is using
  kept: () => !!paid.carry(parse(PAID, null))?.key,
  join: t => patch(paid.carry(t) || {}), // a backup or another device of this family brought its record
  testing: () => paid.testing(demo.trial()),
  test(on, done) { patch({test: on ? Date.now() : undefined, ...(done ? {tried: Date.now()} : {})}); },
  open(key) { if (!patch({key})) throw Error('This browser has no room to save the unlock. Remove a photo, then try again.'); },
  // Starting over keeps what was paid for. The next family set up in this browser gets it.
  spare() { const t = paid.carry(demo.trial()); t?.key ? disk.set(PAID, JSON.stringify(t)) : disk.del(PAID); },
  // True when this browser already holds a family's own hub, so a trial can say it will cover it. Screen time alone is only a visit.
  home() { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k === 'fam:uid' || (k.startsWith(PRE0) && !k.startsWith(PRE0 + 'time.'))) return true; } } catch {} return false; },
  /* how: 'guest', nothing for a demo, or a trial's {to, from}. from is the record it goes on with, from a backup or another device. */
  nobody: () => paid.selling() && !mine && !demo.home(),
  start(setup, docs, how) { const guest = how === 'guest', trial = !guest && how, at = Date.now(), from = trial && paid.joined(parse(PAID, null), trial.from), begun = paid.selling() ? {hub: paid.newHub(), end: paid.midnight(at + TRIAL)} : paid.trying() ? {hub: paid.newHub()} : {}; sweep(); if (!docs.every(([id, r]) => write(id, r)) || !disk.set(FLAG, JSON.stringify({id: newId(), at, until: trial ? FOREVER : at + (guest ? 3650 : 1) * DAY, setup, ...(guest ? {guest: true} : {}), ...(trial ? {trial: {ask: at + TRIAL, to: trial.to || '', ...(from || begun)}} : {})}))) { disk.del(FLAG); sweep(); throw Error('This browser has no room left to save a demo.'); } if (trial) disk.del(PAID); },
  update(setup) { const d = running(); if (mine && d) disk.set(FLAG, JSON.stringify({...d, setup})); },
  goOn() { patch({ask: Date.now() + TRIAL}); },
  end() { disk.del(FLAG); sweep(); },
  sets: () => { const l = parse(SETS, []); return Array.isArray(l) ? l : []; },
  keep(setup) { const l = demo.sets(), i = l.findIndex(s => s.id === setup.id), s = {...setup, saved: Date.now()}; if (i < 0) l.unshift(s); else l[i] = s; return disk.set(SETS, JSON.stringify(l)); },
  forget(id) { const l = demo.sets().filter(s => s.id !== id); l.length ? disk.set(SETS, JSON.stringify(l)) : disk.del(SETS); },
};
// Where FridgeFort is sold, a game opens only for a family that has been set up. Anyone else starts at the welcome page.
if (demo.nobody() && globalThis.document && !ownPage) { location.replace(new URL('../', import.meta.url)); throw Error('No family is set up here yet.'); }
// A page left over from before a demo started or ended may not save into it. In a demo, every key gets the "demo:" start.
let sealed = false; export const seal = () => { sealed = true; }; // after erasing everything, this page may not save again
const key = k => mine ? DEMO + k : k, PRE = key(PRE0);
/* When the browser has no room left, what could not be saved waits here, as [full key, text]. The page goes on using it, says so
   with room.js, and tries again every few seconds and whenever something is deleted. It is lost when the page closes. */
const waiting = new Map();
const warn = () => { if (!globalThis.document) return; import('./room.js').then(m => m.show(waiting.size > 0), () => {}); dispatchEvent(new Event('fam:room')); };
const since = t => { try { return JSON.parse(t).u || 0; } catch { return 0; } };
function again() { if (!waiting.size) return; if (sealed || (mine && moved())) waiting.clear();
  for (const [k, v] of [...waiting].sort((a, b) => a[1].length - b[1].length)) if ((k.startsWith(PRE) && since(disk.get(k)) > since(v)) || disk.set(k, v)) waiting.delete(k); // another page may have saved something newer
  if (!waiting.size) warn(); }
if (globalThis.document) setInterval(again, 5e3);
const ls = {get: k => waiting.get(key(k)) ?? disk.get(key(k)), del: k => { waiting.delete(key(k)); disk.del(key(k)); again(); },
  set(k, v) { k = key(k); if (sealed || (mine && moved())) return false; if (disk.set(k, v)) { if (waiting.delete(k) && !waiting.size) warn(); else again(); return true; } if (full) { waiting.set(k, v); warn(); } return false; }};
try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PRE)) try { keep(k.slice(PRE.length), JSON.parse(localStorage.getItem(k))); } catch {} } } catch {}
const tell = why => subs.forEach(f => f(why));
/* The Back button can bring an old page back just as it was left. Safari never tells that page what other pages saved in the
   meantime, so it would save its old numbers over newer ones. It reads everything again before anything else can happen. */
function reread() {
  const now = new Map(); try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PRE)) now.set(k.slice(PRE.length), localStorage.getItem(k)); } } catch { return; }
  for (const id of [...mem.keys()]) if (!now.has(id) && !waiting.has(PRE + id)) mem.delete(id); // removed by another page
  for (const [id, t] of now) try { const r = JSON.parse(t); if (!(mem.get(id)?.u > r.u)) keep(id, r); } catch {}
  device = ls.get('fam:device') || device; tell('tab');
}
export function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
/* The name this browser saves its own part of the progress under. It changes at sign-out, because the family's online copy
   keeps the old one: what is played signed out must be added to that at the next sign-in, never replace it.
   Always read it fresh. Key Steps looks up the earlier names, first one first, to finish what it saved under them. */
export let device = ls.get('fam:device') || (() => { const d = newId(); ls.set('fam:device', d); return d; })();
export function newDevice() {
  let was; try { was = JSON.parse(ls.get('fam:device.was')) || []; } catch { was = []; }
  ls.set('fam:device.was', JSON.stringify([...new Set([...was, device])])); device = newId(); ls.set('fam:device', device);
}
export const local = ls;

/* The red alert box on a child's helper sheet, such as an allergy: {alert, alertdo}. It may never leave this device, so it is
   not one of the documents above. Syncing, backups and setup links only carry those. Don't move it into them.
   It goes when the child does, also when another device removed them, and at sign-out. */
const HERE = 'fam:alert:';
export const here = {
  get(kid) { try { return JSON.parse(ls.get(HERE + kid)) || {}; } catch { return {}; } },
  set(kid, p) { const d = {...here.get(kid), ...p}; d.alert || d.alertdo ? ls.set(HERE + kid, JSON.stringify(d)) : here.del(kid); tell('here'); },
  del(kid) { ls.del(HERE + kid); },
  wipe() { const l = []; try { for (let i = 0; i < localStorage.length; i++) l.push(localStorage.key(i)); } catch {} [...l, ...waiting.keys()].filter(k => k.startsWith(key(HERE))).forEach(k => { waiting.delete(k); disk.del(k); }); },
};

export const store = {
  get(id) { const r = mem.get(id); return r && !r.x ? r.d : undefined; },
  all(kind) { const o = []; for (const [id, r] of mem) if (r.k === kind && !r.x) o.push({id, u: r.u, ...r.d}); return o; },
  set(id, k, d) { this._put(id, {k, d, u: Math.max(Date.now(), (mem.get(id)?.u || 0) + 1), n: 1}); tell('local'); },
  del(id) { const r = mem.get(id); if (r) { this._put(id, {k: r.k, d: {}, u: Math.max(Date.now(), r.u + 1), x: 1, n: 1}); tell('local'); } },
  kept(id) { const r = mem.get(id); return !!r && disk.get(PRE + id) === JSON.stringify(r); }, // false when this browser has run out of room
  full: () => waiting.size > 0, retry: again,
  on(f) { subs.add(f); return () => subs.delete(f); },
  // used by cloud.js
  _put(id, r) { if (r.x && id.startsWith('kid.')) here.del(id.slice(4)); keep(id, r); if (mem.has(id)) ls.set(PRE0 + id, JSON.stringify(mem.get(id))); },
  _drop(id) { if (id.startsWith('kid.')) here.del(id.slice(4)); mem.delete(id); ls.del(PRE0 + id); },
  _raw: mem, _tell: tell,
  wipe() { here.wipe(); for (const id of [...mem.keys()]) this._drop(id); tell('wipe'); },
  // The parents' lock stays out of backups, both ways. gone: children who were removed, so the placeholder players stay away too.
  // trial: how long it runs or that it was paid for, so a backup opened elsewhere goes on from there.
  /* What only the Parents tab shows: parents' messages, their to-dos, events marked "Parents only" and an event's notes for parents.
     A backup can leave it out, for a file that goes to someone else. "pin" says only that a PIN or pattern kept children out where the file was made. */
  isPrivate: r => ['pmsg', 'todo'].includes(r.k) || (r.k === 'event' && !!(r.d?.secret || r.d?.note)),
  withoutPrivate(j) { const {pin, ...rest} = j; return {...rest, docs: j.docs.filter(r => !this.isPrivate(r) || (r.k === 'event' && !r.d.secret)).map(r => { if (!this.isPrivate(r)) return r; const {note, ...d} = r.d; return {...r, d}; })}; },
  exportAll() { const t = paid.carry(demo.trial()); return {app: 'family-hub', v: 1, saved: new Date().toISOString(), ...(t ? {trial: t} : {}), pin: !!mem.get('lock') && !mem.get('lock').x, gone: [...mem].filter(([, r]) => r.x && r.k === 'kid').map(([id]) => id), docs: [...mem].filter(([, r]) => !r.x && r.k !== 'lock').map(([id, r]) => ({id, k: r.k, d: r.d, u: r.u}))}; },
  readBackup(j) { // the usable documents in a backup file
    if (j?.app !== 'family-hub' || !Array.isArray(j.docs)) throw Error('This is not a FridgeFort backup.');
    return j.docs.filter(r => r && typeof r.id === 'string' && typeof r.k === 'string' && r.k !== 'lock' && plain(r.id + r.k) && r.d && typeof r.d === 'object' && Number.isFinite(r.u)).map(r => ({...r, d: checked(r.k, r.d)}));
  },
  importAll(j) { // adds what is missing or newer; never removes anything
    let n = 0; for (const r of this.readBackup(j)) if (!(mem.get(r.id)?.u >= r.u)) { const old = mem.get(r.id); // an event from a backup without private notes keeps the note it has here
      this._put(r.id, {k: r.k, d: r.k === 'event' && r.d.note === undefined && old?.d?.note ? {...r.d, note: old.d.note} : r.d, u: r.u, n: 1}); n++; }
    tell('local'); return n;
  },
};
// Another tab on this device changed something.
addEventListener('storage', e => { if (e.key === key('fam:device') && e.newValue) device = e.newValue; if (!e.key?.startsWith(PRE)) return; const id = e.key.slice(PRE.length); if (waiting.has(e.key)) { if (e.newValue && since(e.newValue) < since(waiting.get(e.key))) return; waiting.delete(e.key); if (!waiting.size) warn(); } if (e.newValue) try { keep(id, JSON.parse(e.newValue)); } catch { return; } else mem.delete(id); tell('tab'); });

/* ---------- family data ---------- */
const DEF_KIDS = [{id: 'kid1', name: 'Big Explorer', start: 'first', ord: 1}, {id: 'kid2', name: 'Little Explorer', start: 'early', ord: 2}];
export const kids = () => { const m = new Map(DEF_KIDS.map(k => [k.id, k])); for (const r of store._raw) if (r[1].k === 'kid') { const id = r[0].slice(4); r[1].x ? m.delete(id) : m.set(id, {id, ...r[1].d}); } return [...m.values()].sort((a, b) => (a.ord || 9) - (b.ord || 9)); };
export const saveKid = k => { const {id, u, ...d} = k; store.set('kid.' + id, 'kid', d); };
export const dropKid = id => { if (!store._raw.has('kid.' + id)) store.set('kid.' + id, 'kid', {}); store.del('kid.' + id); };
/* Grown-ups' names are never guessed. Until someone types them the hub says "Grown-up", and that stand-in is not saved,
   so named() can tell whether this family still needs to be asked. */
export const START = {cal: '', limit: 0, target: .8, links: []}, NOBODY = ['Grown-up'];
export const MOST_GROWN = 10;
export const names = v => { const l = (Array.isArray(v) ? v : [v]).flatMap(x => typeof x === 'string' ? x.split(',') : []).map(x => x.trim().slice(0, 30).trim()).filter(Boolean), low = l.map(x => x.toLowerCase()); return l.filter((x, i) => low.indexOf(low[i]) === i).slice(0, MOST_GROWN); };
export const named = () => !!store.get('settings')?.grownups?.length;
export const settings = () => { const s = {...START, ...store.get('settings')}; return s.grownups?.length ? s : {...s, grownups: NOBODY}; };
export const saveSettings = p => store.set('settings', 'settings', {...START, ...store.get('settings'), ...p});
export const prefs = kid => ({theme: 'dino', sound: true, music: false, read: true, ...store.get('pref.' + kid)});
export const savePrefs = (kid, p) => store.set('pref.' + kid, 'pref', {...prefs(kid), ...p});
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---------- progress ----------
   Every device writes only its own slice for each child and game. Reading adds the slices together,
   so two devices used offline at the same time can never overwrite each other. */
const sid = (game, kid) => `prog.${game}.${kid}.${device}`;
export const slice = (game, kid) => structuredClone(store.get(sid(game, kid)) || {kid, game, c: {}, best: {}, days: {}, skills: {}, badges: {}, cr: {}, map: {}, hats: {}});
export const saveSlice = (game, kid, s) => store.set(sid(game, kid), 'prog', s);
export function progress(game, kid) {
  const o = {c: {}, best: {}, days: {}, skills: {}, badges: {}, cr: {}, map: {}, hats: {}}, add = (t, k, v) => t[k] = (t[k] || 0) + v;
  for (const s of store.all('prog')) { if (s.kid !== kid || s.game !== game) continue;
    for (const k in s.c) add(o.c, k, s.c[k]);
    for (const k in s.best) o.best[k] = Math.max(o.best[k] || 0, s.best[k]);
    for (const d in s.days) { const t = o.days[d] ||= {}; for (const k in s.days[d]) add(t, k, s.days[d][k]); }
    for (const k in s.badges) o.badges[k] = Math.min(o.badges[k] || Infinity, s.badges[k]);
    for (const k in s.hats) o.hats[k] = 1;
    for (const k in s.map) add(o.map, k, s.map[k]);
    for (const k in s.cr) { const t = o.cr[k] ||= {g: 0, at: Infinity}; t.g += s.cr[k].g || 0; t.at = Math.min(t.at, s.cr[k].at || Infinity); }
    for (const k in s.skills) { const a = s.skills[k], t = o.skills[k] ||= {r: 0, t: 0, best: 0, at: -1}; t.r += a.r; t.t += a.t; t.best = Math.max(t.best, a.best || 0); if (a.at > t.at) { t.at = a.at; t.rate = a.rate; } }
  }
  o.coins = Math.max(0, (o.c.coins || 0) - (o.c.spent || 0));
  return o;
}
