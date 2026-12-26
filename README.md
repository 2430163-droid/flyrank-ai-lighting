# AI Lighting Director

Live URL: [https://flyrank-ai-lighting.vercel.app/]
Companion repo: https://github.com/2430163-droid/flyrank-capstone

## Project Brief
Tuning lighting moods, key/fill/rim colors, exposure, pixel ratio (`maxDpr`), and motion limits for WebGL scenes usually takes manual trial and error. **AI Lighting Director** turns a plain-English scene goal (atmosphere, device target, accessibility need) into a validated JSON lighting rig plus a copyable `localStorage` snippet compatible with `flyrank-capstone`'s 3D Studio. It solves a real workflow problem connected to my 3D portfolio instead of bolting on a generic chat box.

## Local Setup (< 5 minutes)
~~~bash
npm install
npm run dev
~~~

Run tests with coverage:
~~~bash
npm run test:coverage
~~~

Production build check:
~~~bash
npm run build
~~~

### Optional Live LLM Environment Variables
Copy `.env.example` to `.env` locally (or add them in Vercel Project Settings -> Environment Variables):
- **Option A (Gemini):** `GEMINI_API_KEY` + `GEMINI_MODEL`
- **Option B (OpenAI-compatible):** `OPENAI_API_KEY` + `LLM_MODEL` (+ optional `LLM_API_URL`)

Without keys, `POST /api/direct` returns HTTP `503` (`AI_NOT_CONFIGURED`) and the UI transparently displays a deterministic fallback rig with a warning banner.

## Architecture Overview
- `src/lib/lightingSchema.js` - Shared schema validator, clamping (`0` treated as valid), JSON fence extractor, accessibility notes, and `localStorage` snippet builder.
- `src/lib/fallbackDirector.js` - Deterministic keyword fallback when live AI is unconfigured, rate-limited, timed out, or invalid.
- `api/direct.js` - Serverless `POST /api/direct` keeping API keys server-side with a 12s timeout and schema validation.
- `src/components/ScenePreview.jsx` - GPU-light CSS-lit orb preview honoring `reducedMotion` and `prefers-reduced-motion`.
- `src/components/RigControls.jsx` - Accessible fine-tuning controls.
- `src/App.jsx` - Full interactive flow, live region updates, saved presets in `localStorage`, and clipboard export.

## AI Integration & Prompt Design
- Server prompt enforces one raw JSON object matching the `flyrank-capstone` contract (`studio | aurora | sunset`, `maxDpr` 1-2, `autoRotateSpeed` 0-5, `reducedMotion` boolean).
- Output is validated on server and client; when `reducedMotion` is `true`, `autoRotateSpeed` is programmatically forced to `0`.

## Testing Evidence
- Unit tests: `src/lib/lightingSchema.test.js`
- Component tests: `src/App.test.jsx`
- Latest coverage summary: 82.97% Stmts | 76.41% Branch | 83.72% Funcs | 84.93% Lines (App.jsx 82.05%, ScenePreview.jsx 100%, RigControls.jsx 66.66%, lightingSchema.js 92.95%, fallbackDirector.js 66.66%)

## Performance & Accessibility Audit
- Mobile Lighthouse: [PASTE SCORES]
- WAVE / axe check: [PASTE VIOLATIONS COUNT]
- One concrete fix from audit findings: [DESCRIBE 1 REAL FIX]

## Error States, Fail-Safe & Rollback
- Invalid prompt -> inline `aria-describedby` alert + focus move.
- `503` / `429` / `504` / `502` -> honest warning banner + fallback.
- Corrupt/blocked `localStorage` -> safe `try/catch` recovery.
- Rollback: promote previous green deploy in Vercel or `git revert`.

## Known Limitations & Future Improvements
- Uses a lightweight CSS-lit orb instead of full Three.js PBR shaders to protect mobile performance and keep tests WebGL-free.
- Future: URL-param import into `flyrank-capstone/3d/` and server-side rate limiting.

## Production Audit Results (2026-12-24)

- **Live URL:** https://flyrank-ai-lighting.vercel.app/
- **Repository:** https://github.com/2430163-droid/flyrank-ai-lighting
- **PageSpeed Insights (Mobile):** Performance `100` | Accessibility `100` | Best Practices `100` | SEO `100` | Agentic Browsing `2/2`
- **WAVE Accessibility:** `0` Errors | `0` Contrast Errors | `0` Alerts | `9` Features | `11` Structure | `16` ARIA | Automated AIM Score `10 / 10`
- **Automated Tests (Vitest / v8):** 13/13 passed — `82.97%` Stmts | `76.41%` Branch | `83.72%` Funcs | `84.93%` Lines (`App.jsx` 82.05%, `ScenePreview.jsx` 100%, `RigControls.jsx` 66.66%, `lightingSchema.js` 92.95%, `fallbackDirector.js` 66.66%)
- **Serverless Fallback Check:** Confirmed `POST /api/direct` returns a clear warning when no LLM API key is configured on Vercel and safely renders a deterministic fallback rig (`Aurora Director Preset`).
- **Key Production Fix:** Fixed CSS Grid horizontal overflow caused by long JSON/`localStorage` code blocks by setting `.stack` to `grid-template-columns: minmax(0, 1fr)`, adding `min-width: 0` on `.panel`/`.preview-card`, enabling `overflow-x: auto` on `.code-block`, and switching `.metric-grid` to 2 columns below `480px`.
- **Known Limitations:** Automated audits do not replace full manual keyboard and screen-reader testing. Live Gemini calls remain off until `GEMINI_API_KEY` and `GEMINI_MODEL` are added in Vercel Environment Variables.
