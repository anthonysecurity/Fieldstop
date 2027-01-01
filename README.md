# Fieldstop

Camera settings for 120 situations, worked out for the light and the user's gear. Plain HTML, CSS and JavaScript. No build step, accounts, tracking or server code.

## Run it

    python3 -m http.server 8791

Then open http://localhost:8791. Run the checks with `npm test` (Node 20 or later, nothing to install).

## Host it

Upload this folder to any static host with HTTPS (Cloudflare Pages, Netlify, GitHub Pages, S3 with CloudFront). HTTPS is required for offline use. `test/`, `package.json` and this file are not needed on the host.

Pushing to `main` runs the tests and, if they pass, deploys to GitHub Pages (`.github/workflows/pages.yml`). The repository's Pages source must be set to GitHub Actions.

Each time you change a file, change `VERSION` in `sw.js`. Otherwise people who already visited keep the old copy.

## Put it on an iPhone

Needs the hosted HTTPS address for offline use. In Safari: page menu beside the address, Share, View More, Add to Home Screen, leave Open as Web App on, Add. Open it once from the icon while online. The same guide is in the app at `#install`.

## Files

| File | What it holds |
| --- | --- |
| `kit.js` | Common cameras and lenses, which lenses fit which camera, and how a chosen pair changes the settings |
| `engine.js` | Exposure maths: picks aperture, shutter, ISO and ND from light, subject and gear |
| `scenes.js` | The 120 situations and search |
| `app.js`, `style.css`, `index.html` | The interface |
| `looks.js`, `looks.css` | The seven looks: names, pictures, palettes and layouts |
| `sw.js`, `manifest.webmanifest` | Offline use and Home Screen install |

## Where the values come from

The sources are linked in the app under Gear. Light levels for window light, woodland, fog, churches, fish tanks and underwater are working estimates, because the published tables do not cover them.
