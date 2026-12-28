/* Packs the copy of FridgeFort that is sold: selling is on, and sign-in and the online database are taken out.
   The family's own hub on GitHub Pages is made from the same code by .github/workflows/pages.yml and keeps both.
   Usage: node tools/sold.mjs <key-steps-piano folder> <new folder> <checker address> <public key[,older key]> [price] [payment page] */
import {readdirSync, cpSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';
const [piano, to, check, keys, price = '', buy = ''] = process.argv.slice(2), stop = m => { console.error(m); process.exit(1); };
if (!keys) stop('Usage: node tools/sold.mjs <key-steps-piano folder> <new folder> <checker address> <public key> [price] [payment page]');
if (!/^(https:\/\/|http:\/\/localhost)/.test(check) || check.endsWith('/')) stop('The checker address starts with https:// and has no / at the end.');
if (!keys.split(',').every(k => /^[\w-]{87}$/.test(k))) stop('A public key has 87 characters. Copy it from the checker\'s /key page.');
if (buy && !buy.startsWith('https://')) stop('The payment page starts with https://.');
if (existsSync(to)) stop(to + ' already exists. Choose a new folder.');
const here = resolve(import.meta.dirname, '..'), hub = to + '/family-hub/', ks = to + '/key-steps-piano/';
const files = /cp -r (.+) _site\//.exec(readFileSync(here + '/.github/workflows/pages.yml', 'utf8'))[1].split(' ').filter(f => f !== '.nojekyll');
mkdirSync(hub, {recursive: true}); for (const f of files) cpSync(`${here}/${f}`, hub + f, {recursive: true});
cpSync(here + '/nearby', hub + 'nearby', {recursive: true}); // Sync devices. The family's own site does not carry this page
cpSync(piano, ks, {recursive: true, filter: f => !/\/(\.git|\.github)(\/|$)/.test(f)});
const swap = (f, ...pairs) => { let s = readFileSync(f, 'utf8'); for (const [a, b] of pairs) { if (s.split(a).length !== 2) stop(`${f} has changed, so it could not be packed: ${a}`); s = s.replace(a, () => b); } writeFileSync(f, s); };
writeFileSync(hub + 'shared/config.js', `/* Made by tools/sold.mjs. This copy has no sign-in and no online database. */\nexport const openSignups = false, firebaseConfig = null;\nexport const shop = ${JSON.stringify({check, keys: keys.split(','), price, buy})};\n`);
rmSync(hub + 'shared/firebase-bundle.js'); swap(hub + 'sw.js', ["'firebase-bundle.js', ", ''], ["FILES = ['./', ", `FILES = ['./', 'nearby/', ${readdirSync(here + '/nearby').map(f => `'nearby/${f}', `).join('')}`]); swap(ks + 'sw.js', ["'firebase-bundle.js',", '']);
console.log('Packed ' + to);
