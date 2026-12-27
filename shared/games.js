/* Every game in the hub, in the order the Kids tab shows them. The Kids tab, daily limits, screen time, the new-family
   form and demo families all read this list, so a new game is added here first. Its picture is in hub.js (ART)
   and its tile color in hub.css (.g1, .g2 and so on, in this order).
     id     used in saved progress and screen time, so never change one
     limit  its daily-limit setting
     kind   added to the name where a grown-up may not know what it is */
export const GAMES = [
  {id: 'math', name: 'Math Quest', about: 'Battles and creatures', for: 'Math, from counting to 2nd grade', href: 'math/', limit: 'limit', kind: ''},
  {id: 'piano', name: 'Key Steps', about: 'Piano lessons', for: 'Piano lessons, best with a keyboard', href: '../key-steps-piano/', limit: 'limitPiano', kind: 'piano'},
  {id: 'chess', name: 'Kingdom of 64', about: 'Chess lessons and games', for: 'Chess, from the first move', href: 'chess/', limit: 'limitChess', kind: 'chess'},
  {id: 'world', name: 'Country Quest', about: 'Guess the country', for: 'Countries on a world map', href: 'world/', limit: 'limitWorld', kind: 'maps'},
  {id: 'checkers', name: 'Frog Pond', about: 'Checkers and puzzles', for: 'Checkers, with short lessons', href: 'checkers/', limit: 'limitCheckers', kind: 'checkers'},
  {id: 'mancala', name: 'Mancala Garden', about: 'Count and plant seeds', for: 'Counting and planning ahead', href: 'mancala/', limit: 'limitMancala', kind: ''},
  {id: 'reading', name: 'Story Trail', about: 'Read out loud together', for: 'Reading aloud, kindergarten to 5th grade', href: 'reading/', limit: 'limitReading', kind: 'reading'},
];
export const fullName = g => g.name + (g.kind ? ` (${g.kind})` : '');
export const limitsOf = n => Object.fromEntries(GAMES.map(g => [g.limit, n]));
