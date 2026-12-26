# Zeno Live Backend Deploy Guide

Drop-in **Firebase Cloud Functions v2** (Node 20, TypeScript) backend for `zeno-study-host`.

## What is included

- `functions/` : complete TypeScript Express API exported as `api` (region `europe-west1`).
- `firebase.json.backend-snippet.json` : updated `firebase.json` adding the `/api/**` rewrite to `api` **before** the `"**"` SPA fallback while preserving your CSP, HSTS, and `/assets/**` cache headers.
- `.env.example` : safe non-secret runtime environment variables for `functions/.env`.

## Copy into repo

1. Copy `functions/` into the root of `Lern-App`.
2. Replace `firebase.json` with `firebase.json.backend-snippet.json` (or merge the `functions` block and the `/api/**` rewrite above `"**"`).
3. Copy `.env.example` to `functions/.env` and fill in your public Firebase web config values (do NOT put `GEMINI_API_KEY` in `.env`).
4. Install dependencies in `functions/`:
   ```bash
   cd functions && npm install && cd ..
   ```

## 4-Step Deploy

### Step 1: Confirm Blaze (Pay-as-you-go) plan
Cloud Functions v2 and Secret Manager require the **Blaze** plan on `zeno-study-host`.
Open Firebase Console > Usage and billing, and verify `zeno-study-host` is on Blaze. (Set a small budget alert if you like, e.g. $5/month.)

### Step 2: Store the Gemini API key in Secret Manager
```bash
firebase functions:secrets:set GEMINI_API_KEY --project zeno-study-host
```
Paste your Gemini API key when prompted. It is never stored in git or client bundles.

### Step 3: Deploy Functions and Hosting together
```bash
firebase deploy --only functions,hosting --project zeno-study-host
```

### Step 4: Run curl smoke tests
```bash
# 1. Health check (expect ok: true, configured: true)
curl -i https://zeno-study-host.web.app/api/health

# 2. Public Firebase config (expect JSON with projectId)
curl -i https://zeno-study-host.web.app/api/firebase-config

# 3. Tutor auth gate check (expect 401 AUTH_REQUIRED when REQUIRE_AUTH=true)
curl -i -X POST https://zeno-study-host.web.app/api/gemini/tutor \
  -H "Content-Type: application/json" \
  -H "x-lernheft-ai-consent: granted" \
  -d '{"question":"What is Ohm law?","subjectName":"Physics","languageMode":"en_de"}'

# 4. Signed-in tutor test (replace $ID_TOKEN with a real Firebase Auth ID token)
curl -i -X POST https://zeno-study-host.web.app/api/gemini/tutor \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ID_TOKEN" \
  -H "x-lernheft-ai-consent: granted" \
  -d '{"question":"Explain linear functions simply.","subjectName":"Mathematics","grade":8,"mode":"quick_answer","languageMode":"en_de"}'
```

## Notes on `REQUIRE_AUTH`

- Default is `REQUIRE_AUTH=true`: every AI route verifies the Firebase Auth ID token via Google's published JWKS and returns `401 AUTH_REQUIRED` if missing or invalid.
- Both `x-lernheft-ai-consent: granted` (`src/`) and `x-lernheft-ai-consent: 1` (`companion/zeno-core.js`) are accepted when `REQUIRE_CONSENT=true`.
- Only set `REQUIRE_AUTH=false` temporarily in `functions/.env` for unauthenticated smoke testing, then switch back to `true` and redeploy.
