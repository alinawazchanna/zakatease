# ZakatEase — Pi Next hackathon, v1

A Zakat calculator + prayer times + giving web app for Pi Network.
Working name: **ZakatEase** (can change before submission).

## What it does

- **Calculator** (`index.html`) — cash, gold (with purity), silver, business stock,
  other assets, money owed to you, minus debts → net zakatable wealth → nisab check
  (gold 85 g / silver 595 g, both shown, switchable) → zakat at 2.5% once the lunar
  year (hawl) has passed. Full breakdown. Gold/silver prices are editable and shown
  with their source + date (thegoldrates.com spot, 6 Dec 2026: gold $122.02/g,
  silver $1.49/g).
- **Prayer Times** (`prayer.html`) — daily times by city via the free Aladhan API
  (no key), Hijri date, next-prayer countdown, geolocation option. Offline = clear
  message + same-day cache, never fake times.
- **Giving** (`giving.html`) — the 8 Quranic recipient categories (9:60), a pilot list
  of well-known charities labelled as **examples only (no partnership)**, and a Pi
  giving flow in **Testnet demo mode** (no real Pi moves).
- **About** (`about.html`) — how zakat works, with sources. **Privacy** (`privacy.html`)
  — required by Pi Next.
- **Pi integration** (`js/app.js`, `js/giving.js`) — Pi SDK v2.0 loaded from
  `https://sdk.minepi.com/pi-sdk.js`, `Pi.init({version:"2.0", sandbox:true})`,
  `Pi.authenticate(['username','payments'])`, `Pi.createPayment(...)` with the full
  callback set. Outside Pi Browser (or before registration) the app runs in a
  clearly-labelled **demo mode** and everything still works.

## Run it

Static files — no build step, no dependencies:

```bash
cd ~/workspace/pi-next-zakat-app
python3 -m http.server 8123
# open http://localhost:8123/  (or your LAN IP for phone testing)
```

Works in any modern browser (PiNet-compatible: core features do not need Pi Browser).

## File map

```
index.html / prayer.html / giving.html / about.html / privacy.html
css/style.css
js/app.js         — Pi SDK init, auth, demo mode, helpers
js/calculator.js  — zakat math
js/prayer.js      — Aladhan API + countdown + cache
js/giving.js      — Pi payment flow + demo receipts
server/example-server.js — REFERENCE backend (approve/complete/me), not run in v1
pi-docs-notes.md  — research: Pi SDK/listing rules, zakat sources, prices
README.md         — this file
```

## QC (done 6 Dec 2026, headless Chrome 159, mobile 390×844 + desktop)

- Hand-checked math (all pass): $12,000 net wealth, gold nisab ($10,371.70), hawl met → **$300.00 zakat**;
  $10,000 net wealth, silver nisab ($886.55), hawl met → **$250.00 zakat**;
  $500, gold basis → "No zakat due"; $12,000 without hawl → "would be due" with explanation.
- Prayer times: live Aladhan response verified via curl (Karachi 6 Dec 2026: Fajr 05:42,
  Dhuhr 12:23, Asr 15:23, Maghrib 17:42, Isha 19:03; Hijri 26-06-1448); the in-browser
  render + countdown were verified with that real response (Chrome on this VM cannot reach
  external hosts through the egress proxy, so the live fetch was stubbed with the real
  response — the offline path was also verified: clear error message, no fake times).
- Giving: demo receipt verified (10 Pi → labelled "DEMO RECEIPT — NO REAL PI MOVED").
- All 5 pages load; all internal links resolve; no JS errors (only the favicon 404, now fixed
  with an inline SVG favicon). Mobile viewport screenshots checked: clean, readable, no overflow.
- Known v1 limits: prayer countdown assumes the device timezone matches the city; Pi SDK
  only loads inside Pi Browser (demo mode elsewhere by design).

## Still needed from Ali (nothing is submitted or registered)

1. **A Pi account** — download Pi Browser on his phone and create the account.
   (Do not create it for him; it needs his phone + KYC later.)
2. **Register for Pi Next** in the Developer Web Console (developers.minepi.com),
   Hackathon tab — all team members register.
3. **Register the app** in the Developer Portal (develop.pinet.com, inside Pi Browser):
   network **Pi Testnet**, hosting "Self hosted", Development URL = the hosted app URL.
   Copy the API key (server-side only).
4. **Testnet wallet** — Test-Pi in the Pi Wallet for sandbox payments.
5. **A backend** for live payments — `server/example-server.js` is the reference
   (approve/complete/me). It must run on a server with `PI_API_KEY` set before any
   real Pi payment can complete.
6. **Real charity partners** — the pilot list (Edhi, Al-Khidmat, Islamic Relief, NZF)
   is examples only; real giving needs real agreements + their Pi wallet addresses.
7. **Hosting** — a public HTTPS URL for the production app (needed for the portal +
   PiNet). Vercel/Netlify/GitHub Pages all work for a static site.
8. **Demo video** (max 3 min, public on YouTube) + app logo, description, preview
   images — for the submission form. Deadline: **5 Jan 2027, 11:59 PM PST**.

## Notes / cautions

- Pi Mainnet listing needs developer KYC, Pi-only auth, Pi-only payments, no domain
  starting with "pi", and a multisig wallet approval for Mainnet payments. None of
  that is done in v1 — v1 is Testnet/demo only.
- Zakat rules: show both nisab bases; default gold. Confirm complex cases with a scholar.
- Never share a Pi wallet passphrase with anyone.

## Pi network decision (6 Dec 2026)

- **Network: Staging (Testnet, Test Pi)** — chosen by Ali 6 Dec 2026 ("pehle test karo").
  Test first, then create a separate Production (Mainnet) app for listing — a
  Staging app cannot be converted or listed.
- **Dev server:** `server/dev-server.py` on http://127.0.0.1:8123/ with Pi
  Sandbox CSP headers (frame-ancestors 'self' + *.pinet.com + *.minepi.com;
  connect-src 'self' + socialchain.app; no X-Frame-Options). This is the
  `development_url` for Sandbox testing.
- **Pi Login:** already wired in `js/app.js` (`Pi.init` sandbox:true,
  `Pi.authenticate(['username','payments'])`).
- **Still needed from Ali:** a Pi account (Pi Browser on his phone), then Pi
  sign-in/authorization for the MCP, then `whoami` → `list_apps`/`create_app`
  (Staging) → Sandbox sign-in test → Pi Payments plan → public HTTPS URL.
