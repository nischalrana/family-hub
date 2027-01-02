/* Erasing for good: one child, or everything on this device. cloud.js erases the online copy. No screens here. */
import {store, kids, dropKid, seal, demo} from './store.js';

const PRE = demo.on ? 'demo:' : '', PIANO = PRE + 'keysteps.v1', LINK = PRE + 'fam:piano';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const keys = () => { const l = []; for (let i = 0; i < localStorage.length; i++) l.push(localStorage.key(i)); return l; };

/* ---------- one child ---------- */
const OWN = ['chset.', 'pref.', 'care.', 'img.chore-'], BY_KID = ['prog', 'time', 'chw'];
const belongs = (id, r, kid) => !r.x && (OWN.some(p => id === p + kid) || (BY_KID.includes(r.k) && r.d.kid === kid) || (r.k === 'chore' && !!r.d.kids?.[kid]) || (r.k === 'event' && !!r.d.kids?.includes(kid)));
// Children who were removed but still have something saved here.
export const leftovers = () => [...store._raw].filter(([id, r]) => r.k === 'kid' && r.x).map(([id]) => id.slice(4)).filter(kid => [...store._raw].some(([id, r]) => belongs(id, r, kid)));
/* Removes a child with their chores, points, scores, minutes, notes and pictures. Chores and events shared with someone else
   stay for them. Family messages and to-dos stay, because they are not only about this child. */
export function eraseKid(kid) {
  const name = kids().find(k => k.id === kid)?.name || '';
  for (const [id, r] of [...store._raw]) { if (!belongs(id, r, kid)) continue;
    if (r.k === 'chore') { const {[kid]: _, ...left} = r.d.kids; if (Object.keys(left).length) { store.set(id, 'chore', {...r.d, kids: left}); continue; } for (const p of ['c-' + id, ...(r.d.steps || []).map(s => 's-' + s.id)]) store.del('img.' + p); }
    if (r.k === 'event') { const left = r.d.kids.filter(k => k !== kid); if (left.length || r.d.folks?.length) { store.set(id, 'event', {...r.d, kids: left}); continue; } }
    store.del(id); }
  dropKid(kid);
  // Key Steps keeps its own copy of the piano player in this browser.
  const link = read(LINK) || {}, piano = read(PIANO);
  if (Array.isArray(piano?.profiles)) { const l = piano.profiles.filter(p => link[kid] ? p.id !== link[kid] : p._k !== kid && !(name && String(p.name).trim().toLowerCase() === name.trim().toLowerCase())); if (l.length < piano.profiles.length) localStorage.setItem(PIANO, JSON.stringify({...piano, profiles: l})); }
  if (link[kid]) { delete link[kid]; localStorage.setItem(LINK, JSON.stringify(link)); }
  for (const k of keys()) if (k === `${PRE}fam:chage.${kid}` || (k.startsWith(PRE + 'fam:') && !k.startsWith(PRE + 'fam:doc:') && k.endsWith(':' + kid))) localStorage.removeItem(k);
}

/* ---------- this device ----------
   Other apps can share this web address, so only the hub's and Key Steps' own items go. Nothing can be saved again until the page reloads.
   fam:icon holds no names. It stops a Home Screen icon from bringing back the trial it was added with. */
export function eraseDevice() {
  seal(); for (const k of keys()) if (/^(fam:|keysteps|hubdemo|demo:)/.test(k) && k !== 'fam:icon') localStorage.removeItem(k);
  try { for (const k of Object.keys(sessionStorage)) if (k.startsWith('fam:')) sessionStorage.removeItem(k); } catch {}
}
