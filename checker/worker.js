/* The FridgeFort code checker: one Cloudflare Worker with one small D1 database. Setup is in README.md beside this file.
   It is told a code and a random hub number, and never anything about a family. It keeps the codes, which hub numbers used
   them, and the key that signs receipts. That key is made here the first time and never leaves.
   Needs: DB, a D1 database binding, and ADMIN, a secret with the password for /admin. */
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', USES = 3, PRACTICE = 500, // practice codes in one day, so nobody can fill the database
  EC = {name: 'ECDSA', namedCurve: 'P-256'}, SIGN = {name: 'ECDSA', hash: 'SHA-256'};
const sum = s => LETTERS[[...s].reduce((n, c, i) => n + LETTERS.indexOf(c) * (i + 1), 0) % LETTERS.length];
const CODE = new RegExp(`^FF(-[${LETTERS}]{4}){3}$`), HUB = /^[0-9a-f]{32}$/;
const real = code => typeof code === 'string' && CODE.test(code) && sum(code.slice(3, -1).replace(/-/g, '')) === code.at(-1);
export function newCode() { let s = ''; while (s.length < 11) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 11) s += LETTERS[b % 31]; s += sum(s); return 'FF-' + s.match(/.{4}/g).join('-'); }
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const HEAD = {'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, GET', 'access-control-max-age': '86400', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff'};
const say = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {...HEAD, 'content-type': 'application/json'}});

let ready = null; // the tables and the key are set up once for each running copy
const prepare = db => ready ||= (async () => {
  await db.batch(['CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, label TEXT NOT NULL, uses INTEGER NOT NULL, made INTEGER NOT NULL, practice INTEGER NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS opened (code TEXT NOT NULL, hub TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (code, hub))', 'CREATE TABLE IF NOT EXISTS signer (id INTEGER PRIMARY KEY, jwk TEXT NOT NULL, open TEXT NOT NULL)'].map(q => db.prepare(q)));
  let row = await db.prepare('SELECT jwk, open FROM signer WHERE id = 1').first();
  if (!row) { const pair = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']); // two copies starting at once still end up with one key
    await db.prepare('INSERT OR IGNORE INTO signer (id, jwk, open) VALUES (1, ?, ?)').bind(JSON.stringify(await crypto.subtle.exportKey('jwk', pair.privateKey)), b64(await crypto.subtle.exportKey('raw', pair.publicKey))).run();
    row = await db.prepare('SELECT jwk, open FROM signer WHERE id = 1').first(); }
  return {open: row.open, key: await crypto.subtle.importKey('jwk', JSON.parse(row.jwk), EC, false, ['sign'])};
})().catch(e => { ready = null; throw e; });

async function open(db, {code, hub, practice}) {
  if (!real(code) || !HUB.test(hub)) return say({error: 'unknown'}, 404);
  const {key} = await prepare(db), known = await db.prepare('SELECT practice FROM codes WHERE code = ?').bind(code).first(); if (!known) return say({error: 'unknown'}, 404);
  if (!!known.practice !== (practice === true)) return say({error: 'other'}, 409); // a real code is never used up by a test, and a practice code never opens a hub for good
  // One statement counts and adds, so two devices at the same moment can't both take the last use. A hub that comes back uses nothing.
  await db.prepare('INSERT OR IGNORE INTO opened (code, hub, at) SELECT ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM opened WHERE code = ?1) < (SELECT uses FROM codes WHERE code = ?1)').bind(code, hub, Date.now()).run();
  if (!await db.prepare('SELECT 1 AS yes FROM opened WHERE code = ? AND hub = ?').bind(code, hub).first()) return say({error: 'used'}, 409);
  const text = `${known.practice ? 0 : 1}.${hub}.${Date.now().toString(36)}`; return say({receipt: `${text}.${b64(await crypto.subtle.sign(SIGN, key, new TextEncoder().encode(text)))}`});
}

/* The end of the app's practice checkout. Nothing is paid, so it gives a code that only gets a practice receipt. */
async function practise(db) {
  await prepare(db); const now = Date.now(), {n} = await db.prepare('SELECT COUNT(*) AS n FROM codes WHERE practice = 1 AND made > ?').bind(now - 864e5).first(); if (n >= PRACTICE) return say({error: 'busy'}, 429);
  const code = newCode(); await db.prepare('INSERT INTO codes (code, label, uses, made, practice) VALUES (?, ?, ?, ?, 1)').bind(code, 'practice', USES, now).run(); return say({code});
}

const hash = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
async function allowed(request, env) { if (!env.ADMIN || env.ADMIN.length < 12) return false; const [a, b] = await Promise.all([hash(request.headers.get('x-password') || ''), hash(env.ADMIN)]); return a.every((x, i) => x === b[i]); }
async function admin(request, env, path) {
  if (!await allowed(request, env)) return say({error: env.ADMIN?.length >= 12 ? 'That password is not right.' : 'Add a secret named ADMIN with at least 12 characters first.'}, 403);
  const {open} = await prepare(env.DB);
  if (path === '/admin/new') { const j = await request.json(), many = Math.min(50, Math.max(1, Math.floor(+j.many) || 1)), label = String(j.label || '').slice(0, 40), made = [...Array(many)].map(newCode);
    await env.DB.batch(made.map(c => env.DB.prepare('INSERT INTO codes (code, label, uses, made) VALUES (?, ?, ?, ?)').bind(c, label, USES, Date.now()))); return say({made}); }
  const {results} = await env.DB.prepare('SELECT c.code, c.label, c.uses, c.made, COUNT(o.hub) AS used FROM codes c LEFT JOIN opened o ON o.code = c.code GROUP BY c.code ORDER BY c.practice, c.made DESC LIMIT 500').all(); return say({open, codes: results});
}

export default {async fetch(request, env) {
  const path = new URL(request.url).pathname, post = request.method === 'POST';
  if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: HEAD});
  try {
    if (path === '/open' && post) { let j; try { j = await request.json(); } catch {} return await open(env.DB, j || {}); }
    if (path === '/practice' && post) return await practise(env.DB);
    if (path === '/key') return say({open: (await prepare(env.DB)).open});
    if (path.startsWith('/admin/') && post) return await admin(request, env, path);
    if (path === '/admin') return new Response(PAGE, {headers: {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; base-uri 'none'"}});
  } catch (e) { console.error(e); return say({error: 'problem'}, 500); }
  return say({error: 'nothing here'}, 404);
}};

const PAGE = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>FridgeFort codes</title><style>
*{box-sizing:border-box}body{margin:0;font:18px/1.5 "Trebuchet MS",sans-serif;color:#1f3a56;background:#fff}main{max-width:760px;margin:auto;padding:28px 18px 60px;display:grid;gap:16px}h1,h2{margin:0;line-height:1.15}h1{font-size:36px}h2{font-size:24px;margin-top:14px}p{margin:0}form{display:grid;gap:12px;max-width:420px}
label{display:grid;gap:4px;font-weight:700}input{font:inherit;padding:10px 12px;border:1px solid #93a5b6;border-radius:10px;min-height:50px}button{font:inherit;font-weight:700;min-height:50px;padding:8px 20px;border:0;border-radius:12px;background:#1c6fa8;color:#fff;justify-self:start}
.err:empty{display:none}.err{background:#fdecec;border-radius:12px;padding:12px 16px}pre{margin:0;padding:14px 16px;background:#e6f3e7;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;font:20px/1.6 ui-monospace,monospace}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:8px 10px 8px 0;border-bottom:1px solid #e2e8ee}td:first-child{white-space:nowrap}@media(max-width:560px){table{font-size:15px}}</style></head><body><main><h1>FridgeFort codes</h1>
<form id="in"><label>Password<input id="pw" type="password" autocomplete="current-password" required></label><button>Open</button></form><p class="err" id="err" role="alert"></p>
<div id="all" hidden style="display:none"><h2>Make free codes</h2><form id="new"><label>How many<input id="many" type="number" min="1" max="50" value="1"></label><label>Label for you, without names<input id="label" maxlength="40" placeholder="Eg: early family 1"></label><button>Make codes</button></form><pre id="made" role="status" hidden></pre>
<h2>All codes</h2><table><thead><tr><th>Code</th><th>Label</th><th>Hubs opened</th></tr></thead><tbody id="list"></tbody></table><h2>Public key</h2><p>This goes in the app's settings. It is not a secret.</p><pre id="key"></pre></div></main><script>
const $=i=>document.getElementById(i);let pw='';
const call=async(p,b)=>{$('err').textContent='';const r=await fetch(p,{method:'POST',headers:{'content-type':'application/json','x-password':encodeURIComponent(pw)===pw?pw:''},body:JSON.stringify(b||{})}),j=await r.json();if(!r.ok)throw Error(j.error==='problem'?'Something went wrong. Check that the database is connected as DB.':j.error);return j};
const show=async()=>{const j=await call('/admin/list');$('key').textContent=j.open;$('list').replaceChildren(...j.codes.map(c=>{const r=document.createElement('tr');for(const t of[c.code,c.label,c.used+' of '+c.uses]){const d=document.createElement('td');d.textContent=t;r.append(d)}return r}));$('in').hidden=true;$('in').style.display='none';$('all').hidden=false;$('all').style.display='grid';$('all').style.gap='16px'};
const run=f=>e=>{e.preventDefault();f().catch(x=>{$('err').textContent=x.message})};
$('in').onsubmit=run(async()=>{pw=$('pw').value;if(encodeURIComponent(pw)!==pw)throw Error('Use a password of letters, numbers and dashes only.');await show()});
$('new').onsubmit=run(async()=>{const j=await call('/admin/new',{many:$('many').value,label:$('label').value});$('made').textContent=j.made.join('\\n');$('made').hidden=false;$('label').value='';await show()});
</script></body></html>`;
