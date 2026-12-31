// Checks the map game: every country is on the map, choices are fair, and play never runs out or gets stuck.
import {COUNTRIES, LEVELS} from '../world/countries.js';
import {PLACES, W, H} from '../world/map.js';
import {ALL, pick, choices, clue, levelOf, nextLevel, found} from '../world/logic.js';
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } };
const geo = Object.fromEntries(PLACES.map(p => [p[0], p])), near = id => geo[id][5];
ok('195 countries', ALL.length === 195 && new Set(ALL.map(c => c.name)).size === 195 && new Set(ALL.map(c => c.num)).size === 195);
const parts = {}; for (const c of ALL) parts[c.part] = (parts[c.part] || 0) + 1;
ok('countries in each part of the world', parts.Africa === 54 && parts['South America'] === 12 && parts['North America'] === 23 && parts.Oceania === 14 && parts.Europe === 43 && parts.Asia === 48 && parts['Europe and Asia'] === 1, parts);
for (const c of ALL) { const g = geo[c.id]; ok(c.name + ' is drawn', g && g[2].length > 8 && g[3][0] < g[3][2] && g[3][1] < g[3][3] && g[4][0] >= 0 && g[4][0] <= W && g[4][1] >= 0 && g[4][1] <= H);
  for (const n of near(c.id)) ok(`${c.name} and ${n} touch both ways`, COUNTRIES[n] && n !== c.id && near(n).includes(c.id)); }
ok('known neighbors', near('NPL').sort().join() === 'CHN,IND' && near('CAN').join() === 'USA' && near('LSO').join() === 'ZAF' && !near('ISL').length && !near('JPN').length);
for (const c of ALL) for (let lv = 1; lv <= LEVELS; lv += .5) for (let i = 0; i < 4; i++) { const o = choices(c.id, lv, near(c.id)); ok('choices', new Set(o).size === o.length && o.includes(c.id) && o.length === (lv < 2 ? 3 : 4), c.id, lv, o); const k = clue(c.id, near(c.id), o); ok('clues never name a choice', !k.by.some(n => o.includes(n))); }
// Pretend players: one who knows everything, one who guesses, one who knows the easy half.
function play(knows, start, turns) { const skills = {}; let recent = [], run = 0; for (let t = 1; t <= turns; t++) { const lv = levelOf(skills, start), id = pick(skills, lv, recent); ok('no quick repeats', !recent.slice(-8).includes(id)); ok('not above the level', COUNTRIES[id].level <= lv); recent.push(id);
  const right = Math.random() < knows(COUNTRIES[id]), c = skills[id] ||= {r: 0, t: 0}, l = skills.lv ||= {r: 0, t: 0}; l.rate = nextLevel(lv, {right, ms: 3000, seen: l.t, streak: run}); run = right ? run + 1 : 0; c.t++; l.t++; if (right) { c.r++; l.r++; } c.rate = right ? Math.min(3, (c.rate || 0) + 1) : 0; } return {lv: skills.lv.rate, found: found(skills)}; }
const star = play(() => 1, 'first', 1500), guess = play(() => .3, 'early', 400), half = play(c => c.level <= 3 ? .97 : .3, 'early', 400);
ok('a child who knows them all finds every country', star.found === 195 && star.lv > LEVELS, star); ok('a child who guesses stays with easy ones', guess.lv < 3, guess); ok('a child in between settles in between', half.lv > 2.5 && half.lv < 5.5, half);
// Countries and capitals.
{ const {CAPITALS, NOTES} = await import('../world/capitals.js'), {ASKED, capsOpen, capLevel, capsFound, pickCap, capChoices, cityOf, capClue} = await import('../world/logic.js');
  const skip = ALL.filter(c => !CAPITALS[c.id]).map(c => c.id).sort().join(); ok('only these have no capital question', skip === 'DJI,ISR,LUX,MCO,PSE,SGP,SMR,VAT', skip);
  const names = Object.values(CAPITALS).map(c => c.name.toLowerCase()); ok('187 different capitals', ASKED.length === 187 && Object.keys(CAPITALS).length === 187 && new Set(names).size === 187, ASKED.length);
  for (const id in CAPITALS) { ok('a country on the map', COUNTRIES[id], id); for (const f of CAPITALS[id].famous) { ok('a famous city is no capital', !names.includes(f.toLowerCase()), f); ok('nor named in the note', !NOTES[id]?.includes(f), f); } ok('never the disputed ones', !/jerusalem|ramallah|tel aviv/i.test(JSON.stringify(CAPITALS[id])), id); }
  for (const c of ASKED) for (let lv = 1; lv <= LEVELS; lv += .5) for (let i = 0; i < 3; i++) { const o = capChoices(c.id, lv, near(c.id)), shown = o.map(x => cityOf(x, c.id)?.name); ok('capital choices', o.includes(c.id) && shown.every(Boolean) && new Set(shown).size === o.length && o.length === (lv < 2 ? 3 : 4), c.id, lv, shown);
    const left = o.filter(x => x !== o.find(y => y !== c.id)), start = capClue(c.id, left).slice(15, -1); ok('the clue fits only the answer', left.filter(x => cityOf(x, c.id).name.startsWith(start)).length === 1, c.id, start, shown); }
  ok('opens at level 4 and stays open', !capsOpen({}) && !capsOpen({lv: {rate: 3.9, best: 3}}) && capsOpen({lv: {rate: 4, best: 4}}) && capsOpen({lv: {rate: 2, best: 4}}));
  const skills = {lv: {r: 9, t: 9, best: 4, rate: 4.2}}; let recent = []; for (let t = 0; t < 1600; t++) { const lv = capLevel(skills), id = pickCap(skills, lv, recent); ok('capitals: no quick repeats, not above the level', !recent.slice(-8).includes(id) && COUNTRIES[id].level <= lv, id); recent.push(id); const c = skills['cap-' + id] ||= {r: 0, t: 0}, l = skills['cap-lv'] ||= {r: 0, t: 0}; l.rate = nextLevel(lv, {right: true, ms: 3000, seen: l.t, streak: t}); l.t++; c.t++; c.r++; c.rate = Math.min(3, (c.rate || 0) + 1); }
  ok('every capital can be found', capsFound(skills) === 187, capsFound(skills)); ok('and the countries stay as they were', found(skills) === 0 && skills.lv.rate === 4.2); }
console.log(bad ? bad + ' problems' : 'Map game checks passed'); process.exit(bad ? 1 : 0);
