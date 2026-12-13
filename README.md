# FamilyStable Planner

**How much USDC or SOL does a family actually need this month — and how much
should be set aside each week to be ready in time?**

FamilyStable Planner turns a monthly family need in Indonesian rupiah (IDR)
into one calm, plain-language answer: a token target, a coverage verdict, and
a weekly savings pace toward the due date. It is designed for people who are
new to crypto — no trading terminal, no jargon, and no wallet connection
required.

- **Live app:** https://agungwidodo42.github.io/familystable-planner/
- **Demo:** https://x.com/agungwidodo42/status/2131737596963479718
- **Repository:** https://github.com/agungwidodo42/familystable-planner
- **Built for:** Long Tail Hackathon (Superteam × CoinGecko), Consumer Apps track
- **Status:** Live and submitted

> **Honest scope:** FamilyStable Planner is a planning tool only. It does not
> hold funds, connect to a wallet for signing, send transactions, or provide
> financial advice. Token prices can change, a safety buffer cannot remove
> market risk, and no income or outcome is promised.

![Planner: monthly need breakdown and live price card](screenshots/01-planner.png)

## The problem

Many people support parents or other family members with a predictable monthly
amount for medicine, groceries, utilities, and daily care. If they are
considering USDC or SOL for part of that support, the practical questions are
not “What is the chart doing?” but:

1. How many tokens cover this month’s need in rupiah?
2. How close am I already?
3. How much should I set aside each week before the due date?
4. What happens to the target if the token price moves?

FamilyStable Planner answers those questions on one mobile-first screen.

## Try it in under a minute

1. Open the [live app](https://agungwidodo42.github.io/familystable-planner/).
2. Enter the monthly family need in IDR, or build it from medicine & care,
   groceries, utilities & bills, and other costs.
3. Choose a due date, USDC or SOL, the amount already set aside, and a safety
   buffer.
4. Read the coverage verdict and the weekly/daily savings pace.
5. Optionally compare USDC and SOL side by side, review price scenarios, or
   paste a public Solana address for a read-only balance check.

No account, wallet connection, signature, or transaction is required.

## Features

### Monthly family plan

- Quick presets for Rp1.5M, Rp3M, and Rp5M, or a detailed breakdown for
  medicine & care, groceries, utilities & bills, and other needs.
- Due date, USDC/SOL selection, amount already set aside, and a 0–15% safety
  buffer (7% by default).
- The plan is saved in the browser’s `localStorage` and restored on reload.
- A shareable plan link contains amounts and settings only — no wallet
  address, API key, or other credential.

### Live CoinGecko prices and 7-day context

- Live USDC and SOL prices in IDR, with 24-hour change.
- A 7-day CoinGecko price chart with change, low, and high, so a first-time
  user can see that USDC usually moves little while SOL can move much more.
- If CoinGecko is offline or rate-limited, the app switches to clearly
  labelled demo rates and marks the chart unavailable. Demo data is never
  presented as live.

### Coverage verdict and savings pace

- One plain-language verdict, such as “You’re 62% covered for this month’s
  plan.”
- Target including buffer, amount already set aside, and the remaining gap or
  surplus in both tokens and rupiah.
- A weekly and daily set-aside pace based on the due date, including honest
  covered, due-today, and overdue states.

### USDC vs. SOL, without the trading terminal

- The same family need and buffer priced in both USDC and SOL.
- Still-to-save amounts account for the rupiah value already set aside.
- A downside comparison shows how the target changes if either price falls
  10%.
- Switching tokens preserves the rupiah value already set aside.

### Price scenarios

- Targets if the selected token price falls 10%, stays unchanged, or rises
  10% before the due date.
- Plain-language warnings explain that SOL can move substantially in either
  direction and that a buffer reduces, but does not eliminate, shortfall risk.

### Read-only Solana balance check

- Paste a public Solana address to read its SOL and USDC (SPL) balances.
- Balances are valued in IDR using the current CoinGecko rate.
- Either balance can be copied into “already set aside” with one tap.
- The check is strictly read-only: no wallet connection, signature, approval,
  or transaction.

### Share and remember

- Copy a plain-text plan summary.
- Download a share-card PNG with the verdict, target, weekly pace, coverage,
  and live/demo price label.
- Copy a shareable plan link.
- Download an `.ics` calendar reminder for the due date, with a reminder
  three days beforehand.

![Coverage verdict, weekly savings pace, and USDC vs. SOL comparison](screenshots/02-verdict-pace-compare.png)

![Mobile-first FamilyStable Planner layout](screenshots/03-mobile.png)

![Read-only Solana SOL and USDC balance check](screenshots/04-solana-readonly.png)

## How CoinGecko is used

CoinGecko data drives every target, pace, comparison, and scenario in the
planner:

- **Live prices:** `GET https://api.coingecko.com/api/v3/simple/price` with
  `ids=usd-coin,solana`, `vs_currencies=idr,usd`, and
  `include_24hr_change=true`. The IDR price determines the token target; the
  24-hour change is displayed beside it.
- **7-day history:** `GET https://api.coingecko.com/api/v3/coins/{id}/market_chart`
  with `vs_currency=idr&days=7` for the selected token. The response is
  downsampled and rendered as an SVG sparkline with 7-day change, low, and
  high.
- **Honest fallback:** network failures, HTTP errors, or rate limits switch
  the interface to clearly labelled demo rates and an unavailable-chart note.
- **Optional visitor key:** a visitor may paste their own CoinGecko API key
  to reduce rate limits. It is stored only in that visitor’s browser
  `localStorage` and sent only to CoinGecko as the `x-cg-demo-api-key` header.
  No API key is embedded in this repository.

## How Solana is used

- **SOL balance:** JSON-RPC `getBalance` against the public endpoint
  `https://api.mainnet-beta.solana.com`, converting lamports to SOL.
- **USDC balance:** JSON-RPC `getTokenAccountsByOwner` for the Circle USDC
  mint `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, using `jsonParsed`
  encoding and summing `uiAmount` across the owner’s USDC token accounts.
- Addresses are validated client-side before the RPC calls, and errors are
  explained in plain language.
- The Solana integration is read-only by design. It cannot move funds.

## Privacy and safety boundaries

- No custody, wallet signing, approvals, swaps, or transactions.
- No account or personal profile is required.
- Plan settings remain in the visitor’s browser unless the visitor chooses to
  copy or share them.
- A public Solana address is sent to the public Solana RPC only when the
  visitor explicitly runs the balance check.
- An optional CoinGecko key remains in the visitor’s browser and is never
  included in share links or share cards.
- Prices and scenarios are estimates for planning, not financial advice or a
  guarantee that the target will still cover the need on the due date.

## Run locally

The page imports `logic.mjs` as an ES module, so serve the folder over HTTP
instead of opening it with `file://`:

```bash
git clone https://github.com/agungwidodo42/familystable-planner.git
cd familystable-planner
python3 -m http.server 8000
# Open http://localhost:8000
```

There is no build step, dependency installation, or required environment
variable. The same static files are deployed with GitHub Pages.

## Tests

The calculation logic is isolated in `logic.mjs` and covered by Node’s
built-in test runner. The suite checks token targets, gaps and surpluses,
coverage progress, price scenarios, verdicts, need breakdowns, savings pace,
USDC-vs.-SOL comparison, sparkline scaling, and SPL balance parsing.

```bash
node --test test/logic.test.mjs
# 16 tests, all passing
```

## Project layout

```text
index.html              Mobile-first English interface
logic.mjs               Pure planning calculations and parsing helpers
test/logic.test.mjs     Node test suite (16 tests)
screenshots/            Product screenshots
.env.example            Explains why no API key is embedded
LICENSE                 MIT
```

## Limitations

- CoinGecko’s public endpoints can be rate-limited; the app labels demo-rate
  fallback clearly when live data is unavailable.
- The public Solana RPC can be busy or unavailable, in which case the
  read-only balance check reports an error instead of inventing a balance.
- The planner estimates a token target from current prices. It does not buy,
  sell, transfer, or guarantee the future rupiah value of USDC or SOL.
- Screenshots may show the labelled demo-rate state; the live app displays a
  “Live · CoinGecko” badge when current CoinGecko data is available.

## License

MIT. Market data by CoinGecko.
