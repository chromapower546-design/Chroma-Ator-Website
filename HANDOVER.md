# Chroma-Ator Website — Developer Handover

**Prepared:** 30 December 2026
**Project:** Chroma-Ator corporate website + admin portal (Node.js / Express / MongoDB / Render)
**Live domain assumed:** `https://chroma-ator.com/`

---

## 1. Current state at a glance

- Public marketing site is a hash-routed SPA (`#home`, `#products`, `#about`, `#international`, `#projects`, `#careers`, `#contact`, `#legal`, `#product/<slug>`), served by `server.js` from `public/`.
- Admin portal is a separate Express app (`backend/admin-server.js` + `backend/admin/index.html`), bound to `127.0.0.1:5001` locally and intentionally **not** declared in `render.yaml`.
- All dynamic content (products, industries, projects, jobs, enquiries, applications + resume files) lives in MongoDB. Nothing is stored in `uploads/` or `data/`.
- **Most recent work is uncommitted in the working tree.** The last commits referenced in earlier session notes were `e0023c2` (GAIL project rename) and `ffe0d91` (hero banner swap); everything after that — including all work described in sections 3–6 below — was saved to disk only. Check `git status` before releasing.
- Another editor may have concurrent work in the same working tree (parallax / dark-theme experiments were in progress). Review diffs file-by-file before committing; do not stage blindly.
- **Known production blockers outside the code:** see section 8.

---

## 2. Run locally

```powershell
# Public site (port 5000) — serves working tree + MongoDB content
npm start            # http://localhost:5000  (health: /api/health)

# Admin portal (127.0.0.1:5001, requires ADMIN_SECRET in .env)
npm run start:admin  # http://localhost:5001

# One-off scripts
npm run seed             # seeds admin/content from backend/db/* (additive)
npm run admin:password   # rotates/sets admin password hash
```

Environment: copy `.env.example` → `.env`. Required for the public site: `MONGODB_URI`, SMTP_* (for enquiry/application notification email), recipient emails. Required for admin: `ADMIN_SECRET` (≥ 32 chars).

Verification tooling used throughout: headless Chrome over CDP with throwaway scripts in
`C:\Users\sales\AppData\Local\Temp\opencode\` (e.g. `interact-test.js`, `imgopt-test.js`, `copyfix-test.js`, `founder-typing-test.js`). Screenshots in
`C:\Users\sales\AppData\Local\Temp\responsive-audit\`. Re-run or recreate these after changes — they exercise real pages at 390 / 1440 / 2960 px and check console errors, overflow, contrast, animation state, etc.

---

## 3. Earlier work (from prior sessions, already on record)

### Backend / data / deploy
- **DB-only content migration:** products, industries, projects seeded into MongoDB via `backend/db/content.js` → `backend/db/content-seed.js` (additive `$setOnInsert`; reruns never overwrite edits). Models in `backend/db/models.js`.
- **Resumes in MongoDB:** `Application` documents hold the resume as a `Buffer` (`resumeData`, `resumeMime`, `resumeOriginalName`, `resumeSize`, `hasResume`). Upload uses `multer.memoryStorage()`, 5 MB limit, extension allow-list (pdf/doc/docx) plus magic-byte detection (`detectResumeType`). Admin download route streams it as an attachment.
- **Render deploy:** `render.yaml` declares the public web service (`chroma-ator-website`, Node 20.19.0, `npm ci`, `npm start`, health check `/api/health`, `TRUST_PROXY=1`, secrets `sync: false`). Admin is optional second service (`ADMIN_HOST=0.0.0.0`).
- **Security hardening already present:** `helmet` with custom CSP, HSTS, `x-powered-by` off, `/api` rate limits (300/15 min general, 10/15 min on enquiry/application POST), `no-store` on `/api`, 256 KB JSON / 64 KB urlencoded limits, scrypt password hashes (`backend/lib/passwords.js`), HMAC-hashed session tokens capped at 5 per admin, 12 h TTL, login rate limit 5/15 min, admin token in `sessionStorage`, admin `esc()` output escaping, `isObjectId`/`cleanString` validation.
- **Content updates from earlier rounds:** Instagram `https://www.instagram.com/chromaator` added to footer and Contact page; GAIL project renamed; home hero uses `/images/home-hero-banner.jpg`; About “About Chroma-Ator” band uses the banner as background with a very light scrim; International “About our international business” band uses `/images/international-dubai.jpg` full-bleed with lighter overlays aligned with Home About; responsive fixes verified at 390 / 1440 / 2960.
- **Project gallery:** “Click Me” replaced by a fixed-size photo stage with `<` / `>` arrows at vertical middle-left/right of each photo; single-photo lightbox (`openProjectLightbox`, `stepProjectPhoto`, `closeProjectLightbox`).
- **Founder heading typing:** “A Message from Our Founder & Managing Director” types out character-by-character once in view (`setupFounderTyping()`): words wrapped in `.founder-typing__word`, per-char spans `.is-typed`, blinking caret, full text in `aria-label`, static plain heading under `prefers-reduced-motion`.

---

## 4. Motion & navigation enhancements (uncommitted)

All in `public/app.js` + `public/styles.css` (+ dark overrides in `public/theme-dark.css`).

### Animated stat counters
- `setupStatCounters()` — generic: any element with `data-count-to` counts up from 0 when it scrolls into view (IntersectionObserver), supports `data-count-prefix`, `data-count-suffix`, `data-count-group`, `data-count-duration`; restores exact final text; respects reduced motion (shows final immediately).
- Currently applied only to the four About stats: `1995`, `~5,000`, `170+`, `₹200 Mn`.
- `.about-stat` has `font-variant-numeric: tabular-nums`; each stat's final width is reserved via inline `min-width` so neighbours don't jitter.

### Route transition
- `playRouteTransition()` adds `.route-transition` to `#app-main` on every route change after the first render — 300 ms fade + 14 px upward slide (`route-enter` keyframes). Listener is cleaned up on `animationend` (filtered to `event.target === appContainer && animationName === 'route-enter'`) and a 480 ms fallback timer. Skipped under reduced motion.
- `handleRouting()` now scrolls to top with `behavior: 'instant'` (previously `'smooth'`) so the new view animates in from its own start.

### Scroll progress bar
- Global `.scroll-progress` fixed strip at top (`3px`, `z-index: 300`, above the `z-index: 200` nav) with `#scroll-progress-bar` scaled via `transform: scaleX(progress)`.
- Driven by `setupScrollProgress()` → `updateScrollProgress()` / `queueScrollProgress()` (rAF) on scroll + resize + `ResizeObserver` on document; dark-theme track in `theme-dark.css`. Works on every route and mobile.

### Section dot-nav (long pages)
- `SECTION_DOTS` config in `app.js`:
  - **About (6):** `about-company`, `about-founder`, `about-journey`, `factory`, `about-why`, `about-purpose`
  - **International (8):** `intl-about`, `intl-who`, `intl-products`, `intl-presence`, `intl-globe`, `intl-markets`, `intl-partners`, `intl-contact`
- `setupSectionDots(route)` mounts a floating glass rail on `document.body` (outside `#app-main` because route transitions transform it), fixed right-centre, hidden below 1200 px. Scroll-spy activates the nearest section; dots are `<button>`s (no URL hash mutation); click smooth-scrolls (instant under reduced motion); hover/focus shows a label pill; cleanup handler `sectionDotsCleanup` is torn down on leaving the route.
- Section IDs used by the dot-nav were added in `renderAboutView()`; International section IDs already existed.
- Verified: 6 dots About / 8 International, click-to-section + active state, dark-theme styling, reduced-motion path, no horizontal overflow at 390 / 1440 / 2960, 0 JS errors.

---

## 5. Copy, brand and typography fixes (uncommitted)

All verified against rendered copy:

- **“Duel” → “Dual”:** `public/app.js` → “Dual-Fuel Systems” (Products intro) and “Dual-fuel systems” (About); zero occurrences remain.
- **Two legal entities, one spelling each, relationship explicit:**
  - India entity: **Chroma Power Systems India Private Limited** everywhere (catalog footers previously said `Pvt. Ltd.`).
  - International entity: **Chroma-Ator International FZ LLC** everywhere — fixed `CONTACT.international.company` (was all-caps), JSON-LD `department.name`, and the International partners note (was `Chroma Ator International FZ LLC`).
  - Footer brand block (`public/index.html`) now reads:
    > CHROMA-ATOR IS THE BRAND OF
    > **Chroma Power Systems India Private Limited** · INDIA
    > **Chroma-Ator International FZ LLC** · UAE
    Styled by new `.footer__entities*` rules in `public/styles.css` (13 px names in `#F2F7F4`, region tags `#51C985`, lead `#A7B8AD`; footer is always dark so these are hard-coded to match the existing footer palette at `styles.css` ~line 2395).
  - International hero paragraph now states: “Chroma-Ator International FZ LLC is the international business arm of the Chroma-Ator group…”.
  - Nav shows the single consumer brand “Chroma-Ator”.
- **Hyphenation:** “Explore Chroma-Ator’s range…” (was “Chroma Ator’s”); zero non-hyphenated “Chroma Ator” left in rendered copy.
- **Hero pill:** now `Since 1995 • 30+ Years of Engineering` (was “A Legacy of 30 Years” — the company is 31 years old in 2026).
- **Fonts:** Google Fonts URL in `public/index.html` now loads Inter `400;500;600;700;800;900` so `font-extrabold` (800) and `font-black` (900) headings no longer use synthesised faux bold. Verified Inter 800 loads.

---

## 6. SEO and image optimisation (uncommitted)

### SEO
- Added `public/robots.txt`:
  - `Allow: /`, `Disallow: /api/`, `Disallow: /vendor/`, `Sitemap: https://chroma-ator.com/sitemap.xml`.
- Added `public/sitemap.xml` with the single canonical URL `https://chroma-ator.com/` (`lastmod 2026-12-30`). It intentionally lists only `/` because all pages are hash fragments of the SPA root; expand it if routes ever move to path-based URLs.
- Both served by `express.static` (verified 200, `text/plain` / `application/xml`, valid XML).

### Image optimisation
- **Folder size: 44.0 MB → 22.7 MB** (~48% smaller), including removal of duplicates. 151 JPEG/PNG files processed; 7 kept original because recompression wasn't smaller.
- Done in place (filenames unchanged → all code + MongoDB image paths remain valid), with `sharp` installed locally only (`npm install --no-save --no-package-lock sharp`); **not** added to `package.json`/`package-lock.json`.
- JPEG: auto-rotate, strip metadata, progressive mozjpeg q80, 4:2:0, max width 2560 px. PNG: palette compression; `chroma-ator-logo.png` → 480 px palette (189 KB → 29 KB); `peso-approved.png` / `cpcb-approved.png` capped at 400 px palette (292 KB → 54 KB); `product-gas-*.png` palette (~320 KB → ~100 KB each).
- Largest wins: `about-factory-01.jpg` + `factory-gensets.jpg` 4.5 MB → 415 KB each; `dfs-ecu-component.jpg` 2.3 MB → 318 KB; `dfs-kit-components.jpg` 1.3 MB → 167 KB; `about-oil-gas.jpg` 990 KB → 242 KB (3840 → 2560 wide).
- **Removed** `public/local_asset_0.png`, `local_asset_1.png`, `local_asset_2.png` (byte-identical copies of `chroma-ator-logo.png`, unreferenced).
- **Lazy loading:** added `loading="lazy" decoding="async"` to below-fold `<img>` elements in `public/app.js` (product cards, client logos, About/International imagery, project gallery, catalog/modal images) and the footer logo in `public/index.html`. Only the nav logo is eager; the project lightbox `<img>` is created and populated dynamically on open.
- Originals backed up (outside repo) at `C:\Users\sales\AppData\Local\Temp\opencode\public-image-backup\` — restore from there if a rollback is needed.
- **Left untouched:** `photos/` (139.7 MB source material at repo root, outside `public/`, not deployed) and ~49 unreferenced leftovers inside `public/images` (`_cand-*`, `try-*`, alternate factory photos etc.). They don't affect page weight since nothing requests them, but they still ship in the deploy — delete only after confirming with the other editor.

### Cache-busting versions (current in `public/index.html`)
| Asset | Query |
|---|---|
| `emergent_theme.css` | `?v=2.9` |
| `styles.css` | `?v=10.7` |
| `theme-dark.css` | `?v=1.9` |
| `globe.js` | `?v=3.5` |
| `theme.js` | `?v=1.0` |
| `app.js` | `?v=14.3` |
| `js/3d/viewer.js` | `?v=1.9` |

Bump the relevant `?v=` whenever editing a CSS/JS file (other editor also relies on this).

---

## 7. Verification summary for the uncommitted work

- **Counters:** at a 430 px-tall viewport, stats stay at final text until scrolled into view, then animate through 26 distinct intermediate states to exact final values (`1995`, `~5,000`, `170+`, `₹200 Mn`); stat block positions unchanged before/during/after. Reduced motion → final values instantly.
- **Route transition:** `route-transition` + `route-enter` (0.3 s) present immediately on navigation, cleared after with `transform: none`, `opacity: 1`; scroll reset to 0; dot rail removed on leaving.
- **Progress bar:** scaleX 0 at top, 0.5 at half scroll, 1 at bottom; tracks home mid-scroll; present on all routes and mobile.
- **Dot-nav:** 6 dots on About, 8 on International; clicking Journey → active index 2 and correct section in view; last dot activates correctly; rail stays vertically centred; hidden at 390; no horizontal overflow at 390 / 1440 / 2960; dark theme + hover labels verified.
- **Copy/fonts:** all rendered routes checked for `duel`, `Chroma Ator` without hyphen, all-caps entity variant, old hero pill; `document.fonts.check('800 44px Inter') === true`.
- **Images:** every desktop route (home, products, about, international, projects, careers, contact), four mobile routes and the open catalog modal — 0 broken images, 0 failed/4xx requests, 0 console errors. Home page marks 43 of 44 images lazy.
- Screenshots reviewed at 390 and 1440 for hero, footer, About, products, projects, catalog, dark theme.

---

## 8. Known production blockers (outside code)

1. **MongoDB Atlas Network Access:** Render runtime previously failed with `MongoDB connection failed ... IP that isn't whitelisted`. Add `0.0.0.0/0` (or Render egress CIDRs) in Atlas → Network Access, then redeploy.
2. **Render free plan blocks outbound SMTP (25/465/587):** enquiry/application emails will not send (records still save to MongoDB). Needs a paid Render instance or an HTTP email API (Resend/Brevo/SendGrid or port-2525 relay). `notificationSent: false` is returned in the API response but currently nothing surfaces it in the admin UI.
3. **Git history contains an old `chroma2026!` credential and PII.** Purge history (`git filter-repo` / BFG) and rotate anything that ever touched the repo (admin password, SMTP password, Atlas credentials, `ADMIN_SECRET`). Do this before making the repository public or adding new collaborators. No git commands were run during this work.

---

## 9. Recommended next steps (from security + design audits)

### Security (priority order)
- **Bump `mongoose`** — `npm audit` flags `9.13.1` (GHSA-5cx5-32j5-vrmm, moderate; fixed in `9.13.5`). Run `npm audit --omit=dev`; add CI + Dependabot/Renovate.
- **Tighten CSP.** Current `script-src` allows `'unsafe-inline'`, `'unsafe-eval'` and `https://cdn.tailwindcss.com`, so the CSP gives weak XSS protection. Plan: compile Tailwind to static CSS, move inline script/handlers to `app.js` (or nonce/hash them), self-host Inter, then drop `unsafe-eval` and the Tailwind CDN. Add `Permissions-Policy` (`camera=(), microphone=(), geolocation=()`).
- **Admin server ignores `TRUST_PROXY`.** If hosted on Render, `req.ip` is the proxy address and the 5-attempt login limit becomes one global bucket. Mirror the trust-proxy logic from `server.js` (or keep admin local / behind Cloudflare Access / IP allowlist). Consider TOTP 2FA + login audit log.
- **Form bot friction:** add hidden honeypot field + signed “opened at” timestamp (reject instant submits), optionally Cloudflare Turnstile.
- **PII retention:** applications (incl. resumes) are kept indefinitely in MongoDB — add TTL/scheduled purge and align the privacy policy. Consider removing `contactEmail` / `notificationSent` internals from public API responses.
- Optional: `public/.well-known/security.txt`, tighten admin CSP (inline handlers remain there), `npm test` is still a stub — add `node:test` + `supertest` coverage for enquiry/application validation, admin auth (login/expiry/logout/rate limit) and route smoke tests.

### Design / UX / accessibility (from earlier audit)
- **Contrast token fixes (highest visual payoff):** measured failures — gold `#C79500` on white 2.72:1 (`.text-gold`), badge gold 3.45:1, green kickers `#078F4A` on `#F3F5F2` 3.80:1, footer green legal line 3.87:1 (this line was replaced by `.footer__entities`, others remain), muted `#65766D` on `#F3F5F2` 4.39:1. Darkening text tokens (gold → ~`#8A6500`, text green → ~`#06703A`, muted → ~`#56665D`) fixes most.
- **Typography floor:** 10–11 px all-caps labels (tags, `.t-label`, badges, footer) are the hardest text to read — raise the floor or limit 10 px to legal text; note `--font-mono` is actually Inter.
- **Home page length:** ~14,855 px at 1440, 10 sections, 51-word hero paragraph, repeated kicker→heading→card-grid template; the two pale section bands (`#F3F5F2` / `#E8EEE9`) are nearly indistinguishable. Tighten hero copy, add one visually distinct section, or add the dot-nav to home.
- **Accent sprawl:** green is used for links, buttons, kickers, icons, bullets, dots and the progress bar; gold and neon emerald add two more accents. Reserve green for interactive elements and use other accents sparingly.
- **Accessibility:** add a skip-to-content link, focus-visible rings on nav/dot-nav/form controls, `aria-live` form status, verify modal focus trap (ESC handlers exist). Reduced-motion coverage for the three new features is in place, but audit the older effects (parallax, ticker, W-globe, 3D viewer) too.
- **Brand asset:** footer logo PNG has a white box behind it on the dark footer (visible in screenshots) — replace with a transparent/dark variant; add favicon/apple-touch-icon/web manifest.
- **SEO:** no canonical link, no `og:image` / Twitter card (link previews are blank), no per-route `document.title`/meta description updates, no favicon; `sitemap.xml` only has `/` until routes become path-based.

### Performance / ops
- Tailwind Play CDN in production (`https://cdn.tailwindcss.com`) builds CSS at runtime → flash/layout shift; compile to a static stylesheet (also needed for CSP).
- Add `compression` middleware and long `Cache-Control` for versioned assets + `/images`, `/vendor` (currently default static caching).
- Add privacy-friendly analytics with conversion events (enquiry/application submits), external uptime check on `/api/health`, error monitoring (e.g. Sentry), Atlas scheduled backups + least-privilege DB user.
- Email deliverability: SPF/DKIM/DMARC for `chroma-ator.com`; auto-reply confirmation email with reference ID to enquirers.

---

## 10. Files most recently touched (this session’s work)

```
public/index.html            scroll-progress markup; Google Fonts 800/900; footer entity block;
                             footer logo lazy; cache versions v10.7 / v1.9 / v14.3
public/styles.css            route transition, scroll-progress, section-dots, footer__entities,
                             tabular-nums on .about-stat (v10.7)
public/theme-dark.css        dark overrides for scroll progress + section dots (v1.9)
public/app.js                CONTACT international company casing; hero pill; Dual-fuel copy;
                             setupStatCounters, playRouteTransition, setupScrollProgress/queue/update,
                             SECTION_DOTS, setupSectionDots + cleanup, init/handleRouting/renderCurrentView wiring,
                             About section IDs + data-count attrs; lazy/async on images (v14.3)
public/robots.txt            new
public/sitemap.xml           new
public/images/** + root PNGs  151 files recompressed/resized in place (see section 6)
public/chroma-ator-logo.png  palette-optimised 480w (source backed up outside repo)
public/product-gas-*.png     palette-optimised
public/images/peso-approved.png, cpcb-approved.png   resized 400w + palette
public/local_asset_*.png     deleted (byte-identical duplicates of logo, unreferenced)
HANDOVER.md                  this file
```

Unchanged this session: `server.js`, `backend/**`, `package.json`, `package-lock.json`, `render.yaml`, `.env*`.

---

## 11. Cautions for the next developer

- **Content is DB-backed.** Editing strings/images in `backend/db/content.js` does **not** update existing documents (seeder is `$setOnInsert`, additive only). To change live products/industries/projects you need a migration script or admin/database update; the local DB and production Atlas are separate.
- **Image paths in MongoDB point at the optimised files** — because optimisation was in place, no DB migration was needed. If you switch to WebP/AVIF with new filenames, remember to migrate the DB image paths too.
- **Footer is always dark** (hard-coded `#10251A` palette at `styles.css` ~line 2395) in both themes; theme tokens don’t apply there. `.footer__entities*` colours match that palette intentionally.
- **Hash-router + dot-nav:** the section dot buttons deliberately don’t use `href="#id"` (it would trigger the hash router). Keep them as buttons calling `scrollIntoView`.
- **Route transition transforms `#app-main`**, so anything `position: fixed` inside it will behave like `absolute` during the 300 ms animation; the dot rail and progress bar live outside `#app-main` for that reason.
- **`animationend` bubbles:** route-transition removal filters `event.target === appContainer` and `animationName === 'route-enter'` so child animations (e.g. `wixBoldWave`) can’t cut the transition short.
- **Don’t delete `photos/`** or the unreferenced candidates in `public/images` without checking with the other editor — some may be intended for future content.
- **No git commands were run by the agent.** Use `git status` / `git diff` yourself to review and commit; keep the other editor’s parallax/dark-theme work in mind.
