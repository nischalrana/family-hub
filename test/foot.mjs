// Checks that the ready-drawn code at the foot of every printed page is the code for the home page, and that each kind of page has it.
import fs from 'node:fs'; import qr from '../shared/qrcode.js'; import {HOME, CODE, SIZE, foot} from '../prints/foot.js';
let bad = 0; const ok = (m, v) => { if (!v) { bad++; console.log('FAIL', m); } };
const q = qr(0, 'M'); q.addData(HOME); q.make(); ok('size', q.getModuleCount() === SIZE);
const on = new Set(); for (const [, x, y, w] of CODE.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let i = 0; i < +w; i++) on.add(`${+x + i},${y}`);
let same = true; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (q.isDark(y, x) !== on.has(`${x},${y}`)) same = false;
ok('the drawing is the code for the home page', same && HOME === 'https://fridgefort.com'); ok('words', foot().includes('Printed from<br><b>fridgefort.com</b>'));
for (const f of ['chores/sheets.js', 'chores/care.js', 'prints/prints.js', 'prints/activity.js', 'plan/plan.js', 'hub.js']) ok(`${f} uses it`, /\$\{foot\(/.test(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')));
console.log(bad ? `${bad} problems` : 'The foot of the page is fine.'); process.exit(bad ? 1 : 0);
