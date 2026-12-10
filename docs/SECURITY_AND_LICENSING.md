# Security & Licensing

## Security
- No backend, no network calls at runtime, no analytics, no cookies.
- Photos are generated locally and never uploaded. When hosted on claude.ai the page uses the platform's `downloads` capability (viewer confirms) and always shows a preview to save manually.
- Starting looks carry first names only; no ethnicity labels.
- Only `localStorage`; save data parsed defensively (try/catch, schema check, reset on corruption).
- User text (outfit names) rendered via `textContent`, never `innerHTML`. Max 24 chars.
- No `eval`, no remote scripts, no CDN.
- No CSP meta tag yet: Chromium treats `file://` as an opaque origin, so `script-src 'self'` would block local scripts. Add a CSP header when hosted (e.g. GitHub Pages via `<meta>` once served over HTTP).

## Licensing
- Project code: choose before public release (recommended: MIT for code, all-rights-reserved for original art/character).
- Character "Noa Vale" and the FASHIONVERSE world are original; do not imitate existing games, brands or real people.
- Third-party: Three.js (MIT) — licence kept at `vendor/three/LICENSE`.
- Any future asset: licence must allow commercial use; record in `assets/LICENSES.md`.
- No real fashion brand names or logos in items.
