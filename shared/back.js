/* The Back button inside a game. One press during a level goes to the game's own map, not out of the game, and the level is kept:
   a "Keep going" button on the map picks it up where it was. While a level is on screen the browser's history has one extra page,
   marked {level: 1}. Leaving a level any other way takes that page off again, so the next Back leaves the game as before.
   Each game calls levels() once, and trail() whenever a level opens or closes.
     playing()  true while a level is on screen
     leave()    goes to the map. Gives back a function that opens the level again, or nothing when it was already over
     who()      whose map this is. A kept level goes away when somebody else plays
     host()     where the button goes, if not at the bottom of the screen */
let game = null, kept = null, going = 0, pill = null;
const marked = () => { try { return history.state?.level === 1; } catch { return false; } };
const drop = () => { kept = null; pill?.remove(); pill = null; };
const keepOn = () => { const k = kept; drop(); if (k) { k.open(); trail(); } };
export function levels(g) { game = g; trail(); }
export function trail() {
  if (!game) return; const on = !!game.playing();
  if (kept && (on || game.who() !== kept.who)) drop();
  if (going) return;
  try { if (on && !marked()) history.pushState({level: 1}, ''); else if (!on && marked()) { going = setTimeout(() => { going = 0; trail(); }, 800); history.back(); } } catch {} // a page that may not use the history plays on without it
}
globalThis.addEventListener?.('popstate', () => { if (!game) return;
  if (going) { clearTimeout(going); going = 0; return trail(); }
  if (marked()) return kept ? keepOn() : trail(); // the Forward button
  if (!game.playing()) return;
  const open = game.leave(); drop(); if (!open) return; kept = {open, who: game.who()};
  pill = document.createElement('button'); pill.type = 'button'; pill.className = 'keepon'; pill.textContent = 'Keep going'; pill.onclick = keepOn;
  const at = game.host?.(); if (at) { pill.classList.add('in'); at.append(pill); } else document.body.append(pill); });
