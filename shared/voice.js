/* Which voice reads aloud. Every game that speaks uses this list, and one choice for each child on this device: made in
   one game, it carries to the rest. It stays on this device, because every device has different voices. No screens here.
   Automatic picks a voice that is on the device itself, so reading works without internet and the words stay here. */
import {local} from './store.js';
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|pipe organ|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;
const FEM = /female|woman|samantha|zira|aria|jenny|karen|moira|tessa|serena|ava|allison|susan|victoria|fiona|emma|libby|sonia|natasha|michelle|ana\b|joanna|salli|kimberly|ivy|kendra|nicole|olivia|amy|catherine|hazel|heera|neerja|clara|nancy|sara|jane|elizabeth|ashley|cora|emily|monica/i;
const MALE = /\bmale|man\b|daniel|alex\b|david|guy|mark|fred|ryan|aaron|tom\b|christopher|eric|andrew|brian|arthur|oliver|rishi|george|james|matthew|joey|justin|russell|william|thomas|liam|davis|tony|jason|roger|steffan|ralph|junior/i;
export const online = v => v.localService === false; // the browser says this voice is made on a server
const quality = v => { const n = v.name; return (/natural|neural|online|wavenet|studio/i.test(n) ? 60 : 0) + (/premium/i.test(n) ? 50 : 0) + (/enhanced/i.test(n) ? 40 : 0) + (/google/i.test(n) ? 25 : 0) - (/espeak|mbrola/i.test(n) ? 40 : 0) - (NOVELTY.test(n) ? 100 : 0) + (/^en[-_]US/i.test(v.lang) ? 6 : /^en[-_](GB|AU|CA|IE|NZ)/i.test(v.lang) ? 4 : 0); };
export const silly = v => NOVELTY.test(v.name);
export const natural = v => quality(v) >= 40;
const score = v => quality(v) - (online(v) ? 1000 : 0), gender = v => FEM.test(v.name) && !/\bmale\b/i.test(v.name) ? 'f' : MALE.test(v.name) ? 'm' : '';
export let voices = [];
export const sorted = l => l.filter(v => /^en/i.test(v.lang)).sort((a, b) => score(b) - score(a));
const subs = [], load = () => { try { voices = sorted(speechSynthesis.getVoices()); subs.forEach(f => f()); } catch {} };
export const onVoices = f => subs.push(f);
export { load };
load(); try { speechSynthesis.addEventListener('voiceschanged', load); } catch {}

// A voice for a character: g is 'f' or 'm' if it matters. A chosen voice that needs internet waits until there is some.
export function pick(name, g, silly, list = voices, on = globalThis.navigator?.onLine !== false) {
  const usable = on ? list : list.filter(v => !online(v)), named = name && usable.find(v => v.name === name); if (named) return named;
  const ok = usable.filter(v => silly || !NOVELTY.test(v.name)); if (!ok.length) return usable[0] || null;
  return (g && ok.find(v => gender(v) === g && score(v) >= score(ok[0]) - 30)) || ok[0]; // the wanted kind of voice, unless it is much worse
}
/* Gives each character a voice of its own while there are enough: the kind of voice it wants first, then an accent nobody has yet.
   Only voices on the device itself are handed out, if there are any. own is false when a voice has to be shared. */
export function castOf(chars, list = voices) {
  const here = list.filter(v => !online(v)), pool = (here.length ? here : list).filter(v => !NOVELTY.test(v.name)), used = new Set(), places = new Set(), out = {};
  for (const c of chars) {
    const free = pool.filter(v => !used.has(v)), worth = v => (c.g && gender(v) === c.g ? 4 : c.g && gender(v) ? -4 : 0) + (places.has(v.lang) ? 0 : 2);
    const v = used.size ? free.map((v, i) => [worth(v), -i, v]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0]?.[2] : free[0];
    if (v) { used.add(v); places.add(v.lang); out[c.id] = {v, own: true}; } else out[c.id] = {v: pool.find(v => c.g && gender(v) === c.g) || pool[0] || list[0] || null, own: false};
  }
  return out;
}
const PLACE = {US: 'US', GB: 'UK'}, place = v => { const r = v.lang.split(/[-_]/)[1]?.toUpperCase(); try { return PLACE[r] || new Intl.DisplayNames('en', {type: 'region'}).of(r); } catch { return ''; } };
// A name a family can read. Some devices only give codes, such as en-us-x-sfg-local, so those get a number.
export const nameOf = (v, list = voices) => { const n = v.name.replace(/^(Microsoft|Google|Apple) /, '').replace(/ Online| ?\((Natural|Enhanced|Premium)\)| - English.*$/g, '').trim(), p = place(v); return (/^en[-_]|^english/i.test(n) ? `Voice ${list.indexOf(v) + 1}` : n) + (p ? `, ${p}` : ''); };
export const robotic = () => voices.find(v => /zarvox|trinoids|robot/i.test(v.name));

/* ---------- each child's choice ---------- */
const START = {vchar: 'story', vname: null, vrate: 1, vstory: null}, TAPES = ['heart', 'emma', 'puck'], CAST = ['story', 'fairy', 'wizard', 'mouse', 'giant', 'robot'], OLD = {old: 'wizard'};
const read = k => { try { return JSON.parse(local.get(k)) || null; } catch { return null; } };
// A child picks either one of the device's voices (vname) or a character (vchar). vstory is the recorded voice for Story Trail only.
const tidy = c => ({vchar: !c.vname && CAST.includes(c.vchar) ? c.vchar : 'story', vname: typeof c.vname === 'string' && c.vname || null, vrate: Math.min(1.3, Math.max(.7, +c.vrate || 1)), vstory: TAPES.includes(c.vstory) ? c.vstory : null});
// Before there was one choice, each game kept its own. The first one that a child had changed carries over.
function before(kid) { for (const g of ['chess', 'checkers', 'reading', 'memory', 'mancala']) { const o = read(`fam:${g}:${kid}`); if (!o) continue; const c = tidy(g === 'mancala' ? {vchar: OLD[o.who] || o.who, vname: o.name, vrate: o.rate} : o); if (c.vchar !== 'story' || c.vname || c.vrate !== 1) return c; } return START; }
export const choice = kid => { if (!kid) return {...START}; const c = read('fam:voice:' + kid); return c ? tidy(c) : {...before(kid)}; };
export const choose = (kid, p) => { if (kid) local.set('fam:voice:' + kid, JSON.stringify({...choice(kid), ...p})); };
