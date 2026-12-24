# FE-11 Production Deployment Checklist - AI Lighting Director

Live URL: [PASTE YOUR VERCEL URL HERE]
Repository: [PASTE YOUR GITHUB REPO URL HERE]
Date: [DATE]

## Pre-Flight Build & Code
- [x] `npm install` and `npm run build` succeed cleanly locally
- [x] `npm run test:coverage` passes with coverage >= 50%
- [x] Zero secrets committed (`.env` ignored, `.env.example` clean)
- [x] `api/direct.js` validates method, length, 12s timeout, schema

## Hosting & Environment
- [ ] Connected GitHub repo to Vercel (Vite preset)
- [ ] Security headers configured in `vercel.json`
- [ ] Env vars set if enabling live AI (`GEMINI_API_KEY`, `GEMINI_MODEL`)

## Accessibility & Performance
- [x] Skip link, labels, `aria-invalid`, `aria-describedby`, `aria-live`
- [x] Visible `:focus-visible` outlines (`#7ce8ff`)
- [x] `prefers-reduced-motion: reduce` stops orbit and transitions
- [ ] Mobile Lighthouse >= 85 verified on live URL
- [ ] WAVE or axe shows 0 WCAG 2.1 AA violations

## Smoke Tests (Post-Deploy)
- [ ] Live URL loads over HTTPS with zero console errors
- [ ] Submitting "hi" shows inline error and focuses textarea
- [ ] Valid prompt returns Live AI badge or honest Fallback banner
- [ ] Fine-tune controls update preview and JSON immediately
- [ ] Save, reload, Load, Delete preset persist in `localStorage`
- [ ] Copy JSON and Copy Snippet buttons work

## Monitoring & Rollback
- Monitoring: Vercel Runtime Logs for `/api/direct` status codes.
- Rollback: Promote previous deployment in Vercel or `git revert`.

## Production Audit Results (2026-12-24)

- **Live URL:** https://flyrank-ai-lighting.vercel.app/
- **Repository:** https://github.com/2430163-droid/flyrank-ai-lighting
- **PageSpeed Insights (Mobile):** Performance `100` | Accessibility `100` | Best Practices `100` | SEO `100` | Agentic Browsing `2/2`
- **WAVE Accessibility:** `0` Errors | `0` Contrast Errors | `0` Alerts | `9` Features | `11` Structure | `16` ARIA | Automated AIM Score `10 / 10`
- **Automated Tests (Vitest / v8):** 13/13 passed — `82.97%` Stmts | `76.41%` Branch | `83.72%` Funcs | `84.93%` Lines (`App.jsx` 82.05%, `ScenePreview.jsx` 100%, `RigControls.jsx` 66.66%, `lightingSchema.js` 92.95%, `fallbackDirector.js` 66.66%)
- **Serverless Fallback Check:** Confirmed `POST /api/direct` returns a clear warning when no LLM API key is configured on Vercel and safely renders a deterministic fallback rig (`Aurora Director Preset`).
- **Key Production Fix:** Fixed CSS Grid horizontal overflow caused by long JSON/`localStorage` code blocks by setting `.stack` to `grid-template-columns: minmax(0, 1fr)`, adding `min-width: 0` on `.panel`/`.preview-card`, enabling `overflow-x: auto` on `.code-block`, and switching `.metric-grid` to 2 columns below `480px`.
- **Known Limitations:** Automated audits do not replace full manual keyboard and screen-reader testing. Live Gemini calls remain off until `GEMINI_API_KEY` and `GEMINI_MODEL` are added in Vercel Environment Variables.