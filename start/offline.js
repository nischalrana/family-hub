/* Saving the hub for use without internet, and saying truthfully how far that is. sw.js saves every file or none, so a worker
   that became active means the whole hub is on this device. Key Steps has its own worker and its own files. */
const worker = globalThis.navigator?.serviceWorker, LATER = [3e4, 6e4, 12e4, 3e5, 6e5];
const at = {hub: worker ? 'saving' : 'never', piano: worker ? 'saving' : 'never'}; // saving, saved, failed or never (this browser can't)
let keep = () => {}, tries = 0, timer;

const settled = r => new Promise(done => { if (r.active) return done(true); const w = r.installing || r.waiting; if (!w) return done(false);
  const look = () => { if (w.state === 'activated') done(true); else if (w.state === 'redundant') done(!!r.active); }; w.addEventListener('statechange', look); look(); });
async function save(part, file, then) { if (at[part] !== 'saved') { at[part] = 'saving'; paint(); }
  try { const r = await worker.register(file); then(r); at[part] = await settled(r) ? 'saved' : 'failed'; } catch { at[part] = 'failed'; }
  paint(); if (at[part] === 'failed') { clearTimeout(timer); timer = setTimeout(again, LATER[Math.min(tries++, LATER.length - 1)]); } }
const hub = () => save('hub', 'sw.js', keep), piano = () => save('piano', '../key-steps-piano/sw.js', r => r.update().catch(() => {}));
export function again() { clearTimeout(timer); if (!worker) return; if (at.hub === 'failed') hub(); if (at.piano === 'failed') piano(); }
export function start(got) { keep = got; hub(); piano(); addEventListener('online', again); }

const SAY = {
  saving: 'Saving the hub on this device, so it works without internet. Stay online for a moment.',
  failed: 'Not ready to use without internet yet, because some files could not be saved. Stay online. The hub keeps trying by itself.',
  never: 'This browser can\'t save the hub, so it needs internet each time.',
  saved: 'Saved on this device. From now on it works without internet.',
  piano: 'Saved on this device. From now on it works without internet, except for the piano game, which is not saved yet.',
};
const now = () => at.hub === 'saved' && at.piano !== 'saved' ? 'piano' : at.hub;
const words = () => `<span>${SAY[now()]}</span>${at.hub === 'failed' ? ' <button type="button" class="btn alt" data-a="offagain">Try again</button>' : ''}`;
// line() always says how it stands. note() is for places that only need to hear about a problem.
export const line = () => `<div class="none offl" data-off="all" role="status">${words()}</div>`;
export const note = () => `<div class="none offl" data-off="bad" role="status" ${['failed', 'never'].includes(at.hub) ? '' : 'hidden'}>${words()}</div>`;
export function paint() { const h = words(); document.querySelectorAll('.offl').forEach(e => { e.hidden = e.dataset.off === 'bad' && !['failed', 'never'].includes(at.hub); if (e.innerHTML !== h) e.innerHTML = h; }); }
export const ACT = {offagain: () => { tries = 0; again(); }};
