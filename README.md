# Quote Studio

A free, offline quotation maker for a photography studio. It runs on iPhone, iPad and
Mac and is installed from Safari, so there is no App Store and no $99/yr Apple fee.

- Pick a package, type the client's name, phone and date, then tap **Share PDF** to
  send it on WhatsApp, Mail or AirDrop.
- The PDF matches the studio's Canva look: a personalised quotation page, the
  packages page and the terms & conditions page. It is A4 landscape.
- You can edit packages, prices, photos, add-ons and terms. Quotes are numbered
  automatically and saved in a searchable history.
- Everything stays on the device. A backup file moves data between devices.

Built spec-first ([GitHub Spec Kit](https://github.com/github/spec-kit) layout):

```
.specify/memory/constitution.md      project principles (zero cost, offline, PDF = product)
specs/001-quote-builder/
  spec.md        user stories, acceptance criteria, edge cases
  research.md    why a PWA (vs TestFlight, free-Apple-ID sideloading, AltStore…)
  plan.md        architecture + constitution check
  data-model.md  entities and the money formula
  tasks.md       task list (done + next)
  quickstart.md  how to validate on real devices
app/             the app itself (static files, no build step)
```

To keep going with an AI agent, run `specify init --here` in this folder. Then use
`/speckit.specify` for feature 002 (e.g. invoices) and continue with
`/speckit.plan` → `/speckit.tasks` → `/speckit.implement`.

## Deploy for free (GitHub Pages), about 5 minutes

1. Create a new GitHub repo, for example `quote-studio`, and push this folder to `main`.
2. In the repo, go to **Settings → Pages → Build and deployment → Source:
   GitHub Actions**.
3. The included workflow (`.github/workflows/pages.yml`) publishes `app/` to
   `https://<username>.github.io/quote-studio/`.
4. Send that link to your friend.

If you want the repo to be private, use **Cloudflare Pages** instead. It is free and
works with private repos. Set the build command to none and the output directory to
`app`.

There is no customer data in the repo. Quotes live only on the photographer's devices.

## Install on his devices

| Device | How |
|---|---|
| iPhone / iPad | Open the link in **Safari** → Share → **Add to Home Screen** |
| Mac mini (Sonoma+) | Open the link in Safari → **File → Add to Dock** |

After that it opens like a normal app and works with no internet.

## Updating the app
Edit the files, bump `VERSION` in `app/sw.js`, then push. The phones pick up the
new version the next time the app opens with internet (sometimes it takes a second
open).

## Run locally
```
cd app && python3 -m http.server 8000     # open http://localhost:8000
```
Offline caching only turns on over HTTPS, which means the deployed site.

## Notes
- Fonts: Cinzel + Lora (free stand-ins for The Seasons / Lovelace). The currency
  label defaults to `Rs.` because these fonts have no ₹ glyph. You can switch it to
  `₹` in Settings, and that character will use the system font.
- The PDF is rendered as an image, so its text isn't selectable. That's normal for
  a price sheet. A file is about 0.5–1.5 MB with photos.
- Backups include photos, so the backup JSON can be a few MB.
