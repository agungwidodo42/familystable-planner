# FamilyStable Planner

**One calm answer for a very common family question:** *"I send my parents
money every month — how much USDC or SOL do I actually need, and how much
should I set aside each week to be ready in time?"*

FamilyStable Planner turns a monthly family need in Indonesian rupiah (IDR)
into a clear token target, a coverage verdict in plain language, and a weekly
savings pace toward the due date. It is built for people who are new to crypto:
no trading terminal, no jargon, no wallet connection required — mobile-first,
one screen, one answer.

- **Live app:** _placeholder — to be filled with the GitHub Pages URL at publish time_
- **Repository:** _placeholder — to be filled with the public GitHub repo URL at publish time_
- **Built for:** Long Tail Hackathon (Superteam × CoinGecko), Consumer Apps track

> **Honest scope:** a planning tool only. No custody, no transactions, no
> signing, not financial advice, and no income is promised or implied. Prices
> can change; a plan is not a guarantee.

![Planner: monthly need breakdown and price card](screenshots/01-planner.png)

## What it does

1. **Your monthly plan** — family need in IDR (quick presets Rp1.5M / 3M / 5M,
   or build it from parts: medicine & care, groceries, utilities & bills,
   other — the parts sum into the need), due date, token choice (USDC or SOL),
   amount already set aside, and a safety-buffer slider (0–15%, default 7%).
   The plan is saved in `localStorage` and restored on reload, and can be
   shared as a plan link (`?need=…&held=…&token=…&buffer=…&due=…` — amounts
   only, no wallet, no keys).
2. **Today's price** — live USDC/SOL rates in IDR with 24h change from
   CoinGecko, plus a 7-day mini price chart (sparkline) with low/high and
   7-day change. If a request fails or is rate-limited, the app falls back to
   clearly labeled **demo rates** (USDC ≈ Rp16,700, SOL ≈ Rp2,100,000) with a
   "Demo rate — connect for live" badge, and the chart shows an honest
   "unavailable" note instead of an invented line. Demo rates are never
   shown as live.
3. **Where you stand** — one plain-language verdict ("You're 62% covered for
   this month's plan"), a coverage bar, and the gentle next step: *"Save
   about Rp… per week for N weeks — or Rp… a day — to reach your target by
   [due date]"* (with honest covered / due-today / overdue states). Target
   including buffer, value already set aside, and gap or surplus in tokens
   and rupiah are shown as simple stat cards.
4. **USDC or SOL, side by side** — the same need and buffer priced in both
   tokens: target, still-to-save (counting the rupiah value already set
   aside, converted at each price), and how much the target grows if the
   price fell 10%. One tap switches the plan, keeping the same rupiah value
   set aside.
5. **Price scenarios** — target needed if the price moves −10% / stays /
   rises +10% before the due date, with a plain warning that SOL can move a
   lot in either direction and a buffer cannot remove that risk.
6. **Read-only Solana check** — paste a public Solana address to read its SOL
   **and** USDC (SPL) balances with rupiah values, then optionally copy the
   balance matching your chosen token into "already set aside". No signing,
   no transactions — stated in the UI.
7. **Share & remember** — copy a plain-text plan summary, download a share
   card PNG (verdict, target, weekly pace, coverage bar, live/demo label),
   copy a shareable plan link, or download an `.ics` calendar reminder for
   the due date (with a 3-day-before alarm).

![Verdict, weekly savings pace, and USDC vs SOL side by side](screenshots/02-verdict-pace-compare.png)

![Mobile-first layout](screenshots/03-mobile.png)

![Read-only Solana balance check](screenshots/04-solana-readonly.png)

## How the CoinGecko API is used

CoinGecko data is the heart of the planner — every target, pace, comparison,
and scenario is computed from it:

- **Live prices:** `GET https://api.coingecko.com/api/v3/simple/price`
  with `ids=usd-coin,solana`, `vs_currencies=idr,usd`,
  `include_24hr_change=true`. Called on page load and on "Refresh price".
  The IDR rate drives the token target; the 24h change is shown next to it.
- **7-day history:** `GET https://api.coingecko.com/api/v3/coins/{id}/market_chart`
  with `vs_currency=idr&days=7` for the selected token, downsampled to ~56
  points and rendered as an SVG sparkline with 7-day change, low, and high —
  so a first-time user can *see* that USDC barely moves while SOL does.
- **Honest fallbacks:** any failure (offline, HTTP error, rate limit)
  switches prices to the labeled demo rates above and replaces the chart
  with an "unavailable" note. Nothing demo is ever presented as live.
- **Visitor's own key only:** visitors may optionally paste **their own**
  CoinGecko API key; it is stored only in their browser's `localStorage`
  and sent as the `x-cg-demo-api-key` header. **No API key is hardcoded in
  this project, and none should ever be committed** (see `.env.example`).

## How Solana is used

- **SOL balance:** JSON-RPC `getBalance` against the public endpoint
  `https://api.mainnet-beta.solana.com`, converting lamports to SOL
  (÷ 1,000,000,000).
- **USDC balance:** JSON-RPC `getTokenAccountsByOwner` with the Circle USDC
  mint `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` and `jsonParsed`
  encoding, summing `uiAmount` across the owner's USDC token accounts.
- Both balances are valued in IDR at the current CoinGecko rate, and either
  can be copied into the plan's "already set aside" in one tap.
- Addresses are validated client-side (32–44 base58 characters) before the
  calls, and RPC errors are shown in plain language.
- Strictly read-only: no wallet connection, no signatures, no transactions.

## Run it locally

The page imports `logic.mjs` as an ES module, so serve it over HTTP rather
than opening it via `file://` (module imports are blocked there):

```bash
cd familystable-planner
python3 -m http.server 8000
# open http://localhost:8000
```

The same static files work as-is on GitHub Pages. No build step, no
dependencies, no environment variables required.

## Tests

Pure calculation logic lives in `logic.mjs` (single source of truth, imported
by the page) and is covered by Node's built-in test runner — needed tokens,
gap/surplus, progress, scenarios, verdict, need breakdown, savings pace
(covered / due-today / overdue / on-track), USDC-vs-SOL comparison, sparkline
scaling, and SPL balance parsing:

```bash
node --test test/logic.test.mjs
# 16 tests, all passing
```

## Project layout

```
index.html            Single-file English UI (imports logic.mjs)
logic.mjs             Pure calc functions (targets, pace, comparison, sparkline, SPL parse)
test/logic.test.mjs   node:test suite (16 tests)
screenshots/          App screenshots (demo rates clearly labeled in-frame)
.env.example          Explains why no key is needed or embedded
LICENSE               MIT
```

## Status

Ready to submit: app, tests, screenshots, and README are complete. The
screenshots were captured in a sandboxed environment without egress to
CoinGecko/Solana, so they honestly show the labeled demo-rate fallback; the
same build loads live CoinGecko prices and the 7-day chart when online
(verify the "Live · CoinGecko" badge after publishing, and retake the
screenshots live if time allows). Remaining steps are publishing only —
public GitHub repo + GitHub Pages (then replace the two placeholders at the
top of this README), demo video (≤ 3 minutes), build-in-public post, and the
Superteam submission form.

Data by CoinGecko. Planning tool only — no custody, no transactions, not
financial advice.
