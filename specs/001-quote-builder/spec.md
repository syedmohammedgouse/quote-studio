# Feature Specification: Quotation Builder

**Feature Branch**: `001-quote-builder`
**Created**: 2026-12-14
**Status**: Draft → Implemented (v0.1)
**Input**: "My friend is a photographer. He makes customer quotations in Canva
(sample: *Baby & Family Shoot* packages + Terms & Conditions, A4 landscape) and sends
them to customers. He uses a Mac mini, an iPad and an iPhone. Build a workaround app
he can use on those devices without paying Apple to publish it."

## User Scenarios & Testing

### User Story 1 — Send a quote from the phone (Priority: P1)
A customer messages on WhatsApp asking for baby-shoot prices. The photographer opens
Quote Studio on his iPhone, taps **New quote**, picks the *Signature* package, types
the customer's name, phone and shoot date, and taps **Share PDF** → WhatsApp.

**Why this priority**: This is the whole job Canva does today.

**Independent Test**: With only the seeded catalog, create a quote and share a PDF
from an iPhone in under 60 seconds.

**Acceptance Scenarios**:
1. **Given** the seeded catalog, **When** the user selects *Signature* and enters a
   name, **Then** the total shows Rs. 15,000, the advance shows Rs. 4,500 (30%) and the
   balance Rs. 10,500.
2. **Given** a finished quote, **When** the user taps Share PDF, **Then** the iOS
   share sheet opens with a file named `Quotation-<Client>-<QuoteNo>.pdf`.
3. **Given** no internet, **When** the user does all of the above, **Then** it still works.

### User Story 2 — Customise a quote (Priority: P1)
The customer wants Signature plus 10 extra edited photos and one extra reel, with a
Rs. 1,000 discount.

**Acceptance Scenarios**:
1. **Given** Signature, **When** the user sets Extra edited photos = 10 and Additional
   reel = 1 and a Rs. 1,000 discount, **Then** subtotal = 15,000 + 1,500 + 2,000 =
   18,500, total = 17,500, advance = 5,250, balance = 12,250.
2. **Given** a quote, **When** the user adds a custom line ("Drone coverage", 1 ×
   3,000), **Then** it appears on the PDF and in the total.
3. **Given** a quote, **When** the user overrides the package price, **Then** the PDF
   uses the override.

### User Story 3 — PDF matches the Canva look (Priority: P1)
The PDF has, in order: (1) a personalised **Quotation** page — client, shoot date,
quote number, validity, chosen package card, line items, totals, advance/balance;
(2) the **Packages** page — all packages of that catalog side by side, the chosen one
marked; (3) **Terms & Conditions**, including optional add-ons with their rates.
Pages 2 and 3 can each be switched off per quote.

### User Story 4 — Maintain packages and terms (Priority: P2)
The photographer edits package names, prices, feature lines and photos, add-on rates,
and the Terms text. He can have more than one catalog (e.g. *Baby & Family*,
*Maternity*, *Pre-wedding*). Editing a catalog never changes quotes already sent.

### User Story 5 — Quote history (Priority: P2)
A list of past quotes, newest first, searchable by client name or phone, with status
(Draft / Sent / Confirmed). He can reopen, duplicate, re-share or delete a quote.

### User Story 6 — Move data between iPhone, iPad and Mac (Priority: P3)
Export a backup file and import it on another device (replace all).

### Edge Cases
- Package with no photo → card shows a plain sage panel, PDF still renders.
- Custom-only quote (no package) → Quotation page hides the package card.
- Add-on with rate 0 → listed in Terms as "chargeable", not added to totals.
- Very long client name / many line items → text wraps; more than 8 lines shrinks the
  table font.
- Discount larger than subtotal → total floors at 0.
- iOS refuses `navigator.share` after a slow async step → PDF is prepared first, then a
  second tap shares it (keeps the user gesture).
- Browser without Web Share (Mac Safari older, desktop Chrome) → download the PDF.

## Requirements

### Functional Requirements
- **FR-001** Create, edit, duplicate, delete quotes; autosave every change.
- **FR-002** Quote numbers are sequential per year with a prefix: `AP-2026-001`.
- **FR-003** Quote fields: client name, phone, email (optional), location, shoot type
  (catalog), shoot date, package, price override, add-on quantities (and rates), custom
  lines, discount (amount or %), notes, include-packages-page, include-terms-page, status.
- **FR-004** Totals: subtotal, discount, total, advance (setting, default 30%), balance.
- **FR-005** Generate an A4-landscape PDF on-device and share it via the system share
  sheet; fall back to download.
- **FR-006** Live preview of all pages before sharing.
- **FR-007** Catalogs: title, packages (name, photo, features, price), add-ons (name,
  unit, rate). Photos are resized on device (max 1200 px, JPEG).
- **FR-008** Settings: business name, wordmark text or logo image, phone, email,
  Instagram, advance %, quote validity days, quote prefix, currency label, terms text
  with `{advance}` / `{balance}` placeholders.
- **FR-009** Installable to Home Screen / Dock; works offline after first load.
- **FR-010** Export / import a JSON backup including photos.

### Key Entities
- **Settings** — business profile and defaults (one record).
- **Catalog** — a shoot type with its packages and add-ons.
- **Package** — name, photo, feature lines, price.
- **AddOn** — name, unit label, rate.
- **Quote** — client details + a *snapshot* of the chosen package and add-on rates, so
  later catalog edits never alter it.

## Success Criteria
- **SC-001** A standard quote is shared from iPhone in < 60 s, < 15 taps.
- **SC-002** PDF generation takes < 4 s on a recent iPhone for 3 pages.
- **SC-003** Zero recurring cost (Constitution I).
- **SC-004** The photographer stops using Canva for quotes within two weeks.

## Clarifications (open)
- Does he want a GST line? (Assumed **no** for v0.1.)
- Does he want UPI QR / bank details on the quote? (Assumed **no**; easy to add as a
  footer field.)
- Rate for "extra shooting hour" — not in the Canva sample; seeded as 0 = "chargeable".
