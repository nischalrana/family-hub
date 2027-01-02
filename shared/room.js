/* The note over a page when this browser has no room left to save. store.js loads it only then, and calls show(false) once
   everything is saved after all. In a game it can't offer a backup, because a backup holds parents' private notes. */
let box, shut = 0;
const hub = !!document.getElementById('hero');
const CSS = `#noroom{position:fixed;z-index:98;inset:8px 8px auto;margin:auto;max-width:560px;box-sizing:border-box;background:#fff7dc;color:#25304a;border:3px solid #b45f00;border-radius:16px;padding:12px 16px;font:16px/1.4 Andika,"Trebuchet MS",sans-serif;text-align:left;box-shadow:0 8px 28px rgba(16,37,60,.3)}#noroom p{margin:0}#noroom b{font-size:18px}#noroom div{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}#noroom button{font:700 17px/1.2 "Baloo 2",sans-serif;min-height:44px;padding:8px 18px;border:2px solid #25304a;border-radius:12px;background:#fff;color:#25304a}#noroom button.nrgo{background:#25304a;color:#fff}@media print{#noroom{display:none}}`;
const close = () => { box?.remove(); box = null; };
function draw(text, buttons) { close(); box = document.createElement('section'); box.id = 'noroom'; box.setAttribute('role', 'alert'); box.innerHTML = `<style>${CSS}</style><p>${text}</p>${buttons ? `<div>${buttons}</div>` : ''}`; document.body.append(box); }
export function show(full) {
  if (!full) { shut = 0; if (!box) return; draw('<b>Everything is saved now.</b>'); const b = box; setTimeout(() => { if (box === b) close(); }, 4000); return; }
  // Closed once, it stays away for the rest of a game. In the hub the next change brings it back, a minute later at the earliest.
  if (box?.dataset.full || (shut && (!hub || Date.now() - shut < 6e4))) return;
  draw(hub ? '<b>New changes are not being saved.</b> This browser has no space left. Keep this page open until you have made space, or the new changes may be lost.'
    : '<b>New stars and scores are not being saved.</b> This browser has no space left. Keep this page open and ask a grown-up to make space: open the hub in another tab, then Parents, then Links and backup.',
  `${hub ? '<button type="button" class="nrgo">Make space</button>' : ''}<button type="button" class="nrok">${hub ? 'Not now' : 'OK'}</button>`); box.dataset.full = 1;
  const off = e => { e.stopPropagation(); shut = Date.now(); close(); };
  box.querySelector('.nrok').onclick = off; const go = box.querySelector('.nrgo'); if (go) go.onclick = e => { off(e); dispatchEvent(new Event('fam:space')); };
}
