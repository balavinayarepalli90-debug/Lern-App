# Lernheft — Study & Probe-LEK

Editorial study workspace and Probe-LEK grader for a German Gymnasium Grade 8 notebook. Paper/ink visual law, deterministic TypeScript points, Teacher DNA from returned papers, no mascots, XP, or neon.

## Scripts

```bash
npm install
npm test
npm run typecheck
npm run build
npm run dev
```

Default profile fields (`displayName`, `initials`) stay empty and live only in `localStorage['lernheft_profile_v1']`. Probe-LEK prints `Name: ____________` until the student fills initials on this device.

Tutor chat runs in demo mode with sample replies on this device. The school timetable also stays on this device. Teacher codes stay neutral (`T-MATH`, `T-DEU`, …). Timetable data persists under versioned `lh.v2.*` keys.
