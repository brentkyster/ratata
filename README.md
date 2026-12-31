# Ratata: A Rat's Life

A free 3D life simulator about a rat with ambitions. It runs in the browser on phones, tablets and laptops.

![The main menu is a rooftop. Bite the moon to play.](docs/menu.jpg)

Design a rat, then live its life: steal from a kitchen at midnight, rob a living room under the nose of a cat, race through traffic, ride a pizza box down a sewer, volunteer for science, get very large, and find out what is wrong with the moon.

![The night run, the race and the sewer](docs/chapters.jpg)

## Controls

| | Laptop | Phone and tablet |
|---|---|---|
| Run | WASD or arrow keys | Left thumb, anywhere on the left |
| Look | Drag, or two fingers on a trackpad | Drag on the right |
| Jump | Space | Up arrow button |
| Bite, or whip your tail | E | Tooth button |
| Dash | Shift | Arrow button |
| Swing | Jump in mid-air near a brass hook | The same |
| Sniff out the way | Q | Nose button |

A gamepad works too. The first chapter teaches all of this.

## What makes it move

- **Combos**: every coin, bite, swing and near miss adds to a chain. Getting hit breaks it.
- **Frenzy**: fill the bar and for a few seconds you run through everything.
- **Dash**: nothing hurts you mid-dash, and a well-timed one slows the world down.
- **Tail**: whip roaches and mousetraps, or hang from hooks and fly.
- **Night run**: an endless street, a cat behind you, and a record to beat.

## Run it

```sh
npm install
npm run dev            # play while you edit
npm run build          # site in dist/, for any static host
npm run build:single   # the whole game in one HTML file
npm test               # a bot plays every chapter to the end
```

The tests need [Playwright](https://playwright.dev) with Chromium: `npm install --no-save playwright && npx playwright install chromium`.

## Put it online for free

In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**. Each push to `main` then publishes the game. (On GitHub's free plan the repository has to be public for this.)

## Online accounts

Progress saves on the device by default. To let players sign in and carry their rat between devices, connect a free Firebase project:

1. At [console.firebase.google.com](https://console.firebase.google.com), create a project. The free Spark plan is enough.
2. **Authentication > Sign-in method**: enable **Email/Password**.
3. **Firestore Database**: create a database, then paste [`firestore.rules`](firestore.rules) into its **Rules** tab and publish. The rules let each player reach only their own save.
4. **Project settings > General**: add a web app, and copy its `apiKey` and `projectId`.
5. In the GitHub repository, open **Settings > Secrets and variables > Actions > Variables** and add `FIREBASE_API_KEY` and `FIREBASE_PROJECT_ID`. Run the Deploy workflow again. For local play, put them in `.env.local` as `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_PROJECT_ID`.

These two values are public identifiers, not passwords. A mailbox then appears on the menu's rooftop.

`tests/cloud.mjs` checks accounts, saves and the rules against the Firebase emulator.

## How it is made

[three.js](https://threejs.org) and plain JavaScript, built with Vite. The rat, cat, cars and furniture are free 3D scans and models, and the surfaces and light come from photographs ([credits](CREDITS.md)). `tools/make-models.mjs` and `tools/make-textures.py` pack them into `src/assets`. Rooms and levels are built by code. The sound effects are mixed from public-domain recordings (`CREDITS.md`); `tools/make-sfx.py` rebuilds them. There is no music. Graphics quality adjusts itself to the device.

- `src/levels`: the menu, intro film, home, seven chapters and the night run
- `src/core`: player, input, sound, saves
- `src/world`: rats, cat, vehicles, materials
- `src/data`: shop prices, goals and headlines

Fonts: Anton and Barlow Semi Condensed, both under the SIL Open Font License.
