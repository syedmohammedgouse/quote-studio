# Tasks: Quotation Builder

Legend: `[P]` = can run in parallel. `[x]` = done in v0.1.

## Phase 1 — Setup
- [x] T001 Create repo layout per plan.md
- [x] T002 [P] Vendor jsPDF 2.5.2 and html2canvas 1.4.1 into `app/vendor/`
- [x] T003 [P] Vendor Cinzel + Lora woff2 into `app/fonts/`
- [x] T004 [P] App icons (180, 192, 512) and `manifest.webmanifest`
- [x] T005 GitHub Pages workflow `.github/workflows/pages.yml`

## Phase 2 — Foundation
- [x] T006 IndexedDB wrapper (`DB.get/set`) and first-run seeding from `seed.js`
- [x] T007 `calc()` money function + Indian number format `money()`
- [x] T008 Hash router + tab bar (Quotes / Catalog / Settings)
- [x] T009 Service worker: precache app shell, cache-first, versioned

## Phase 3 — US1 Send a quote (P1) 🎯 MVP
- [x] T010 New quote: number allocation `PREFIX-YYYY-NNN`
- [x] T011 Editor: client fields, shoot type, date, location
- [x] T012 Package picker (cards) with snapshot on select
- [x] T013 Live totals bar (total / advance / balance)
- [x] T014 `pagesHTML()` Quotation page template
- [x] T015 PDF build (html2canvas → jsPDF) with font preload
- [x] T016 Two-tap Prepare → Share; download fallback
- [x] T017 Mark quote "Sent" after a successful share

## Phase 4 — US2 Customise (P1)
- [x] T018 Add-on qty steppers with editable rate
- [x] T019 Custom line items add/remove
- [x] T020 Discount amount / %
- [x] T021 Package price override

## Phase 5 — US3 Canva look (P1)
- [x] T022 Packages page template, chosen package marked
- [x] T023 Terms page with bullets, sub-bullets, placeholders, add-ons list, wordmark
- [x] T024 Preview modal (scaled pages)
- [x] T025 Include/exclude page toggles

## Phase 6 — US4 Catalogs (P2)
- [x] T026 Catalog list, add/rename/delete catalog
- [x] T027 Package editor: photo (resize to 1200 px JPEG), features, price, reorder, delete
- [x] T028 Add-on editor

## Phase 7 — US5 History (P2)
- [x] T029 Quote list with search and status
- [x] T030 Duplicate / delete

## Phase 8 — US6 Backup (P3)
- [x] T031 Export backup JSON (share or download)
- [x] T032 Import backup (replace all, with confirmation)

## Phase 9 — Polish / next
- [x] T033 Playwright smoke test: create quote, totals, PDF bytes, iPhone viewport
- [ ] T034 Test install + share on the real iPhone, iPad, Mac mini (photographer)
- [ ] T035 Clarify GST line and UPI/bank footer (spec Clarifications)
- [ ] T036 Optional: iCloud-free sync — e.g. export to a fixed file in iCloud Drive via share sheet "Save to Files"
- [ ] T037 Optional: invoice/receipt mode (advance received, balance due) from a confirmed quote
- [ ] T038 Optional: WhatsApp message template with quote summary text
