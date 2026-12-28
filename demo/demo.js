/* Demo family screens: the list of setups, the intake form, and the bar shown while a demo is running.
   The made-up family itself comes from setup.js, and shared/store.js keeps it apart from the real one. */
import {demo, newId, today} from '../shared/store.js';
import * as S from './setup.js';
import {GAMES} from '../shared/games.js';
import {REWARDS, GOALS, label} from '../chores/logic.js';

let H, form = null, live = false, note = ''; // form: the setup being filled in; live: it belongs to the demo now running
export const setUp = h => { H = h; };
const $ = s => document.querySelector(s);
export const color = c => (S.COLORS[c] || S.COLORS[''])[1];
const reload = () => { history.replaceState(null, '', location.pathname); location.reload(); };
const current = () => { const d = demo.now(); return d && S.capture(d.setup, d.at); };

/* ---------- the bar ---------- */
let drawn = '';
export function bar(trial) { const el = $('#demobar'); if (!el) return; const d = demo.now(), h = trial || (d && !d.trial ? `<div class="wrap"><p><b>Demo</b> <span>A made-up family, on this device only</span></p><div><button data-a="dmedit">Customize</button><button data-a="dmask" data-k="reset">Reset</button><button data-a="dmask" data-k="end">End demo</button></div></div>` : '');
  if (h !== drawn) { drawn = h; el.innerHTML = h; el.hidden = !h; } }

/* ---------- the list of setups ---------- */
const about = s => { const a = [...new Set(s.kids.flatMap(k => k.acts.filter(x => x[0]).map(x => S.activity(x)[0])))]; return `${s.kids.length} ${s.kids.length === 1 ? 'child' : 'children'}${a.length ? `, ${a.join(', ').toLowerCase()}` : ''}`; };
function list() { const {esc} = H, saved = demo.sets().map(S.clean);
  return `<div class="set dmlist"><h2>Demo families</h2><p>A demo fills the whole hub with a made-up family: both tabs, chores, fridge sheets and the games. Your own family's data stays closed until you end it.</p>
  ${note ? `<p class="saved" role="status">${esc(note)}</p>` : ''}
  <h3>Saved setups</h3>${saved.length ? `<ul>${saved.map(s => `<li><div><b>${esc(S.nameOf(s))}</b><small>${esc(about(s))}</small></div><div class="quick"><button class="btn" data-a="dmstart" data-id="${esc(s.id)}" aria-label="Start ${esc(S.nameOf(s))}">Start</button><button class="btn alt" data-a="dmopen" data-id="${esc(s.id)}" aria-label="Edit ${esc(S.nameOf(s))}">Edit</button><button class="btn alt" data-a="dmcopy" data-id="${esc(s.id)}" aria-label="Copy ${esc(S.nameOf(s))}">Copy</button><button class="btn alt" data-a="dmdrop" data-id="${esc(s.id)}" aria-label="Delete ${esc(S.nameOf(s))}">Delete</button></div></li>`).join('')}</ul>` : '<p class="none">None yet. Fill in a form and choose Save setup, or save a demo when you end it.</p>'}
  <h3>Start a new one</h3><ul>${Object.entries(S.STARTERS).map(([k, [n, d]]) => `<li><div><b>${n}</b><small>${d}</small></div><button class="btn alt" data-a="dmnew" data-k="${k}" aria-label="Fill in the form: ${n}">Fill in the form</button></li>`).join('')}</ul>
  <p class="none">Saved setups stay in this browser, with the names you typed. They are not synced, backed up or put online.</p></div>`; }

/* ---------- the intake form ---------- */
const opts = (menu, v) => { const l = Array.isArray(menu) ? menu : Object.entries(menu); return (l.some(o => String(o[0]) === String(v)) ? l : [...l, [v, v]]).map(([k, n]) => `<option value="${H.esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${H.esc(n)}</option>`).join(''); };
const menu = (path, name, list, v, more = '') => `<label>${name}<select id="df-${path}" data-c="dm" data-p="${path}" ${more}>${opts(list, v)}</select></label>`;
const text = (path, name, v, hint, max) => `<label>${name}<input id="df-${path}" data-c="dm" data-p="${path}" value="${H.esc(v)}" placeholder="${H.esc(hint)}" maxlength="${max}" autocomplete="off"></label>`;
const pairs = l => l.map(x => [x, x]);
// A menu whose last choice, "Type my own", opens a text box.
const menuOwn = (path, name, list, v, max) => { const own = !Object.hasOwn(list, v); return menu(path, name, {...list, '*': 'Type my own'}, own ? '*' : v) + (own ? text(path + '.own', `${name}, your words`, v === '*' ? '' : v, '', max) : ''); };
function child(k, i) { const n = S.kidName(form, i), labels = {...S.LABELS}, was = k.label; for (const l of ['act', 'name']) { k.label = l; labels[l] = S.labelOf(form, i) || 'Chores'; } k.label = was; if (labels.act === 'Chores') delete labels.act;
  if (was === 'act' && !labels.act) k.label = 'plain'; const at = `kids.${i}.`, v = k.label; k.label = was;
  return `<fieldset class="dmkid"><legend>${H.esc(k.name || `Child ${i + 1}`)}</legend><div class="dmgrid">${text(at + 'name', 'First name or nickname', k.name, n, 20)}${menu(at + 'age', 'Age', S.AGES, k.age)}</div>
  <h4>Activities</h4>${k.acts.map(([a, d], j) => `<div class="dmact">${menu(`${at}acts.${j}.0`, `Activity ${j + 1}`, {'': 'None', ...Object.fromEntries(Object.entries(S.ACTIVITIES).map(([x, y]) => [x, y[0]]))}, a)}${a ? menu(`${at}acts.${j}.1`, 'Days', S.DAYS, d, `aria-label="Days for activity ${j + 1}"`) : ''}</div>`).join('')}
  <h4>Chores</h4><div class="dmgrid">${menu(at + 'set', 'Chores to start with', Object.fromEntries(Object.entries(S.SETS).map(([x, y]) => [x, y[0]])), k.set)}${menu(at + 'theme', 'Chart theme', S.CHART, k.theme)}${menuOwn(at + 'label', 'Chart name', labels, v, 30)}${menu(at + 'goal', 'Weekly goal', GOALS, k.goal)}${menu(at + 'reward', 'Reward this week', pairs(REWARDS), k.reward)}${menu(at + 'sheet', 'Fridge sheet', S.SHEETS, k.sheet)}</div>
  <h4>Games</h4><div class="dmgrid">${menu(at + 'start', 'Math starts at', S.MATH, k.start)}${menu(at + 'world', 'Math Quest world', S.WORLDS, k.world)}</div></fieldset>`; }
function intake() { const f = form, fam = f.family || 'Family', titles = Object.fromEntries(Object.entries(S.TITLES).map(([k, t]) => [k, f.family || k === 'plain' ? t(f.family) : t('___')]));
  return `<form class="dmform" data-f="dm"><h2>${live ? 'Customize this demo' : 'Set up a demo family'}</h2><p>${live ? 'Changes show on every screen. What you have already done in the demo stays.' : 'Type the names once and they appear everywhere in the demo. The menus are already filled in, so change only what matters.'}</p>
  <fieldset><legend>Family</legend><div class="dmgrid">${text('family', 'Family name', f.family, 'Smith', 30)}${menuOwn('title', 'Name at the top of the hub', titles, f.title, 40)}${menu('g.0', 'First grown-up', pairs(S.PEOPLE), f.g[0])}${[...Array(Math.max(1, f.g.length - 1))].map((_, i) => menu(`g.${i + 1}`, ['Second grown-up', 'Third grown-up'][i] || `Grown-up ${i + 2}`, [['', 'None'], ...pairs(S.PEOPLE)], f.g[i + 1] || '')).join('')}${menu('help', 'What would help them most?', S.HELP, S.mainGoal(f))}${menu('count', 'Children', Object.fromEntries([...Array(S.MOST)].map((_, i) => [i + 1, String(i + 1)])), f.kids.length)}</div></fieldset>
  ${f.kids.map(child).join('')}
  <fieldset><legend>Look</legend><div class="dmgrid">${menu('cover', 'Banner', S.COVERS, f.cover)}${menu('color', 'Color', Object.fromEntries(Object.entries(S.COLORS).map(([k, c]) => [k, c[0]])), f.color)}${menu('icon', 'Icon', S.ICONS, f.icon)}</div></fieldset>
  <fieldset><legend>Demo</legend><div class="dmgrid">${menu('sample', 'Already done in the hub', S.SAMPLE, f.sample)}${menu('lock', 'Parents tab', S.LOCKS, f.lock)}${menu('limit', 'Daily limit for each game', S.LIMITS, f.limit)}${menu('target', 'Math difficulty', S.TARGETS, f.target)}</div></fieldset>
  <p class="err" role="alert"></p><p class="saved" id="dmnote" role="status">${H.esc(note)}</p>
  <div class="quick dmgo"><button class="btn">${live ? 'Apply changes' : 'Start demo'}</button><button type="button" class="btn alt" data-a="dmsave">Save<span class="dmw"> setup</span></button><button type="button" class="btn alt" data-a="dmlink">Get a link</button><button type="button" class="btn alt" data-a="dmback">${live ? 'Back' : 'Cancel'}</button></div></form>`; }
// Setups can hold another family's names, so the list shows only behind the parents' lock and never inside a demo.
export function view(alone) { return form ? intake() : alone || demo.on ? '' : list(); }

/* A link opens the form with its menu choices filled in. It works without signing in. */
export function route(hash) { if (hash !== '#demo' && !hash.startsWith('#demo=')) return false; form = (hash.length > 6 && S.fromLink(hash.slice(6))) || S.clean(S.STARTERS.active[2]()); live = false; note = ''; return true; }
const open = (s, isLive = false) => { form = S.clean(s); live = isLive; note = ''; };
function start(s) { const at = Date.now(); try { demo.start(s, S.build(s, at)); } catch (e) { note = e.message; H.render(); return; } reload(); }
const find = id => S.clean(demo.sets().find(s => s.id === id));
const link = s => `${location.origin}${location.pathname.replace(/index\.html$/, '')}#demo=${S.toLink(s)}`;

export const ACT = {
  dmnew: d => { open(S.STARTERS[d.k][2]()); H.render(); scrollTo(0, 0); }, dmopen: d => { open(find(d.id)); H.render(); scrollTo(0, 0); },
  dmcopy: d => { open({...find(d.id), id: newId(), family: ''}); H.render(); scrollTo(0, 0); }, dmstart: d => start(find(d.id)),
  dmdrop: d => { const s = find(d.id); H.open(`<div class="stackf"><h2>Delete the ${H.esc(S.nameOf(s))} setup?</h2><p>Its names and choices are removed from this device.</p><div class="quick"><button class="btn" data-a="dmdrop2" data-id="${H.esc(s.id)}">Delete</button><button class="btn alt" data-a="close">Cancel</button></div></div>`); },
  dmdrop2: d => { demo.forget(d.id); H.close(); note = 'Setup deleted.'; H.render(); },
  dmedit: () => { open(current(), true); H.go('form'); },
  dmback: () => { const alone = live || demo.on || location.hash.startsWith('#demo'); form = null; note = ''; if (alone) H.go('home'); else H.render(); },
  dmsave: () => { note = demo.keep(S.clean(form)) ? `Saved on this device as "${S.nameOf(form)}".` : 'This browser has no room left. Delete an older setup first.'; H.render(); $('#dmnote')?.scrollIntoView({block: 'nearest'}); },
  dmlink: async () => { const u = link(form); H.open(`<div class="stackf dmlink"><h2>Open this demo on another device</h2><p>Scan the code or send the link. It carries the menu choices only, so names and anything typed are left out. They fill in their own names there, with no sign-in.</p><div id="dmqr"></div><label>Link<input id="dmurl" readonly value="${H.esc(u)}"></label><p class="saved" role="status"></p><div class="quick"><button class="btn" data-a="dmcopylink">Copy link</button><button class="btn alt" data-a="close">Close</button></div></div>`);
    const {default: qr} = await import('../shared/qrcode.js'), q = qr(0, 'L'); q.addData(u); q.make(); if ($('#dmqr')) $('#dmqr').innerHTML = q.createSvgTag({cellSize: 4, margin: 8, scalable: true}); },
  dmcopylink: async () => { const i = $('#dmurl'); i.select(); let ok = true; try { await navigator.clipboard.writeText(i.value); } catch { ok = false; } document.querySelector('.dmlink .saved').textContent = ok ? 'Copied.' : 'Press Ctrl+C, or hold the link to copy it.'; },
  dmask: d => { const end = d.k === 'end'; H.open(`<div class="stackf"><h2>${end ? 'End this demo?' : 'Start this demo over?'}</h2><p>${end ? 'Everything done in it is erased from this device. You can keep the setup, with its names, chores and look, to open again later.' : 'Finished chores, messages and scores from this session are erased. The setup stays the same.'}</p><div class="quick">${end ? '<button class="btn" data-a="dmend" data-keep="1">Save setup and end</button><button class="btn alt" data-a="dmend">End without saving</button>' : '<button class="btn" data-a="dmreset">Start over</button>'}<button class="btn alt" data-a="close">Cancel</button></div><p class="err" role="alert"></p></div>`); },
  dmreset: () => { const s = current(); H.close(); start(s); },
  dmend: d => { if (d.keep && !demo.keep(current())) { document.querySelector('dialog .err').textContent = 'This browser has no room left, so the setup was not saved.'; return; } demo.end(); reload(); },
};
export const FORM = {
  dm: () => { const s = S.clean(form); if (!live) return start(s); const d = demo.now(); if (!d) return reload(); S.apply(S.clean(d.setup), s, d.at); demo.update(s); form = null; H.go('home'); },
};
const EMPTY = {title: 'hub', label: 'plain'};
export const CHG = {
  dm: e => { const keys = e.dataset.p.split('.'), typed = keys.at(-1) === 'own' && keys.pop(); let v = typed ? e.value.trim() || '*' : e.value; note = '';
    if (keys[0] === 'count') { const n = +v; while (form.kids.length < n) { const i = [1, 2, 3, 4, 5, 6].find(i => !form.kids.some(k => k.id === 'kid' + i)); form.kids.push(S.newKid(i, {theme: ['race', 'dino', 'space', 'ocean', 'train', 'build'][form.kids.length % 6]})); } form.kids.length = n; return H.soon(); }
    let o = form; for (const k of keys.slice(0, -1)) o = o[k]; o[keys.at(-1)] = v;
    // A choice made here replaces an earlier change to the same thing on another screen.
    const x = form.extra, kid = keys[0] === 'kids' && form.kids[keys[1]]; if (keys[0] === 'cover') { delete x['img.banner']; for (const n of ['cover', 'banner']) delete x.settings?.d?.[n]; } if (keys[0] === 'color') delete x.settings?.d?.color; if (keys[0] === 'icon') delete x['img.icon']; if (keys[0] === 'limit' && x.settings?.d) for (const g of GAMES) delete x.settings.d[g.limit];
    if (kid && keys[2] === 'reward' && x['chset.' + kid.id]?.d) delete x['chset.' + kid.id].d.rewards; if (kid && keys[2] === 'theme') delete x['img.chore-' + kid.id];
    if (kid && keys[2] === 'age') kid.start = S.startFor(v);
    H.soon(); },
};
