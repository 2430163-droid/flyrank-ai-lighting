# Reflection - AI Lighting Director

## What was hardest and why
Keeping AI output genuinely useful without letting unreliable JSON break the UI or hiding behind fake demos. Free-tier APIs can be unconfigured, rate-limited, or wrap JSON in markdown fences with out-of-range numbers. Sharing one pure validator (`src/lib/lightingSchema.js`) across the API and browser solved this, while making sure numeric `0` (for `autoRotateSpeed: 0`) was never treated as missing by a truthiness check.

## What I would do differently next time
I chose a lightweight CSS-lit orb instead of bundling Three.js to keep mobile scores high and tests WebGL-free. Next time, I would add a lazy-loaded iframe to `flyrank-capstone/3d/` for desktop users and server-side rate limiting on `/api/direct`.

## One thing that surprised me
How clean validation became once `lightingSchema.js` had zero DOM dependencies: one file validated API output in Node, sanitized saved `localStorage` entries in React, and ran directly inside Vitest.

## Post-audit update
- Concrete audit finding and fix: [REPLACE WITH 1 REAL FIX]