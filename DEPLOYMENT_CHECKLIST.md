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