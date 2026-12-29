/* Keeps every button a child needs on the screen, because children don't know there is more below.
   Every game loads this file and fit.css, and Key Steps loads them from here too.
   A card that is too tall first gets a tighter layout, then gets smaller. If that is still not enough, an arrow shows there is more. */
const LOW = .8, EDGE = 8, UP = ['position', 'left', 'top', 'width', 'maxWidth', 'maxHeight', 'margin', 'overflow', 'transform', 'animation'];
let cueFor = null, arrow = null;
const spare = e => e.scrollHeight - e.clientHeight;

/* ---------- the arrow ---------- */
function showArrow() {
  const e = cueFor, page = e === document.scrollingElement, on = e?.isConnected && spare(e) > 12 && e.scrollTop < 12;
  if (!on) { if (arrow) arrow.hidden = true; return; }
  if (!arrow) { arrow = document.createElement('button'); arrow.id = 'more'; arrow.type = 'button'; arrow.setAttribute('aria-label', 'Show more'); arrow.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v15M5 12.500l7 7 7-7"/></svg>';
    arrow.onclick = () => { cueFor?.scrollBy({top: cueFor.clientHeight * .75, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); }; document.body.append(arrow); }
  const r = page ? {left: 0, width: innerWidth, bottom: innerHeight} : e.getBoundingClientRect();
  arrow.style.left = (page ? r.width - 40 : r.left + r.width / 2) + 'px'; arrow.style.top = Math.min(innerHeight, r.bottom) + 'px'; arrow.hidden = false;
}
// Points the arrow at a box that scrolls. With nothing given, it points at the page itself, in games whose map is a long page.
export function cue(box) { cueFor = box || (document.querySelector('#who') ? document.scrollingElement : null); showArrow(); }
addEventListener('scroll', showArrow, {capture: true, passive: true});

/* ---------- cards ---------- */
function fitCard(over) {
  const card = over.hidden || getComputedStyle(over).display === 'none' ? null : over.querySelector('.card,.ovc,.res');
  if (!card) return cueFor?.isConnected && !cueFor.matches('.card,.ovc,.res') ? showArrow() : cue(); // a game may already point it somewhere
  const at = card.scrollTop; card.classList.remove('snug'); for (const k of UP) card.style[k] = '';
  const room = innerHeight - 2 * EDGE, tall = () => card.offsetHeight + spare(card);
  if (tall() > room) {
    let base = card.offsetWidth; card.classList.add('snug'); if (innerWidth > innerHeight) base = Math.max(base, Math.min(660, innerWidth - 2 * EDGE));
    let z = 1; Object.assign(card.style, {position: 'absolute', left: '50%', top: '50%', margin: '0', maxWidth: 'none', maxHeight: 'none', animation: 'none'});
    for (;; z = Math.round((z - .04) * 100) / 100) { card.style.width = Math.min(base * 1.1, innerWidth - 2 * EDGE) / z + 'px'; if (tall() * z <= room || z <= LOW) break; }
    card.style.transform = `translate(-50%,-50%) scale(${z})`;
    if (tall() * z > room) { card.style.maxHeight = room / z + 'px'; card.style.overflow = 'auto'; card.scrollTop = at; }
  }
  cue(card);
}
const covers = [...document.querySelectorAll('#over,#ov')];
for (const o of covers) { const f = () => fitCard(o); new MutationObserver(f).observe(o, {childList: true, subtree: true, characterData: true}); new MutationObserver(f).observe(o, {attributes: true, attributeFilter: ['hidden', 'class']}); }
const again = () => { for (const o of covers) fitCard(o); };
addEventListener('resize', again); document.fonts?.ready.then(again); if (covers.length) again();
if (document.querySelector('#who')) new ResizeObserver(showArrow).observe(document.body);

/* ---------- words ---------- */
// Makes the words in a box of a fixed height smaller, only when they would not fit.
export function fitWords(e, min = 14) { e.style.fontSize = ''; for (let n = parseFloat(getComputedStyle(e).fontSize); n > min && spare(e) > 1; n--) e.style.fontSize = n - 1 + 'px'; }
