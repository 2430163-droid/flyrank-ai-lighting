# Reflection - AI Lighting Director

## What was hardest and why
Keeping AI output genuinely useful without letting unreliable JSON break the UI or hiding behind fake demos. Free-tier APIs can be unconfigured, rate-limited, or wrap JSON in markdown fences with out-of-range numbers. Sharing one pure validator (`src/lib/lightingSchema.js`) across the API and browser solved this, while making sure numeric `0` (for `autoRotateSpeed: 0`) was never treated as missing by a truthiness check.

## What I would do differently next time
I chose a lightweight CSS-lit orb instead of bundling Three.js to keep mobile scores high and tests WebGL-free. Next time, I would add a lazy-loaded iframe to `flyrank-capstone/3d/` for desktop users and server-side rate limiting on `/api/direct`.

## One thing that surprised me
How clean validation became once `lightingSchema.js` had zero DOM dependencies: one file validated API output in Node, sanitized saved `localStorage` entries in React, and ran directly inside Vitest.

## Post-audit update
- Concrete audit finding and fix: [REPLACE WITH 1 REAL FIX]

## Production Audit Results (2026-12-24)

- **Live URL:** https://flyrank-ai-lighting.vercel.app/
- **Repository:** https://github.com/2430163-droid/flyrank-ai-lighting
- **PageSpeed Insights (Mobile):** Performance `100` | Accessibility `100` | Best Practices `100` | SEO `100` | Agentic Browsing `2/2`
- **WAVE Accessibility:** `0` Errors | `0` Contrast Errors | `0` Alerts | `9` Features | `11` Structure | `16` ARIA | Automated AIM Score `10 / 10`
- **Automated Tests (Vitest / v8):** 13/13 passed — `82.97%` Stmts | `76.41%` Branch | `83.72%` Funcs | `84.93%` Lines (`App.jsx` 82.05%, `ScenePreview.jsx` 100%, `RigControls.jsx` 66.66%, `lightingSchema.js` 92.95%, `fallbackDirector.js` 66.66%)
- **Serverless Fallback Check:** Confirmed `POST /api/direct` returns a clear warning when no LLM API key is configured on Vercel and safely renders a deterministic fallback rig (`Aurora Director Preset`).
- **Key Production Fix:** Fixed CSS Grid horizontal overflow caused by long JSON/`localStorage` code blocks by setting `.stack` to `grid-template-columns: minmax(0, 1fr)`, adding `min-width: 0` on `.panel`/`.preview-card`, enabling `overflow-x: auto` on `.code-block`, and switching `.metric-grid` to 2 columns below `480px`.
- **Known Limitations:** Automated audits do not replace full manual keyboard and screen-reader testing. Live Gemini calls remain off until `GEMINI_API_KEY` and `GEMINI_MODEL` are added in Vercel Environment Variables.