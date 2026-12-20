# Lernheft — Study & Probe-LEK

Editorial study workspace and Probe-LEK grader for a German Gymnasium Grade 8 notebook. Paper/ink visual law, deterministic TypeScript points, Teacher DNA from returned papers, no mascots, XP, or neon.

Demo data uses placeholders only: `<student>`, `<school>`, `<class>`. No API keys are committed.

## Scripts

```bash
npm install
npm run scan:pii
npx tsc --noEmit
npm run build
npm run check:bundle
npm run check:vite
npx vitest run
npx playwright install chromium
npx playwright test
```

Default profile fields stay empty and live only in local storage on this device. Probe-LEK prints `Name: ____________` until the student fills a display name.

`PII_DENY_PATTERNS` may be set locally or in CI as a pipe-separated deny list. Never commit real names.
