/* Reading aloud: picks the most natural voice on this device and layers a character on top, as in Kingdom of 64.
   The choice stays on this device, because every device has different voices. */
import {local} from '../shared/store.js';
const SILLY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;
const FEM = /female|woman|samantha|zira|aria|jenny|karen|moira|tessa|serena|ava|allison|susan|victoria|fiona|emma|libby|sonia|natasha|michelle|ana\b|joanna|salli|kimberly|ivy|kendra|nicole|olivia|amy|catherine|hazel|heera|neerja|clara|nancy|sara|jane|elizabeth|ashley|cora|emily|monica/i;
const MALE = /\bmale|man\b|daniel|alex\b|david|guy|mark|fred|ryan|aaron|tom\b|christopher|eric|andrew|brian|arthur|oliver|rishi|george|james|matthew|joey|justin|russell|william|thomas|liam|davis|tony|jason|roger|steffan|ralph|junior/i;
export const WHO = [
  {id: 'story', name: 'Storyteller', about: 'Warm and natural. The clearest voice.', pitch: 1, rate: .92, line: 'Once upon a time, a little seed hopped into a basket.'},
  {id: 'pema', name: 'Pema the red panda', about: 'Bright and cheerful.', g: 'f', pitch: 1.4, rate: 1, line: 'Hello, gardener! Let’s plant some seeds!'},
  {id: 'old', name: 'Old gardener', about: 'Deep, slow and wise.', g: 'm', pitch: .65, rate: .82, line: 'Ahh. Good gardeners count before they plant.'},
  {id: 'hazel', name: 'Hazel the squirrel', about: 'Tiny, fast and silly.', pitch: 1.9, rate: 1.15, line: 'Seeds! I love seeds! Are those seeds for me?'},
  {id: 'robot', name: 'Garden robot', about: 'Beep boop. A robot on purpose.', pitch: .5, rate: 1, line: 'Beep boop. Counting seeds. One. Two. Three.'},
];
export let voices = [];
const score = v => { const n = v.name; return (/natural|neural|online|wavenet|studio/i.test(n) ? 60 : 0) + (/premium/i.test(n) ? 50 : 0) + (/enhanced/i.test(n) ? 40 : 0) + (/google/i.test(n) ? 25 : 0) - (/espeak|mbrola/i.test(n) ? 40 : 0) - (SILLY.test(n) ? 100 : 0) + (/^en[-_]US/i.test(v.lang) ? 6 : /^en[-_](GB|AU|CA|IE|NZ)/i.test(v.lang) ? 4 : 0); };
export const natural = v => score(v) >= 40;
const load = () => { try { voices = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => score(b) - score(a)); } catch {} };
load(); try { speechSynthesis.addEventListener('voiceschanged', load); } catch {}
let kid = '', set = {who: 'story', name: '', rate: 1};
export const choice = () => set;
export function use(id) { kid = id; set = {who: 'story', name: '', rate: 1}; try { Object.assign(set, JSON.parse(local.get('fam:mancala:' + kid) || '{}')); } catch {} }
export function change(p) { Object.assign(set, p); local.set('fam:mancala:' + kid, JSON.stringify(set)); }
const sex = v => FEM.test(v.name) && !/\bmale\b/i.test(v.name) ? 'f' : MALE.test(v.name) ? 'm' : '';
function voiceFor(c) { const named = set.name && voices.find(v => v.name === set.name); if (named) return named; const ok = voices.filter(v => !SILLY.test(v.name)); return (c.g && ok.find(v => sex(v) === c.g && score(v) >= score(ok[0]) - 30)) || ok[0]; }
export const hush = () => { try { speechSynthesis.cancel(); } catch {} };
function utter(text, fast = 1) { const c = WHO.find(w => w.id === set.who) || WHO[0], u = new SpeechSynthesisUtterance(text), v = voiceFor(c); if (v) { u.voice = v; u.lang = v.lang; } u.pitch = c.pitch; u.rate = Math.min(2, c.rate * set.rate * fast); return u; }
// One sentence at a time sounds more natural, and avoids Chrome cutting off long speech.
export function say(text) { hush(); try { for (const s of text.replace(/’/g, "'").match(/[^.!?]+[.!?]*/g) || []) if (s.trim()) speechSynthesis.speak(utter(s.trim())); } catch {} }
// Says one number and waits for it, but never holds up the game for long.
export const count = n => new Promise(done => { if (!voices.length) return done(); setTimeout(done, 950); try { const u = utter(String(n), 1.2); u.onend = u.onerror = () => done(); speechSynthesis.speak(u); } catch { done(); } });
