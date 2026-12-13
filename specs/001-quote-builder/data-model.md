# Data Model

All records live in IndexedDB database `quote-studio`, store `kv`.

## settings (key `settings`)
| Field | Type | Default |
|---|---|---|
| businessName | string | "Ashwak Photography" |
| wordmarkTop / wordmarkBottom | string | "ASHWAK" / "PHOTOGRAPHY" |
| logo | dataURL \| null | null (text wordmark used) |
| phone, email, instagram | string | "" |
| advancePct | number 0–100 | 30 |
| validityDays | number | 15 |
| prefix | string | "AP" |
| seq | { [year]: number } | {} |
| currency | string | "Rs." |
| terms | string (lines: `- ` bullet, `  - ` sub-bullet) | from Canva sample |

## catalogs (key `catalogs`) — Catalog[]
```
Catalog { id, title, packages: Package[], addons: AddOn[] }
Package { id, name, photo: dataURL|null, features: string (newline separated; blank line = gap), price: number }
AddOn   { id, name, unit: string, rate: number }   // rate 0 → "chargeable"
```

## quotes (key `quotes`) — Quote[]
```
Quote {
  id, no: "AP-2026-001", status: "draft"|"sent"|"confirmed",
  createdAt, updatedAt,                      // ISO strings
  catalogId, shootDate: "YYYY-MM-DD", location,
  client: { name, phone, email },
  packageId: string|null,
  pkg: { name, features, price } | null,     // snapshot
  priceOverride: number|null,
  addons: [{ id, name, unit, rate, qty }],   // snapshot of catalog add-ons
  custom: [{ desc, qty, rate }],
  discount: { type: "amt"|"pct", value },
  notes, include: { packages: bool, terms: bool }
}
```

## Derived (never stored): `calc(quote, settings)`
```
lines     = [package?] + addons(qty>0, rate>0) + custom(qty>0)
subtotal  = Σ qty × rate
discount  = type=="pct" ? round(subtotal × value/100) : value   (clamped to subtotal)
total     = subtotal − discount
advance   = round(total × advancePct/100)
balance   = total − advance
```

## Backup file
`quote-studio-backup-YYYY-MM-DD.json` = `{ app:"quote-studio", version:1, settings, catalogs, quotes }`
