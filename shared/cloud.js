/* Keeps store.js matched with the family's Cloud Firestore database, live. */
import {store, local, demo, device, newDevice} from './store.js';
import {firebaseConfig} from './config.js';
let api, db, auth, stop, uid = null, timer, erasing = false, online = new Set(), sending = new Set(); const subs = new Set();
export const cloud = {state: demo.on ? 'demo' : firebaseConfig ? 'starting' : 'off', error: '', email: '', synced: false, on(f) { subs.add(f); f(cloud); }};
const set = (state, error = '') => { cloud.state = state; cloud.error = error; subs.forEach(f => f(cloud)); };
const col = () => api.collection(db, 'families', uid, 'docs');

export async function startCloud() {
  if (!firebaseConfig || demo.on) return; // a demo family never goes online
  try { api = await import('./firebase-bundle.js'); } catch { return set('offline'); }
  try {
    const app = api.initializeApp(firebaseConfig);
    auth = api.initializeAuth(app, {persistence: [api.indexedDBLocalPersistence, api.browserLocalPersistence]});
    db = api.initializeFirestore(app, {});
  } catch (e) { return set('error', 'The database settings in shared/config.js are not working.'); }
  api.onAuthStateChanged(auth, u => { stop?.(); stop = null; if (!u) { uid = null;
    // Synced once (fam:tidy), then signed out before the hub changed names at sign-out, with nothing saved since: change it now.
    if (!local.get('fam:uid') && local.get('fam:tidy') !== null && local.get('fam:device.was') === null && ![...store._raw.keys()].some(id => id.endsWith('.' + device))) newDevice();
    cloud.synced = false; cloud.email = ''; return set('signed-out'); } uid = u.uid; cloud.email = u.email || ''; begin(); });
  store.on(why => { if (why === 'local' || why === 'tab') queue(); });
  addEventListener('online', () => { queue(0); }); addEventListener('offline', () => uid && set('offline'));
  document.addEventListener('visibilitychange', () => document.hidden && flush());
}
function begin() {
  const was = local.get('fam:uid');
  if (was && was !== uid) { store.wipe(); newDevice(); }  // another family's data never mixes with this one
  if (was !== uid) { for (const [id, r] of store._raw) store._put(id, {...r, n: 1}); local.set('fam:uid', uid); }
  // Key Steps keeps each family's players apart by this name. Written here only if Key Steps has not started doing so itself.
  if (local.get('keysteps.family') === null) local.set('keysteps.family', was || uid);
  cloud.synced = false; set('syncing');
  stop = api.onSnapshot(col(), {includeMetadataChanges: true}, snap => {
    const seen = new Set(); let changed = false;
    snap.forEach(s => { seen.add(s.id); if (s.metadata.hasPendingWrites) return; const v = s.data(), l = store._raw.get(s.id); if (l && l.u >= v.u) { if (l.u > v.u && !l.n) store._put(s.id, {...l, n: 1}); return; } // online copy is older: send ours again
      let d; try { d = JSON.parse(v.d); } catch { return; } store._put(s.id, {k: v.k, d, u: v.u, ...(v.x ? {x: 1} : {})}); changed = true; });
    if (!snap.metadata.fromCache) { online = seen; for (const [id, r] of store._raw) if (!r.n && !seen.has(id)) { store._drop(id); changed = true; }
      cloud.synced = true; set(pending() ? 'syncing' : 'live'); tidy(snap); }
    if (changed) store._tell('cloud'); flush();
  }, e => set('error', e.code === 'permission-denied' ? 'The database refused access. Check that the security rules are published.' : 'Lost the connection to the database.'));
}
export const pending = () => { let n = 0; for (const r of store._raw.values()) if (r.n) n++; return n; };
const queue = (ms = 1500) => { clearTimeout(timer); timer = setTimeout(flush, ms); };
function flush() {
  if (!uid || erasing) return;
  for (const [id, r] of store._raw) { if (!r.n || sending.has(id)) continue; sending.add(id); const me = uid; // one at a time, so saves stay in order
    if (cloud.state === 'live') set('syncing');
    api.setDoc(api.doc(db, 'families', me, 'docs', id), {k: r.k, d: JSON.stringify(r.d), u: r.u, x: !!r.x})
      .then(() => { const now = store._raw.get(id); if (now && now.u === r.u) { const {n, ...rest} = now; store._put(id, rest); } if (!pending() && navigator.onLine && uid) set('live'); }, e => set('error', 'Some changes could not be saved online. They are safe on this device.')).finally(() => { sending.delete(id); if (store._raw.get(id)?.n && cloud.state !== 'error') queue(300); }); }
}
// Clear out old deletions and messages once a day, so the free database stays small.
function tidy(snap) { const day = String(Math.floor(Date.now() / 864e5)); if (local.get('fam:tidy') === day) return; local.set('fam:tidy', day);
  snap.forEach(s => { const v = s.data(), age = (Date.now() - v.u) / 864e5; if ((v.x && age > 60 && v.k !== 'kid') || ((v.k === 'msg' || v.k === 'pmsg') && age > 90)) api.deleteDoc(s.ref).catch(() => {}); }); }

const WHY = {'auth/email-already-in-use': 'That email already has a family profile. Sign in instead.', 'auth/weak-password': 'Use a longer password.', 'auth/admin-restricted-operation': 'New family profiles are not open yet.', 'auth/invalid-credential': 'That email or password is not right.', 'auth/wrong-password': 'That email or password is not right.', 'auth/user-not-found': 'That email or password is not right.', 'auth/invalid-email': 'That email address is not complete.', 'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.', 'auth/network-request-failed': 'No internet connection.', 'auth/operation-not-allowed': 'Email sign-in is not turned on in Firebase yet.'};
async function account(call, ...a) { if (!auth) throw Error('No internet connection. Try again when you are online.'); try { await api[call](auth, ...a); } catch (e) { throw Error(WHY[e.code] || 'That did not work. Try again.'); } }
// Each family has one email and password. They are typed once per device, or to replace a forgotten PIN.
export const signIn = (email, password) => account('signInWithEmailAndPassword', email, password);
/* Checks the family's password while guest play keeps syncing off. True only for the family this device belongs to. */
export async function isOurs(email, password) {
  let r; try { r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({email, password, returnSecureToken: true})}); } catch { throw Error(WHY['auth/network-request-failed']); }
  if (!r.ok) throw Error(r.status === 400 && !/TOO_MANY/.test(await r.text()) ? WHY['auth/invalid-credential'] : WHY['auth/too-many-requests']);
  let ours = ''; try { ours = localStorage.getItem('fam:uid'); } catch {} if ((await r.json()).localId !== ours) throw Error('That is a different family profile.');
}
export const signUp = (email, password) => account('createUserWithEmailAndPassword', email, password);
export const resetPassword = email => account('sendPasswordResetEmail', email);
/* Deletes everything this family has online, then signs this device out. Other devices drop their copies when they next connect.
   The sign-in itself stays, because only whoever set up the hub can delete an account. */
export async function eraseOnline() {
  if (!uid || !cloud.synced || !navigator.onLine) throw Error('Connect to the internet and wait until the hub says In sync. Then try again.');
  erasing = true; clearTimeout(timer); stop?.(); stop = null;
  try { await Promise.race([Promise.all([...new Set([...online, ...store._raw.keys()])].map(id => api.deleteDoc(api.doc(db, 'families', uid, 'docs', id)))), new Promise((_, no) => setTimeout(no, 6e4))]); }
  catch { erasing = false; begin(); throw Error('Not everything could be erased online. Check your connection, then try again.'); }
  await signOut(); erasing = false;
}
export async function signOut() { stop?.(); stop = null; await api.signOut(auth); local.del('fam:uid'); store.wipe(); newDevice(); } // the name goes first, so an open Key Steps page cannot save into the emptied store
