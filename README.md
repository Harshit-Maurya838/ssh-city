# SSH City

A 3D browser game that teaches SSH to beginners. You type real commands into a
simulated terminal, and a toy sea town reacts: a bridge opens, a guard shows a
badge, a copycat tries to steal your password.

**Play it at [ssh.site](https://ssh.site).**

> **Nothing connects to a real server.** The terminal, the server and the
> password are all made up, and the game runs in your browser. What you type is
> never stored or sent. The site only counts page views.

Screenshot: save it as reference/screenshot.png, then replace the line below with
![A toy sea town with a bridge to a tower, next to a terminal](reference/screenshot.png)
<!-- _Screenshot coming soon._ -->

## Levels

1. **Log in**: check the server's fingerprint and log in with a password.
2. **Copycat**: the fingerprint has changed. Find out why.
3. **Keys**: make a key pair and log in without a password.
4. **Tunnels**: open an SSH tunnel and read a page that only the server can reach.

## Run it

You need Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000).

| Command | What it does |
| --- | --- |
| `npm run check` | Checks types, lints and runs the unit tests |
| `npm run build` | Makes the production build |
| `npm run e2e` | Plays every level in a browser, using the last build |

Before the first `npm run check`, run `npx next typegen`. Before the first
`npm run e2e`, run `npx playwright install chromium`.

## Folders

| Folder | What is in it |
| --- | --- |
| `src/sim` | Game rules in plain TypeScript, with no React, Three.js or browser APIs |
| `src/ui` | Terminal, task panel, result screen and game store |
| `src/scene` | 3D city and animations. It never decides game rules |
| `src/content` | SSH words and their meanings, and the level names |
| `src/app` | Pages |
| `e2e` | Browser tests |
| `reference` | The approved demo: wording, colours and 3D shapes come from here |

## Add a level

A level is a set of steps. For each line the player types, it returns the new
state and a list of beats: terminal lines, explanations and scene events.
`src/sim/levels/login.ts` is a good one to copy.

1. Add the new number to `LevelId` in `src/sim/types.ts`. `npm run check` then
   points to most of the places that need text for it.
2. Write the level in `src/sim/levels/`, with a test file next to it. Reuse the
   helpers in `shared.ts`.
3. Add it to the list in `src/sim/levels/index.ts`. This makes its page, its
   place in the level picker and its sitemap entry.
4. Add its texts:
   - its name in `src/content/level-names.ts`
   - the words it teaches in `src/content/words.ts`
   - its page description in `src/app/play/[level]/page.tsx`
   - its result in `src/ui/result.tsx`, in `WON`, and in `LOST` if the player can
     lose
5. Update what TypeScript can't find: `level === 4` and the closing text in
   `src/ui/result.tsx`, and "4 short levels" in `src/app/page.tsx`.
6. If the city must do something new, add a `SceneEvent` in `src/sim/types.ts`
   and animate it in `src/scene`. Some objects only appear in certain levels:
   see `src/scene/city.tsx`.
7. Play the level in `e2e/play.spec.ts`.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
