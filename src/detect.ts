/**
 * Fetch a public storefront and fingerprint the Shopify apps running on it.
 *
 * Every result carries one of three states, and the third one is the point:
 *
 *   ok        — confirmed Shopify, apps enumerated
 *   not-shopify — fetched fine, no Shopify markers
 *   unknown   — we could not see the page well enough to say anything
 *
 * `unknown` exists because a bot-blocked or JS-only storefront returns a thin
 * shell, and a scanner that reports "0 apps" for a page it never actually read
 * is lying with a number. Bombas returns 33KB and no Shopify markers behind a
 * bot wall; the honest output there is "could not read", not "clean store".
 */

import { APPS, SHOPIFY_MARKERS, type AppDef } from './apps.js'

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 plugin-tax/0.1'

/** Below this, we assume we got a shell or a challenge page, not a storefront. */
const MIN_BYTES = 50_000

export type Status = 'ok' | 'not-shopify' | 'unknown'

export interface Detection {
  domain: string
  status: Status
  reason?: string
  bytes: number
  pagesRead: string[]
  apps: AppDef[]
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

export interface Fetched {
  /** HTTP status, or 0 when the request never completed. */
  http: number
  body: string | null
}

/**
 * Storefronts are routinely over 1MB and some origins are slow, so the timeout
 * is generous and transport errors get one retry.
 *
 * The 429 handling is the part that matters. Shopify's edge rate-limits by IP,
 * and an early version of this collapsed every non-200 into `null` — so a 429
 * came back as "unreadable storefront" when the truth was "you are going too
 * fast." Reporting our own impatience as a fact about someone else's store is
 * exactly the kind of confident wrong number this tool exists not to produce.
 * So: back off, retry, and if it still won't serve us, say `HTTP 429` out loud.
 */
async function get(url: string, timeoutMs = 30_000, attempt = 0): Promise<Fetched> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: ctl.signal,
      redirect: 'follow',
      headers: {
        'user-agent': UA,
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'accept-language': 'en-US,en;q=0.9',
        'upgrade-insecure-requests': '1',
      },
    })
    if (res.status === 429 && attempt < 2) {
      clearTimeout(t)
      await sleep(5_000 * (attempt + 1))
      return get(url, timeoutMs, attempt + 1)
    }
    if (!res.ok) return { http: res.status, body: null }
    return { http: res.status, body: await res.text() }
  } catch {
    if (attempt === 0) {
      clearTimeout(t)
      await sleep(1_500)
      return get(url, timeoutMs, 1)
    }
    return { http: 0, body: null }
  } finally {
    clearTimeout(t)
  }
}

/**
 * Find one product URL from the sitemap. Product pages load review widgets,
 * subscription selectors and upsell blocks that the homepage often does not,
 * so reading one roughly doubles what we can see.
 */
async function findProductUrl(origin: string): Promise<string | null> {
  const idx = (await get(`${origin}/sitemap.xml`, 10_000)).body
  if (!idx) return null
  const productMap = idx.match(/<loc>([^<]*sitemap_products[^<]*)<\/loc>/i)?.[1]
  if (!productMap) return null
  const map = (await get(productMap, 10_000)).body
  if (!map) return null
  const locs = [...map.matchAll(/<loc>([^<]+)<\/loc>/gi)]
    .map(m => m[1])
    .filter((u): u is string => Boolean(u))
  return locs.find(u => u.includes('/products/')) ?? null
}

function matchApps(html: string): AppDef[] {
  const hay = html.toLowerCase()
  return APPS.filter(app => app.fingerprints.some(f => hay.includes(f.toLowerCase())))
}

export async function detect(domain: string): Promise<Detection> {
  const origin = `https://${domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '')}`
  const pagesRead: string[] = []

  const res = await get(origin)
  const home = res.body
  if (home === null) {
    const reason = res.http === 429
      ? 'HTTP 429 after backing off twice — the origin is rate-limiting us, not a fact about the store'
      : res.http > 0 ? `HTTP ${res.http}` : 'connection failed or timed out'
    return { domain, status: 'unknown', reason, bytes: 0, pagesRead, apps: [] }
  }
  pagesRead.push('/')

  if (home.length < MIN_BYTES) {
    return {
      domain, status: 'unknown',
      reason: `only ${home.length} bytes returned — likely a bot challenge or JS-only shell, not the real storefront`,
      bytes: home.length, pagesRead, apps: [],
    }
  }

  const hay = home.toLowerCase()
  if (!SHOPIFY_MARKERS.some(m => hay.includes(m))) {
    return { domain, status: 'not-shopify', bytes: home.length, pagesRead, apps: [] }
  }

  let combined = home
  const pdp = await findProductUrl(origin)
  if (pdp) {
    const pdpHtml = (await get(pdp)).body
    if (pdpHtml) {
      combined += pdpHtml
      pagesRead.push(new URL(pdp).pathname)
    }
  }

  return { domain, status: 'ok', bytes: combined.length, pagesRead, apps: matchApps(combined) }
}
