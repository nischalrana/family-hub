/* A new family's first minutes: the welcome page, the five setup screens, the page that shares a trial, and looking after one.
   Answers become a family in family/family.js. For now they start a 14-day trial, kept in this browser by shared/store.js.
   Real accounts can use the same screens later: only begin() decides where the finished family is saved. */
import {demo, settings, saveSettings, store, kids, names, named, MOST_GROWN} from '../shared/store.js';
import {cloud} from '../shared/cloud.js';
import * as F from '../family/family.js';
import {GAMES} from '../shared/games.js';
import {THEMES, scene} from '../chores/themes.js';
import {setOf} from '../chores/logic.js';
import * as steps from './steps.js';
import * as offline from './offline.js';
import {mark} from '../prints/file.js';

let H, at = 0, d = null, to = '', err = '', bad = '', more = {}, note = ''; // bad: the field err is about; at: 0 welcome, 1 to 5 the screens, 'ready' the last page, 'arrive' a setup from another device; d: the answers; to: where feedback goes
let inc = null, looking = false; // inc: the setup that arrived, {s, to}, {bad} or {} while it is being read; looking: d came from it
export const setUp = h => { H = h; };
const $ = s => document.querySelector(s), KEY = 'hubtrial', IN = 'hubsetup', LAST = 5;
const DAYS = [['1', 'Mon'], ['2', 'Tue'], ['3', 'Wed'], ['4', 'Thu'], ['5', 'Fri'], ['6', 'Sat'], ['0', 'Sun']];
// Half-finished answers last until this browser tab closes, so a reload or the Back button loses nothing.
const save = () => { if (d) try { sessionStorage.setItem(KEY, JSON.stringify({d, to, looking})); } catch {} };
const child = n => ({...F.newKid(n), age: '', acts: [], theme: '', jobs: null, own: [], off: null});
const fresh = () => ({help: [], family: '', g: [''], open: '', limit: '', kids: [child(1)]});
function recall() { if (d) return; let s; try { s = JSON.parse(sessionStorage.getItem(KEY)); } catch {} to ||= contact(s?.to); looking = !!s?.looking; d = Array.isArray(s?.d?.kids) ? {...s.d, help: F.goals(s.d.help), kids: s.d.kids.map(k => ({...k, own: k.own || [], age: F.GRADES[k.age] ? k.age : ''}))} : fresh(); }

/* ---------- where feedback goes ----------
   The address is a setting of the family that shares the trial, and travels inside the link. It is never in the public code. */
export function contact(v) { v = String(v ?? '').trim(); if (/^[^\s@<>"'&?]+@[^\s@<>"'&?]+\.[^\s@<>"'&?]+$/.test(v) && v.length < 80) return v; const n = v.replace(/[\s().-]/g, ''); return /^\+?\d{7,15}$/.test(n) ? n : ''; }
const pack = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unpack = s => { try { return atob(s.replace(/-/g, '+').replace(/_/g, '/')); } catch { return ''; } };
export const linkTo = c => `${location.origin}${location.pathname.replace(/index\.html$/, '')}#trial${contact(c) ? '=' + pack(contact(c)) : ''}`;

export function route(hash) {
  // A setup is taken out of the address before anything else happens, so names do not stay there.
  if (/^#setup/i.test(hash)) { history.replaceState(null, '', location.pathname); arrive(hash); return true; }
  if (!hash) { if (!inc && held()) arrive(held()); if (inc) at = 'arrive'; return !!inc; } // a reload, or the Back button
  if (hash === '#ready' || hash === '#restored') { history.replaceState(null, '', location.pathname); copied = hash === '#restored'; at = 'ready'; return !!demo.trial(); } // shown once
  // "Open my hub" on the website: a device with a saved family, trial or demo opens it, and any other goes to the setup, not to the sample children.
  const o = /^#open(?:=([\w-]*))?$/.exec(hash); if (o) { const mine = demo.on || demo.home(); history.replaceState(null, '', location.pathname + (mine ? '' : '#trial')); if (mine) return false; if (o[1]) to = contact(unpack(o[1])); recall(); save(); at = 0; err = ''; return true; }
  const m = /^#trial(?:-([1-5]))?(?:=([\w-]*))?$/.exec(hash); // a screen, where feedback goes, or both: #trial-1=...
  if (!m) return false;
  if (demo.trial()) { recall(); if (!looking || !m[1]) { history.replaceState(null, '', location.pathname); return false; } } // already set up here, unless a setup for it is being looked over
  if (m[2]) to = contact(unpack(m[2])); recall(); save(); at = m[1] && d.help.length ? +m[1] : m[1] ? 1 : 0; err = ''; return true; }
function go(n, back) { if (!n && (inc || held())) { if (!inc) arrive(held()); return showArrival(); } at = n; err = bad = ''; save(); history[back ? 'replaceState' : 'pushState'](null, '', n ? `#trial-${n}` : '#trial'); H.page('start'); scrollTo(0, 0); $('#trhead')?.focus({preventScroll: true}); }

/* ---------- a setup from another device ----------
   It arrives in a link or is pasted in. It waits in this tab until someone chooses, so a reload does not lose it. */
const held = () => { try { return sessionStorage.getItem(IN) || ''; } catch { return ''; } }, hold = t => { try { t ? sessionStorage.setItem(IN, t) : sessionStorage.removeItem(IN); } catch {} };
async function arrive(text) { at = 'arrive'; err = bad = ''; const mine = inc = {}; hold(text.slice(0, 2e4)); const x = await F.fromSetup(text); if (inc !== mine) return; // a newer one came
  if (x) { recall(); Object.assign(inc, {s: x.s, to: contact(x.to)}); } else { inc.bad = true; hold(''); }
  if (at === 'arrive') { H.render(); $('#trhead')?.focus({preventScroll: true}); } }
function showArrival() { at = 'arrive'; err = bad = ''; history.replaceState(null, '', location.pathname); H.page('start'); scrollTo(0, 0); $('#trhead')?.focus({preventScroll: true}); }
const forget = () => { inc = null; hold(''); if (looking) { d = null; looking = false; more = {}; mine = {}; job = {}; try { sessionStorage.removeItem(KEY); } catch {} } };
const kidsOf = s => H.esc(and(s.kids.map((k, i) => F.kidName(s, i)))), hereNow = () => H.esc(and(kids().map(k => k.name)));
const PASTE = '<button type="button" class="btn alt" data-a="trpaste">I have a setup link</button>';
function arrival() { if (inc.bad) { const used = demo.on || demo.home(); return `<div class="trwelcome"><h2 id="trhead" tabindex="-1">This setup link did not work</h2><p>Part of it is missing or was changed on the way. Nothing on this device has changed.</p><p>On the other device, open <b>Put this on the children's device</b> again. Then scan the code, or send the whole link once more.</p><div class="quick">${used ? '<button class="btn" data-a="trnot">Open the hub</button>' : '<button class="btn" data-a="trfresh">Answer the five screens here</button>'}${PASTE}</div></div>`; }
  if (!inc.s) return '<div class="trwelcome"><h2 id="trhead" tabindex="-1">Opening your setup</h2></div>';
  const t = demo.trial(), n = inc.s.kids.length;
  return `<div class="trwelcome"><h2 id="trhead" tabindex="-1">Setup for ${kidsOf(inc.s)}</h2><p>This has the answers from your other device: names, ${n > 1 ? 'grades' : 'grade'}, activities, chores, look and games. Nothing starts until you choose.</p>
  ${demo.on ? `<p class="trnote"><b>This device already has a ${t ? `trial for ${hereNow()}` : 'demo family'}.</b> It stays as it is unless you agree to replace it.${t && H.locked() ? ' The parents\' PIN or pattern comes first.' : ''}</p>` : demo.home() ? '<p class="trnote"><b>This device already has a FridgeFort.</b> A trial covers it until you erase the trial. Your own family\'s data is not opened or changed.</p>' : ''}
  ${d?.help.length && !looking ? '<p class="trnote">You have started answering the five screens on this device. Either button below replaces those answers.</p>' : ''}
  <div class="quick"><button class="btn" data-a="truse">Use this setup</button><button class="btn alt" data-a="trlook">Look it over first</button><button class="btn alt" data-a="trnot">Not now</button></div>
  ${navigator.standalone === false ? '<div class="trnote trapple"><p><b>Want a Home Screen icon on this iPad or iPhone?</b> The icon keeps its own copy, so do this before you use the setup:</p><ol><li>Tap <b>Copy this setup</b>.</li><li>In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.</li><li>Open the new icon and tap <b>Parents</b>, then <b>I have a setup link</b>. Paste it there.</li></ol><button class="btn alt" data-a="trkeepin">Copy this setup</button><p class="saved" id="trcopied" role="status"></p></div>' : ''}
  <p class="none">Your free 14 days start here when you use it. This device and the other one do not update each other. <button class="quiet" data-a="where">Where is our information kept?</button></p></div>`; }
/* Uses the setup that arrived. Anything already running here goes only after a yes, and after the PIN when there is one. */
function use() { if (!inc?.s) return; if (!demo.on) return useNow(); if (demo.trial() && H.locked()) return H.grown('trial'); const t = demo.trial();
  H.open(`<div class="stackf"><h2>Replace what is on this device?</h2><p>${t ? `This device has a trial for <b>${hereNow()}</b>. Its names, chores, points, messages and game progress are removed from this browser, with any red alert box typed here. A backup never keeps that box.` : 'The demo family running here is removed from this browser.'} The setup for <b>${kidsOf(inc.s)}</b> takes its place. This cannot be undone.</p>${t ? '<div><button class="btn alt" data-a="backup">Save a backup first</button></div><p id="erbmsg" role="status"></p>' : ''}<div class="quick"><button class="btn" data-a="truse2">Replace it</button><button class="btn alt" data-a="close">Keep what is here</button></div></div>`); }
function useNow() { const {s, to: c} = inc; if (!place(s, F.family(s, Date.now()), c)) { H.close(); return H.open(`<div class="stackf"><h2>No room for this setup</h2><p>${NOROOM} Nothing was changed.</p><div><button class="btn" data-a="close">OK</button></div></div>`); } hold(''); reload('#ready'); }

/* The other side: a code on this screen that holds the setup. The hub's own address is used, because the short one drops the setup. */
export const setupLink = t => `${/^(www\.)?fridgefort\.com$/.test(location.hostname) ? 'https://app.fridgefort.com' : location.origin}${location.pathname.replace(/index\.html$/, '')}#setup=${t}`;
const canMove = () => F.hasAnswers(demo.now()?.setup), MOVE = '<button class="btn alt" data-a="trmove">Put this on the children\'s device</button>';
const SENDS = 'The code and link hold your children\'s nicknames, grades, activities and chores, the family and grown-ups\' names, and where feedback goes. A scan goes from this screen to the other device. A shared link also passes through the app you send it with, and anyone who has it can read it.';
async function move() { const t = demo.now(); if (!t) return; const u = setupLink(await F.toSetup(t.setup, contact(t.trial?.to))), {default: qr} = await import('../shared/qrcode.js'), q = qr(0, 'L'); let code = ''; try { q.addData(u); q.make(); code = q.createSvgTag({cellSize: 4, margin: 16, scalable: true}); } catch {} // a very long setup does not fit in a code
  H.open(`<div class="stackf trmove"><h2>Put this on the children's device</h2>${code ? `<p>Point the tablet's camera at this code and open the link. On a Chromebook, use the <b>Camera</b> app.</p><div id="trcode" role="img" aria-label="QR code with your setup">${code}</div>` : '<p>You typed more than a code can hold, so send the link to the other device instead and open it there.</p>'}
  <p>${SENDS}</p><label class="sr" for="trseturl">Setup link</label><input id="trseturl" readonly class="sr" tabindex="-1" value="${H.esc(u)}"><div class="quick">${navigator.share ? '<button class="btn" data-a="trsend">Share link</button>' : ''}<button class="btn ${navigator.share ? 'alt' : ''}" data-a="trcopyset">Copy link</button></div><p class="saved" role="status"></p>
  <details><summary>Using a Home Screen icon on an iPad?</summary><p>The icon keeps its own copy, separate from Safari. Add the icon first. Then share this link to the iPad, open the icon, tap <b>Parents</b>, then <b>I have a setup link</b>, and paste it.</p></details>
  <h3>Once it is open there</h3><p>The code carries your setup answers. Changes you made since, points and scores need a backup file. The two copies do not update each other, so choose which one to use.</p><div class="quick"><button class="btn alt" data-a="close">Keep this copy too</button><button class="btn alt" data-a="trask" data-k="erase">Erase this copy</button></div></div>`); }

/* ---------- pieces ---------- */
const name = i => H.esc(F.kidName(d, i)), input = (type, id, p, v, on, more = '') => `<input type="${type}" id="tr-${id}" name="tr-${type === 'radio' ? p : id}" value="${H.esc(v)}" data-c="tr" data-p="${p}" ${on ? 'checked' : ''} ${more}>`;
const chip = (type, id, p, v, on, label, more) => `<label class="trchip">${input(type, id, p, v, on, more)}<span>${label}</span></label>`;
const menu = (id, p, label, list, v, none = '') => `<label>${label}<select id="tr-${id}" data-c="tr" data-p="${p}">${none && !v ? `<option value="" selected>${none}</option>` : ''}${Object.entries(list).map(([k, n]) => `<option value="${H.esc(k)}" ${String(v) === k ? 'selected' : ''}>${H.esc(n)}</option>`).join('')}</select></label>`;
// What to fix is said right beside the field it is about. An error about nothing on the screen stays by the buttons.
const oops = id => err && bad === id ? `<p class="err trerr" id="trerr" role="alert">${H.esc(err)}</p>` : '', fail = ([id, text]) => { bad = id; err = text; H.render(); const f = document.getElementById(id); f?.setAttribute('aria-describedby', 'trerr'); f?.setAttribute('aria-invalid', 'true'); f?.focus({preventScroll: true}); ($('#trerr') || f)?.scrollIntoView({block: 'center'}); };
const each = f => d.kids.map((k, i) => f(k, i)).join('');
const group = (i, inside) => `<fieldset class="trkid"><legend>${name(i)}</legend>${inside}</fieldset>`;

/* Grown-ups' names, one box each. The setup screens and a signed-in family that has saved none both use this. */
const folks = l => `<p>What do the children call each of you? Any names work, and one is enough.</p>${oops('tr-g-0')}${l.map((g, i) => `<div class="trrow trgrown"><label>${i ? 'Another grown-up' : 'Grown-up'}<input id="tr-g-${i}" data-c="trg" data-i="${i}" value="${H.esc(g)}" list="trpeople" maxlength="20" autocomplete="off"></label>${l.length > 1 ? `<button type="button" class="btn alt" data-a="trgdrop" data-i="${i}" aria-label="Remove ${H.esc(g) || `grown-up ${i + 1}`}">Remove</button>` : ''}</div>`).join('')}
    ${l.length < MOST_GROWN ? '<div><button type="button" class="btn alt" data-a="trgadd">Add another grown-up</button></div>' : ''}<datalist id="trpeople">${F.PEOPLE.map(p => `<option value="${p}">`).join('')}</datalist>`;
const typed = l => l.flatMap(x => x.split(',')).filter(x => x.trim()).length;
const wrong = l => !typed(l) ? 'Type a name for at least one grown-up. A nickname is fine.' : typed(l) > MOST_GROWN ? `The hub has room for ${MOST_GROWN} grown-ups.` : names(l).length < typed(l) ? 'Two grown-ups have the same name. Change one so messages show who wrote them.' : '';

/* A family's own hub asks once, on the first visit to the Parents tab with no names saved. It waits until the family's
   saved settings have arrived, so a family that already has names is never asked. */
let own = null;
export const asking = () => { const y = !demo.on && !named() && (cloud.synced || cloud.state === 'off'); if (!y) own = null; return y; };
export function ask() { own ||= names([...store.all('pmsg'), ...store.all('msg')].map(m => m.from)).filter(n => !kids().some(k => k.name === n)); if (!own.length) own = [''];
  return `<form class="trform" data-f="trnames"><h2 id="trhead" tabindex="-1">Who are the grown-ups in your family?</h2>${folks(own)}
  <p class="none">The hub uses these names for messages, to-dos and the family week. You can change them later under <b>Players and limits</b>.</p><div class="quick"><button class="btn">Save names</button></div></form>`; }
const listed = () => $('[data-f=trnames]') ? own : d.g;

const WELCOME = () => `<div class="trwelcome"><div class="trscene" aria-hidden="true">${['princess', 'dino', 'unicorn', 'space', 'train'].map(id => `<span class="chthumb">${scene(id)}<span class="${THEMES[id].tall ? 'tall' : ''}">${THEMES[id].move}</span></span>`).join('')}</div><h2 id="trhead" tabindex="-1">One place for your family's week</h2>
  <p>Chore charts, a family week, sheets for the fridge and ${GAMES.length} learning games. Answer five short screens and the hub is set up for your children.</p>
  <ul class="trpoints"><li><b>Works without internet</b> once it's saved on this device.</li><li><b>Free for 14 days.</b> Then you choose: keep going, start over or erase it.</li><li><b>No account.</b> Nicknames are fine, and we never ask for a diagnosis.</li><li><b>It stays in this browser</b> unless you move it. The hub does not send what you type to anyone. Setting up on your phone? At the end, you can put the same setup on your children's device.</li></ul>
  ${demo.home() ? '<p class="trnote"><b>This device already has a FridgeFort.</b> A trial covers it until you erase the trial. Your own family\'s data is not opened or changed.</p>' : ''}
  <div class="quick"><button class="btn" data-a="trgo" data-n="1">${d?.help.length ? 'Carry on' : 'Set up our hub'}</button>${d?.help.length ? '<button class="btn alt" data-a="trclear">Start over</button>' : ''}<label class="btn alt">I have a backup<input type="file" id="trback" data-c="trback" accept=".json,application/json" class="sr"></label>${PASTE}</div>${err ? `<p class="err" role="alert">${H.esc(err)}</p>` : ''}
  <p class="none">Already set up on another device? Scan the code it shows under <b>Put this on the children's device</b>, or paste the link here. To bring points and scores too, save a backup there under <b>Parents</b>, then <b>Links and backup</b>, and open that file here.</p>
  <p class="none">An iPhone or iPad may clear a trial after about a week without a visit. Private windows forget it when they close. <button class="quiet" data-a="where">Where is our information kept?</button></p></div>`;

/* Their own activities. What is typed waits in mine until "Add your own", Enter or Next adds it. */
let mine = {}; const full = k => k.acts.length >= F.MOST_ACTS;
function addOwn(i) { const k = d.kids[i], v = ($('#tr-mine-' + i)?.value ?? mine[k.id] ?? '').replace(/\s+/g, ' ').trim().slice(0, F.OWN_LENGTH), same = t => t.toLowerCase() === v.toLowerCase(); if (!v || full(k)) return -1; mine[k.id] = '';
  const known = Object.keys(F.ACTIVITIES).find(a => same(F.ACTIVITIES[a][0])), at = k.acts.findIndex(a => a[0] === known || (a[0] === 'own' && same(a[2]))); if (at >= 0) return at; // already there
  k.acts.push(known ? [known, ''] : ['own', '', v]); return k.acts.length - 1; }
const toDays = (i, n) => { save(); H.render(); $(`#tr-day-${i}-${n}-1`)?.focus(); };

/* Their own chores, on the screen with the suggested ones. What is typed waits in job until "Add chore", Enter or Next adds it. */
let job = {}; const jobOf = k => job[k.id] ||= {t: '', o: 'day'}, fullOwn = k => k.own.length >= F.MOST_OWN;
function addJob(i) { const k = d.kids[i], j = jobOf(k), v = ($('#tr-newjob-' + i)?.value ?? j.t).replace(/\s+/g, ' ').trim().slice(0, F.JOB_LENGTH), same = t => t.toLowerCase() === v.toLowerCase(); if (!v || fullOwn(k)) return false;
  const known = F.fitting(+k.age, d.help).find(same), old = k.own.find(x => same(x[0])), often = $('#tr-often-' + i)?.value || j.o; job[k.id] = null; // a suggested chore typed by hand is just turned on
  if (known) k.jobs = [...new Set([...k.jobs, known])]; else if (old) old[1] = often; else k.own.push([v, often]); return true; }
const jobAdded = i => { save(); H.render(); $('#tr-newjob-' + i)?.focus(); };
const addBox = (k, i) => fullOwn(k) ? `<p class="none">That is ${F.MOST_OWN} of your own. Tap one to take it off, or add more later under Parents.</p>`
  : `<div class="trrow trjob"><label>Add your own chore<input id="tr-newjob-${i}" data-c="tr" data-p="newjob.${i}" value="${H.esc(jobOf(k).t)}" placeholder="Eg: Feed the fish" maxlength="${F.JOB_LENGTH}" autocomplete="off"></label>${menu('often-' + i, 'often.' + i, 'How often', Object.fromEntries(Object.entries(F.OFTEN).map(([o, x]) => [o, x[0]])), jobOf(k).o)}<button type="button" class="btn alt" data-a="trjob" data-i="${i}" aria-label="Add this chore for ${name(i)}">Add chore</button></div>`;

const daysOf = (k, i, n) => { const a = k.acts[n], what = H.esc(F.activity(a)[0]); return `<div class="trdays" role="group" aria-label="Days for ${what}"><b>${what}: which days?</b><div class="trchips">${DAYS.map(([v, t]) => chip('checkbox', `day-${i}-${n}-${v}`, `day.${i}.${n}`, v, a[1].includes(v), t)).join('')}</div>${oops(`tr-day-${i}-${n}-1`)}</div>`; }; // sits right under its activity
const gameBox = (k, i, g) => `<label>${input('checkbox', `game-${i}-${g.id}`, 'game.' + i, g.id, !k.off.includes(g.id))}<span><b>${g.name}</b>${g.for}</span></label>`;
const STEP = {
  1: ['What would help your family?', 'Choose all that apply. We use this to suggest chores and game limits. You can change everything later.', () =>
    `${oops('tr-help-evenings')}<div class="trcards" role="group" aria-labelledby="trhead">${Object.entries(F.HELP).map(([k, n]) => `<label class="trcard">${input('checkbox', 'help-' + k, 'help', k, d.help.includes(k))}<i class="trbox" aria-hidden="true"></i><span>${n}</span></label>`).join('')}</div>`],
  2: ['Who is in your family?', 'Use nicknames if you like.', () =>
    `${each((k, i) => `<div class="trrow"><label>Child ${i + 1}, first name or nickname<input id="tr-name-${i}" data-c="tr" data-p="name.${i}" value="${H.esc(k.name)}" placeholder="${H.esc(F.kidName({...d, kids: d.kids.map(x => ({...x, name: ''}))}, i))}" maxlength="20" autocomplete="off"></label>${menu('age-' + i, 'age.' + i, 'Grade', F.GRADES, k.age, 'Choose a grade')}${d.kids.length > 1 ? `<button type="button" class="btn alt" data-a="trdrop" data-i="${i}" aria-label="Remove ${name(i)}">Remove</button>` : ''}${oops('tr-age-' + i)}</div>`)}
    ${d.kids.length < F.MOST ? '<div><button type="button" class="btn alt" data-a="tradd">Add another child</button></div>' : ''}
    <h3>Grown-ups</h3>${folks(d.g)}
    <label class="trshort">Family name for the top of the page (optional)<input id="tr-family" data-c="tr" data-p="family" value="${H.esc(d.family)}" placeholder="Eg: The Smith FridgeFort" maxlength="40" autocomplete="off"></label>${d.family ? `<p class="none">The top of the page will say <b>${H.esc(F.titleOf(F.topOf(d.family)))}</b>.</p>` : ''}`],
  3: ['What do they do each week?', `Pick up to ${F.MOST_ACTS} for each child, or add your own, then the days. Nothing regular? Skip this screen.`, () => each((k, i) => group(i,
    `<div class="trchips">${Object.entries(F.ACTIVITIES).map(([a, x]) => { const n = k.acts.findIndex(y => y[0] === a), on = n >= 0; return chip('checkbox', `act-${i}-${a}`, 'act.' + i, a, on, `<i aria-hidden="true">${x[2]}</i>${x[0]}`, !on && full(k) ? 'disabled' : '') + (on ? daysOf(k, i, n) : ''); }).join('')}${k.acts.map((a, n) => a[0] === 'own' ? chip('checkbox', `own-${i}-${n}`, `drop.${i}.${n}`, a[2], true, `<i aria-hidden="true">${F.activity(a)[2]}</i>${H.esc(a[2])}`) + daysOf(k, i, n) : '').join('')}</div>
    ${full(k) ? `<p class="none">That is ${F.MOST_ACTS}. Tap one to take it off.</p>` : `<div class="trrow trown"><label>Something else<input id="tr-mine-${i}" data-c="tr" data-p="mine.${i}" value="${H.esc(mine[k.id])}" placeholder="Eg: Choir" maxlength="${F.OWN_LENGTH}" autocomplete="off"></label><button type="button" class="btn alt" data-a="trown" data-i="${i}">Add your own</button></div>`}`))],
  4: ['Which chores should they start with?', 'We chose three to begin. A few done well usually stick better than a long list. You can also add your own.', () => each((k, i) => { const list = F.fitting(+k.age, d.help), jobs = k.jobs, show = more[k.id] ? list : list.filter((t, n) => n < 6 || jobs.includes(t));
    return group(i, `<div class="trchips">${show.map(t => { const c = F.pick(t); return chip('checkbox', `job-${i}-${t.replace(/\W/g, '')}`, 'job.' + i, t, jobs.includes(t), `<i aria-hidden="true">${c.icon}</i>${H.esc(t)}`); }).join('')}${k.own.map(([t, o], n) => chip('checkbox', `ownjob-${i}-${n}`, `jobdrop.${i}.${n}`, t, true, `<i aria-hidden="true">⭐</i><b>${H.esc(t)}, ${F.OFTEN[o][0].toLowerCase()}</b>`)).join('')}</div>${show.length < list.length ? `<div><button type="button" class="quiet" data-a="trmore" data-k="${H.esc(k.id)}">Show ${list.length - show.length} more</button></div>` : ''}${addBox(k, i)}${jobs.length + k.own.length > 5 ? '<p class="trnote">That is a lot to start with. You can add more once these feel easy.</p>' : ''}
    ${k.acts.length ? `<p class="none">Also on the chart: ${F.packs(k).map(c => `${H.esc(c.text)} (${DAYS.filter(x => c.days.includes(+x[0])).map(x => x[1]).join(', ')})`).join('; ')}.</p>` : ''}`); })],
  5: ['Pick a look and the games', 'The theme is for the chore chart and the printed sheets, and the Parents tab has more. Turn off a game to leave it out.', () => `${each((k, i) => group(i,
    `<div class="chthemes" role="radiogroup" aria-label="Chart theme for ${name(i)}">${Object.entries(THEMES).filter(([id]) => F.SETUP_THEMES.includes(id) || id === k.theme).map(([id, t]) => `<label>${input('radio', `theme-${i}-${id}`, 'theme.' + i, id, k.theme === id)}<span class="chthumb">${scene(id)}<span class="${t.tall ? 'tall' : ''}">${t.move}</span></span>${t.n}</label>`).join('')}</div>
    <div class="trgames" role="group" aria-label="Games for ${name(i)}">${GAMES.filter(g => !F.little(k.age) || F.LITTLE.includes(g.id)).map(g => gameBox(k, i, g)).join('')}</div>${F.little(k.age) ? `<h4>Better with a grown-up</h4><p class="none">These need reading or longer turns, so they start turned off. Turn on any you would like to play together.</p><div class="trgames" role="group" aria-label="Games to play with a grown-up, for ${name(i)}">${GAMES.filter(g => !F.LITTLE.includes(g.id)).map(g => gameBox(k, i, g)).join('')}</div>` : ''}`))}
    <h3>Playing</h3><div class="trrow trpair">${menu('open', 'open', 'Games open', F.OPEN, d.open)}${menu('limit', 'limit', 'Daily limit for each game', F.LIMITS, d.limit)}</div>${d.open === 'after' ? d.kids.map((k, i) => F.waits(k) ? '' : `<p class="trnote">Games wait for morning and daytime chores, and ${name(i)} has none. Go back a screen to add one, such as Make my bed.</p>`).join('') : ''}`],
};
/* Shown on each screen. True for a trial, which never uses the online database. A setup link moves these answers only when a grown-up asks. If a real account ever uses these screens,
   its answers sync, so these lines must not be shown there. Keep them in step with shared/privacy.js. */
const KEPT = {
  1: 'Your answers are saved in this browser. They are not copied to an online database.',
  2: 'Names and grades stay on this device unless you put this setup on another one. The hub does not send them to anyone, and nicknames work everywhere.',
  3: 'Your week stays on this device unless you put this setup on another one. The setup does not ask for your calendar or your address.',
  4: 'Points stay on this device, and so do chores unless you put this setup on another one. Children never need an account or an email address.',
  5: 'Game scores stay on this device too. Clearing the browser erases everything, and an iPhone or iPad may do so after about a week without a visit. Save a backup now and then.',
};
const PADLOCK = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M7 10V8a5 5 0 0110 0v2" fill="none" stroke="currentColor" stroke-width="2.500"/><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/></svg>';
// Fills in the suggestions a screen starts with, once. A choice already made is kept.
function suggest() { if (at === 4) d.kids.forEach(k => { k.jobs ||= F.suggested(+k.age, d.help); }); if (at === 5) { const p = F.playFor(d.help); d.open ||= p.open; d.limit ||= p.limit; d.kids.forEach((k, i) => { k.theme ||= F.themeFor(k, i); k.off ||= F.offFor(k.age); }); } }
// The first thing to fix on this screen, as [the field, what to say], or ''.
function check() { if (at === 1 && !d.help.length) return ['tr-help-evenings', 'Choose at least one to go on.']; if (at === 2) { const i = d.kids.findIndex(k => !k.age); if (i >= 0) return ['tr-age-' + i, `Choose a grade for ${F.kidName(d, i)}.`]; const w = wrong(d.g); return w && ['tr-g-0', w]; } if (at === 3) for (const [i, k] of d.kids.entries()) for (const [n, a] of k.acts.entries()) if (!a[1]) return [`tr-day-${i}-${n}-1`, `Pick at least one day for ${F.kidName(d, i)}'s ${a[0] === 'own' ? a[2] : F.activity(a)[0].toLowerCase()}, or tap it again to remove it.`]; return ''; }

let copied = false; // the hub came from a backup file, not from the five screens
/* A backup never holds the red alert box, and nothing in the file says whether there was one. So every family is told, whether they use it or not. */
const redBox = () => `<div class="trnote trstack"><p><b>Allergy alerts are never in a backup.</b> If you typed one in the red alert box on a helper sheet, type it again here before you print that sheet.</p><button class="btn alt" data-a="grown" data-t="care">Open the helper sheet</button></div>`;
const and = l => new Intl.ListFormat('en-US').format(l), restored = () => `<div class="trwelcome"><h2 id="trhead" tabindex="-1">Your hub is restored</h2><p><b>${H.esc(and(kids().map(k => k.name)))}</b> and what was in the backup are now in this browser.</p>${redBox()}<p class="none">This is a copy. What you change here does not appear on your other device. To bring changes across, save a new backup there and restore it here.</p><div><button class="btn" data-a="trhome">Open the hub</button></div></div>`;
/* The end of the setup: good news and one button. What to do next is shown inside the hub, by steps.js. */
let cheered = false;
function ready() { if (copied) return restored(); const ks = kids(), t = F.pageName(settings().title), them = H.esc(and(ks.map(k => k.name)));
  if (!cheered) { cheered = true; steps.begin(); steps.party(); }
  return `<div class="trwelcome trready"><div class="trcast" aria-hidden="true">${ks.map(k => { const id = THEMES[setOf(k.id).theme] ? setOf(k.id).theme : 'race'; return `<span class="chthumb">${scene(id)}<span class="${THEMES[id].tall ? 'tall' : ''}">${THEMES[id].move}</span></span>`; }).join('')}</div>
  <h2 id="trhead" tabindex="-1">Hooray! ${t === 'FridgeFort' ? 'Your FridgeFort' : H.esc(t)} is ready!</h2><p>Everything you picked for <b>${them}</b> is waiting inside. We'll show you around, one step at a time.</p>
  <div class="quick"><button class="btn big" data-a="trin">Open our hub</button></div>${offline.line()}${canMove() ? '<p class="none">Set this up on your phone? <button class="quiet" data-a="trmove">Put it on the children\'s device</button></p>' : ''}</div>`; }

export function view() { if (at === 'ready') return ready(); if (at === 'arrive' && inc) return arrival(); if (at === 'arrive') at = 0; if (!at) return WELCOME(); suggest(); const [q, about, body] = STEP[at];
  return `<form class="trform" data-f="trnext"><div class="trtop"><span>Step ${at} of ${LAST}</span><div class="trbar" aria-hidden="true">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= at ? 'on' : ''}"></i>`).join('')}</div></div><h2 id="trhead" tabindex="-1">${q}</h2><p>${about}</p>
  <div class="trkept">${PADLOCK}<p>${KEPT[at]} <button type="button" class="quiet" data-a="where">Read more</button></p></div>
  ${body()}
  <p class="err" role="alert">${bad ? '' : H.esc(err)}</p><div class="quick trgo"><button type="button" class="btn alt" data-a="trgo" data-n="${at - 1}" data-back="1">Back</button><button class="btn">${at === LAST ? 'Finish' : 'Next'}</button></div></form>`; }

/* ---------- starting, and looking after a trial ---------- */
const reload = hash => { history.replaceState(null, '', location.pathname + hash); location.reload(); };
const NOROOM = 'This browser has no room left to save a trial. Try another browser or device.';
// Saves a family here as the trial. What was here before comes back if there is no room.
function place(setup, docs, to) { const kept = Object.entries(localStorage).filter(([k]) => k === 'hubdemo' || k.startsWith('demo:')); navigator.storage?.persist?.().catch(() => {});
  try { demo.start(setup, docs, {to}); } catch { for (const [k, v] of kept) localStorage.setItem(k, v); return false; }
  try { sessionStorage.removeItem(KEY); } catch {} return true; }
async function begin() { const s = F.finish(d); if (demo.on) { inc = {s, to}; hold('#setup=' + await F.toSetup(s, to)); return use(); }
  if (!place(s, F.family(s, Date.now()), to)) { bad = ''; err = NOROOM; return H.render(); } hold(''); reload('#ready'); }
/* ---------- backups ----------
   On a new device a backup becomes the whole family, so nobody answers the five screens again. In a trial that already holds
   other children, adding a backup would mix two families, so it can only replace them. */
let back = null; // the backup waiting for an answer: {j, b, say, how}
function putBack(b) { const was = demo.trial(), mine = was && store.get('lock'); if (!place(b.setup, mine ? [...b.docs, ['lock', {k: 'lock', d: mine, u: Date.now()}]] : b.docs, was ? was.to : to)) return 'This browser has no room for that backup. Nothing was changed.';
  if (was) { const f = JSON.parse(localStorage.getItem('hubdemo')); f.trial.ask = was.ask; localStorage.setItem('hubdemo', JSON.stringify(f)); } // a backup does not restart the 14 days
  hold(''); reload('#restored'); return ''; }
const NOT = 'That file is not a FridgeFort backup. Look in your downloads for a name that starts with fridgefort-backup or family-hub-backup.';
async function open(e) { try { const j = JSON.parse(await e.files[0].text()); return {j, b: F.fromBackup(j)}; } catch { return null; } finally { e.value = ''; } }
const add = () => { const n = F.addBackup(back.j); return n ? `Backup restored. ${n} ${n === 1 ? 'item was' : 'items were'} new or changed. Allergy alerts are never in a backup, so check the red alert box on the helper sheet here.` : 'Everything in that backup is already here.'; };
/* Parents' private notes stay behind a PIN when they move. If this hub has none, a grown-up chooses one before the notes are saved
   here, or leaves the notes out. A family that never used a PIN (pin: false) is not asked. Older files do not say, so they are. */
const finishBack = how => { const out = how === 'all' ? putBack(back.b) : add(), say = back.say; back = null; say(out); };
function settle(how) { back.how = how; if (back.j.pin === false || store.get('lock') || !store.readBackup(back.j).some(store.isPrivate)) return finishBack(how);
  H.open(`<form class="stackf" data-f="trpin"><h2>Choose a PIN for parents</h2><p>This backup holds parents' private notes. A PIN keeps children out of the Parents tab here.</p><label>4-digit PIN<input id="tr-pin" inputmode="numeric" maxlength="4" autocomplete="off" aria-describedby="tr-pinerr"></label><p class="err" id="tr-pinerr" role="alert"></p><p class="none">It can be a new one. You can change it later, or use a pattern.</p><div class="quick"><button class="btn">Set PIN and restore</button><button type="button" class="btn alt" data-a="trnotes">Leave the private notes out</button><button type="button" class="btn alt" data-a="close">Cancel</button></div></form>`); }
/* The Restore button under Parents. say() shows one line beside it. */
export async function restore(e, say) { if (!e.files[0]) return; back = await open(e); if (!back) return say(NOT); back.say = say;
  const here = kids(), theirs = back.b.kids, l = k => `<b>${H.esc(and(k.map(x => x.name)))}</b>`, same = theirs.every(k => here.some(h => h.id === k.id && h.name === k.name)), trial = !!demo.trial();
  if (trial ? false : same || !store.all('kid').length || theirs.some(k => here.some(h => h.name === k.name))) return settle('add');
  const button = (k, n, alt) => `<button class="btn ${alt ? 'alt' : ''}" data-a="trput" data-k="${k}">${n}</button>`, no = '<button class="btn alt" data-a="close">Cancel</button>';
  H.open(trial && same ? `<div class="stackf"><h2>Restore this backup?</h2><p><b>Add newer changes</b> keeps this hub and brings in what is new in the backup.</p><p><b>Use only the backup</b> removes this hub from this browser first, with any red alert box typed here. That cannot be undone.</p><div class="quick">${button('add', 'Add newer changes')}${button('all', 'Use only the backup', 1)}${no}</div></div>`
    : trial ? `<div class="stackf"><h2>Use the backup instead of this hub?</h2><p>The backup is for ${l(theirs)}. This hub has ${l(here)}.</p><p>So the two do not mix, this hub is removed from this browser, with any red alert box typed here, and the backup takes its place. That cannot be undone.</p><div class="quick">${button('all', 'Use the backup')}${no}</div></div>`
    : `<div class="stackf"><h2>This backup has other children</h2><p>It is for ${l(theirs)}. This hub has ${l(here)}. Adding it would mix the two families, on every device that is signed in.</p><div class="quick"><button class="btn" data-a="close">Cancel</button>${button('add', 'Add it anyway', 1)}</div></div>`); }
const when = t => new Date(t).toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'}), over = t => Date.now() >= t.ask;
/* Children see this bar too, so it has no days left to count down and nothing that erases. */
export function bar() { const t = demo.trial(); return t ? `<div class="wrap"><p><b>Trial</b> ${over(t) ? '<span class="trover">The 14 days are up. A grown-up can say what is next.</span>' : '<span>Saved in this browser</span>'}</p><div><button data-a="trsay">Send feedback</button><button data-a="grown" data-t="trial">Your trial</button></div></div>` : ''; }
const SALE = 'FridgeFort is not on sale yet, so there is nothing to pay.';
export function manage() { const t = demo.trial(); if (!t) return ''; return `${inc?.s ? arrival() : ''}<div class="set"><h2>${over(t) ? 'Would you keep using FridgeFort?' : 'Your trial'}</h2>${note ? `<p class="saved" role="status">${note}</p>` : ''}
  ${over(t) ? `<p>Your 14 days are up, and nothing has been erased. ${SALE} Your answer opens a short message you can add to before you send it.</p><div class="quick" id="trwould">${['Yes', 'Maybe', 'No'].map(v => `<button class="btn" data-a="trsay" data-v="${v}">${v}</button>`).join('')}</div>
  <h2>Keep going</h2><p>You can keep using this trial for as long as you like. The hub asks again every 14 days.</p><div><button class="btn alt" data-a="trkeep">Keep going</button></div>`
    : `<p>The hub asks how it went on <b>${when(t.ask)}</b>. Nothing is erased that day, and you can keep using the trial for as long as you like. ${SALE}</p>
  <div class="quick"><button class="btn" data-a="trsay">Send feedback</button></div>`}
  ${steps.on() ? '' : steps.again()}
  <h2>Pass it on</h2><p>Know a family who might like this? They can set up their own free trial. Nothing from yours goes with it.</p><div><button class="btn alt" data-a="tab" data-t="share">Share a free trial</button></div>
  <h2>Put this on the children's device</h2>${canMove() ? `<p>Show a code here and scan it with their tablet or Chromebook. It opens there with your setup answers filled in.</p><div>${MOVE}</div>` : '<p>This hub came from a backup, so a backup is also the way to put it on another device. Save one below, then choose <b>I have a backup</b> on the other device.</p>'}
  <h2>Keep a copy</h2><p>The trial lives in this browser only, and clearing the browser erases it. A backup file keeps your setup and progress.</p><div><button class="btn alt" data-a="tab" data-t="setup">Go to backups</button></div>
  <h2>Start over or erase</h2><p>Both remove everything in the trial from this browser, including names, chores and game progress.</p><div class="quick"><button class="btn alt" data-a="trask" data-k="over">Start over</button><button class="btn alt" data-a="trask" data-k="erase">Erase this trial</button></div></div>`; }

/* ---------- feedback ---------- */
const WOULD = ['Choose one', 'Yes', 'Maybe', 'No', 'Too early to say'], mail = () => demo.trial()?.to.includes('@');
function feedback(keep) { const c = contact(demo.trial()?.to); H.open(`<form class="stackf trsay" data-f="trsay"><h2>Send feedback</h2><p>${c ? `This opens ${mail() ? 'an email' : 'a text message'} to <b>${H.esc(c)}</b>. You can read and change it there, and nothing goes until you send it.` : 'This writes a message for you to send to whoever gave you the link. Nothing is sent by itself.'}</p>
  <label>What worked well?<textarea id="trs-good" rows="2" maxlength="600"></textarea></label><label>What was confusing or got in the way?<textarea id="trs-bad" rows="3" maxlength="600"></textarea></label><label>Would you keep using FridgeFort?<select id="trs-keep">${WOULD.map(w => `<option ${w === keep ? 'selected' : ''}>${w}</option>`).join('')}</select></label>
  <p class="none">It holds only your answers and your screen size.</p><p class="saved" role="status"></p><div class="quick">${c || navigator.share ? `<button class="btn">${c ? mail() ? 'Open my email' : 'Open my messages' : 'Share it'}</button>` : ''}<button type="button" class="btn alt" data-a="trcopy">Copy it</button><button type="button" class="btn alt" data-a="close">Close</button></div></form>`); }
export const message = (good, bad, keep, size) => `FridgeFort trial feedback\n\nWorked well: ${good.trim() || '-'}\n\nConfusing or in the way: ${bad.trim() || '-'}\n\nWould we keep using it: ${keep}\n\nScreen: ${size}`;
const words = () => message($('#trs-good').value, $('#trs-bad').value, $('#trs-keep').selectedIndex ? $('#trs-keep').value : '-', `${innerWidth} x ${innerHeight}`);
const said = t => { const e = $('dialog .saved'); if (e) e.textContent = t; };
export const address = (c, body) => c.includes('@') ? `mailto:${c}?subject=${encodeURIComponent('FridgeFort trial feedback')}&body=${encodeURIComponent(body)}` : `sms:${c}?&body=${encodeURIComponent(body)}`; // "?&" works on both iPhone and Android
async function copy(text, field) { try { await navigator.clipboard.writeText(text); return true; } catch { field?.select(); return false; } }

/* ---------- sharing a trial ---------- */
// A trial passes on the feedback address it came with. A family's own hub chooses one.
export function share() { const trial = demo.trial(), c = trial ? contact(trial.to) : settings().feedback || '', u = linkTo(c); setTimeout(draw);
  return `<div class="set trshare"><h2>Share a free trial</h2><p>Another family scans the code or opens the link, answers five screens, and gets their own hub for 14 days. It needs no sign-in, stays in their browser, and never touches your family's data.</p>
  ${trial ? c ? `<p class="none">Their <b>Send feedback</b> button writes to ${H.esc(c)}, the same as yours.</p>` : '' : `<label>Where should their feedback go?<input id="trto" data-c="trto" value="${H.esc(c)}" placeholder="Your email or mobile number" maxlength="80" autocomplete="off"></label><p class="err" role="alert"></p>
  <p class="none">${c ? 'This address is inside the link and code, so anyone who has them can see it. It is not in the public code.' : 'Leave it empty and families can still copy or share their feedback to you themselves.'}</p>`}
  <div id="trqr" role="img" aria-label="QR code for the trial link"></div><label>Link<input id="trurl" readonly value="${H.esc(u)}"></label><p class="saved" id="trshared" role="status"></p>
  <div class="quick"><button class="btn" data-a="trlink">Copy link</button>${navigator.share ? '<button class="btn alt" data-a="trshare">Share</button>' : ''}<button class="btn alt" data-a="print">Print the code</button></div></div>`; }
async function draw() { if (!$('#trqr')) return; const {default: qr} = await import('../shared/qrcode.js'), q = qr(0, 'M'); q.addData($('#trurl')?.value || linkTo('')); q.make(); const svg = q.createSvgTag({cellSize: 4, margin: 8, scalable: true}); if (!$('#trqr')) return; $('#trqr').innerHTML = svg;
  $('#paper').innerHTML = `<div class="ppage trpaper" ${mark('Free trial code')}><h1>Try FridgeFort</h1><p>Chore charts, a family week and learning games. Free for 14 days, with no account.</p>${svg}<p>Point a phone or tablet camera at the code.</p></div>`; }

export const ACT = {
  truse: () => use(), truse2: () => { H.close(); useNow(); }, trnot: () => { const used = demo.on || demo.home(); forget(); if (used) { at = 0; ACT.trhome(); } else go(0, true); },
  trlook: () => { if (!inc?.s) return; d = F.answersOf(inc.s); to = inc.to || to; looking = true; more = {}; mine = {}; job = {}; go(1); }, trfresh: () => { forget(); recall(); go(1); },
  trpaste: () => { H.open(`<form class="stackf" data-f="trpaste"><h2>Paste your setup link</h2><p>On the device you set up first, open <b>Put this on the children's device</b> and choose <b>Share link</b> or <b>Copy link</b>. Then paste the link here.</p><label>Setup link<textarea id="trlinkin" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://app.fridgefort.com/family-hub/#setup=..."></textarea></label><p class="err" role="alert"></p><div class="quick"><button class="btn">Continue</button><button type="button" class="btn alt" data-a="close">Cancel</button></div></form>`); $('#trlinkin').focus(); },
  trmove: () => move(), trsend: () => navigator.share({title: 'FridgeFort setup', url: $('#trseturl').value}).then(() => said('Shared. Open the link on the other device.'), () => {}),
  trcopyset: async () => said(await copy($('#trseturl').value) ? 'Copied. Anyone who has the link can read what is in it.' : 'This browser did not allow copying. Scan the code instead.'),
  trkeepin: async () => { $('#trcopied').textContent = await copy(setupLink(await F.toSetup(inc.s, inc.to))) ? 'Copied. Paste it inside the new icon.' : 'This browser did not allow copying. Share the link from your phone instead.'; },
  trnew: () => { recall(); go(0); }, trgo: x => { recall(); go(+x.n, x.back); }, trclear: () => { d = fresh(); more = {}; mine = {}; job = {}; go(1); },
  tradd: () => { const n = [1, 2, 3, 4, 5, 6].find(n => !d.kids.some(k => k.id === 'kid' + n)); d.kids.push(child(n)); save(); H.render(); $(`#tr-name-${d.kids.length - 1}`)?.focus(); },
  trgadd: () => { const l = listed(); l.push(''); save(); H.render(); $(`#tr-g-${l.length - 1}`)?.focus(); }, trgdrop: x => { listed().splice(+x.i, 1); err = bad = ''; save(); H.render(); $('#tr-g-0')?.focus(); },
  trdrop: x => { d.kids.splice(+x.i, 1); err = bad = ''; save(); H.render(); $('#tr-name-0')?.focus(); }, trown: x => { const n = addOwn(+x.i); err = bad = ''; if (n < 0) $('#tr-mine-' + x.i)?.focus(); else toDays(x.i, n); }, trjob: x => { err = bad = ''; if (addJob(+x.i)) jobAdded(x.i); else $('#tr-newjob-' + x.i)?.focus(); }, trmore: x => { more[x.k] = 1; H.render(); },
  trhome: () => { history.replaceState(null, '', location.pathname); H.page('home'); scrollTo(0, 0); },
  trin: () => { history.replaceState(null, '', location.pathname); H.tab('parents'); $('#sthead')?.focus({preventScroll: true}); },
  trput: x => { H.close(); if (back) settle(x.k); },
  trnotes: () => { H.close(); if (!back) return; const j = store.withoutPrivate(back.j); back = {...back, j, b: F.fromBackup(j)}; finishBack(back.how); },
  trkeep: () => { demo.goOn(); note = 'Good to have you. Everything stays as it is.'; H.render(); note = ''; },
  trask: x => { const e = x.k === 'erase'; H.open(`<div class="stackf"><h2>${e ? 'Erase this trial?' : 'Start over?'}</h2><p>Names, chores, messages and game progress are removed from this browser. This cannot be undone.</p><div class="quick"><button class="btn" data-a="trend" data-k="${x.k}">${e ? 'Erase it' : 'Start over'}</button><button class="btn alt" data-a="close">Cancel</button></div></div>`); },
  // Start over keeps where feedback goes. Erasing on a family's own device goes back to their hub.
  trend: x => { const c = demo.trial()?.to || ''; demo.end(); hold(''); reload(x.k === 'erase' && demo.home() ? '' : x.k === 'erase' ? '#trial' : c ? '#trial=' + pack(c) : '#trial'); },
  trsay: x => feedback(x.v), trcopy: async () => said(await copy(words()) ? 'Copied. Paste it into a message to them.' : 'This browser did not allow copying.'),
  trlink: async () => { const ok = await copy($('#trurl').value, $('#trurl')); $('#trshared').textContent = ok ? 'Copied.' : 'Press Ctrl+C, or hold the link to copy it.'; },
  trshare: () => navigator.share({title: 'FridgeFort trial', url: $('#trurl').value}).catch(() => {}),
};
export const FORM = {
  trpaste: async f => { const v = $('#trlinkin').value.trim(), x = v && await F.fromSetup(v), e = f.querySelector('.err'); if (!x) { e.textContent = !v ? 'Paste the link first.' : /setup(=|%3D)/i.test(v) ? 'Part of that link is missing or was changed. Copy the whole link again.' : 'That is not a setup link. It has #setup= in it.'; $('#trlinkin').focus(); return; }
    H.close(); if (looking) forget(); arrive(v); showArrival(); },
  trpin: async f => { const lock = await import('../shared/lock.js'), pin = $('#tr-pin').value.trim(), no = t => { f.querySelector('.err').textContent = t; $('#tr-pin').focus(); }; if (!/^\d{4}$/.test(pin)) return no('Type 4 digits.'); if (lock.weak(pin)) return no('That one is too easy to guess. Choose another.');
    if (!back || back.busy) return; back.busy = true; const d = await lock.make('pin', pin); if (!back) return; H.close(); // the recovery code is shown the first time this PIN opens the Parents tab
    if (back.how === 'all') back.b.docs.push(['lock', {k: 'lock', d, u: Date.now()}]); else { store.set('lock', 'lock', d); lock.openUp(); } finishBack(back.how); },
  trnames: () => { err = wrong(own); if (!err) { const g = names(own); own = null; saveSettings({grownups: g}); H.render(); scrollTo(0, 0); } else fail(['tr-g-0', err]); },
  trnext: () => { if (at === 3) for (const i of d.kids.keys()) { const n = addOwn(i); if (n >= 0) { if (d.kids[i].acts[n][1]) return toDays(i, n); save(); return fail([`tr-day-${i}-${n}-1`, `Now pick the days for ${F.activity(d.kids[i].acts[n])[0]}.`]); } }
    if (at === 4) { const on = /^tr-newjob-(\d)$/.exec(document.activeElement?.id)?.[1]; if (on && addJob(+on)) return jobAdded(on); d.kids.forEach((k, i) => addJob(i)); } // Enter adds a chore and stays here. Next adds it and goes on.
    err = bad = ''; const no = check(); if (no) return fail(no); if (at === LAST) begin(); else go(at + 1); },
  trsay: () => { const c = contact(demo.trial()?.to), t = words(); if (c) { location.href = address(c, t); said(`If nothing opened, tap Copy it and paste it into a message to ${c}.`); } else navigator.share({text: t}).then(() => said('Shared. Thank you.'), () => {}); },
};
export const CHG = {
  trback: async e => { if (!e.files[0]) return; const say = m => { bad = ''; err = m; if (err) { H.render(); $('#trback')?.focus(); } }; back = await open(e); if (!back) return say(NOT); back.say = say; settle('all'); },
  trg: e => { listed()[e.dataset.i] = e.value.trim(); err = bad = ''; save(); H.soon(); },
  tr: e => { const [what, i, n] = e.dataset.p.split('.'), k = d.kids[i], v = e.value; err = bad = '';
    if (what === 'help') { const was = d.kids.map(k => String(F.suggested(+k.age, d.help))); d.help = F.goals(e.checked ? [...d.help, v] : d.help.filter(h => h !== v)); d.open = d.limit = '';
      d.kids.forEach((k, n) => { if (String(k.jobs) === was[n]) k.jobs = null; }); } // new suggestions, unless a grown-up already changed them
    else if (['family', 'open', 'limit'].includes(what)) d[what] = v.trim();
    else if (what === 'name') k.name = v.trim(); else if (what === 'theme') k.theme = v; else if (what === 'age') { const was = k.age; k.age = v; k.jobs = null; if (String(k.off) === String(F.offFor(was))) k.off = null; }
    else if (what === 'act') k.acts = e.checked ? [...k.acts, [v, '']] : k.acts.filter(a => a[0] !== v);
    else if (what === 'drop') k.acts = k.acts.filter((a, x) => x !== +n); else if (what === 'mine') mine[k.id] = v;
    else if (what === 'day') k.acts[n][1] = DAYS.map(x => x[0]).filter(x => x === v ? e.checked : k.acts[n][1].includes(x)).join('');
    else if (what === 'job') k.jobs = e.checked ? [...k.jobs, v] : k.jobs.filter(t => t !== v);
    else if (what === 'jobdrop') k.own = k.own.filter((x, m) => m !== +n); else if (what === 'newjob') jobOf(k).t = v; else if (what === 'often') jobOf(k).o = v;
    else if (what === 'game') k.off = e.checked ? k.off.filter(g => g !== v) : [...k.off, v];
    save(); H.soon(); },
  trto: e => { const v = e.value.trim(), c = contact(v); if (v && !c) { $('.trshare .err').textContent = 'That does not look like an email or a phone number.'; return; } saveSettings({feedback: c}); H.soon(); },
};
