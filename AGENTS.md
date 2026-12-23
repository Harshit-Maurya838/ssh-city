# SSH City

A 3D browser game at ssh.site that teaches SSH to beginners. Players type real
commands into a simulated terminal and a toy sea town reacts. Nothing connects
to a real server.

## Source of truth

`reference/demo.html` is the approved demo. Reuse its wording, level flow,
colours and 3D shapes. Do not invent new ones unless the task asks for it.

## Structure

- `src/sim`: game rules in plain TypeScript. No React, Three.js or browser APIs.
- `src/ui`: terminal, task panel, result screen, game store.
- `src/scene`: 3D city and animations. It never decides game rules.
- `src/content`: SSH words and their meanings.
- `src/app`: pages.

## Rules

- Every change in `src/sim` comes with tests.
- SSH output and facts must match OpenSSH. If you are unsure, say so.
- A private key never leaves the laptop, in any text or animation.
- Never store, send or log what a player types. Never print a password.
- Inside `useFrame`, change objects through refs or the `state` argument, not
  through values from `useThree()`. The linter rejects the second way.
- Reuse geometries and materials. Dispose of what you create by hand.
- It must work at 360px wide, with 44px touch targets.
- Respect `prefers-reduced-motion`.
- Use simple English in all player text.
- Ask before adding a dependency.

## How to work

- Do one step at a time.
- After each step run `npm run check`, list the files you changed and stop.
- Never run `git add`, `git commit` or `git push`, and never create, switch or
  merge branches. I do that myself in the terminal.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
