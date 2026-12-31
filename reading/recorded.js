/* The recorded voices for Story Trail. voices/<voice>/<story id>.mp3 is a story, and voices/<voice>.json has its times, in seconds:
     title  where the title ends
     story  where the story ends
     w[i]   when word i starts
     cut    [i, a, b, c, d] for each highlighted word i: the voice stops at a, before the word, and goes on from b, after it.
            c to d is the same word said alone.
     file, size and text show that the right file arrived whole, and which story text it was made from.
   say.mp3 has the short lines between stories: lines[key] = [the words, from, to].
   Only the voice a child picks is saved on the device, in a cache of its own, so a new version of the hub keeps it. */
import {STORIES} from './stories.js';
import {textMark} from './logic.js';
export const TAPES = [{id: 'heart', name: 'Heart', desc: 'American woman'}, {id: 'emma', name: 'Emma', desc: 'British woman'}, {id: 'puck', name: 'Puck', desc: 'American man'}];
export const nameOf = v => TAPES.find(t => t.id === v)?.name;
const CACHE = 'storytrail-voices', at = f => new URL('voices/' + f, import.meta.url).href, box = async () => { try { return await caches.open(CACHE); } catch { return null; } };
const url = (v, id, m) => at(`${v}/${id}.mp3?${m.file}`);

/* ---------- getting the files ---------- */
const lists = {}, list = v => lists[v] ||= fetch(at(v + '.json')).then(r => { if (!r.ok) throw Error(v); return r.json(); }).catch(e => { delete lists[v]; throw e; });
async function bytes(v, id, m, signal) { const u = url(v, id, m), c = await box(), kept = await c?.match(u); if (kept) return kept.arrayBuffer();
  const r = await fetch(u, {signal}), b = await r.arrayBuffer(); if (!r.ok || b.byteLength !== m.size) throw Error(u); // a sign-in page or half a file is not a story
  try { await c?.put(u, new Response(b.slice(0), {headers: {'Content-Type': 'audio/mpeg', 'Content-Length': b.byteLength}})); } catch {} return b; } // no room left: it still plays
/* Saves one voice for offline reading, three files at a time, and clears the voices nobody on this device uses.
   told(done, all, failed) hears how it is going. */
let job = null;
export function keep(v, used, told) { if (job?.v === v) { job.told = told; told(...job.at); return; } job?.stop.abort(); job = null; if (!v) { tidy(used); return; }
  const me = job = {v, told, stop: new AbortController(), at: [0, 1, false]}, tell = (...a) => { if (job === me) me.told(...(me.at = a)); }; tell(0, 1, false);
  (async () => { await tidy(used); const all = Object.entries(await list(v)), left = [...all], c = await box(); let done = 0, failed = !c;
    await Promise.all([1, 2, 3].map(async () => { for (let f; !me.stop.signal.aborted && (f = left.shift());) { try { if (!await c?.match(url(v, ...f))) { await bytes(v, ...f, me.stop.signal); if (!await c?.match(url(v, ...f))) throw 0; } done++; } catch { failed = true; } tell(done, all.length, false); } }));
    tell(done, all.length, failed); if (failed && job === me) job = null; })().catch(() => { tell(0, 1, true); if (job === me) job = null; }); }
async function tidy(used) { try { const c = await caches.open(CACHE), good = new Set(); for (const v of used) for (const [id, m] of Object.entries(await list(v))) good.add(url(v, id, m)); for (const k of await c.keys()) if (!good.has(k.url)) await c.delete(k); } catch {} }

/* ---------- playing ---------- */
/* The same sound, faster or slower, without making the voice higher or lower: short overlapping slices are laid closer together
   or further apart, each one moved a little to where it lines up best with the slice before. */
export function stretch(x, rate, hz) { if (Math.abs(rate - 1) < .01) return x; const n = Math.round(hz * .04) & ~1, h = n / 2, reach = Math.round(hz * .008), out = new Float32Array(Math.ceil(x.length / rate) + n), fade = Float32Array.from({length: n}, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / n));
  let last = 0; for (let o = 0; o + n <= out.length; o += h) { const want = Math.round(o * rate); if (want >= x.length) break; let best = want;
    if (o) { const like = last + h, fit = p => { let s = 0; for (let i = 0; i < h; i += 4) s += (x[like + i] || 0) * (x[p + i] || 0); return s; }; let top = -Infinity; const scan = (from, to, step) => { for (let p = from; p <= to; p += step) { const s = p < 0 ? -Infinity : fit(p); if (s > top) { top = s; best = p; } } }; scan(want - reach, want + reach, 4); scan(best - 3, best + 3, 1); }
    for (let i = 0; i < n; i++) out[o + i] += (x[best + i] || 0) * (o || i >= h ? fade[i] : 1); last = best; }
  return out.subarray(0, Math.ceil(x.length / rate)); }

/* player(sound, speed): sound() gives the page's AudioContext, speed() the child's talking speed. One sound plays at a time. */
export function player(sound, speed) {
  let node = null, turn = 0; const open = {}; // the last story and the last set of lines, ready to play
  const stop = () => { turn++; try { node?.stop(); } catch {} node = null; };
  // Plays from..to, in seconds. word(t) hears the time it has reached, and done(false) means the sound could not start.
  function play(buf, from, to, {word, done} = {}) { stop(); const mine = turn, ac = sound(), rate = speed(), hz = buf.sampleRate; if (!ac) return done?.(false);
    try { navigator.audioSession.type = 'playback'; } catch {} // an iPhone's silent switch would mute it otherwise
    const x = stretch(buf.getChannelData(0).subarray(Math.round(from * hz), Math.round(to * hz)), rate, hz), b = ac.createBuffer(1, Math.max(1, x.length), hz), d = b.getChannelData(0); d.set(x); const edge = Math.min(Math.round(hz * .008), x.length); for (let i = 0; i < edge; i++) { d[i] *= i / edge; d[x.length - 1 - i] *= i / edge; } // no click at a cut
    const n = node = ac.createBufferSource(), t0 = ac.currentTime + .03, end = ok => { if (mine !== turn) return; stop(); done?.(ok); }; n.buffer = b; n.connect(ac.destination); n.onended = () => end(true); n.start(t0);
    if (ac.state !== 'running') ac.resume().catch(() => {}); setTimeout(() => { if (ac.currentTime < t0) end(false); }, 2500);
    const move = () => { if (mine !== turn) return; word(from + Math.max(0, ac.currentTime - t0) * rate); requestAnimationFrame(move); }; if (word) move(); }
  async function get(v, id) { const k = `${v}/${id}`, slot = id === 'say' ? 'say' : 'story'; if (open[slot]?.k === k) return open[slot].got; const o = open[slot] = {k};
    o.got = (async () => { const m = (await list(v))[id], s = STORIES.find(s => s.id === id); if (!m || s && m.text !== textMark(s)) return null; const b = await bytes(v, id, m), ac = sound(); if (!ac) return null; return o.now = {m, buf: await new Promise((yes, no) => ac.decodeAudioData(b, yes, no)?.catch?.(no))}; })().catch(() => { if (open[slot] === o) delete open[slot]; return null; }); return o.got; }
  const line = (v, key, o) => { const s = open.say?.k === v + '/say' && open.say.now, l = s && s.m.lines[key]; if (l) play(s.buf, l[1], l[2], o); return !!l; };
  return {stop, line, // line: says a short line if it is ready, and tells you if it was
    sample(v, key) { stop(); const mine = turn; get(v, 'say').then(() => { if (mine === turn) line(v, key); }); },
    ready: v => get(v, 'say'),
    // One story, or null when it can't be had, so that the device's own voice reads instead.
    async story(v, id) { const s = await get(v, id); return s && {v, m: s.m, play: (from, to, o) => play(s.buf, from, to, o)}; }};
}
