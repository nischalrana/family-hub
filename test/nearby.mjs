// Checks matching two devices: the newer copy wins, nothing is lost or repeated, and damaged data is refused.
import {index, news, take, good, pieces, joiner} from '../nearby/match.js';
import {pack, unpack} from '../nearby/link.js';
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const dev = o => { const raw = new Map(Object.entries(o)); return {_raw: raw, told: 0, _put(id, r) { raw.set(id, r); }, kept: () => true, _tell() { this.told++; }}; };
const doc = (u, t, x) => ({k: 'todo', d: t ? {t} : {}, u, ...(x ? {x: 1} : {})}), sort = s => [...s._raw].sort(([a], [b]) => a < b ? -1 : 1);
const a = dev({both: doc(5, 'same'), mine: doc(6, 'a only'), old: doc(1, 'old'), gone: doc(9, '', 1), 'prog.math.kid1.devA': {k: 'prog', d: {c: {coins: 3}}, u: 4}, n: {...doc(3, 'unsent'), n: 1}, g: {k: 'glock', d: {hash: 'x'}, u: 2}});
const b = dev({both: doc(5, 'same'), yours: doc(7, 'b only'), old: doc(2, 'newer'), gone: doc(8, 'was here'), 'prog.math.kid1.devB': {k: 'prog', d: {c: {coins: 4}}, u: 4}});
const ia = index(a._raw), ib = index(b._raw), toB = news(a._raw, ib), toA = news(b._raw, ia); take(b, toB, 100); take(a, toA, 100); a._raw.delete('g'); delete a._raw.get('n').n;
ok('both devices end the same', same(sort(a), sort(b)), sort(a), sort(b)); ok('newer wins', a._raw.get('old').d.t === 'newer'); ok('a deletion travels', b._raw.get('gone').x === 1);
ok('each device\'s progress is kept', a._raw.has('prog.math.kid1.devB') && b._raw.has('prog.math.kid1.devA')); ok('a visitor\'s code stays put', !b._raw.has('g') && !('g' in ia));
ok('a second time sends nothing', !news(a._raw, index(b._raw)).length && !news(b._raw, index(a._raw)).length); { const t = b.told; take(b, toB, 100); ok('and repeats change nothing', b.told === t); }
ok('unusual ids are not mistaken for ones already there', news(new Map([['constructor', doc(1, 'x')], ['toString', doc(1, 'y')]]), {}).length === 2);
const good1 = {id: 'x', ...doc(5, 'x')}; ok('a normal item passes', good(good1, 100));
for (const r of [null, 'x', {}, {...good1, id: ''}, {...good1, id: 5}, {...good1, k: 'x'.repeat(20)}, {...good1, k: 'glock'}, {...good1, d: 'text'}, {...good1, d: null}, {...good1, u: '5'}, {...good1, u: NaN}, {...good1, u: 100 + 9e7}, {...good1, d: {t: 'x'.repeat(1e5)}}]) ok('refused: ' + JSON.stringify(r)?.slice(0, 50), !good(r, 100));
{ const s = dev({}), n = take(s, [good1, null, {...good1, id: 'y', u: -1}], 100); ok('good items are saved beside bad ones', n.saved === 1 && n.bad === 2 && s._raw.size === 1); ok('not a list', take(s, {length: 5}, 100).saved === 0); }
{ const big = {t: 'docs', l: [{e: '🩰é"\n'.repeat(9000)}]}, got = []; const add = joiner(m => got.push(m)); [...pieces(big), ...pieces({t: 'x'})].forEach(add); ok('long messages arrive whole', pieces(big).length > 3 && same(got, [big, {t: 'x'}])); }
const sdp = (...c) => ['v=0', 'a=ice-ufrag:aB+/', 'a=ice-pwd:abcdefghijklmnopqrstuv+/', 'a=fingerprint:sha-256 ' + [...Array(32)].map((_, i) => (i * 7 % 256).toString(16).padStart(2, '0').toUpperCase()).join(':'), 'a=setup:actpass', ...c, ''].join('\r\n');
const wifi = 'a=candidate:1 1 udp 2122260223 192.168.1.20 50123 typ host generation 0', hidden = 'a=candidate:2 1 UDP 212 0a1b2c3d-0000-4000-8000-000000000000.local 50124 typ host', other = 'a=candidate:3 1 tcp 1 192.168.1.20 9 typ host tcptype active', loop = 'a=candidate:4 1 udp 1 127.0.0.1 4000 typ host';
const code = pack('offer', sdp(loop, hidden, wifi, other)), back = unpack(code);
ok('a code is short enough to scan', code.length < 230, code.length); ok('and holds what is needed', back.type === 'offer' && ['ice-ufrag:aB+/', 'ice-pwd:abcdefghijklmnopqrstuv+/', '192.168.1.20 50123', '.local 50124', '00:07:0E'].every(x => back.sdp.includes(x)) && !/127\.0\.0\.1 4000|tcp/.test(back.sdp)); ok('the answer is told apart', unpack(pack('answer', sdp(wifi))).type === 'answer');
ok('no network is explained', (() => { try { pack('offer', sdp(loop)); } catch (e) { return /not on a network/.test(e.message); } })());
for (const c of ['', 'https://example.com', 'FHN1|A', code.replace('FHN1', 'FHN2'), code.replace('|A|', '|C|'), code.replace('50123', '99999'), code.replace('192.168.1.20', '1.1.1.1\r\na=x'), code.replace('aB+/', 'a\r\nb=1'), code.slice(0, 60)]) ok('refused code: ' + JSON.stringify(c).slice(0, 40), unpack(c) === null);
console.log(bad ? `${bad} problems` : 'Matching two devices: all fine'); process.exit(bad ? 1 : 0);
