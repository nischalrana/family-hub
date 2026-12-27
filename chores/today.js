/* What is different on one day for one child, taken from the family's events. going: long events that are neither starting nor ending.
   Parents-only events never get here, and an event's private note is never shown to children. */
import * as E from '../plan/events.js';
import {dow} from './logic.js';

const ICON = {appt: '📍', date: '📅', activity: '🎒', other: '⭐'};
const forAll = e => !e.kids.length && !e.folks.length;
// A weekly activity that is called off for the day is a change too, and often the hardest kind.
const off = (kid, day) => E.all().filter(e => !e.secret && e.repeat === 'week' && e.skip[day] && e.days.includes(dow(day)) && day >= e.date && !(e.until && day > e.until) && (e.kids.includes(kid) || forAll(e)));
export function changes(kid, day) { const on = E.forKid(kid, day), one = e => ({icon: ICON[e.kind] || '⭐', text: e.text, time: E.span(e), by: e.by, where: e.where});
  const going = on.filter(e => E.quiet(e, day));
  return {going: going.map(e => e.text), different: [...off(kid, day).map(e => ({...one(e), text: `No ${e.text} today`, time: ''})), ...on.filter(e => e.repeat !== 'week' && !going.includes(e)).map(one)], usual: on.filter(e => e.repeat === 'week').map(one)}; }
