# Implementation Plan: Quotation Builder

**Branch**: `001-quote-builder` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

## Summary
A static, installable, offline PWA. All data in IndexedDB on the device. Quote pages
are laid out in HTML/CSS (A4 landscape, 1123 × 794 CSS px), shown scaled as a live
preview, and rasterised to PDF on device with html2canvas + jsPDF. Shared with the
Web Share API.

## Technical Context
- **Language**: HTML5, CSS, ES2020 JavaScript (no build step)
- **Dependencies (vendored)**: jsPDF 2.5.2, html2canvas 1.4.1, Cinzel + Lora woff2
- **Storage**: IndexedDB, one object store `kv` with keys `settings`, `catalogs`, `quotes`
- **Testing**: Playwright smoke test (desktop + iPhone viewport); `calc()` unit checks
- **Target**: iOS/iPadOS Safari 16.4+, macOS Safari 17+, Chrome (fallback)
- **Performance**: PDF ≤ 4 s for 3 pages on iPhone 12+
- **Scale**: 1 user, hundreds of quotes, ~10 photos

## Constitution Check
| Principle | Status |
|---|---|
| I Zero cost | ✓ static hosting, no backend |
| II One user, many devices | ✓ PWA install on all three; backup file to move data |
| III Offline-first | ✓ service worker precaches every file; no network calls |
| IV PDF is the product | ✓ HTML templates mirror Canva layout; totals in one `calc()` |
| V Fewer taps | ✓ New → package → 3 fields → Prepare → Share = 7–9 taps |
| VI Simplicity | ✓ 4 source files, vendored libs |

## Project Structure
```
.specify/memory/constitution.md
specs/001-quote-builder/{spec,research,plan,data-model,quickstart,tasks}.md
app/
  index.html            shell + tab bar
  styles.css            app UI + .pg page templates
  app.js                state, IndexedDB, views, calc, PDF, share, backup
  seed.js               default catalog & terms from the Canva sample
  sw.js                 offline cache
  manifest.webmanifest
  icons/  fonts/  vendor/
.github/workflows/pages.yml   deploys app/ to GitHub Pages
```

## Design decisions
1. **Snapshot on select** — a quote copies package name/features/price and add-on
   rates; photos are referenced by package id (keeps quotes small). If the package is
   later deleted, the card shows without a photo.
2. **One render function** `pagesHTML(quote)` feeds both preview and PDF, so what he
   sees is what the customer gets.
3. **Two-tap share** (see research.md).
4. **Terms placeholders** `{advance}` and `{balance}` keep the T&C text in sync with
   the advance % setting.
5. **Autosave** with 400 ms debounce; numbers re-computed on every keystroke.
