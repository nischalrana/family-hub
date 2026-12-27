/* Asks for the parents' PIN or pattern from inside a game. If this device has no PIN or pattern yet
   (not signed in, or never set up), it asks a multiplication question instead. */
import * as lock from './lock.js';
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('lock.css', import.meta.url); document.head.append(css);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let asking = null;
// A parent who already unlocked the hub is not asked again. A code typed in a game counts for that one moment,
// because the device usually goes straight back to a child.
export function askParent() { if (lock.isOpen()) return Promise.resolve(true); return asking ||= new Promise(done => {
  const back = document.activeElement, box = document.createElement('div'), rest = [...document.body.children].filter(e => !e.inert), a = 12 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 3);
  let sum = '';
  const close = ok => { removeEventListener('keydown', keys, true); lock.reset(); box.remove(); rest.forEach(e => { e.inert = false; }); asking = null; back?.focus?.({preventScroll: true}); done(ok); };
  const draw = () => { const id = document.activeElement?.id; box.innerHTML = `<div class="unlock-card" tabindex="-1">${lock.has() ? lock.view() : `<form class="lock"><h2>Grown-ups only</h2><label>What is ${a} × ${b}?<input id="unlock-sum" data-x="${a * b}" inputmode="numeric" autocomplete="off"></label><p class="err" role="alert">${sum}</p><button class="btn">OK</button></form>`}<button type="button" class="unlock-back" data-a="unlock-back">Back</button></div>`; (id && document.getElementById(id) || box.querySelector('input,.unlock-card')).focus({preventScroll: true}); };
  const keys = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); } };
  box.className = 'unlock'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Grown-ups only');
  // Taps in here are for the lock only, so the game behind never sees them.
  box.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (!t) return; e.stopPropagation(); if (t.dataset.a === 'unlock-back') close(false); else if (t.dataset.a === 'forgot') location.href = new URL('../', import.meta.url); else lock.ACT[t.dataset.a]?.(t.dataset); });
  box.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const i = box.querySelector('#unlock-sum'); if (i.value.trim() === i.dataset.x) close(true); else { sum = 'Not quite. Try again.'; draw(); } });
  addEventListener('keydown', keys, true);
  lock.reset(); lock.setUp({esc, render: draw, welcome: () => '', unlock: () => close(true)});
  rest.forEach(e => { e.inert = true; }); document.body.append(box); draw();
}); }
