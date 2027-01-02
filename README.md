# Family Hub, Math Quest, Kingdom of 64, Country Quest, Frog Pond, Mancala Garden, Story Trail and Memory Mountain

One page for the family: to-dos, messages, calendar and links, plus the kids' games and their progress.

- **Family Hub** is `index.html`. **Math Quest** is `math/`. **Kingdom of 64** (chess) is `chess/`. **Country Quest** (maps) is `world/`. **Frog Pond** (checkers) is `checkers/`. **Mancala Garden** is `mancala/`. **Story Trail** (reading aloud) is `reading/`. **Memory Mountain** (matching tiles) is `memory/`.
- A visit starts on the Kids tab. A grown-up's own phone can start on Parents instead: tick *Open on the Parents tab* under *Parental options*. The Back button goes from a parent page to Parents, then Kids, before it leaves the hub.
- A grown-up's picture on the Kids tab opens *Today*, a read-only page for a sitter or grandparent. It needs no PIN and never shows parents-only events.
- Works offline. Everything is saved on the device first, then matched with your other devices. After setup, the hub says it works without internet only once all its files are saved. If the browser has no space left, the hub and its games say that new changes are not being saved, keep them while the page is open, and save them when there is room.
- Until you do the setup below, it works on one device with no syncing.

## Turn on syncing (about 15 minutes, free)

You need a Firebase project. The no-cost Spark plan does not ask for a card.

1. **Create the project.** Go to https://console.firebase.google.com and choose *Create a project*. You can turn off Google Analytics.
2. **Create the database.** Open *Firestore Database*, choose *Create database*, pick a location near you, and start in **production mode**. On the *Rules* tab, replace everything with the contents of `firestore.rules`, then choose *Publish*.
3. **Create the family account.** Open *Authentication* and turn on *Email/Password*. On the *Users* tab, add one user with your email and a strong, new password. In *Settings > User actions*, turn off *Enable create (sign-up)* so nobody else can make an account.
4. **Connect the app.** In *Project settings > Your apps*, add a *Web app* (skip Hosting). Copy the `firebaseConfig` values into `shared/config.js`, replacing `null`:

   ```js
   export const firebaseConfig = {
     apiKey: "...", authDomain: "...", projectId: "...", appId: "..."
   };
   ```

   These values are not secret, so they can sit in a public repository. The rules and your password protect the data. Never put the password in a file.
5. **Sign in once on each device** with the *Sign in to sync* button. The first time, choose a PIN or pattern for the Parents tab. Then check that a to-do added on one device shows up on another.

Menu names in Firebase change from time to time, so look for the closest match.

## Good to know

- **Who can see what:** anyone with the address can open the page, but they see an empty hub. Your data appears only after the family sign-in. Anyone holding a signed-in device can read the family messages.
- **PIN or pattern:** it opens the whole Parents tab, and it is the same on every device. One unlock lasts for the whole session, across both tabs and the games. It ends when you close the hub, tap *Lock now*, or leave the device untouched for 30 minutes. Tap *Lock now* before handing an unlocked device to a child, or they can open the Parents tab and add game time. A code typed inside a game counts only for that moment. Five wrong tries start a wait. It keeps children out, but it is not strong security: someone skilled who holds a signed-in device could get around it.
- **Recovery code:** a hub without a family email, such as a free trial, shows an 8-character code when a PIN or pattern is chosen. It is shown once, to write down or print, and it is the only way to replace a forgotten PIN or pattern there. Using it gives a new code. Five wrong tries start a wait. A trial that set its PIN before version 43 gets its code the next time it is unlocked. Signed-in families use the family email and password instead.
- **When the email and password are needed:** once on each device, to replace a forgotten PIN or pattern, and again if you sign out, clear the browser's data or change the password. On an iPhone or iPad, add the hub to the Home Screen first and sign in there, because Safari can clear sites you have not opened for a week.
- **Printables:** *Parents > Printables* holds every sheet to print: chore sheets, a write-in chart, a reading log, first-then and step cards, the family week, a month calendar, to-dos, progress reports, screen time, the helper sheet and QR codes. Kids' sheets fit an 8 x 10 inch frame, and parents' pages fill Letter paper. Each child's pages are about that child alone. Every printed page ends with "Printed from fridgefort.com" and a small QR code for the home page (`prints/foot.js`). The code holds only that address and prints without a connection. Saved as a PDF, each page is named after the sheet, the child, the day or week it covers, and the date and time it was printed (`prints/file.js`), so no file replaces another.
- **Activity sheets:** the banner at the top of *Parents > Printables* makes a new page of puzzles with one click: coloring, math, word searches, mazes, tic-tac-toe and more. It follows each child's level in the games, and a grown-up can tick what goes on it instead. An answer page is optional. A sheet gets a new number whenever what is on it changes, so its answer page always matches.
- **Note to the kids:** *Parents*, under *Parents' messages*, puts a short note on every child's chore chart, or on one. Pick a ready-made note or type your own. It shows for that day only, prints on that day's chore sheet, and can be taken off again. The messages above it stay between the grown-ups.
- **Fridge sheets:** *Parents > Printables* prints a daily or weekly chore sheet for each child. *Next 7 days* on the daily sheet prints a separate dated page for each day, starting today. Print on Letter paper at 100% scale and cut along the dashed lines to fit an 8 x 10 inch frame. Check off what is done under *Parents > Enter Points*, for this week or last week.
- **Demo families:** *Parents > Demo families* shows the hub to friends with a made-up family. Fill in the form and choose *Start demo*. Use *Customize*, *Reset* and *End demo* in the bar at the top. Your own family's data is not opened, changed or synced while a demo runs. A demo lives only in that browser and erases itself after 24 hours, the next time the hub opens. Saved setups keep the names and choices, not what was done, and stay in that browser until you delete them. *Get a link* opens the same form on another device with no sign-in and no names in the link.
- **Open my hub:** the website links to the hub with `#open`. A device with a saved family, trial or demo opens it. Any other goes to the family setup.
- **Free trials for other families:** *Parents > Share a free trial* gives a link and a QR code. The family answers five screens (goal, children, activities, chores, look and games) and gets a blank hub set up for them, with no sign-in. It stays in their browser and never goes online or touches your data. After 14 days the hub asks whether to keep going, start over or erase it. Nothing is erased by itself, but clearing the browser does, and an iPhone or iPad may after about a week without a visit. *Send feedback* opens a message on their own device. The address you type for it is part of the link, so anyone with the link can read it. It is saved with your private data, not in this code.
- **First steps:** after the five screens, a new family's hub opens on the Parents tab with a short list of things to do first, chosen from their goals. Each one opens its page, marks where to tap and checks itself off when it is done. The list can be closed at any time and is found again under *Parents > Your trial*.
- **Grown-ups' names:** the setup screens ask for them. A signed-in family with none saved is asked once, on its first visit to the Parents tab. Any names work, for one grown-up or up to ten. Change them later under *Parents > Players and limits*.
- **Games for each child:** *Parents > Chore chart > Games on the Kids tab* chooses which games each child sees.
- **Guest play:** *Parents > Guest play* lets up to four visiting children play without using your children's names. Nothing they do changes your family's progress or goes online, and family messages, chores and the Parents tab stay closed. An optional PIN lets a visiting grown-up change the guests, games and time limit, and nothing else. Ending it needs the parents' PIN or pattern, or the family password, and erases what the guests did. It runs on one device, which stops syncing until it ends. It keeps children out of family pages, but it is not strong security.
- **Country Quest:** it asks about the 193 members of the United Nations and its two observer states. Other places are on the map but are never asked. Borders follow the Natural Earth map, with the changes listed at the top of `tools/make-world-map.mjs`.
  - *Countries and capitals* opens once a child reaches level 4, with a card that offers it and a *Capitals* switch on the map. The child names the country, then picks its capital, starting again from the best known countries. It keeps its own level, so the usual one does not move. 187 capitals are asked. Israel and Palestine are left out because their capital is disputed, and six places are left out because the capital has the country's name. When a capital moves, change `world/capitals.js`.
- **Kingdom of 64:** a win (not a tie) in *Full game: hard* opens *Grumble's Tower*, two stronger games called expert and master. Until then the top of the map shows it as the next big goal. All other levels are open from the start.
- **Frog Pond:** it follows American checkers rules, so a jump must be taken when there is one. The child moves first. If only kings move for 25 turns each with no jump, the game ends and more frogs than toads counts as a two-star win.
- **Mancala Garden:** 24 lessons and games, plus *My own game*, where a child or parent chooses the pits, seeds, captures, opponent and who goes first. Those choices and the helper switches are saved per child and sync. The voice is chosen on each device.
- **Math Quest:** counting to about 5th grade, 16 skills in all. A path such as *Mostly adding* opens with an adding question. About 7 in 10 are from that path, and the rest are review. The harder ones (multiplying, dividing, bigger numbers, fractions, decimals, area and word problems) open one after another once the early skills are solid. *Parents > Players and limits* sets where each child starts, and it only affects skills that child has not tried. A finished early skill comes back now and then for review. Fractions and decimals can be typed with the on-screen keys or a keyboard, and equal answers such as 2/4 and 1/2 both count.
  - *Challenge* is a gold path next to the usual ones, with 4th and 5th grade questions only: factors and patterns, harder fractions and decimals, measuring, graphs and shapes, and longer stories. It shows for children who start at 3rd grade or higher, and for anyone who has reached level 5 in multiplying. It has its own levels, so the usual skills never move.
- **Story Trail:** 48 stories written for this hub, eight at each of six levels. The voice reads along and stops at highlighted words; the child says the word, taps to hear it, and taps again to go on. It does not listen or record. Each finished story is 10 points, and 3 Math Quest coins the first time. *Parents > Players and limits* makes a child's stories easier or harder, or holds them at one level. How smoothly the highlight follows the voice depends on the device's voice. A child can pick a recorded voice instead (Heart, Emma or Puck) under *Voice*: only that one is downloaded, about 11 MB, and it then works without internet.
- **Memory Mountain:** find matching tiles in four picture sets: animals, cars and trucks, shapes, and patterns. Ten levels go from 6 tiles to 36, with look-alikes and three of a kind on the harder ones. *Starts at* under *Parents > Players and limits* sets a child's first level, and good or hard games move it from there. Matches give points, more on harder levels and for matches in a row, and the points climb a mountain with eight camps. Momo the yeti climbs along with every child, and *Change buddy* swaps in one of five other mountain animals at any time. Each child has their own buddy, on all devices. Every board starts with its tiles face up for 4 to 8 seconds, longer on bigger boards, and then they turn over; this look is free, while *Peek* limits a board to two stars. There is no timer. Each new star is also 3 Math Quest coins.
- **Screen time:** the top of the Parents tab shows each child's time today and this week, and opens to days and games. It counts while a game is open with that child's name picked and the screen was touched in the last minute, on every device. The Kids tab does not know who is looking, so its time is kept apart. Daily limits still count only the playing itself.
- **Family week:** *Parents > Family week* holds appointments, important dates and activities, and prints a full Letter page for parents. These are private family data and are not read from your linked calendar.
- **Routine and care supports:** *Parents > Chore chart* has easier days, small steps with photos, paper-only tracking, and games that wait for chores or stay hidden. *Parents > Printables* also has a sheet for a sitter, a "first, then" card and step cards. Changes from *Family week* show as "Different today" on the kids' chart and sheets, unless they are marked for parents only. An event longer than a week shows that way on its first and last day, and as one quiet "Still going on" line in between.
- **What families are told about their data:** `shared/privacy.js`. Update it whenever saving, syncing or signing in changes.
- **Removing a child:** *Parents > Players and limits > Remove* asks whether to erase that child's chores, points, scores, screen time, notes and pictures too, or only hide the child and keep them. Family messages and to-dos stay either way. Players removed earlier can be erased on the same page.
- **Erasing everything:** *Parents > Links and backup > Erase everything*. In a signed-in hub it needs the family password and an internet connection. It empties the online database, this device, and each other device the next time it is online. The email account itself stays, and you can delete it in Firebase. It cannot be undone, so save a backup first.
- **Banner:** one of four family photos, and a different one each time someone opens the hub, unlocks it or signs in, or comes back after 30 minutes. *Parents > Name, icon and banner* adds your own picture to the mix, or shows only yours, or one of the drawn banners. Credits and the photo license are in `banners/README.md`.
- **Lost device:** change the family password in Firebase, then sign in again on the devices you still have.
- **Sync devices:** in the copy that is sold, *Parents > Sync devices* copies an unlocked hub straight from one device to another on the same Wi-Fi, with no server, account or database. Each device scans a code from the other's screen. Newer changes win, each device's points and piano practice add up, and the parents' PIN stays where it is. This hub's own address does not carry the page, because it syncs by signing in. The same page, `nearby/`, is a test page when nothing is sold: it then works with trial families, offers a made-up one, and gives a result to send back.
- **The copy that is sold:** `tools/sold.mjs` packs a copy with no sign-in and no online database, where a trial pauses at the first midnight after day 14 until the family enters an unlock code. Nothing is erased, and a backup can always be saved. `checker/` holds the small Cloudflare Worker that checks codes, with its own setup steps. This hub's own address does not sell anything: `shop.check` in `shared/config.js` is empty, so trials here never pause.
- **Trying the payment step:** `tools/sold.mjs --practice` packs the first release instead. Nothing is sold and no trial pauses by itself. A parent on a trial can choose *Parents > Your trial > Try the payment step*, see the paused page, get a practice code from a pretend checkout, and open the hub with it. *Stop the test* works without internet, and the pause ends by itself after a day. A practice code can never open a hub for good. Families already on a trial get a hub number and an early mark, so they never pause by themselves later either.
- **Backups:** the free plan has no automatic backups. Use *Parents > Links and backup* now and then. A new device can start a trial from a backup on the welcome page, without the five screens. Restoring into a trial that holds other children replaces it after asking, so two families never mix. If the hub has private notes for parents (parents' messages, to-dos, events marked parents only, notes for parents on events), saving asks who the file is for and can leave them out. Restoring private notes into a hub with no PIN asks for one first, unless the family never used one. The red alert box is never in a backup, and the restore page says so. Restoring into a hub where no player has anything saved yet brings the backup's settings and only its own children.
- **More families:** each email account has its own separate data. To let other families join this copy, set `openSignups` to `true` in `shared/config.js` and turn on *Enable create (sign-up)* in Firebase. Their data would then sit in your Firebase project, so leave both off until you are ready to look after it.
- **Clean-up:** messages are removed after 90 days.

## Files

| File | What it does |
|---|---|
| `math/skills.js` | Questions up to about 2nd grade, starting points, and the difficulty engine |
| `math/upper.js` | Questions and pictures for 3rd to 5th grade |
| `math/challenge.js` | The Challenge path: its topics, questions and own levels |
| `math/art.js` | Creatures, hats and worlds |
| `math/game.js` | Map, battles, rewards |
| `chess/engine.js`, `levels.js`, `app.js` | Chess rules and computer opponent, the 31 levels, and the screens. `TOWER` in `engine.js` sets how strong the last two opponents are |
| `checkers/engine.js`, `levels.js`, `app.js` | Checkers rules and computer opponent, the 24 levels, and the screens |
| `world/countries.js`, `logic.js`, `world.js` | The 195 countries from easy to hard, which one comes next, and the screen |
| `world/capitals.js` | The capitals, notes about them, and famous cities that are not capitals |
| `mancala/engine.js`, `levels.js`, `mancala.js`, `voice.js`, `art.js` | Mancala rules and computer opponent, the lessons, the screens, reading aloud, and the pictures |
| `reading/stories.js`, `logic.js`, `reading.js` | The stories and how to write more, levels and what comes next, and the screens |
| `memory/logic.js`, `pictures.js`, `memory.js` | Levels, dealing, points and badges, the drawn pictures, and the screens |
| `world/map.js` | The map shapes, made by `tools/make-world-map.mjs` from Natural Earth (public domain) |
| `chores/logic.js`, `themes.js`, `chores.js` | Chore rules and common chores, the chart themes, and the screens |
| `chores/sheets.js`, `sheets.css` | The printed fridge sheets, and Enter Points, for chores done on paper |
| `family/family.js` | The choices for setting up a family, checking them, and the documents they turn into. Used by demos and new families |
| `start/start.js`, `start.css` | A new family's welcome page and five setup screens, the trial, its feedback and the page that shares it |
| `start/steps.js`, `steps.css` | The first steps guide shown in a new family's hub |
| `demo/setup.js`, `demo.js` | Demo families: the made-up data, and the form |
| `plan/events.js`, `plan.js`, `plan.css` | Appointments, dates and activities, and the parents' printed week |
| `prints/activity.js`, `puzzles.js`, `words.js`, `activity.css` | The activity sheet maker: the banner and choices, how each puzzle is made, and the word lists. Add a new puzzle in `puzzles.js` |
| `prints/prints.js`, `lists.js`, `prints.css` | The Printables page and the sheets that belong to no other page. Add a new sheet here |
| `chores/care.js`, `care.css`, `today.js` | Helper sheet, first-then and step cards, and what is different on a day |
| `hub.js` | Dashboard, reports and settings |
| `shared/paid.js` | When a trial pauses, unlock codes, and checking a receipt |
| `checker/worker.js` | The code checker, which runs on Cloudflare and not in the app |
| `shared/store.js` | Saving on the device, and adding up progress from all devices |
| `shared/room.js` | The note shown when the browser has no space left to save |
| `start/offline.js` | Saves the hub for use without internet, and says how far that is |
| `guest/guest.js`, `guest.css` | Guest play: setting it up, the guests' page, and the visiting grown-up's page |
| `shared/games.js` | The one list of games. Add a new game here first, then its picture in `hub.js` and tile color in `hub.css` |
| `shared/back.js` | The Back button during a level: it goes to the game's map and keeps the level. Every new game calls `levels()` and `trail()` |
| `shared/screen.js` | Counting screen time, and adding it up from all devices |
| `shared/nozoom.js` | Keeping every game at its normal size: no pinch or double-tap zoom. Every new game loads it in its head. The hub, Parents tab and printables keep zoom |
| `shared/fit.js`, `fit.css` | Keeping every button on screen: cards that would be too tall get tighter and smaller, and an arrow shows when there is more below. Every new game loads both. Math Quest fits its questions with `fitQ` in `math/game.js` |
| `shared/unlock.js`, `lock.css` | Asking for the PIN or pattern inside a game, and its look |
| `reading/recorded.js`, `reading/voices/` | The recorded story voices: saving the chosen one on the device, and playing it |
| `shared/speech.js`, `speech.css` | Reading aloud and choosing a voice, for the two board games, Story Trail and Memory Mountain |
| `nearby/match.js`, `link.js`, `nearby.js`, `jsqr.js` | Sync devices: what to send, the direct connection, the screens, and reading codes (jsQR 1.4.0, Apache License 2.0) |
| `shared/cloud.js` | Syncing with Firestore |
| `shared/lock.js` | The PIN and pattern lock, and the recovery code |
| `shared/erase.js` | Erasing one child's records, or everything on a device |
| `banners/` | The four banner photos, and where they came from |
| `shared/firebase-bundle.js` | Firebase 13.5.1, bundled so the app works offline |

Check the questions after changing `skills.js`: `node test/engine.mjs`. Check the Challenge questions: `node test/challenge.mjs`. Check the chess levels after changing them: `node test/chess.cjs`. Check the chore rules: `node test/chores.mjs`. Check events and repeats: `node test/events.mjs`. Check demo families: `node test/demo.mjs`. Check the map game: `node test/world.mjs`. Check the checkers rules and levels: `node test/checkers.mjs`. Check Mancala: `node test/mancala.mjs`. Check screen time: `node test/screen.mjs`. Check the stories and reading levels: `node test/reading.mjs`. Check a new family's setup: `node test/start.mjs`. Check guest play: `node test/guest.mjs`. Check matching over Wi-Fi: `node test/nearby.mjs`. Check the memory game: `node test/memory.mjs`. Check erasing: `node test/erase.mjs`. Check the read-aloud voices: `node test/voice.mjs`. Check the Back button: `node test/back.mjs`. Check that saved data is cleaned: `node test/backup.mjs`

When you change any file, raise the number in `familyhub-v1` in `sw.js`.
