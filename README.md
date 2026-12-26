# Family Hub, Math Quest and Kingdom of 64

One page for the family: to-dos, messages, calendar and links, plus the kids' games and their progress.

- **Family Hub** is `index.html`. **Math Quest** is `math/`. **Kingdom of 64** (chess) is `chess/`.
- Works offline. Everything is saved on the device first, then matched with your other devices.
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
5. **Sign in once on each device** with the *Sign in to sync* button. Then check that a to-do added on one device shows up on another.

Menu names in Firebase change from time to time, so look for the closest match.

## Good to know

- **Who can see what:** anyone with the address can open the page, but they see an empty hub. Your data appears only after the family sign-in. Anyone holding a signed-in device can read the messages, and the multiplication question only keeps small children out of settings.
- **Parents' messages:** they sit behind the same multiplication question. That keeps small children out, but every device uses one family sign-in, so it is not real security.
- **Lost device:** change the family password in Firebase, then sign in again on the devices you still have.
- **Backups:** the free plan has no automatic backups. Use *Parents > Links, sync and backup* now and then.
- **Clean-up:** messages are removed after 90 days.

## Files

| File | What it does |
|---|---|
| `math/skills.js` | Questions and the difficulty engine |
| `math/art.js` | Creatures, hats and worlds |
| `math/game.js` | Map, battles, rewards |
| `chess/engine.js`, `levels.js`, `app.js` | Chess rules and computer opponent, the 29 levels, and the screens |
| `chores/logic.js`, `themes.js`, `chores.js` | Chore rules and common chores, the chart themes, and the screens |
| `hub.js` | Dashboard, reports and settings |
| `shared/store.js` | Saving on the device, and adding up progress from all devices |
| `shared/cloud.js` | Syncing with Firestore |
| `shared/firebase-bundle.js` | Firebase 13.5.1, bundled so the app works offline |

Check the questions after changing `skills.js`: `node test/engine.mjs`. Check the chess levels after changing them: `node test/chess.cjs`. Check the chore rules: `node test/chores.mjs`

When you change any file, raise the number in `familyhub-v1` in `sw.js`.
