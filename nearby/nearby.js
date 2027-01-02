/* Sync devices: matching two devices over home Wi-Fi, with nothing kept or passed on by a server.
   It never opens a signed-in family's data. In the copy that is sold (tools/sold.mjs), the hub opens this page from
   Parents > Sync devices, and only an unlocked hub can be shared. Anywhere else it is a test page for trial families,
   with a made-up family and a result to send back, and nothing links to it.
   A new device receives the whole family. Two devices of the same family send each other what is newer. */
import {store, local, demo, newId, kids} from '../shared/store.js';
import {askParent} from '../shared/unlock.js';
import {index, news, take, good, same} from './match.js';
import {link, unpack} from './link.js';
import {joined, selling} from '../shared/paid.js';
import {device, kinds, apart, span, words, BIG} from './report.js';

const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), FAM = 'fam:nearby', TEST = 'fam:nearbytest', DONE = 'hubnearby', TOLD = 'hubnearby.report', LAST = 'fam:synced';
const SOLD = selling(), SHARE = SOLD ? 'Show code' : 'Share from this device', JOIN = SOLD ? 'Scan' : 'Join the other device', PAGE = SOLD ? 'open <b>Sync devices</b>' : 'open this page';
const trial = () => demo.guest ? null : demo.trial(), title = () => store.get('settings')?.title || 'FridgeFort';
let at = 'start', err = '', code = '', it = null, cam = null, facing = 'environment', role = '', known = {}, n = {in: 0, out: 0, bad: 0, full: 0}, hi = null, asked = null, ready = false, rep = null, offline = false;
const me = () => device(navigator, !!navigator.standalone || matchMedia('(display-mode: standalone)').matches);
// The result of a try is kept until the next one, also across the reload that ends a first copy.
const note = (o, done) => { if (!rep) return; Object.assign(rep, o); if (done) { rep.net = navigator.onLine ? 'the device was on a network' : 'the device said it was offline'; sessionStorage.setItem(TOLD, words(rep)); } };
const go = (to, why = '') => { if (to !== at) stopCam(); at = to; err = why; draw(); $('h1')?.focus({preventScroll: true}); scrollTo(0, 0); };
const count = (x, word) => `${x} ${word}${x === 1 ? '' : 's'}`;

/* ---------- the camera ----------
   Turning it on first also lets the browser use this device's plain Wi-Fi address, which some home networks need. */
async function startCam() {
  if (!navigator.mediaDevices?.getUserMedia) { note({camera: 'none in this browser'}); throw Error('none'); }
  stopCam(); let s; try { s = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: facing, width: {ideal: 1280}, height: {ideal: 1280}}}); note({camera: 'allowed'}); } catch (e) { note({camera: 'refused, ' + e.name}); throw e; } cam = {s, on: true}; return s;
}
function stopCam() { if (!cam) return; cam.on = false; clearTimeout(cam.t); cam.s.getTracks().forEach(t => t.stop()); cam = null; }
const reader = () => globalThis.jsQR ? Promise.resolve() : new Promise((y, no) => { const s = document.createElement('script'); s.src = 'jsqr.js'; s.onload = y; s.onerror = no; document.head.append(s); });
async function scan(f) {
  try { await Promise.all([reader(), startCam()]); } catch { stopCam(); err = 'The camera could not be opened. Allow it in the browser, or use the text code below.'; draw(); return; }
  const v = $('.cam video'), me = cam; if (!v || !me) return stopCam(); v.srcObject = me.s; v.play().catch(() => {});
  const c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently: true});
  const look = () => { if (!me.on) return; if (v.videoWidth) { const k = Math.min(1, 800 / Math.min(v.videoWidth, v.videoHeight)), side = Math.round(Math.min(v.videoWidth, v.videoHeight) * k); c.width = c.height = side; // the middle square, as shown on screen
      x.drawImage(v, (v.videoWidth - side / k) / 2, (v.videoHeight - side / k) / 2, side / k, side / k, 0, 0, side, side); const r = globalThis.jsQR(x.getImageData(0, 0, side, side).data, side, side, {inversionAttempts: 'dontInvert'}); if (r?.data) f(r.data); }
    if (me.on) me.t = setTimeout(look, 160); };
  const from = Date.now(); note({since: from}); look();
}

/* ---------- connecting ---------- */
const WHY = {unreachable: 'The two devices could not reach each other. Check that both are on the same home Wi-Fi, not guest Wi-Fi or mobile data, and that any VPN is off. Some guest and school networks never allow this. You can use a backup file instead.', closed: 'The connection closed. Everything received so far is saved. Connect again to carry on.', garbled: 'Something arrived damaged, so the connection was closed. Start again.'};
function begin() { it?.end(); known = {}; n = {in: 0, out: 0, bad: 0, full: 0}; hi = asked = null; ready = false; code = ''; rep = {role, me: me()}; sessionStorage.removeItem(TOLD);
  it = link({open: hello, message: hear, lost: why => { it = null; if (!hi && !ready) note({result: why === 'unreachable' ? 'could not connect' : 'stopped, ' + why}, 1); if (!['joined', 'gave'].includes(at)) go('start', WHY[why]); }}); }
const canShare = () => !!trial() && (!SOLD || demo.paid());
async function share() {
  if (!canShare() || !await askParent()) return; role = 'first'; begin(); go('making');
  try { await startCam(); } catch {} stopCam();   // no camera is fine: the codes can be sent as text
  try { code = await it.first(); note({mine: kinds(code)}); go('first'); } catch (e) { it?.end(); note({result: 'no usable address'}, 1); go('start', e.message); }
}
async function join() { if (trial() && !await askParent()) return; role = 'second'; begin(); go('scan1'); }
let busy = false;
async function read(text, typed) { // a code from the camera or typed in
  if (busy || !it) return; const d = unpack(text), want = role === 'first' ? 'answer' : 'offer';
  if (!d) { say('That is not a code from this page.'); return; } if (d.type !== want) { say(want === 'offer' ? 'That is the second code. Scan the one the other device showed first.' : 'That is this device\'s own kind of code. Scan the code on the other device.'); return; }
  busy = true; note({theirs: kinds(text), typed, ...(!typed && rep?.since ? {read: Date.now() - rep.since} : {}), at: Date.now()}); try { if (role === 'first') { await it.finish(d); go('wait'); } else { stopCam(); code = await it.second(d); note({mine: kinds(code)}); go('second'); } } catch (e) { go('start', e.message?.startsWith('This device') ? e.message : 'That code did not work. Start again on both devices.'); } finally { busy = false; }
}
const say = t => { const e = $('.err'); if (e && e.textContent !== t) e.textContent = t; };

/* ---------- matching ---------- */
const self0 = () => ({fam: local.get(FAM), hub: trial()?.hub, kids: kids().map(k => [k.id, k.name])}), stamp = () => { if (SOLD) local.set(LAST, String(Date.now())); };
const family = () => { let f = local.get(FAM); if (!f) local.set(FAM, f = newId() + newId()); return f; };
function hello() { if (role === 'first') { note({took: Date.now() - rep.at, result: 'connected'}, 1); it.send({t: 'hi', v: 1, ...self0(), fam: family(), title: title(), setup: demo.now().setup, trial: trial(), test: !!local.get(TEST), now: Date.now(), on: rep.me, have: index(store._raw)}); } go('wait'); }
const self = () => ({t: 'me', now: Date.now(), on: rep.me}), other = m => note({them: typeof m.on === 'string' ? m.on.slice(0, 80) : '', clock: apart(m.now), result: 'connected'}, 1);
function hear(m) {
  if (m?.t === 'hi' && role === 'second' && !hi && m.v === 1 && typeof m.fam === 'string' && m.setup && m.have) { hi = m; other(m);
    if (!trial()) return it.send({...self(), new: true, have: {}}); if (same(self0(), m)) { local.set(FAM, m.fam); if (m.trial?.key && !demo.paid()) demo.join(m.trial); ready = true; known = {...m.have}; it.send({...self(), have: index(store._raw)}); return tell(true); }
    asked = m; return go('replace'); }
  if (m?.t === 'me' && role === 'first' && m.have && typeof m.have === 'object') { other(m); known = m.new ? {} : {...m.have}; ready = true; return tell(true); }
  if (m?.t === 'docs' && Array.isArray(m.l)) { if (role === 'second' && !ready) return arrive(m.l);
    const r = take(store, m.l); for (const d of m.l) if (good(d)) known[d.id] = Math.max(known[d.id] || 0, d.u); n.in += r.saved; n.bad += r.bad; n.full += r.full; note({items: `${n.in} in, ${n.out} out`}, 1); stamp(); if (at === 'on') draw(); else go('on'); }
  if (m?.t === 'got') { n.out = m.n; stamp(); note({items: `${+m.n} copied to the other device`}, 1); go('gave'); }
}
// Sends what the other device does not have yet. The first time it sends even when there is nothing, so both know they match.
function tell(always) { if (!it || !ready) return; const l = news(store._raw, known); if (!l.length && !always) return; for (const r of l) known[r.id] = r.u; n.out += l.length; it.send({t: 'docs', l}); if (at === 'on') draw(); }
store.on(why => { if (why !== 'cloud') tell(); });
/* A new device starts the family's trial with everything that arrived, in one step, so it can never hold half a family. */
function arrive(l) {
  const at0 = Date.now(), docs = l.filter(r => good(r, at0)).map(r => [r.id, {k: r.k, d: r.d, u: r.u, ...(r.x ? {x: 1} : {})}]);
  try { demo.start(hi.setup, docs, {to: String(hi.trial?.to || ''), from: joined(trial(), hi.trial)}); } catch (e) { it.end(); it = null; return go('start', e.message); }
  const put = (k, v) => localStorage.setItem('demo:' + k, v); put(FAM, hi.fam); if (hi.test) put(TEST, '1'); if (SOLD) put(LAST, String(Date.now()));
  const f = JSON.parse(localStorage.getItem('hubdemo')); if (!f.trial.hub && Number.isFinite(hi.trial?.ask)) { f.trial.ask = hi.trial.ask; localStorage.setItem('hubdemo', JSON.stringify(f)); } // joining does not restart the 14 days
  sessionStorage.setItem(DONE, docs.length); note({items: `${docs.length} copied here`}, 1); at = 'joined'; it.send({t: 'got', n: docs.length});
  const leave = () => { if (it && !it.sent()) return setTimeout(leave, 50); setTimeout(() => location.reload(), 300); }; leave();
}
async function madeUp() { const D = await import('../demo/setup.js'), s = {...D.STARTERS.two[2](), family: 'Maple', title: 'the2'}; demo.start(s, D.build(s, Date.now()), {to: ''}); localStorage.setItem('demo:' + TEST, '1'); location.reload(); }

/* ---------- screens ---------- */
const report = () => { const t = SOLD ? '' : sessionStorage.getItem(TOLD); return t ? `<details class="report"${err ? ' open' : ''}><summary>Test result to send back</summary><p class="soft">No names or network addresses are in it.</p><pre id="report" tabindex="0">${esc(t)}</pre><div><button class="btn alt" data-a="report">Copy result</button></div></details>` : ''; };
const clocks = () => rep?.clock > BIG ? `<p class="note">The clocks on these devices are ${span(rep.clock)} apart. Turn on automatic date and time on both. Otherwise an older change can replace a newer one.</p>` : '';
const text = (label, done) => `<details><summary>No camera? Use a text code</summary>${code ? `<label>This device's code<textarea id="mine" rows="4" readonly>${esc(code)}</textarea></label><div><button class="btn alt" data-a="copy">Copy</button></div>` : ''}${done ? `<label>${label}<textarea id="theirs" rows="4" autocomplete="off" spellcheck="false"></textarea></label><div><button class="btn alt" data-a="typed">Use this code</button></div>` : ''}</details>`;
const camera = '<div class="cam"><video playsinline muted aria-label="Camera view"></video></div>', E = () => `<p class="err" role="alert">${esc(err)}</p>`, stop = '<div class="quick"><button class="btn alt" data-a="stop">Stop</button></div>';
const todos = () => store.all('todo').sort((a, b) => b.at - a.at).slice(0, 5);
const NOFIT = () => `${n.full ? `<p class="err">${count(n.full, 'item')} did not fit in this browser.</p>` : ''}${n.bad ? `<p class="err">${count(n.bad, 'item')} could not be read. Check that the date and time are right on both devices.</p>` : ''}`;
const last = () => { const t = +local.get(LAST), d = new Date(t), hour = d.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'}); return !t ? '' : d.toDateString() === new Date().toDateString() ? `today at ${hour}` : `${d.toLocaleDateString('en-US', {month: 'long', day: 'numeric'})} at ${hour}`; };
/* The first page in the copy that is sold. A new device, or a trial that is not unlocked, can only scan. */
const front = () => { const t = trial(), done = sessionStorage.getItem(DONE), open = canShare(), when = last();
  if (done) return `<h1 tabindex="-1">Your hub is on this device now</h1><p class="ok" role="status"><i></i><span>Up to date, ${when}.</span></p><p>${count(+done, 'item')} arrived for ${esc(title())}. The parents' PIN stays on the other device, so choose one here too, under <b>Parents</b>.</p><div class="quick"><a class="btn" href="../index.html">Open the hub</a></div>`;
  return `<h1 tabindex="-1">Sync devices</h1>${E()}${err ? '<div><a class="btn alt" href="../index.html#backup">Go to backups</a></div>' : ''}
    <p>Two devices on the same home Wi-Fi copy your hub straight to each other. It does not pass through a website, account or online database, and it works without internet.</p>
    ${when ? `<p class="soft">Last synced ${when}.</p>` : ''}
    ${demo.on && !t ? '<p class="note">A demo or guest play is running here. End it first.</p>' : open ? `<div class="quick"><button class="btn" data-a="share">${SHARE}</button><button class="btn alt" data-a="join">${JOIN}</button></div><p class="soft">Choose <b>${SHARE}</b> on one device and <b>${JOIN}</b> on the other. On a new device, open FridgeFort and choose <b>Copy from another device</b>.</p>`
    : `<p>Start on the device that already has your unlocked hub. Open <b>Parents</b>, then <b>Sync devices</b>, and choose <b>${SHARE}</b>. Then scan it here.</p>${t ? `<p class="soft">${demo.paused() ? 'This hub is paused' : 'This hub is a trial'}. Scanning an unlocked hub opens this device too.</p>` : ''}<div class="quick"><button class="btn" data-a="join">${JOIN}</button></div>`}`; };
const synced = () => `<h1 tabindex="-1">Up to date</h1><p class="ok" role="status"><i></i><span>${last().replace(/^t/, 'T')}. ${count(n.in, 'change')} came in and ${n.out} went out.</span></p>${NOFIT()}${clocks()}<p>While this page stays open on both devices, changes go across straight away. After that, sync again when you want them to match.</p><div class="quick"><button class="btn" data-a="leave">Open the hub</button></div>`;
const VIEW = {
  start: () => { if (SOLD) return front(); const t = trial(), done = sessionStorage.getItem(DONE); return `<h1 tabindex="-1">${done ? 'This device has the family now' : 'Match two devices at home'}</h1>${E()}
    ${done ? `<p class="ok"><i></i><span>${count(+done, 'item')} arrived for ${esc(title())}.</span></p><p>Look around in <a href="../index.html">the hub</a>. To match again later, choose <b>Join the other device</b> here, and <b>Share from this device</b> on the other one.</p>` : '<p>Two devices on the same Wi-Fi connect straight to each other. The family\'s data does not pass through a website, account or online database.</p>'}
    ${demo.on && !t ? '<p class="note">A demo or guest play is running here. End it first.</p>' : `<div class="quick">${t ? '<button class="btn" data-a="share">Share from this device</button>' : ''}<button class="btn ${t ? 'alt' : ''}" data-a="join">Join the other device</button></div>
    ${t ? `<p class="soft">Sharing: ${esc(title())}. Children's names, chores, messages and progress are copied to the other device.</p>` : `<p class="soft">Joining puts the other device's family on this one.${demo.home() ? ' This browser already has a family\'s own hub. It stays saved and unchanged, but the test family covers it until you erase the test family.' : ''}</p><h2>Nothing to share yet?</h2><div><button class="btn alt" data-a="made">Use a made-up family</button></div>`}`}
    ${report()}<p class="soft" id="offline">${offline ? 'Saved on this device. This page now opens without the internet.' : ''}</p>
    ${t && local.get(TEST) ? '<h2>Finished testing?</h2><p>Erase the made-up family on each device you tried.</p><div><button class="btn alt" data-a="erase">Erase the made-up family</button></div>' : ''}`; },
  making: () => '<h1 tabindex="-1">Getting ready</h1><p>If the browser asks about the camera, choose Allow. It is used only to read the other device\'s code.</p>',
  first: () => `<h1 tabindex="-1">1. Show this to the other device</h1>${E()}<p>On the other device, ${PAGE}, choose <b>${JOIN}</b> and point its camera here.</p><div class="qr" id="qr"></div><p>When the other device shows its own code, go on.</p><div class="quick"><button class="btn" data-a="next">Scan its code</button><button class="btn alt" data-a="stop">Stop</button></div>${text()}`,
  scan2: () => `<h1 tabindex="-1">2. Scan the other device's code</h1>${E()}${camera}<div class="quick"><button class="btn alt" data-a="flip">Switch camera</button><button class="btn alt" data-a="back">Show my code again</button><button class="btn alt" data-a="stop">Stop</button></div>${text('The other device\'s code', 1)}`,
  scan1: () => `<h1 tabindex="-1">1. Scan the other device's code</h1>${E()}<p>On the other device, ${SOLD ? 'open <b>Parents</b>, then <b>Sync devices</b>,' : 'open this page'} and choose <b>${SHARE}</b>.</p>${camera}<div class="quick"><button class="btn alt" data-a="flip">Switch camera</button><button class="btn alt" data-a="stop">Stop</button></div>${text('The other device\'s code', 1)}`,
  second: () => `<h1 tabindex="-1">2. Now show it this code</h1>${E()}<p>On the other device, choose <b>Scan its code</b> and point its camera here.</p><div class="qr" id="qr"></div>${stop}${text()}`,
  wait: () => `<h1 tabindex="-1">Connecting</h1><p role="status">This usually takes a few seconds. Keep both devices on.</p>${stop}`,
  replace: () => `<h1 tabindex="-1">Replace the family on this device?</h1><p class="note">This device has a different ${demo.paid() ? 'hub' : 'trial'}, <b>${esc(title())}</b>. Joining erases it here and puts <b>${esc(asked?.title)}</b> in its place. This cannot be undone.</p><div class="quick"><button class="btn" data-a="replace">Replace it</button><button class="btn alt" data-a="stop">Keep mine</button></div>`,
  joined: () => '<h1 tabindex="-1">Saving</h1><p role="status">Almost done.</p>',
  gave: () => `<h1 tabindex="-1">The other device has the family now</h1><p class="ok" role="status"><i></i><span>${count(n.out, 'item')} copied.</span></p><p>Both devices can be used apart. To bring their changes together, ${SOLD ? 'sync them again' : 'connect them again here'}.</p>${clocks()}${report()}<div class="quick"><a class="btn" href="../index.html">Open the hub</a><button class="btn alt" data-a="stop">Done</button></div>`,
  on: () => SOLD ? synced() : `<h1 tabindex="-1">Both devices match</h1><p class="ok" role="status"><i></i><span>Connected. ${count(n.in, 'change')} came in and ${n.out} went out.</span></p>${NOFIT()}${clocks()}
    <p>While this page stays open on both, changes go across straight away. Try it with a to-do:</p><form data-f="todo"><input id="todo" maxlength="120" aria-label="New to-do" placeholder="Type a to-do" autocomplete="off"><button class="btn">Add</button></form>
    <h2>Latest to-dos</h2><ul class="list">${todos().map(t => `<li>${esc(t.text)}${t.done ? ' (done)' : ''}</li>`).join('') || '<li class="soft">None yet</li>'}</ul><div class="quick"><button class="btn alt" data-a="stop">Disconnect</button></div>${report()}`,
};
async function draw() {
  const was = $('#todo'), typed = was?.value, had = was && document.activeElement === was; $('#main').innerHTML = VIEW[at](); if (typed && $('#todo')) $('#todo').value = typed; if (had) $('#todo')?.focus();
  if (at === 'scan1' || at === 'scan2') { if (!err) scan(read); }
  if (at === 'first' || at === 'second') { const {default: qr} = await import('../shared/qrcode.js'), q = qr(0, 'L'); q.addData(code); q.make(); if ($('#qr')) $('#qr').innerHTML = q.createSvgTag({cellSize: 4, margin: 16, scalable: true, alt: 'Code for the other device'}); }
}
const ACT = {leave: () => { it?.end(); it = null; location.href = '../index.html'; }, share, join, made: madeUp, next: () => go('scan2'), back: () => go('first'), stop: () => { it?.end(); it = null; go('start'); }, flip: () => { facing = facing === 'user' ? 'environment' : 'user'; stopCam(); err = ''; draw(); },
  typed: () => read($('#theirs').value, true), report: async () => { try { await navigator.clipboard.writeText($('#report').textContent); $('[data-a=report]').textContent = 'Copied'; } catch { getSelection().selectAllChildren($('#report')); } }, copy: async () => { try { await navigator.clipboard.writeText(code); $('[data-a=copy]').textContent = 'Copied'; } catch { $('#mine').select(); } },
  replace: () => { asked = null; it?.send({...self(), new: true, have: {}}); go('wait'); }, erase: () => { if (local.get(TEST)) { demo.end(); sessionStorage.removeItem(DONE); location.reload(); } }};
document.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && ACT[t.dataset.a]) { if (at !== 'start') err = ''; sessionStorage.removeItem(DONE); ACT[t.dataset.a](); } });
document.addEventListener('submit', e => { e.preventDefault(); const v = $('#todo').value.trim(); if (!v) return; $('#todo').value = ''; store.set('todo.' + newId(), 'todo', {text: v, who: '', due: '', type: '', done: false, at: Date.now()}); if (at === 'on') draw(); });
addEventListener('pagehide', () => { stopCam(); it?.end(); });
if (!SOLD) { document.title = 'Match two devices: test page'; $('#which').textContent = 'Test page'; }
const wish = location.hash; if (wish) history.replaceState(null, '', location.pathname); // the hub's own two buttons lead straight on
draw(); if (SOLD && wish === '#show' && canShare()) share(); else if (SOLD && wish === '#scan' && (!demo.on || trial())) join();
// The hub's own offline copy also covers this page when the site was packed with it.
navigator.serviceWorker?.register('../sw.js').then(() => navigator.serviceWorker.ready).then(() => caches.match(new URL('jsqr.js', location.href))).then(x => { offline = !!x; if (!SOLD && x && at === 'start') $('#offline').textContent = 'Saved on this device. This page now opens without the internet.'; }).catch(() => {});
