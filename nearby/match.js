/* Deciding what two devices need to send each other. No screens and no network here.
   A document is {k: kind, d: data, u: time of last change, x: deleted?}, the same as in shared/store.js.
   The newer copy wins. Game progress is saved per device, so two devices played apart both keep their part. */
const DAY = 864e5, KEEP = ['glock', 'lock']; // the parents' PIN and a visiting grown-up's code belong to one device
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
export const index = raw => Object.fromEntries([...raw].filter(([, r]) => !KEEP.includes(r.k)).map(([id, r]) => [id, r.u]));
/* What this device has that the other one, holding theirs {id: u}, does not. */
export const news = (raw, theirs) => [...raw].filter(([id, r]) => !KEEP.includes(r.k) && !(own(theirs, id) >= r.u)).map(([id, r]) => ({id, k: r.k, d: r.d, u: r.u, ...(r.x ? {x: 1} : {})}));
/* Is the family on this device the one the other device has? a and b are {fam, hub, kids: [[id, name]]}. Devices that were matched
   before share fam. A device filled from a backup shares only the hub number, and that also stays when a family starts over, so then
   a child has to be the same too. Anything else is a different family, and the page asks before replacing it. */
export const same = (a, b) => (!!a.fam && a.fam === b.fam) || (!!a.hub && a.hub === b.hub && Array.isArray(b.kids) && a.kids.some(([i, n]) => b.kids.some(k => Array.isArray(k) && k[0] === i && k[1] === n)));
/* Checks one arriving document. The other device is trusted to be family, but not to be free of mistakes. */
export const good = (r, now = Date.now()) => !!r && typeof r.id === 'string' && r.id.length > 0 && r.id.length < 200 && typeof r.k === 'string' && r.k.length < 20 && !KEEP.includes(r.k)
  && !!r.d && typeof r.d === 'object' && Number.isFinite(r.u) && r.u > 0 && r.u < now + DAY && JSON.stringify(r.d).length < 1e5;
/* Saves what is new here. Returns how many were saved, how many were refused, and how many did not fit. */
export function take(store, list, now = Date.now()) {
  const n = {saved: 0, bad: 0, full: 0};
  for (const r of Array.isArray(list) ? list : []) {
    if (!good(r, now)) { n.bad++; continue; }
    if (store._raw.get(r.id)?.u >= r.u) continue;
    store._put(r.id, {k: r.k, d: r.d, u: r.u, ...(r.x ? {x: 1} : {})}); store.kept(r.id) ? n.saved++ : n.full++;
  }
  if (n.saved) store._tell('cloud'); return n;
}
/* Long messages travel in pieces. "+" means more is coming, "." ends the message. */
const SIZE = 12000, LONGEST = 3e7;
export function pieces(o) { const s = JSON.stringify(o), l = []; for (let i = 0; i < s.length; i += SIZE) l.push((i + SIZE < s.length ? '+' : '.') + s.slice(i, i + SIZE)); return l; }
export function joiner(f) { let s = ''; return p => { if (typeof p !== 'string') return; s += p.slice(1); if (s.length > LONGEST) throw Error('too long'); if (p[0] === '.') { const t = s; s = ''; f(JSON.parse(t)); } }; }
