# plugin-tax

Find Shopify stores paying for apps Amboras ships natively — then write each one
a page built from its own numbers.

Amboras sells against "the plugin and agency tax." This turns that positioning
into a targeting instrument: it reads a store's public storefront, fingerprints
the apps running on it, prices them at each vendor's cheapest published tier, and
scores the store on **replaceable spend** — not on how bloated it looks.

```bash
npm install
npm test                        # 14 checks, no network, under a second
npm run scan data/seeds.txt     # → data/results.json
npm run pages                   # → out/<store>.html + out/index.html
```

## What one run produced

50 seed domains, scanned 2-at-a-time 3s apart:

```
read 35/50 · 11 unreadable · 14 qualified (fit >= 40)
qualified pipeline: $1821/mo replaceable spend, floor
```

Three runs across a week returned the same 14 qualified stores and the same
$1821. Only the unreadable count moves (10-13), because whether a given origin
answers on a given afternoon is a fact about the network, not about the store —
which is why those stores are reported as unreadable rather than as empty.

| Store | Apps | Replaceable / mo | Fit |
|---|---:|---:|---:|
| wildone.com | 5 | $619 | 100 |
| burlapandbarrel.com | 7 | $142 | 83 |
| magicspoon.com | 5 | $119 | 76 |
| beardbrand.com | 3 | $134 | 75 |
| hellotushy.com | 7 | $119 | 71 |

Every figure is checkable. Open the store, view source, find the fingerprint.

These numbers used to be roughly twice as high. Every app price was then verified
against the vendor's own page, and four — Yotpo, Okendo, Rebuy, Attentive — turned
out to publish no figure at all. They are now unpriced and contribute nothing, which
is why magicspoon.com reads $119 rather than $287. The lower number is the true one.

## The one rule

**Every number is a floor.** Each app is priced at its *cheapest published tier*
— Klaviyo at $20 even though nobody with a real list pays $20. Anything a vendor
doesn't publish — Yotpo, Okendo, Rebuy, Attentive, Gladly, Route — is priced at
zero and named on the page anyway, so the merchant sees the app they're paying
for *and* sees that we refused to guess at what it costs.

So the headline is a number the merchant opens their own billing page and
confirms. Inflating it would make the pitch louder and the tool worthless the
first time someone checked.

## The three states

`ok` · `not-shopify` · **`unknown`**

`unknown` is the one that matters. A bot-challenged storefront returns a thin
shell, and a scanner that reports "0 apps" for a page it never read is lying with
a number. So the tool says what went wrong instead:

```
haus.com        unknown — only 29070 bytes returned — likely a bot challenge
                          or JS-only shell, not the real storefront
poppi.com       unknown — connection failed or timed out
```

An early version collapsed every non-200 into "fetch failed", which meant an
HTTP 429 — *us* scanning too fast — was reported as a fact about someone else's
store. It now backs off twice and, if it still can't read the page, says so:

```
deathwishcoffee.com  unknown — HTTP 429 after backing off twice — the origin is
                               rate-limiting us, not a fact about the store
```

11 of 50 came back unreadable on this run. That number is in the output on purpose.

## Scoring

Fit is driven by **replaceable** spend, because that's the only figure that maps
to a reason to switch. A store running five apps Amboras can't replace scores 0
no matter how expensive the stack — there's a test for exactly that.

```
$200+/mo replaceable   → 60 pts
3+ replaceable apps     → 25 pts
native (not "partial")  → 15 pts
```

`native` and `partial` are kept apart deliberately. Amboras replaces Judge.me
outright; it does not replace Klaviyo's segmentation. The generated page says
which is which, because overselling the overlap is how a migration pitch dies in
week two rather than at the top of the funnel.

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

It shows the overlap, the floor, **and what Amboras wouldn't replace**, which is
the section that makes the rest of it credible.

## What this deliberately does not do

- **It does not send anything.** It writes pages and sequence copy and stops.
  Running live outbound on behalf of a company that hasn't asked would risk
  their domain reputation. The sequence in `sequence.md` is ready; sending is a
  decision for whoever owns the domain.
- **No email-address enrichment.** Finding the owner's inbox is a separate,
  consent-shaped problem and pretending otherwise would make this a scraper.
- **No headless browser.** Fingerprints live in server-rendered HTML. Adding
  Playwright would triple the runtime to catch a handful of JS-injected widgets.
  Wrong trade today.
- **No app-detection beyond fingerprints.** Version numbers, plan tiers and seat
  counts aren't in public HTML. We'd have to guess, so we don't.
- **No database.** 50 domains and a JSON file.

## Adding a store to the catalogue

One entry in `src/apps.ts`. `npm test` fails if the fingerprint is under six
characters (`jdgm` was caught this way on the first run), if a `published` price
is zero, if you mark something unpriced without saying why (this caught Gladly,
Attentive and Route), or if you claim Amboras replaces something without
justifying it.

```ts
{ id: 'loox', name: 'Loox', category: 'reviews', floorUsd: 12.99,
  pricing: 'published', replaces: 'native',
  note: 'Amboras ships reviews first-party',
  fingerprints: ['loox.io'], checkedOn: '2026-08-31' },
```

Prices drift. `checkedOn` is when a human last opened the pricing page — a stale
price that admits its age is honest; one that doesn't isn't.

The same rule governs dates. Each result records `scannedOn` — the day the
storefront was actually read — and the generated page cites that, not the day the
page was written. An earlier version cited the render date, so regenerating
week-old data would have claimed a fresh scan. It also used `toISOString()`,
which stamps a scan run on the morning of the 7th in IST as the 6th. Both fixed;
there's a test on the first.

---

Built by Varun Seth · [github.com/varun4447777](https://github.com/varun4447777)
