# IBDP Tech Club

A Y2K-style website for the tech club. Friends sign in, upload screenshots of
their code with a reflection, earn points, climb the leaderboard, browse each
other's projects, customise the whole look, and keep a coding pet alive by
uploading projects.

The site needs a Firebase project (free) before anyone can sign in. Until
`js/config.js` has your Firebase config, it shows a "setup needed" screen.

---

## What's inside

| Feature | Where |
|---|---|
| Sign in with Google or email + password | Firebase Authentication |
| First-time setup: your name + your pet's name | `onboardView` in `index.html` |
| Upload a code screenshot + reflection (drag and drop, click, or paste) | **upload** tab |
| Saved in the **"Use for CAS reflections"** folder, as a timeline with a running points total, plus print / save as PDF | **my CAS folder** tab |
| Points per project, plus +5 for a reflection of 200+ characters | `js/config.js` |
| Leaderboard (with everyone's pet status) | **leaderboard** tab |
| Everyone's projects as polaroids, filter by person and type | **gallery** tab |
| Title font and text font (including 5 Y2K fonts), all colours, background pattern, LED message, pet name and colour, sticker packs, sticker count, your own stickers, 5 presets (LED night is the default) | **customise** tab |
| Drag stickers anywhere: their spots are saved | any page |
| **Bonbon**, the pixel pet: lives inside a tamagotchi from the pet sticker sheet (pick pink hearts, sprinkles, blue gingham, galaxy, angel or the original candy orb in **customise**). The A / B / C buttons on the picture work: feed, play, status. Full after every upload, loses health over 7 days, faints at 0, revived by uploading | `js/pet.js` |
| **updates.log** with the latest uploads and hungry pets, plus a status box with a club points counter | home |
| Desktop icons, and windows you can drag by the title bar, minimise (_), maximise (□) and close (×). Closed windows wait on the taskbar. Double-click a title bar to snap it back. Spots are remembered in each browser | home, `js/desktop.js` |
| **club_radio.exe**: a music player with 4 chiptune songs by real artists, released as CC0 (public domain). Play, pause, skip, seek, volume and an equaliser | home, `js/radio.js` |
| **Guestbook**: leave a short message for the club in a chosen ink colour; you can delete your own | home |
| **my spotify** tab in the radio: paste a Spotify playlist, album, song or podcast link to play it with Spotify's own player (full songs if you're logged in to Spotify in that browser) | home |
| **Delete your posts** from your CAS folder, the gallery (open a project), the guestbook (×), or **customise → My posts**, which can also delete everything you've posted | anywhere |
| **Club rules** (rules.txt on the desktop, Start menu, sign-up) and a filter that blocks swearing (English + Hindi, including spelling tricks), phone numbers and emails in names, titles, reflections and guestbook messages | `js/rules.js` |
| Sparkle cursor trail (turn it off in **customise**) and a secret party mode: type ↑↑↓↓←→←→ B A, or use Start → Party mode | anywhere |

Your artwork from Pinterest, the sticker site, the Y2K mockup and your club
video is cut into 86 stickers in `assets/stickers/`, grouped into packs:
`check`, `cute`, `pet`, `quote`, `retro`, `video` and `y2k`. They're for this
private club site only. Don't publish it publicly or sell anything with them,
because most of that artwork belongs to other people (Bandai, Sanrio,
Microsoft and Pinterest creators).

---

## Set up Firebase (about 15 minutes, free)

You need a Google account. Everything below fits in Firebase's free **Spark**
plan: screenshots are stored inside Firestore, so you **don't** need Firebase
Storage, which requires a paid plan.

1. Go to **console.firebase.google.com** → **Add project**. Name it (e.g.
   `code-for-cas`). Google Analytics is optional; you can turn it off.
2. **Add a web app.** On the project's home page, click the **</>** (Web)
   icon, give it a nickname, and register it. Firebase shows a `firebaseConfig`
   block. Copy it.
3. Open `js/config.js` and replace `export const firebaseConfig = null;` with
   the block you copied (the file shows an example of the format).
4. **Turn on sign-in.** Go to **Build → Authentication → Get started →
   Sign-in method**. Enable **Google** and **Email/Password**.
5. **Create the database.** Go to **Build → Firestore Database → Create
   database**. Pick a location near you (e.g. `asia-south1` for India) and
   start in **production mode**.
6. **Add the security rules.** In Firestore, open the **Rules** tab, delete
   what's there, paste in everything from `firestore.rules`, and click
   **Publish**. These rules stop anyone from editing other people's projects
   or faking their points.
7. **Allow your website's address to use Google sign-in.** Go to
   **Authentication → Settings → Authorized domains**. `localhost` is already
   there. Once the site is online, add its domain too (e.g.
   `yourname.github.io`).

### Put it online (pick one)

- **GitHub Pages:** upload the whole `tech-club-hq` folder to a repository,
  then turn on **Settings → Pages** (the same steps as in the Week 4 handout).
  Add `yourname.github.io` to Authorized domains (step 7).
- **Firebase Hosting:** install the Firebase CLI (`npm install -g firebase-tools`),
  then run `firebase login`, `firebase init hosting` (choose your project,
  public directory `.`, no single-page rewrite) and `firebase deploy`.
  `firebase.json` is already set up. `firebase deploy --only firestore:rules`
  also uploads the security rules.

The Firebase `apiKey` in `config.js` is meant to be public: it only
identifies your project. The security rules are what protect the data.

---

## Run it on your laptop

The site uses JavaScript modules, so double-clicking `index.html` won't work.
From inside the `tech-club-hq` folder, run:

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

---

## Change the rules of the game

All in `js/config.js`:

- **Points per project type** (`PROJECT_TYPES`). If you change a number, change
  the same number in `firestore.rules` and publish the rules again. Otherwise
  uploads will be rejected.
- **Reflection bonus** (`REFLECTION_BONUS`): 200 characters for +5 points. Also
  mirrored in `firestore.rules`.
- **How long the pet survives without code** (`PET_LIFESPAN_HOURS`): 168 hours (7 days).

To add your own sticker packs, put images in `assets/stickers/` named
`packname-01.webp`, `packname-02.webp`, and so on, then add them to
`js/stickers.js`. Any image format works if you use the matching file ending.

## Paper backgrounds

The guest checks (`assets/paper/guest-check-mint|pink|cream.webp`) are blank images; the website writes on top of them. To
swap in your own, keep the same file names and sizes (guest check 800×1200
with 16 ruled lines starting 280px from the top, 48px apart).

## Fonts

Hooey, Cyberwave 2000, Astroz, Superglue and Speedy come from 1001fonts.com
and are in `assets/fonts/`. They're free for personal, non-commercial use
(Superglue is public domain); licences are in `assets/fonts/licences/`.

## Testing safely with the Firebase emulators

Install Java and the Firebase CLI, then run
`firebase emulators:start --only auth,firestore --project demo-ibdp-tech-club`
in this folder and open http://localhost:8765/?emulator. The site then talks
to the emulators (with the real security rules) instead of your real project.

## Limits to know about

- Screenshots are shrunk in the browser to under about 700 KB, and a small
  thumbnail is made for lists. The full image only downloads when someone
  opens a project. That keeps 20 people well inside the free Firestore limits.
- Anyone who can sign in can see all projects. That's the point of the gallery,
  so don't upload anything private.
- To restrict sign-ups to your club only, the simplest way is to turn off
  **Email/Password** and keep **Google**, then check the user list under
  **Authentication → Users** now and then.

## Updating the site

Browsers keep copies of the site's files for a few minutes. To make sure
everyone gets matching files after a change, bump the version number: replace
every `?v=8` with `?v=9` (in `index.html` and the `js/` files), then commit and push.

## Music credits

The radio's songs are CC0 (public domain) tracks from OpenGameArt.org,
shrunk to `.m4a` files in `assets/music/`. No credit is required, but here it is:

| On the radio | Song | Artist |
|---|---|---|
| bonbon_theme.mid | [Talking Cute](https://opengameart.org/content/talking-cute-chiptune) | Pro Sensory |
| dial_up_dreams.wav | [moon chime](https://opengameart.org/content/moon-chime) | obscure music |
| midnight_compile.exe | [Summer Sunday](https://opengameart.org/content/summer-sunday) | celestialghost8 |
| cas_reflection_lofi.ogg | [Apple Cider](https://opengameart.org/content/apple-cider) | Zane Little Music |

To change a song, put a new file in `assets/music/` and edit `TRACKS` at the top of `js/radio.js`.

## Club rules, the swear filter and moderators

- The rules text and the word lists are in `js/rules.js`. Add a word to
  `ANYWHERE` (blocked even inside other words) or `WHOLE_WORD` (blocked only
  on its own, so "ass" doesn't block "class").
- `firestore.rules` blocks the worst words too (the `clean` function), so
  nobody can skip the filter by editing the page. Publish the rules again
  after changing them.
- **Moderators** can delete anyone's posts. Find a leader's ID in Firebase
  (Authentication → Users → User UID), then add it to `MODERATORS` in
  `js/config.js` **and** to `isMod()` in `firestore.rules`, and publish the rules.
