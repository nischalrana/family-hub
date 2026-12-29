/* Keeps every game at its normal size. A pinch or a double tap by accident left children lost in a corner of the page.
   Only the games load this. The hub, the Parents tab and the printables keep zoom, for grown-ups who need it to read.
   Loaded in the head as a plain script, so it works before the game does. Key Steps loads it from here too. */
(() => {
  const meta = document.querySelector('meta[name=viewport]'), was = meta.content;
  const LOCK = was + ',maximum-scale=1,user-scalable=no', zoomed = () => (window.visualViewport?.scale || 1) > 1.01;
  // Scrolling and dragging still work. Parts of a game with their own touch-action keep it.
  const css = document.createElement('style'); css.textContent = 'html{touch-action:pan-x pan-y}'; document.head.append(css);
  meta.content = LOCK;
  // Safari on iPhone and iPad may ignore the setting above, so the gesture itself is stopped there. Only Safari has these events and e.scale.
  for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault(), {passive: false});
  document.addEventListener('touchmove', e => { if (e.scale && e.scale !== 1 && e.cancelable) e.preventDefault(); }, {passive: false});
  // Pinching a Chromebook's touchpad arrives as a wheel turn with Ctrl held. Ctrl with + or - still works, for a grown-up who wants it.
  addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, {passive: false});
  // Still zoomed in from the page before, or from coming back to this one: go back to normal. A browser only does so when the starting size changes.
  const reset = () => { if (!zoomed()) return; meta.content = LOCK.replace('initial-scale=1', 'initial-scale=1.001').replace('maximum-scale=1', 'maximum-scale=1.001'); setTimeout(() => { meta.content = LOCK; }, 100); };
  addEventListener('pageshow', reset); window.visualViewport?.addEventListener('resize', reset);
  // The icon from fridgefort.com shows the games inside another page (/app/), and only that page can set its own zoom. It asks after every page change, and only a game answers.
  addEventListener('message', e => { if (parent !== window && e.source === parent && e.data?.fridgefort === 'zoom?') parent.postMessage({fridgefort: 'zoom off'}, e.origin); });
})();
