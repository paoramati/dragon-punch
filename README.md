# Dragon Punch

A browser-based beat 'em up project inspired by classic side-scrolling arcade games such as *Double Dragon*.

**Status: project scaffold only. No gameplay has been implemented.**

## Current state

- Static HTML/CSS application shell.
- Responsive canvas viewport.
- Minimal browser bootstrap and resize handling.
- Playwright smoke tests and GitHub Actions checks.
- No player, enemies, combat, levels, physics, animation, sound, or game loop.

## Development

Requirements: Node.js 20+ and npm.

```sh
npm install
npx playwright install chromium
npm run check
npm run test:smoke
```

Open `index.html` directly in a browser to inspect the current shell. No build step or runtime dependencies are required.

## Planned direction

The intended project is an original side-scrolling beat 'em up with arcade-style cooperative action. The Double Dragon reference describes the genre and broad feel only; characters, setting, art, music, levels, and mechanics will be original.

Gameplay design and implementation are intentionally deferred.

## Project layout

- `index.html`, `styles.css`: application shell and presentation.
- `src/main.js`: canvas setup and viewport sizing only.
- `tests/smoke.test.js`: browser startup and layout checks.
- `.github/workflows/check.yml`: syntax and browser-test CI.

## Scope rule

Keep this repository at scaffold level until gameplay requirements are explicitly defined. Do not add placeholder combat, movement, enemy, or level systems merely to make the canvas appear playable.
