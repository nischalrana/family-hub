/* Reading aloud in Mancala Garden: the voices and the panel to choose one are in shared/speech.js. Pema and Hazel only talk here. */
import {speech} from '../shared/speech.js';
import {voices} from '../shared/voice.js';
import {local} from '../shared/store.js';
let kid = '', set = {};
const reader = speech({who: () => kid, prefs: () => set, save: () => local.set('fam:mancala:' + kid, JSON.stringify(set)),
  lines: {story: 'Once upon a time, a little seed hopped into a basket.', fairy: 'Hello, gardener! Let’s plant some sparkly seeds!', wizard: 'Ahh. Good gardeners count before they plant.', mouse: 'Squeak! Are those seeds for me?', giant: 'Fee, fi, fo, fum. I grew this garden with one thumb.', robot: 'Beep boop. Counting seeds. One. Two. Three.'},
  extra: [{id: 'pema', name: 'Pema the red panda', desc: 'Bright and cheerful.', g: 'f', pitch: 1.4, rate: 1, line: 'Hello, gardener! Let’s plant some seeds!'}, {id: 'hazel', name: 'Hazel the squirrel', desc: 'Tiny, fast and silly.', pitch: 1.9, rate: 1.15, line: 'Seeds! I love seeds! Are those seeds for me?'}]});
export function use(id) { kid = id; set = {voice: true}; try { const o = JSON.parse(local.get('fam:mancala:' + kid) || '{}'); set.who = o.who; set.name = o.name; set.rate = o.rate; set.vchar = o.vchar || o.who; } catch {} }
export const hush = reader.stop, open = reader.isOpen, say = reader.speak;
// Says one number and waits for it, but never holds up the game for long.
export const count = n => new Promise(done => { if (!voices.length) return done(); setTimeout(done, 950); reader.read(String(n), {rate: 1.2, done: () => done()}); });
