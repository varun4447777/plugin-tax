# plugin-tax

Find Shopify stores paying for apps [Amboras](https://www.amboras.com) ships
natively — then write each one a page built from its own numbers.

Amboras sells against "the plugin and agency tax." Finding the stores actually
paying it is still manual. This is that part: it reads a store's public
storefront, fingerprints the apps running on it, prices them at each vendor's
cheapest published tier, and scores the store on **replaceable spend** — not on
how bloated the stack looks.

```bash
npm install
npm test                        # 14 checks, no network, under a second
npm run scan data/seeds.txt     # → data/results.json
npm run pages                   # → out/<store>.html + out/index.html
```

---

## What one run produced

50 seed domains, scanned two at a time, 3s apart:

```
read 35/50 · 11 unreadable · 14 qualified (fit >= 40)
qualified pipeline: $1821/mo replaceable spend, floor
```

| Store | Apps | Replaceable / mo | Fit |
|---|---:|---:|---:|
| wildone.com | 5 | $619 | 100 |
| burlapandbarrel.com | 7 | $142 | 83 |
| magicspoon.com | 5 | $119 | 76 |
| beardbrand.com | 3 | $134 | 75 |
| hellotushy.com | 7 | $119 | 71 |

Every figure is checkable: open the store, view source, find the fingerprint.

Three runs a week apart returned the same fourteen qualified stores and the same
$1,821. Only the unreadable count moves (10–13) — whether a given origin answers
on a given afternoon is a fact about the network, not about the store, which is
exactly why those stores are reported unreadable rather than empty.

---

## The one rule: every number is a floor

Each app is priced at its **cheapest published tier** — Klaviyo at $20, even
though nobody with a real list pays $20. Anything a vendor doesn't publish —
Yotpo, Okendo, Rebuy, Attentive, Gladly, Route — is priced at **zero** and named
on the page anyway, so the merchant sees the app they're paying for *and* sees
that we refused to guess at what it costs.

So the headline is a number a merchant opens their own billing page and confirms.
Inflating it would make the pitch louder and the tool worthless the first time
anyone checked.

The first version of this catalogue said magicspoon.com was paying $287/month.
Every price was then verified against the vendor's own page, four turned out to
publish no figure at all, and the number became $119. **The lower one is the true
one.**

## The three states

`ok` · `not-shopify` · **`unknown`**

`unknown` is the one that matters. A bot-challenged storefront returns a thin
shell, and a scanner reporting "0 apps" for a page it never read is lying with a
number. So it says what went wrong instead:

```
haus.com   unknown — only 29070 bytes returned — likely a bot challenge
                     or JS-only shell, not the real storefront
poppi.com  unknown — connection failed or timed out
```

An early version collapsed every non-200 into "fetch failed", which meant an
HTTP 429 — *us*, scanning too fast — was reported as a fact about someone else's
store. It now backs off twice and, failing that, says so out loud:

```
deathwishcoffee.com  unknown — HTTP 429 after backing off twice — the origin is
                               rate-limiting us, not a fact about the store
```

## Scoring

Fit is driven by **replaceable** spend, because that's the only figure that maps
to a reason to switch. A store running five apps Amboras can't replace scores 0
however expensive the stack — there's a test for exactly that.

```
$200+/mo replaceable    → 60 pts
3+ replaceable apps     → 25 pts
native (not "partial")  → 15 pts
```

`native` and `partial` stay separate deliberately. Amboras replaces Judge.me
outright; it does not replace Klaviyo's segmentation. The generated page says
which is which — overselling the overlap is how a migration pitch dies in week
two rather than at the top of the funnel.

## Provenance

Each result records `scannedOn` — the day the storefront was actually read — and
the generated page cites that, never the day the page was written. An earlier
version cited the render date, so regenerating week-old results would have
claimed a fresh scan. It also used `toISOString()`, which stamps a scan run on
the morning of the 7th in IST as the 6th. Both fixed; there's a test on the
first.

## Crawl behaviour

Two concurrent, 3s between batches, one retry on transport error, exponential
backoff on 429, 30s timeout. These are strangers' production storefronts and
nothing here is worth hammering an origin for. Reads `/` plus one product page
from the sitemap — PDPs load review widgets and subscription selectors the
homepage often doesn't, which roughly doubles what's visible.

## The generated page

One self-contained HTML file per prospect. Zero network requests — no fonts, no
scripts, no remote images. Opens from `file://`, survives being emailed as an
attachment, renders on a phone on bad wifi. Light and dark.

It shows the overlap, the floor, **and what Amboras wouldn't replace** — the
section that makes the rest of it credible.

---

## What building it caught

Six real defects, four of them caught by the tool's own checks. Listed because
the catches are more interesting than the code:

| # | Defect | Found by |
|---|---|---|
| 1 | `jdgm` — a 4-character fingerprint that would match half the web | `npm test`, first run |
| 2 | HTTP 429 reported as "unreadable store" when it was our own rate limiting | reading the output |
| 3 | Four app prices wrong; Yotpo, Okendo and Rebuy publish no figure at all | verifying every price by hand |
| 4 | Gladly, Attentive and Route unpriced with no stated reason | `npm test`, after adding the rule |
| 5 | Page citing the render date as the scan date | reviewing provenance |
| 6 | `toISOString()` off-by-one against local time | comparing output to the clock |

Defect 3 halved the headline pipeline from $3,378 to $1,821.

## What this deliberately does not do

- **It does not send anything.** It writes pages and sequence copy, then stops.
  Running live outbound on a domain that hasn't asked risks someone else's
  reputation. `sequence.md` is ready; sending is a decision for whoever owns the
  domain.
- **No email enrichment.** Finding an owner's inbox is a separate, consent-shaped
  problem, and pretending otherwise would make this a scraper.
- **No headless browser.** Fingerprints live in server-rendered HTML. Playwright
  would triple the runtime to catch a handful of JS-injected widgets. Wrong trade
  today.
- **No detection beyond fingerprints.** Version numbers, plan tiers and seat
  counts aren't in public HTML. We'd have to guess, so we don't.
- **No database.** Fifty domains and a JSON file.

## Adding an app to the catalogue

One entry in [`src/apps.ts`](src/apps.ts). `npm test` fails if the fingerprint is
under six characters, if a `published` price is zero, if you mark something
unpriced without saying why, or if you claim Amboras replaces something without
justifying it.

```ts
{ id: 'loox', name: 'Loox', category: 'reviews', floorUsd: 12.99,
  pricing: 'published', replaces: 'native',
  note: 'Amboras ships reviews first-party',
  fingerprints: ['loox.io'], checkedOn: '2026-08-31' },
```

Prices drift. `checkedOn` is when a human last opened the pricing page — a stale
price that admits its age is honest; one that doesn't isn't.

## Layout

```
src/apps.ts       the catalogue: fingerprints, floors, what Amboras replaces
src/detect.ts     fetch a storefront, fingerprint it, or say why we couldn't
src/score.ts      replaceable spend, fit, and the scan date
src/generate.ts   one self-contained page per prospect
src/selftest.ts   14 checks, no network
src/cli.ts        scan · pages · selftest
sequence.md       the three-touch outbound copy, unsent
```

~715 lines. No framework, no database, nothing at runtime but Node.

---

Built with Claude Code — which, for a company running Claude-backed agents,
felt like the correct amount of on-brand.

Varun Seth · [github.com/varun4447777](https://github.com/varun4447777)
