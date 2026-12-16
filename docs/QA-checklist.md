# Per-phase QA checklist

Run before marking a phase done (CLAUDE.md §12). Copy the block into `phase-log.md` with results.

- [ ] Every page in the phase loads with no console errors/404s over a static server (`npx http-server . -p 5173 -c-1`).
- [ ] Same pages work from `file://` — or over http with `?fallback=1` (forces the bundle path). Re-run `node tools/bundle-components.js` after editing any component or JSON.
- [ ] All links/buttons/forms/filters/tabs/modals do something visible (§10). No `href="#"` jumps.
- [ ] 360 / 768 / 1024 / 1440 px: no horizontal scroll, tap targets ≥ 44 px on mobile.
- [ ] Keyboard-only: menus, modals (focus trap, Esc), drawers, tabs (arrow keys), forms; focus ring visible.
- [ ] Contrast ≥ 4.5:1 (never gold text on white — gold is a background with navy-ink text).
- [ ] Animations smooth, `prefers-reduced-motion` respected, ScrollTriggers killed on `pagehide`.
- [ ] Images real, relevant, WebP, sized (`srcset`, `width`/`height`, lazy below fold), credited in `image-credits.json`, not repeated.
- [ ] Data realistic; IDs/statuses consistent; INR `₹1,25,000`; dates `12 Jan 2027`, relative to today.
- [ ] Only tokens for colours (`grep -rn "#[0-9a-fA-F]{3,6}" assets/css --include=*.css` → only `base/tokens.css`).
- [ ] Letvar Solution credit + "Reset demo data" in the footer.
- [ ] `docs/phase-log.md` updated.

## Final sign-off (Phase 12, 16 Dec 2026)
Automated: `node tools/audit-site.js` (92 pages: title, one h1, lang, viewport, meta/canonical/OG on public pages, noindex on B2B/CRM, alt + width/height, labels, broken links, dead `#` links, placeholder text, `console.log`, `!important`) · `node tools/audit-images.js` (263 images: size budgets, unreferenced, credited, duplicates) · `node tools/lint-data.js` (statuses, ids, references) — all clear.
Runtime: 61 pages (13 B2C public + account, 15 B2B, 31 CRM) loaded at 1440 px with no broken images, one h1, no horizontal scroll; key pages repeated at 1024 / 768 / 360 px; website also checked with `?fallback=1`.
Lighthouse (Chrome, mobile profile, gzip like a real host) — Performance / Accessibility / Best practices / SEO: Home 97/100/100/100 · Destinations 95/100/– · Packages 88/100/100/100 · Package detail about 72/94–97 · Hotels 92/100 · Destination detail 81/100/100/100. Desktop profile: Home 99/100/100/100, Packages 92/100/100/100.
