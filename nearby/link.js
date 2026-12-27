/* A direct connection between two devices on the same Wi-Fi. There is no server in the middle: the two codes that
   the devices show each other carry everything needed to connect, including the key each one must prove it holds.
   No outside address helper is set, so devices on different networks cannot connect. That is on purpose. */
import {pieces, joiner} from './match.js';
const HEX = /^[0-9A-F]{2}(:[0-9A-F]{2}){31}$/i, ICE = /^[\w+/]{4,64}$/, HOST = /^[0-9a-zA-Z.:-]{3,64}$/, MOST = 4;
const b64 = a => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const line = (sdp, k) => new RegExp(`^a=${k}:(.+?)\\r?$`, 'm').exec(sdp)?.[1].trim();

/* A connection description is long. The code keeps only the parts that differ between devices. */
export function pack(type, sdp) {
  const print = line(sdp, 'fingerprint').split(' ')[1], at = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)].map(m => [m[1].split('%')[0], m[2]])
    .filter(([h]) => HOST.test(h) && !/^(127\.|::1$|169\.254\.|fe80:)/i.test(h)).sort((a, b) => a[0].includes(':') - b[0].includes(':')).slice(0, MOST);
  if (!at.length) throw Error('This device is not on a network. Join your home Wi-Fi and try again.');
  return ['FHN1', type === 'offer' ? 'A' : 'B', line(sdp, 'ice-ufrag'), line(sdp, 'ice-pwd'), b64(print.split(':').map(x => parseInt(x, 16))), at.map(a => a.join('~')).join(',')].join('|');
}
export function unpack(code) {
  const [tag, side, user, pwd, print, at] = String(code).trim().split('|'); if (tag !== 'FHN1' || !at || !/^[AB]$/.test(side)) return null;
  let hex; try { hex = [...unb64(print)].map(x => x.toString(16).padStart(2, '0')).join(':').toUpperCase(); } catch { return null; }
  const hosts = at.split(',').slice(0, MOST).map(a => a.split('~')); // each part is checked, because it goes into the description line by line
  if (!HEX.test(hex) || !ICE.test(user) || !ICE.test(pwd) || !hosts.every(([h, p]) => HOST.test(h) && /^\d{1,5}$/.test(p) && +p > 0 && +p < 65536)) return null;
  const type = side === 'A' ? 'offer' : 'answer';
  return {type, sdp: ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', `a=ice-ufrag:${user}`, `a=ice-pwd:${pwd}`, `a=fingerprint:sha-256 ${hex}`, `a=setup:${type === 'offer' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144',
    ...hosts.map(([h, p], i) => `a=candidate:${i + 1} 1 udp ${2122260223 - i * 65536} ${h} ${p} typ host`), ''].join('\r\n')};
}

/* on: {open(), message(object), lost(why)} */
export function link(on) {
  const pc = new RTCPeerConnection({iceServers: []}); let ch = null, over = false, opened = false, out = [];
  const lose = why => { if (over) return; over = true; clearTimeout(slow); pc.close(); on.lost(why); };
  const pump = () => { while (out.length && ch?.readyState === 'open' && ch.bufferedAmount < 5e5) ch.send(out.shift()); };
  const use = c => { ch = c; ch.bufferedAmountLowThreshold = 1e5; ch.onbufferedamountlow = pump; const add = joiner(on.message);
    ch.onopen = () => { opened = true; clearTimeout(slow); on.open(); pump(); }; ch.onmessage = e => { try { add(e.data); } catch { lose('garbled'); } }; ch.onclose = () => lose('closed'); };
  let slow; const wait = ms => { clearTimeout(slow); slow = setTimeout(() => lose('unreachable'), ms); };
  // Before it has opened, a "failed" state only means the other device has not scanned yet, so the clock decides instead.
  pc.onconnectionstatechange = () => { if (opened && ['failed', 'closed'].includes(pc.connectionState)) lose('closed'); };
  const here = async () => { if (pc.iceGatheringState !== 'complete') await new Promise(r => { const t = setTimeout(r, 3000); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }; }); return pack(pc.localDescription.type, pc.localDescription.sdp); };
  return {
    async first() { use(pc.createDataChannel('hub')); await pc.setLocalDescription(await pc.createOffer()); return here(); },
    async second(offer) { pc.ondatachannel = e => use(e.channel); await pc.setRemoteDescription(offer); await pc.setLocalDescription(await pc.createAnswer()); const code = await here(); wait(3 * 6e4); return code; },
    async finish(answer) { await pc.setRemoteDescription(answer); wait(25e3); },
    send(o) { out.push(...pieces(o)); pump(); },
    sent: () => !out.length && !ch?.bufferedAmount,
    end() { over = true; clearTimeout(slow); try { ch?.close(); } catch {} pc.close(); },
  };
}
