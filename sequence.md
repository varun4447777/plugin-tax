# Outbound sequence

Three touches. Written for the merchant, not for Amboras — the whole premise is
that we already did the work and they can check it in thirty seconds.

**Nothing here has been sent.** Merge fields come from `data/results.json`.

| Field | Source |
|---|---|
| `{{brand}}` | `domain`, minus `www.` |
| `{{app_count}}` | `appCount` |
| `{{overlap}}` | `replaceable.length` |
| `{{floor}}` | `replaceableFloorUsd` |
| `{{top_app}}` | most expensive `native` app |
| `{{page_url}}` | hosted `out/<slug>.html` |
| `{{kept}}` | first `remaining` app, or omit the clause |

---

## Touch 1 — day 0

**Subject:** `{{app_count}} apps on {{brand}}`

> Hi — I read {{brand}}'s storefront this morning and counted {{app_count}} apps
> running on it. {{overlap}} of them do things Amboras ships natively.
>
> At each vendor's *cheapest* published tier that's ${{floor}}/month. Your real
> bill is higher; I used the floor so you could check it rather than argue with it.
>
> One page, your numbers, nothing to fill in: {{page_url}}
>
> It also lists what we wouldn't replace — {{kept}} keeps running either way.
>
> Worth ten minutes?

Why it works: the subject is a fact about *their* store, not a pitch. The floor
framing pre-empts the "that's not what I pay" reflex. Naming what Amboras
*doesn't* replace in touch one is what separates this from every consolidation
email they delete.

---

## Touch 2 — day 4

**Subject:** `re: {{app_count}} apps on {{brand}}`

> Following up once.
>
> The part most people push back on is {{top_app}} — fair, replacing it is a real
> migration, not a toggle. Amboras imports products, customers, orders and your
> URL handles, and generates the 301 map so the SEO carries over. That's the part
> that usually decides whether a replatform is survivable.
>
> Your page's still up: {{page_url}}
>
> Happy to be told it's not a fit.

Why it works: it names the strongest objection before they do, and answers it
with the only thing that actually matters in a replatform — not losing rankings.

---

## Touch 3 — day 11

**Subject:** `closing the loop`

> Last one from me.
>
> If the app stack isn't costing you enough to be worth a move, that's a
> completely reasonable answer and I'd rather hear it than keep writing.
>
> If it's timing, tell me when and I'll come back then.
>
> Either way the page stays live: {{page_url}}

Why it works: a real exit. Gives permission to say no, which reliably surfaces
the "actually, next quarter" replies that touch 2 doesn't.

---

## Notes on running it

- **Warm the domain first.** A cold domain sending a personalized-link campaign
  lands in spam and burns the asset.
- **Send from a subdomain**, never the root — reputation damage stays contained.
- **Qualify at fit ≥ 40.** Below that the overlap is too thin for the copy to be
  true, and sending it anyway is how the floor framing loses its credibility.
- **Route replies to a human.** The reply-classification piece I built for our
  own campaigns handles the interested/meeting split and hands off; it drops in
  here, but only once someone owns the inbox.
