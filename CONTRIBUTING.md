# Contributing

Thanks for helping. The [README](README.md) explains how to run the game, what is
in each folder and how to add a level.

## Before you start

- Open an issue first for a new level, a new dependency or a big change.
- `reference/demo.html` is the approved demo. Reuse its wording, level flow,
  colours and 3D shapes unless the issue says otherwise.
- Keep each pull request to one change.

## Rules

**Facts**

- SSH output and facts must match OpenSSH. If you are unsure, say so in the pull
  request.
- A private key never leaves the laptop, in any text or animation.

**Privacy**

- Never store, send or log what a player types.
- Never print a password.
- Nothing connects to a real server.

**Players**

- Use simple English in all player text.
- The game must work at 360px wide, with touch targets of at least 44px.
- Respect `prefers-reduced-motion`.

**Code**

- `src/sim` holds the game rules. It uses no React, Three.js or browser APIs, and
  every change there comes with tests.
- `src/scene` shows what happened. It never decides game rules.
- Inside `useFrame`, change objects through refs or the `state` argument, not
  through values from `useThree()`.
- Reuse geometries and materials, and dispose of what you create by hand.

## Before you open a pull request

```bash
npx next typegen
npm run check
npm run build
npm run e2e
```

The first time, run `npx playwright install chromium` before the last command. If
you changed something players see, add a screenshot at phone and laptop size.
