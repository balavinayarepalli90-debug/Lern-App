# Lernheft — Study & Probe-LEK

Privacy-safe Grade 8 study workspace, Probe-LEK grader, and release-readiness harness.

Demo data uses placeholders only: `<student>`, `<school>`, `<class>`. No API keys are committed.

## Scripts

```bash
npm install
npm run scan:pii
npx tsc --noEmit
npm run build
npm run check:bundle
npx vitest run
npx playwright install chromium
npx playwright test
```

`PII_DENY_PATTERNS` may be set locally or in CI as a pipe-separated deny list. Never commit real names.
