// Checks screen time: idle screens and hidden pages do not count, devices add up once, and older progress still shows.
import {mock} from 'node:test';
mock.timers.enable({apis: ['setInterval', 'Date'], now: new Date(2026, 5, 10, 12).getTime()});
const box = new Map(), on = {}; globalThis.localStorage = {getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
const listen = (e, f) => (on[e] ||= []).push(f), fire = e => (on[e] || []).forEach(f => f({})); globalThis.addEventListener = listen;
const {store, device, today} = await import('../shared/store.js'), S = await import('../shared/screen.js');
let pin = false; globalThis.document = {hidden: false, addEventListener: listen, querySelector: () => pin}; // after store.js, which draws on a real page
let bad = 0, who = [], midi = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } }, pass = s => { for (let i = 0; i < s; i++) mock.timers.tick(1000); }, day = today(), of = (k, g) => S.total(S.timeOf(k), [day], g);
S.track('chess', () => who, () => midi);
fire('pointerdown'); pass(30); ok('nobody picked, nothing counted', !store.all('time').length);
who = ['a']; for (let i = 0; i < 10; i++) { fire('pointerdown'); pass(30); } who = []; pass(1); ok('five minutes of play', of('a') === 300, of('a'));
who = ['a']; fire('keydown'); pass(600); who = []; pass(1); ok('a screen left open stops after a minute', of('a') >= 355 && of('a') <= 361, of('a'));
let was = of('a'); who = ['a']; fire('pointerdown'); document.hidden = true; pass(30); ok('a hidden page does not count', of('a') === was); document.hidden = false;
pin = true; fire('pointerdown'); pass(30); ok('a grown-up typing the PIN does not count', of('a') === was); pin = false;
who = ['b']; for (let i = 0; i < 4; i++) { midi = Date.now(); pass(30); } who = []; pass(1); ok('a real piano keeps it counting', of('b') >= 119 && of('b') <= 121, of('b')); ok('each child has their own time', of('a') === was);
who = ['b', 'c']; fire('pointerdown'); pass(7); fire('pagehide'); ok('leaving the page saves the last seconds, for both players', of('c') === 7, of('c')); who = [];
// Devices, and progress from before this was counted
const prog = (k, dev, game, s) => store.set(`prog.${game}.${k}.${dev}`, 'prog', {kid: k, game, days: {[day]: {s}}});
prog('a', device, 'chess', 100); ok('play time is not added on top', of('a') === was); prog('a', 'tablet', 'chess', 50); ok('another device adds up', of('a') === was + 50);
store.set('time.a.tablet', 'time', {kid: 'a', days: {[day]: {chess: 80, math: 60}}}); ok('the larger number for each device', of('a', 'chess') === was + 80 && of('a', 'math') === 60 && of('a') === was + 140, of('a'));
prog('old', 'x', 'piano', 600); ok('older days show play time', of('old', 'piano') === 600);
store.set(`time.a.${device}`, 'time', {kid: 'a', days: {'2026-01-01': {chess: 5}, '2026-06-01': {chess: 5}}}); who = ['a']; fire('pointerdown'); pass(20); ok('old days are cleared', Object.keys(store.get(`time.a.${device}`).days).join() === '2026-06-01,' + day);
ok('words', S.say(0) === '0 min' && S.say(20) === 'Under 1 min' && S.say(1500) === '25 min' && S.say(3600) === '1 h' && S.say(3900) === '1 h 5 min' && S.say(3599) === '1 h');
console.log(bad ? bad + ' problems' : 'Screen time checks passed'); process.exit(bad ? 1 : 0);
