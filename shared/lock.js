/* The parents' lock: one 4-digit PIN or one pattern for the whole family, matched on every signed-in device.
   It keeps children out of the Parents tab. The family's email and password are what protect the data online.
   Only a scrambled form of the code is saved, and it is left out of backups. */
import {store, local, demo} from './store.js';
import {cloud} from './cloud.js';
import {firebaseConfig} from './config.js';

const ROUNDS = 150000, MOST = 15 * 6e4, NAME = {pin: 'PIN', pattern: 'pattern'};
let ctx, step = 'pick', kind = 'pin', buf = [], first = '', msg = '', busy = false, last = '', drag = null;
let proof = ''; // how a grown-up was checked: first (new lock), reset (family password) or change (old code)
/* Guest play can have a second code, the visiting grown-up's PIN. by is the one being asked for: 'lock' or 'glock'. */
const usual = () => demo.guest && store.get('glock') ? 'glock' : 'lock';
let by = usual(), only = false; // only: nothing but the parents' own code will do
const TRIES = () => by === 'glock' ? 'fam:tries.g' : 'fam:tries';
export const parentsOnly = () => { reset(); by = 'lock'; only = true; };
export const guests = () => by === 'glock';
const rec = () => { const l = store.get(by); return NAME[l?.kind] && l.salt && l.hash ? l : null; };
/* One unlock lasts for the session: across both tabs and the games, until the hub is closed, someone taps Lock now,
   or nothing is touched for 30 minutes. It is kept only in this browser tab. */
const IDLE = 30 * 6e4, REAL = 'fam:open', OPEN = REAL + (demo.now()?.id || ''), mark = v => { try { v ? sessionStorage.setItem(OPEN, v) : sessionStorage.removeItem(OPEN); } catch {} };
// A demo keeps its own unlock and closes the real one, so ending a demo always comes back to a locked Parents tab.
if (demo.on) try { sessionStorage.removeItem(REAL); } catch {}
export const isOpen = () => { if (demo.on && !has()) return true; let t = 0; try { t = +sessionStorage.getItem(OPEN); } catch {} return !!t && Math.abs(Date.now() - t) < IDLE; };
export const openUp = () => mark(Date.now());
export const shut = () => mark(0);
for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, () => { if (has() && isOpen()) openUp(); }, {capture: true, passive: true});
export const has = () => !!rec();
export const active = () => !!proof || !!buf.length; // someone is typing a code or choosing a new one
export const setUp = c => { ctx = c; };
export const prove = how => { proof = how; step = 'pick'; clear(); };
export const reset = () => { proof = ''; step = 'pick'; by = usual(); only = false; clear(); };
const clear = (m = '') => { buf = []; first = ''; msg = m; };

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export async function scramble(code, salt, n = ROUNDS) { const t = new TextEncoder(), key = await crypto.subtle.importKey('raw', t.encode(code), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: t.encode(salt), iterations: n}, key, 256)); }
export const matches = async (code, l) => await scramble(code, l.salt, l.rounds) === l.hash;
export async function make(kind, code) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); return {kind, salt, hash: await scramble(code, salt), rounds: ROUNDS}; }
/* A trial, or a hub with no family email, has no password to fall back on. A recovery code takes its place: shown once when the
   lock is made, for a grown-up to write down or print. Only a scrambled form is saved, inside the lock. */
export const needsCode = () => demo.on ? !!demo.trial() : !firebaseConfig;
export const hasCode = () => !!store.get('lock')?.rec?.hash;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', tidy = s => s.toUpperCase().replace(/[^A-Z0-9]/g, ''); // no letters that look like numbers
const fresh = () => { let s = ''; while (s.length < 8) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 8) s += LETTERS[b % 31]; return s.slice(0, 4) + '-' + s.slice(4); };
async function newCode() { const code = fresh(), {kind, ...rec} = await make('code', tidy(code)); return {code, rec}; }
export async function giveCode() { const {code, rec} = await newCode(); store.set('lock', 'lock', {...store.get('lock'), rec}); return code; }
// Returns '' when the code is right, or what to tell the person. A right code works once: choosing the new PIN makes a new one.
export async function redeem(text) { const stop = waiting(CODES); if (stop) return stop; const t = tries(CODES);
  if (tidy(text).length !== 8) return 'A recovery code has 8 letters and numbers.';
  local.set(CODES, JSON.stringify({n: t.n + 1, until: pause(t.n + 1) && Date.now() + pause(t.n + 1)}));
  if (!await matches(tidy(text), store.get('lock').rec)) return 'That code is not right. Try again.';
  local.del(CODES); return ''; }
// 1111, 1234 and 4321 are the first things a child tries.
export const weak = pin => { const d = [...pin].map(Number), s = d.slice(1).map((x, i) => x - d[i]); return s.every(x => x === s[0]) && Math.abs(s[0]) < 2; };
// Five wrong tries start a wait, which doubles each time up to 15 minutes.
export const pause = n => n < 5 ? 0 : Math.min(MOST, 3e4 * 2 ** (n - 5));
const CODES = 'fam:tries.r', tries = (k = TRIES()) => { try { return {n: 0, until: 0, ...JSON.parse(local.get(k))}; } catch { return {n: 0, until: 0}; } };
const waiting = k => { const s = Math.min(MOST, tries(k).until - Date.now()) / 1000; return s <= 0 ? '' : `Too many tries. Wait ${s > 90 ? Math.ceil(s / 60) + ' minutes' : Math.ceil(s) + ' seconds'}, then try again.`; };

function mode(change) {
  if (change) return proof === 'change' || (demo.on && !has()) ? step : 'old'; // a trial starts with no lock
  if (has()) return proof === 'reset' ? step : 'open';
  if (firebaseConfig && cloud.state === 'signed-out') return 'welcome';
  if (firebaseConfig && !demo.on && !cloud.synced) return 'wait'; // never make a second lock before seeing the family's own
  return proof ? step : 'ask';
}
let changing = false;
const now = () => mode(changing);
const HEAD = {open: k => `Enter the parents' ${NAME[k]}`, old: k => `Enter your current ${NAME[k]}`, new: k => k === 'pin' ? 'Choose a 4-digit PIN' : 'Draw a new pattern', again: k => k === 'pin' ? 'Type the PIN again' : 'Draw the pattern again'};
const at = i => [50 + 100 * (i % 3), 50 + 100 * Math.floor(i / 3)];
const line = (x, y) => [...buf.map(i => at(i).join()), ...(x === undefined ? [] : [`${x},${y}`])].join(' ');
const pinPad = () => `<div class="pips" aria-hidden="true">${[0, 1, 2, 3].map(i => `<i class="${i < buf.length ? 'on' : ''}"></i>`).join('')}</div><p class="sr" role="status">${buf.length} of 4 digits</p><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'back'].map(k => k === '' ? '<span></span>' : `<button type="button" id="k-${k}" data-a="key" data-k="${k}" ${k === 'back' ? 'aria-label="Delete the last digit"' : ''}>${k === 'back' ? '⌫' : k}</button>`).join('')}</div>`;
const patPad = () => `<div class="pat"><svg viewBox="0 0 300 300" aria-hidden="true"><polyline points="${line()}"/></svg>${[...Array(9)].map((_, i) => `<button type="button" id="k-${i}" data-dot="${i}" class="${buf.includes(i) ? 'on' : ''}" aria-pressed="${buf.includes(i)}" aria-label="Dot ${i + 1}, row ${Math.floor(i / 3) + 1}"></button>`).join('')}</div><div class="quick patdone" ${buf.length ? '' : 'hidden'}><button type="button" class="btn" data-a="patdone">Done</button><button type="button" class="btn alt" data-a="patclear">Clear</button></div>`;

export function view(change = false) {
  changing = change; const m = now();
  if (m !== last) { buf = []; last = m; }
  if (m === 'welcome') return ctx.welcome();
  if (m === 'wait') return `<div class="lock"><h2>Getting your family's settings</h2><p>${cloud.state === 'offline' ? 'Connect this device to the internet once to finish setting up.' : cloud.state === 'error' ? ctx.esc(cloud.error) : 'This takes a moment.'}</p></div>`;
  if (m === 'ask') return `<div class="lock"><h2>Set a PIN or pattern</h2><p>It opens the Parents tab on all your family's devices. Answer one last question so we know you're a grown-up.</p><div class="quick"><button class="btn" data-a="ask">Start</button></div></div>`;
  if (m === 'pick') return `<div class="lock"><h2>PIN or pattern?</h2><p>The same one opens the Parents tab ${demo.on ? 'until you change it' : "on all your family's devices"}.</p><div class="kinds"><button class="btn" data-a="lockkind" data-k="pin">4-digit PIN</button><button class="btn" data-a="lockkind" data-k="pattern">Pattern</button></div><p class="none">A PIN is quicker on a Chromebook keyboard. A pattern suits phones and tablets.</p>${proof === 'change' && needsCode() ? '<button type="button" class="quiet" data-a="lockcode">Keep it, and get a new recovery code</button>' : ''}</div>`;
  if (m === 'done') return `<div class="lock"><h2>Saved</h2><p>Use the new ${NAME[kind]} ${demo.on ? 'to open the Parents tab' : 'on all your devices'}.</p></div>`;
  const k = m === 'open' || m === 'old' ? rec()?.kind || 'pin' : kind, stop = m === 'open' || m === 'old' ? waiting() : '';
  return `<div class="lock"><h2>${m === 'open' && by === 'glock' ? "Enter the visiting grown-up's PIN" : HEAD[m](k)}</h2><p class="err" role="alert">${stop || msg}</p>${k === 'pin' ? pinPad() : patPad()}${k === 'pattern' && m === 'new' ? '<p class="none">Join at least 4 dots.</p>' : ''}${m === 'open' || m === 'old' ? `<button type="button" class="quiet" data-a="forgot">Forgot the ${NAME[k]}?</button>${m === 'open' && !only && usual() === 'glock' ? `<button type="button" class="quiet" data-a="lockwho">${by === 'glock' ? 'I am a parent here' : 'I am visiting'}</button>` : ''}` : '<button type="button" class="quiet" data-a="lockkind" data-k="">Choose the other kind</button>'}</div>`;
}

async function done() {
  const m = now(), code = buf.join(''), asked = m === 'open' || m === 'old', k = asked ? rec()?.kind : kind;
  if (busy) return; buf = []; msg = '';
  if (k === 'pattern' && code.length < 4) { msg = 'Join at least 4 dots.'; return ctx.render(); }
  busy = true;
  try {
    if (asked) {
      if (!waiting()) { const t = tries(), l = rec(); local.set(TRIES(), JSON.stringify({n: t.n + 1, until: pause(t.n + 1) && Date.now() + pause(t.n + 1)}));
        if (await matches(code, l)) { local.del(TRIES()); if (m === 'open') { ctx.unlock(); if (ctx.code && by === 'lock' && needsCode() && !l.rec) ctx.code(await giveCode()); return; } prove('change'); } else msg = `That ${NAME[k]} is not right. Try again.`; }
    } else if (m === 'new') { if (k === 'pin' && weak(code)) msg = 'That one is too easy to guess. Choose another.'; else { first = code; step = 'again'; } }
    else if (m === 'again') {
      if (code !== first) { step = 'new'; clear(`The two ${NAME[k]}s did not match. Start again.`); }
      else { const kept = proof === 'change' && store.get('lock')?.rec, extra = ctx.code && needsCode() && !kept ? await newCode() : null, rec = extra?.rec || kept; store.set('lock', 'lock', {...await make(k, code), ...(rec ? {rec} : {})}); local.del('fam:tries'); navigator.storage?.persist?.().catch(() => {}); clear();
        if (changing) { proof = 'change'; step = 'done'; openUp(); } else { reset(); ctx.unlock(); } ctx.render(); if (extra) ctx.code(extra.code); return; }
    }
  } finally { busy = false; }
  ctx.render();
}
function press(k) { if (busy || !document.querySelector('.keys')) return; if (k === 'back') buf.pop(); else if (buf.length < 4) buf.push(+k); msg = ''; if (buf.length === 4) done(); else ctx.render(); }
function dot(i) { if (busy || buf.includes(i)) return; const p = buf.at(-1); // a line that passes over a dot picks it up too
  if (p !== undefined) { const mid = (p + i) / 2, a = at(p), b = at(i); if (Number.isInteger(mid) && !buf.includes(mid) && at(mid)[0] * 2 === a[0] + b[0] && at(mid)[1] * 2 === a[1] + b[1]) buf.push(mid); }
  buf.push(i); msg = ''; }
function paint(x, y) { const el = document.querySelector('.pat'); if (!el) return; el.querySelector('polyline').setAttribute('points', line(x, y)); el.querySelectorAll('[data-dot]').forEach(b => { const on = buf.includes(+b.dataset.dot); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); document.querySelector('.patdone').hidden = !buf.length; }

export const ACT = {
  key: d => press(d.k), patdone: () => done(), patclear: () => { buf = []; msg = ''; ctx.render(); },
  lockcode: async () => { if (proof === 'change') ctx.code(await giveCode()); },
  lockwho: () => { clear(); by = by === 'glock' ? 'lock' : 'glock'; ctx.render(); },
  lockkind: d => { clear(); if (d.k) { kind = d.k; step = 'new'; } else step = 'pick'; ctx.render(); },
};
/* A pattern can be drawn in one go, or built by tapping dots (or pressing Enter on them) and then Done. */
const spot = e => { const r = document.querySelector('.pat').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 300, y = (e.clientY - r.top) / r.height * 300, i = [...Array(9).keys()].find(i => Math.hypot(at(i)[0] - x, at(i)[1] - y) < 36); return {x, y, i}; };
let from = 0;
document.addEventListener('pointerdown', e => { const p = e.target.closest?.('.pat'); if (!p || busy || drag !== null) return; drag = e.pointerId; p.setPointerCapture(e.pointerId); from = buf.length; const s = spot(e); if (s.i !== undefined) dot(s.i); paint(); });
document.addEventListener('pointermove', e => { if (drag === null || e.pointerId !== drag || !document.querySelector('.pat')) return; for (const m of e.getCoalescedEvents?.() || []) { const s = spot(m); if (s.i !== undefined) dot(s.i); } const s = spot(e); if (s.i !== undefined) dot(s.i); if (buf.length) paint(s.x, s.y); });
document.addEventListener('pointerup', e => { if (e.pointerId !== drag) return; drag = null; if (buf.length - from > 1) done(); else paint(); });
document.addEventListener('pointercancel', e => { if (e.pointerId === drag) { drag = null; buf = []; paint(); } });
document.addEventListener('click', e => { const b = e.target.closest?.('[data-dot]'); if (b && e.detail === 0) { dot(+b.dataset.dot); paint(); } });
document.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || !document.querySelector('.keys')) return; if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') { e.preventDefault(); press('back'); } });
