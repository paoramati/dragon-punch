# Development

## Current architecture

This repository is intentionally an empty game shell.

- `index.html` defines the page and canvas.
- `styles.css` defines the responsive presentation.
- `src/main.js` obtains the canvas context and sizes its backing buffer for the device pixel ratio.
- `tests/smoke.test.js` verifies that the shell loads without browser errors and fits narrow viewports.

There is currently no simulation, game loop, input system, player entity, enemy entity, combat logic, level data, or asset pipeline.

## Checks

```sh
npm run check
npm run test:smoke
```

Browser tests should remain deterministic and independent of remote APIs and external assets.

## Future implementation

Before adding gameplay, define the core game loop, coordinate system, input model, collision approach, entity lifecycle, camera behavior, and testable gameplay states. Keep those decisions separate from this initial scaffold.
