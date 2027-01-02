/* The Home Screen icon on an iPhone or iPad.
   A page there cannot open an "install" box, so the hub shows which buttons to tap. The icon also gets its own empty storage. So the
   trial travels in the icon's own starting address, after the #, which browsers do not send to the website.
   Safari reads the page's first manifest once and keeps it. So the packed trial waits in this browser under "demo:icon", and a small
   script in index.html puts it into the manifest before anything else runs. Showing the steps packs it again and reloads first. */
import {demo, here, kids, local, store} from '../shared/store.js';
import * as F from '../family/family.js';

const UA = navigator.userAgent, KEY = 'icon', USED = 'fam:icon', MOST = 24000, STEPS = 'fam:steps';
export const apple = /iPhone|iPad|iPod/.test(UA) || (/Mac/.test(UA) && navigator.maxTouchPoints > 1), opened = !!navigator.standalone;
const to64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, from64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const through = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
const mark = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h.toString(36); };

/* The trial as one piece of text, or '' when it is too long for an address. The PIN and the red alert box (`here`) stay out, as in backups. */
export async function pack() { const d = demo.now(); if (!d?.trial) return ''; let steps = null; try { steps = JSON.parse(local.get(STEPS)); } catch {}
  const b = new TextEncoder().encode(JSON.stringify({j: store.exportAll(), setup: d.setup, trial: d.trial, steps})); let t = 'a' + to64(b);
  if (globalThis.CompressionStream) try { t = 'b' + to64(await through(b, new CompressionStream('deflate-raw'))); } catch {}
  return t.length > MOST ? '' : t + '.' + mark(t); }
export async function unpack(t) { try { const [body, m] = t.split('.'); if (body.length > MOST || mark(body) !== m) return null; let b = from64(body.slice(1)); if (body[0] === 'b') b = await through(b, new DecompressionStream('deflate-raw'));
  const {j, setup, trial, steps} = JSON.parse(new TextDecoder().decode(b)), f = F.fromBackup(j); return {j, docs: f.docs, setup: F.clean(setup), trial, steps}; } catch { return null; } }

/* Keeps the packed trial ready while a trial runs in Safari. True when it fits. */
export async function ready() { if (!apple || opened || self !== top || !demo.trial()) return false; const t = await pack().catch(() => ''); try { if (!t) throw 0; localStorage.setItem('demo:' + KEY, t); } catch { local.del(KEY); return false; } finally { globalThis.iconManifest?.(); } return true; } // written directly, because a copy that does not fit is no reason to warn about lost changes
export const fits = () => !!local.get(KEY);

/* A family that kept its Parents tab behind a PIN picks a new one before private notes for parents are saved here, as with a backup.
   Until then nothing is saved and the address stays, so leaving halfway only asks again. */
let held = null; export const waiting = () => !!held;
export function finish(lock) { const {x, t} = held; if (lock) x.docs.push(['lock', {k: 'lock', d: lock, u: Date.now()}]); else x.docs = F.fromBackup(store.withoutPrivate(x.j)).docs; let to = '#moved'; try { moveIn(x, t); } catch { to = '#trial'; } history.replaceState(null, '', location.pathname + to); location.reload(); }
function moveIn(x, t) { const ask = +x.trial?.ask || 0; demo.start(x.setup, x.docs, {to: String(x.trial?.to || '')});
  const f = JSON.parse(localStorage.getItem('hubdemo')); if (ask) f.trial.ask = Math.min(ask, f.trial.ask); localStorage.setItem('hubdemo', JSON.stringify(f)); // moving in does not restart the 14 days
  if (x.steps && typeof x.steps === 'object') { const done = Object.fromEntries(Object.entries(x.steps.done || {}).filter(([k, v]) => /^[a-z]+$/.test(k) && k !== 'lock' && Number.isFinite(v))); localStorage.setItem('demo:' + STEPS, JSON.stringify({done, now: '', shut: !!x.steps.shut})); }
  localStorage.setItem(USED, mark(t)); }

/* The first opening from the icon. Returns the page to show: '' when there is nothing to do. */
export async function arrive() { if (!opened || self !== top) return ''; const t = /^#icon=([\w.-]+)$/.exec(location.hash)?.[1], address = location.hash; if (address.startsWith('#icon')) history.replaceState(null, '', location.pathname);
  if (demo.on || demo.home()) return ''; // opened before: what is saved here is newer than what the icon holds
  if (t && localStorage.getItem(USED) !== mark(t)) { const x = await unpack(t); if (x) try { if (x.j.pin !== false && store.readBackup(x.j).some(store.isPrivate)) { held = {x, t}; history.replaceState(null, '', location.pathname + address); return ''; }
    moveIn(x, t); return '#moved'; } catch {} }
  return '#trial'; }

/* ---------- what to tap ---------- */
const SHARE = '<svg class="icshare" viewBox="0 0 24 24" role="img" aria-label="a square with an arrow pointing up"><path d="M12 15V3M8 6.500 12 2.500l4 4M8 10H5.500v11h13V10H16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const where = /CriOS|EdgiOS/.test(UA) ? `Tap <b>Share</b> ${SHARE} beside the web address.` : /FxiOS/.test(UA) ? `Open the menu and tap <b>Share</b> ${SHARE}.` : `Tap <b>Share</b> ${SHARE}. If you don't see it, tap the <b>three dots</b> beside the web address first.`;
// A page opened inside another app, such as Mail or Facebook, has no Share button that can do this.
const inside = apple && !/Safari\//.test(UA);
export function how(easy) { const ok = easy && !inside, red = kids().some(k => { const a = here.get(k.id); return a.alert || a.alertdo; }); return `<div class="stackf ichow"><h2 tabindex="-1" autofocus>Save FridgeFort as an app</h2>
  ${inside ? '<p>This page is open inside another app, which cannot add icons. Save a backup, then open <b>app.fridgefort.com</b> in Safari and choose <b>I have a backup</b>.</p>' : `<ol class="steps"><li>${where}</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>If you see <b>Open as Web App</b>, leave it on. Tap <b>Add</b>.</li><li>Open FridgeFort from its new icon.${ok ? ' Your setup goes with it.' : ' Then choose <b>I have a backup</b>.'}</li></ol>
  <p><b>From then on, use only the icon.</b> This page keeps its own copy, and the two do not match each other.</p>`}
  ${red ? '<p class="icred"><b>The red alert box on your helper sheet does not come along.</b> Type it again in the app before you print a sheet there.</p>' : ''}
  ${ok ? '<details><summary>If the icon asks you to set up again</summary><p>Come back here and save a backup. Then open the icon and choose <b>I have a backup</b>.</p><div><button class="btn alt" data-a="backup">Save a backup</button></div></details>' : `${inside ? '' : '<p>Before you start, save a backup. It carries your setup to the icon.</p>'}<div><button class="btn alt" data-a="backup">Save a backup</button></div>`}
  <p id="erbmsg" role="status"></p><div><button class="btn" data-a="close">Close</button></div></div>`; }
