/* Makes world/map.js from Natural Earth's public domain map. Only needed when the map itself should change.
   In an empty folder outside this one:
     npm init -y && npm i world-atlas@2.0.2 topojson-client topojson-server topojson-simplify d3-geo d3-geo-projection
     node /path/to/family-hub/tools/make-world-map.mjs
   Changes to the source map, so that it matches the United Nations' list of countries:
     Somaliland is drawn as part of Somalia, Northern Cyprus as part of Cyprus, and Crimea as part of Ukraine.
     Western Sahara is drawn whole, from its northern line at 27.667 degrees, instead of only its eastern strip. */
import fs from 'fs';
import {createRequire} from 'module';
import {COUNTRIES} from '../world/countries.js';
const need = createRequire(process.cwd() + '/'), {feature, neighbors, mergeArcs} = need('topojson-client'), {topology} = need('topojson-server'), {presimplify, simplify} = need('topojson-simplify'), geo = need('d3-geo'), {geoCylindricalStereographic, geoProject} = need('d3-geo-projection');
const W = 36000, TOL = 60, byNum = Object.fromEntries(Object.values(COUNTRIES).map(c => [c.num, c.id]));
const at50 = need('world-atlas/countries-50m.json'), at10 = need('world-atlas/countries-10m.json');
const fs50 = feature(at50, at50.objects.countries).features, tuvalu = feature(at10, at10.objects.countries).features.find(f => f.id === '798');
const polys = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
const places = new Map(), add = (key, list) => places.set(key, [...(places.get(key) || []), ...list]);
for (const f of [...fs50, tuvalu]) { const n = f.properties.name; if (n === 'Antarctica') continue;
  const key = {Somaliland: 'SOM', 'N. Cyprus': 'CYP'}[n] || byNum[f.id] || '-' + n;
  if (key === 'RUS') { const crimea = p => geo.geoContains({type: 'Polygon', coordinates: p}, [34.2, 45.2]); const mine = polys(f); if (mine.filter(crimea).length !== 1) throw Error('Crimea was not found as its own shape.'); add('UKR', mine.filter(crimea)); add(key, mine.filter(p => !crimea(p))); }
  else add(key, polys(f)); }
for (const id in COUNTRIES) if (!places.has(id)) throw Error('Not on the map: ' + id);
const cut = (p, keep) => { const LINE = 27 + 2 / 3, r = p[0].slice(0, -1), o = []; r.forEach((a, i) => { const b = r[(i + 1) % r.length], A = keep(a[1] - LINE), B = keep(b[1] - LINE); if (A) o.push(a); if (A !== B) o.push([a[0] + (b[0] - a[0]) * (LINE - a[1]) / (b[1] - a[1]), LINE]); }); return [[...o, o[0]]]; };
{ const land = places.get('MAR').sort((a, b) => b[0].length - a[0].length), sahara = cut(land[0], d => d < 0); places.set('MAR', [cut(land[0], d => d >= 0), ...land.slice(1)]); add('-W. Sahara', [sahara]); }
// A map with straight sides, cut through the Bering Strait so that no country is split in two.
const proj = geoCylindricalStereographic().parallel(45).rotate([-11, 0]).precision(.5).scale(1).translate([0, 0]), wide = proj([190.99, 0])[0] - proj([-168.99, 0])[0];
proj.scale(W / Math.abs(wide)); { const l = proj([-168.99, 0])[0], t = proj([0, 84])[1]; proj.translate([-l, -t]); }
const H = Math.round(proj([0, -58])[1]);
const flat = {type: 'FeatureCollection', features: [...places].map(([id, c]) => ({type: 'Feature', id, properties: {}, geometry: geoProject({type: 'MultiPolygon', coordinates: c}, proj)}))};
const top = topology({c: flat}, 1e6); // joined parts lose the line between them
top.objects.c.geometries = top.objects.c.geometries.map(g => ({...mergeArcs(top, [g]), id: g.id, properties: {}}));
const near = neighbors(top.objects.c.geometries), ids = top.objects.c.geometries.map(g => g.id);
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(a / 2); };
const full = feature(top, top.objects.c).features, less = feature(simplify(presimplify(top), TOL), top.objects.c).features;
const box = p => { const x = p[0].map(a => a[0]), y = p[0].map(a => a[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const join = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], size = b => Math.hypot(b[2] - b[0], b[3] - b[1]);
const gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
const inside = (p, x, y) => { let c = false; for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const edge = (p, x, y) => { let m = Infinity; for (const r of p) for (let i = 1; i < r.length; i++) { const [a, b] = r[i - 1], [c, d] = r[i], l = (c - a) ** 2 + (d - b) ** 2, t = l ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)) : 0; m = Math.min(m, Math.hypot(x - a - t * (c - a), y - b - t * (d - b))); } return m; };
const line = r => { let [x, y] = r[0].map(Math.round), s = `M${x} ${y}l`, first = true; for (const q of r.slice(1, -1)) { const a = Math.round(q[0]), b = Math.round(q[1]), dx = a - x, dy = b - y; if (!dx && !dy) continue; s += (first || dx < 0 ? '' : ' ') + dx + (dy < 0 ? '' : ' ') + dy; first = false; x = a; y = b; } return first ? '' : s + 'z'; };
const ok = r => r && r.length >= 4 && area(r) > 0, multi = f => !f.geometry?.coordinates ? [] : f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
// Colors: neighbors never share one.
const color = {}; [...ids.keys()].sort((a, b) => near[b].length - near[a].length).forEach(i => { const used = new Set(near[i].map(j => color[j])), n = i % 5; color[i] = [0, 1, 2, 3, 4].map(k => (k + n) % 5).find(k => !used.has(k)) ?? n; });
const NOT_NEAR = new Set(['FRA BRA', 'BRA FRA', 'FRA SUR', 'SUR FRA']); // French Guiana would make these confusing
const out = ids.map((id, i) => { const whole = multi(full[i]).filter(p => ok(p[0])).sort((a, b) => area(b[0]) - area(a[0])), big = whole[0], slim = multi(less[i]).filter(p => ok(p[0]) && area(p[0]) > 900).map(p => p.filter(ok));
  const total = whole.reduce((a, p) => a + area(p[0]), 0), keep = total < 4e4 ? whole : slim.length ? slim : [big]; // very small countries keep every detail
  if (id[0] === '-') return [id, color[i], keep.flat().map(line).join('')];
  let main = id === 'KIR' ? whole.map(box).sort((a, b) => b[2] - a[2]).find(b => b[2] > W / 2) : box(big), rest = whole.map(box), more = true; while (more) { more = false; rest = rest.filter(b => { if (gap(main, b) > Math.max(300, .35 * size(main))) return true; main = join(main, b); more = true; return false; }); }
  const b = box(big); let best = [-1, (main[0] + main[2]) / 2, (main[1] + main[3]) / 2]; if (id !== 'KIR') for (let g = 0; g < 40; g++) for (let h = 0; h < 40; h++) { const x = b[0] + (b[2] - b[0]) * (g + .5) / 40, y = b[1] + (b[3] - b[1]) * (h + .5) / 40; if (inside(big, x, y)) { const d = edge(big, x, y); if (d > best[0]) best = [d, x, y]; } }
  return [id, color[i], keep.flat().map(line).join(''), main.map(Math.round), best.slice(1).map(Math.round), near[i].map(j => ids[j]).filter(n => n[0] !== '-' && !NOT_NEAR.has(id + ' ' + n))]; });
fs.writeFileSync(new URL('../world/map.js', import.meta.url), `// Made by tools/make-world-map.mjs from Natural Earth 1:50m (public domain, naturalearthdata.com). Do not edit by hand.\n// Each place: code, color, shape, then for countries: main area, middle, countries it touches.\nexport const W = ${W}, H = ${H};\nexport const PLACES = [\n${out.map(o => JSON.stringify(o)).join(',\n')}\n];\n`);
console.log(out.length, 'places', W, H);
