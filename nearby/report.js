/* What a test on real devices needs to say afterwards: which browsers, what the code held, how long it took.
   It never holds a name, a network address or anything the family typed, so it is safe to paste into a message. */
export const BIG = 5 * 6e4; // clocks further apart than this can make an older change win

/* A short name for a browser and device. An iPad calls itself a Mac, so touch tells them apart. */
export function device(n = navigator, home = false) {
  const u = n.userAgent, v = (r, w) => { const m = r.exec(u); return m && `${w} ${m[1].replace(/_/g, '.')}`; };
  const what = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Macintosh/.test(u) && n.maxTouchPoints > 1) ? 'iPad' : /CrOS/.test(u) ? 'Chromebook' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android phone' : 'Android tablet') : /Macintosh/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Other device';
  const browser = v(/CriOS\/(\d+)/, 'Chrome') || v(/EdgA?\/(\d+)/, 'Edge') || v(/FxiOS\/(\d+)/, 'Firefox') || v(/Firefox\/(\d+)/, 'Firefox') || v(/SamsungBrowser\/(\d+)/, 'Samsung Internet') || v(/Chrome\/(\d+)/, 'Chrome') || v(/Version\/([\d.]+)/, 'Safari') || 'unknown browser';
  return `${what}, ${browser}${home ? ', Home Screen icon' : ''}`;
}
/* The kinds of address in a code, never the addresses. "hidden" is a stand-in name some home networks cannot look up. */
export function kinds(code) {
  const n = {plain: 0, hidden: 0, v6: 0};
  for (const a of String(code).split('|')[5]?.split(',') || []) { const h = a.split('~')[0]; if (h) n[/\.local$/i.test(h) ? 'hidden' : h.includes(':') ? 'v6' : 'plain']++; }
  return Object.entries(n).filter(([, x]) => x).map(([k, x]) => `${x} ${k}`).join(', ') || 'none';
}
export const apart = (theirs, mine = Date.now()) => Number.isFinite(theirs) ? Math.abs(theirs - mine) : null;
export const span = ms => ms < 6e4 ? `${Math.round(ms / 1e3)} seconds` : ms < 72e5 ? `${Math.round(ms / 6e4)} minutes` : ms < 1728e5 ? `${Math.round(ms / 36e5)} hours` : `${Math.round(ms / 864e5)} days`;
export function words(r) {
  const secs = x => (x / 1e3).toFixed(1) + ' s';
  return ['FridgeFort Wi-Fi test', ['Result', r.result], ['This device', r.me], ['Other device', r.them], ['Part', r.role === 'first' ? 'showed the first code' : 'scanned first'], ['Camera', r.camera], ['Codes read by', r.typed ? 'text' : 'camera'],
    ['Addresses here', r.mine], ['Addresses there', r.theirs], ['Reading the code', r.read && secs(r.read)], ['Connecting', r.took && secs(r.took)], ['Clocks apart', r.clock != null && span(r.clock)], ['Items', r.items], ['Internet', r.net]]
    .filter(l => typeof l === 'string' || l[1]).map(l => typeof l === 'string' ? l : l.join(': ')).join('\n');
}
