/* The family's appointments, important dates and activities. No screens here.

   Saved documents
   event.<id>   {text, kind, date, to, time, end, repeat, days, until, skip, kids, folks, by, where, note, secret, at}
     kind      'appt', 'date', 'activity' or 'other'
     date, to  first and last day, as YYYY-MM-DD. "to" is only for something that lasts several days, or ''
     time, end as HH:MM on a 24-hour clock, or '' for all day. On a one-day event, an end earlier than the start is the next day
     repeat    '' once, 'week' on each weekday in days ([0-6], Sunday is 0), or 'year'
     until     last day of a repeat, or ''
     skip      {<date>: 1} for single days that are called off
     kids      child ids, folks: grown-ups' names. Both empty means the whole family
     by        the grown-up who takes them, or ''
     secret    true keeps it on the parents' pages only. Always check it before showing an event to children. */
import {store, newId} from '../shared/store.js';
import {plus, dow} from '../chores/logic.js';

export const KINDS = {appt: 'Appointment', date: 'Important date', activity: 'Activity', other: 'Something else'};
const BLANK = {text: '', kind: 'activity', date: '', to: '', time: '', end: '', repeat: '', days: [], until: '', skip: {}, kids: [], folks: [], by: '', where: '', note: '', secret: false};
export const all = () => store.all('event').map(e => ({...BLANK, ...e}));
export const get = id => { const e = store.get(id); return e && {...BLANK, ...e, id}; };
export function save(id, d) { const {id: _, u, ...old} = get(id) || {...BLANK, at: Date.now()}; const key = id || 'event.' + newId(); store.set(key, 'event', {...old, ...d}); return key; }
export const drop = id => store.del(id);
export const skip = (id, day) => { const e = get(id); if (e) save(id, {skip: {...e.skip, [day]: 1}}); };

const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export function isOn(e, day) {
  if (!e.date || day < e.date || e.skip[day] || (e.repeat && e.until && day > e.until)) return false;
  if (e.repeat === 'week') return e.days.includes(dow(day));
  if (e.repeat === 'year') return day.slice(5) === (e.date.slice(5) === '02-29' && !leap(+day.slice(0, 4)) ? '02-28' : e.date.slice(5));
  return day <= (e.to || e.date);
}
// Everything on one day: all-day things first, then by time.
export const on = day => all().filter(e => isOn(e, day)).sort((a, b) => a.time.localeCompare(b.time) || a.at - b.at);
// Something that lasts more than a week, such as a parent being away, is news on its first and last day. In between it only needs a quiet mention.
export const long = e => !e.repeat && !!e.to && e.to > plus(e.date, 7);
export const quiet = (e, day) => long(e) && day !== e.date && day !== e.to;
// What one child may see: their own events and whole-family ones, never the private ones.
export const forKid = (kid, day) => on(day).filter(e => !e.secret && (e.kids.includes(kid) || (!e.kids.length && !e.folks.length)));
// The next time something happens, from a day on, or '' if it is over.
export function next(e, from) { if (!e.repeat) return (e.to || e.date) < from ? '' : e.date > from ? e.date : from; const start = e.date > from ? e.date : from; for (let i = 0; i < (e.repeat === 'week' ? 60 : 1500); i++) { const d = plus(start, i); if (e.until && d > e.until) return ''; if (isOn(e, d)) return d; } return ''; }
export const clock = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`; };
// A night shift: it belongs to the day it starts, and ends the day after.
export const overnight = e => !!e.time && !!e.end && !e.to && e.end < e.time;
export const span = e => e.time ? clock(e.time) + (e.end ? ` to ${clock(e.end)}${overnight(e) ? ' the next day' : ''}` : '') : '';
