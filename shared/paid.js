/* The end of a trial, unlock codes and receipts. No screens here; start/start.js has them.
   A trial record (shared/store.js) carries:
     hub    a random number for this family's hub. It travels with backups, and nothing about the family is in it
     end    when the hub pauses: the first midnight after the 14 days. A trial from before FridgeFort was sold has none, and never pauses
     early  true for those first families, who were told they could keep going
     test   when a parent started trying the payment step. The hub is paused until they stop it, use a practice code, or a day has passed
     tried  when they last got to the end of that
     seen   the latest time this device has known, so turning the clock back does not add days
     key    the receipt, once a code was accepted. It opens this hub for good, without internet
   A code looks like FF-7K3M-Q9TD-2XWH. Its last letter is worked out from the others, so a typing slip is caught without going online. */
import {shop} from './config.js';
const DAY = 864e5, LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', SIZE = 12; // no 0, 1, I, L or O
export const LENGTH = 14 * DAY, WARN = 4 * DAY;
export const selling = () => !!(shop.check && shop.keys.length) && !shop.practice;
export const trying = () => !!(shop.check && shop.keys.length) && !!shop.practice;
export const newHub = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
export const midnight = t => { const d = new Date(t); d.setHours(24, 0, 0, 0); return +d; };
export const clock = t => Math.max(Date.now(), t?.seen || 0);
export const testing = t => !!t?.test && !t.key && Math.abs(Date.now() - t.test) < DAY;
export const paused = t => testing(t) || (!!t && !!t.end && !t.key && clock(t) >= t.end);
export const ending = t => !!t && !!t.end && !t.key && !paused(t) && clock(t) >= t.end - WARN - DAY;
/* The time to remember, or 0 when what is saved will do. A clock that jumps far ahead by mistake is not remembered, so putting it right opens the hub again. */
export const later = t => { const now = Date.now(); return t?.end && !t.key && now > (t.seen || 0) + 36e5 && now < t.end + 90 * DAY ? now : 0; };

const HUB = /^[0-9a-f]{32}$/, RECEIPT = /^([01])\.([0-9a-f]{32})\.([0-9a-z]{6,10})\.([\w-]{86})$/, stamp = v => Number.isFinite(v) && v > 0 && v < 864e13;
// A receipt starts with 1. One for practice starts with 0, is never saved, and is not a receipt anywhere else.
export const sound = (key, hub, kind = '1') => { const m = RECEIPT.exec(typeof key === 'string' ? key : ''); return m?.[1] === kind && m[2] === hub; };
/* The parts of a trial record that go with a family to another device. Anything that does not look right is left out. */
export const carry = t => !t || !HUB.test(t.hub) ? null : {hub: t.hub, ...(stamp(t.ask) ? {ask: t.ask} : {}), ...(t.early === true ? {early: true} : stamp(t.end) ? {end: t.end} : {}), ...(stamp(t.seen) ? {seen: t.seen} : {}), ...(stamp(t.tried) ? {tried: t.tried} : {}), ...(sound(t.key, t.hub) ? {key: t.key} : {})};
/* Which record wins when a family from elsewhere (theirs) takes the place of the one here (mine). A paid hub is never lost by it,
   and neither side gets extra days. */
export const joined = (mine, theirs) => { const m = carry(mine), t = carry(theirs); return !t || (m?.key && !t.key) ? m : t; };

const sum = s => LETTERS[[...s].reduce((n, c, i) => n + LETTERS.indexOf(c) * (i + 1), 0) % LETTERS.length];
/* What someone typed, tidied to FF-XXXX-XXXX-XXXX, or '' when it can't be a code. */
export function tidy(text) {
  let s = String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (s.length === SIZE + 2 && s.startsWith('FF')) s = s.slice(2);
  return s.length === SIZE && [...s].every(c => LETTERS.includes(c)) && sum(s.slice(0, -1)) === s.at(-1) ? 'FF-' + s.match(/.{4}/g).join('-') : '';
}
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), EC = {name: 'ECDSA', namedCurve: 'P-256'};
/* True when one of our keys signed this receipt for this hub. */
export async function genuine(key, hub, keys = shop.keys, kind = '1') {
  if (!sound(key, hub, kind)) return false; const cut = key.lastIndexOf('.'), text = new TextEncoder().encode(key.slice(0, cut)), sig = bytes(key.slice(cut + 1));
  for (const k of keys) try { if (await crypto.subtle.verify({name: 'ECDSA', hash: 'SHA-256'}, await crypto.subtle.importKey('raw', bytes(k), EC, false, ['verify']), sig, text)) return true; } catch {}
  return false;
}
/* Sends the code and the hub's random number, and nothing else. Returns the receipt, or throws with what to tell the parent. */
export async function redeem(text, hub, practice = false) {
  const code = tidy(text); if (!code) throw Error('That does not look like a FridgeFort code. It has 12 letters and numbers after FF, and never 0, 1, I, L or O.');
  let r, j; try { r = await fetch(shop.check + '/open', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({code, hub, ...(practice ? {practice} : {})}), credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(15000)}); } catch { throw Error('The code could not be checked. Connect this device to the internet and try again.'); }
  try { j = await r.json(); } catch {}
  if (r.ok && await genuine(j?.receipt, hub, shop.keys, practice ? '0' : '1')) return j.receipt;
  if (j?.error === 'other') throw Error(practice ? 'That is a real code, so it was not used. Keep it for later, and get a practice code here.' : 'That is a practice code. It cannot open a hub for good.');
  throw Error(j?.error === 'unknown' ? 'That code was not found. Check each letter against your message.' : j?.error === 'used' ? 'This code has already opened as many hubs as it can. A backup from your open hub also opens this one.' : 'The code checker had a problem. Nothing was used up. Try again in a few minutes.');
}
/* The end of the practice checkout. No payment is made and no one is asked who they are. */
export async function practiceCode() {
  let r, j; try { r = await fetch(shop.check + '/practice', {method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(15000)}); j = await r.json(); } catch { throw Error('The practice checkout could not be reached. Check the internet and try again, or stop the test.'); }
  const code = tidy(j?.code); if (!r.ok || !code) throw Error('The practice checkout had a problem. Try again later, or stop the test.'); return code;
}
