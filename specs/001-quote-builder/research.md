# Research: how to ship to one person's iPhone, iPad and Mac without the App Store

| Option | Cost | Works on iPhone/iPad | Pain | Verdict |
|---|---|---|---|---|
| App Store | $99/yr | Yes | Review, fee | ✗ Constitution I |
| TestFlight | $99/yr (needs dev program) | Yes, 90-day builds | Fee | ✗ |
| Xcode + free Apple ID ("personal team") | Free | Yes | App stops opening after **7 days**; must re-sign from the Mac each week; max 3 apps | ✗ too fragile for a non-developer |
| AltStore / SideStore | Free | Yes | Same 7-day signing, refresh over Wi-Fi, setup is fiddly | ✗ |
| EU alternative marketplaces | — | EU only | Not available in India | ✗ |
| Apple Shortcuts + Numbers/Pages template | Free | Yes | Hard to make it look like the Canva design, hard to maintain | △ fallback |
| Canva Brand Template + autofill | Canva Teams/Enterprise for autofill API | Yes | Paid tier, still manual | △ |
| **Progressive Web App (PWA)** on a free static host | **Free** | **Yes — Add to Home Screen, full-screen, offline** | Data is per device (solved with backup file) | **✓ Chosen** |

## Why PWA works well here
- iOS/iPadOS Safari supports Home Screen web apps with their own icon, full-screen
  display, service-worker offline caching and IndexedDB. Home Screen web apps keep
  their storage (the 7-day script-storage cap applies to sites in the browser tab, not
  to installed Home Screen apps). We also call `navigator.storage.persist()`.
- macOS Sonoma+ Safari: File → Add to Dock gives a standalone Mac app.
- `navigator.share({ files })` opens the native share sheet (WhatsApp, Mail, AirDrop,
  Save to Files) on iOS 15+ and macOS Safari.
- One codebase, updates by `git push` — no re-install.

## PDF generation choice
- **html2canvas 1.4.1 + jsPDF 2.5.2** (vendored): lay out each page in HTML/CSS
  exactly like the Canva design, rasterise at 2×, place into an A4-landscape PDF.
  Pros: pixel-faithful to the design, fonts and rounded photo cards just work.
  Cons: text in the PDF is not selectable (acceptable for a price sheet); file size
  ~0.5–1.5 MB with photos.
- Rejected: `window.print()` (iOS print-to-PDF is several taps and margins vary);
  pdf-lib / pdfmake vector layout (would need the layout rebuilt twice — preview + PDF).
- html2canvas does not support `object-fit`, so photos are CSS `background-image` with
  `background-size: cover`.

## iOS share-sheet gotcha
Safari requires `navigator.share` to run inside a user tap. Generating the PDF takes
~1–2 s of async work, which expires the tap. So: tap 1 = **Prepare PDF**, tap 2 =
**Share**. The prepared file is cached until the quote changes.

## Fonts
Canva sample uses *The Seasons*, *Lovelace Text* (commercial) and *Playfair Display*.
Free look-alikes, vendored from @fontsource: **Cinzel** (titles, prices) and **Lora**
(body). Neither has the ₹ glyph, so the currency label defaults to `Rs.` (matching the
sample's "Rs- 8,000"); the user can switch to `₹`, which falls back to the system font.

## Free hosting
- **GitHub Pages** via the included Actions workflow (repo can be public; no customer
  data is in the repo). 
- **Cloudflare Pages** if the repo must be private (free plan allows private repos).
