# Dragon Punch

A playable, browser-based arcade beat 'em up. Fight through a neon-soaked harbor district as Kai, the Street Dragon, and take down the dock boss Iron Jaw.

## Play

Open `index.html` in a modern browser, or use the GitHub Pages deployment once enabled.

- **Move:** Arrow keys or WASD (up/down changes your lane)
- **Punch:** J — quick, repeatable strikes
- **Heavy:** K — slower, harder-hitting attack
- **Dragon Burst:** L — powerful area strike; one full-charge super move
- **Sound:** M — toggle synthesized arcade sound effects
- **Touch:** on-screen movement and attack controls

Defeat ten dock thugs to summon Iron Jaw. Pick up glowing first-aid kits to recover health. Chain hits for score bonuses, conserve your Dragon Burst, and beat the boss to win.

## Development

Requirements: Node.js 20+ and npm.

```sh
npm install
npx playwright install chromium
npm run check
npm run test:smoke
```

No build step or runtime dependencies are required. The game uses Canvas 2D and procedurally drawn original characters and environments; audio is synthesized with Web Audio.

## Project layout

- `index.html`, `styles.css`: game shell, HUD controls, responsive layout.
- `src/main.js`: game loop, rendering, combat, enemy AI, waves, pickups, audio.
- `tests/smoke.test.js`: browser startup, gameplay boot, controls and responsive layout.
- `.github/workflows/check.yml`: syntax and browser-test CI.

All characters, setting, art, and gameplay are original. The project takes broad inspiration from classic side-scrolling beat 'em ups without using their characters or assets.
