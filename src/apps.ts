/**
 * The app catalogue: how to detect a Shopify app from a public storefront,
 * what its cheapest published plan costs, and whether Amboras ships that
 * capability natively.
 *
 * Two rules govern every price in this file, and they are the reason the
 * numbers can be trusted:
 *
 *   1. `floorUsd` is the CHEAPEST published paid tier, never a typical bill.
 *      Klaviyo at 50k contacts is not $45/mo. We say $45 anyway. Every
 *      estimate this tool produces is therefore a floor a merchant cannot
 *      argue with, not a headline they can dismiss.
 *
 *   2. Anything we cannot price is priced at 0 and marked `pricing: 'unknown'`.
 *      It still appears in the stack; it contributes nothing to the total.
 *      A number we cannot source is worse than no number.
 *
 * `checkedOn` is when a human last opened the pricing page. Prices drift;
 * a stale price that admits its age is honest, a stale price that doesn't is not.
 */

export type Category =
  | 'reviews' | 'email' | 'sms' | 'subscriptions' | 'upsell'
  | 'analytics' | 'helpdesk' | 'loyalty' | 'search' | 'page-builder'
  | 'wishlist' | 'logistics' | 'popups'

/** Does Amboras ship this capability as a first-party feature? */
export type Replacement = 'native' | 'partial' | 'none'

export interface AppDef {
  id: string
  name: string
  category: Category
  /** Cheapest published paid tier, USD/month. 0 when unknown or genuinely free. */
  floorUsd: number
  pricing: 'published' | 'unknown' | 'free'
  /** Why the floor is what it is, when the cheapest tier is restricted. */
  floorNote?: string
  /** Whether Amboras replaces this. `note` justifies anything not 'none'. */
  replaces: Replacement
  note?: string
  /** Case-insensitive substrings found in a storefront's rendered HTML. */
  fingerprints: string[]
  checkedOn: string
}

const D = '2026-08-31'

export const APPS: AppDef[] = [
  // ---- Reviews — Amboras ships a first-party reviews app -------------------
  { id: 'judgeme', name: 'Judge.me', category: 'reviews', floorUsd: 15, pricing: 'published',
    replaces: 'native', note: 'Amboras ships reviews first-party',
    fingerprints: ['judge.me', 'jdgm-widget', 'jdgm-rev'], checkedOn: D },
  { id: 'loox', name: 'Loox', category: 'reviews', floorUsd: 12.99, pricing: 'published',
    replaces: 'native', note: 'Amboras ships reviews first-party',
    fingerprints: ['loox.io'], checkedOn: D },
  { id: 'yotpo', name: 'Yotpo', category: 'reviews', floorUsd: 0, pricing: 'unknown',
    replaces: 'native', note: 'Amboras ships reviews first-party',
    floorNote: 'Entry pricing is reported between $15 and $79 depending on bundle; no single tier is verifiable from the vendor page',
    fingerprints: ['yotpo.com', 'yotpo.js'], checkedOn: D },
  { id: 'okendo', name: 'Okendo', category: 'reviews', floorUsd: 0, pricing: 'unknown',
    replaces: 'native', note: 'Amboras ships reviews first-party',
    floorNote: 'okendo.io/pricing bands by monthly order volume and shows no dollar figure — sales-led',
    fingerprints: ['okendo.io'], checkedOn: D },
  { id: 'stamped', name: 'Stamped.io', category: 'reviews', floorUsd: 23, pricing: 'published',
    replaces: 'native', note: 'Amboras ships reviews first-party',
    fingerprints: ['stamped.io'], checkedOn: D },

  // ---- Email / popups — Amboras ships marketing + transactional email ------
  { id: 'klaviyo', name: 'Klaviyo', category: 'email', floorUsd: 20, pricing: 'published',
    replaces: 'partial', note: 'Amboras ships marketing + transactional email; Klaviyo segmentation is deeper',
    fingerprints: ['klaviyo.com', 'klaviyo.js'], checkedOn: D },
  { id: 'privy', name: 'Privy', category: 'popups', floorUsd: 30, pricing: 'published',
    replaces: 'partial', note: 'Email capture overlaps Amboras email; popup builder does not',
    fingerprints: ['privy.com', 'privymktg'], checkedOn: D },
  { id: 'omnisend', name: 'Omnisend', category: 'email', floorUsd: 16, pricing: 'published',
    replaces: 'partial', note: 'Amboras ships marketing email',
    fingerprints: ['omnisend.com', 'omnisrc.com'], checkedOn: D },

  // ---- Subscriptions — Amboras ships subscriptions -------------------------
  { id: 'recharge', name: 'Recharge', category: 'subscriptions', floorUsd: 99, pricing: 'published',
    replaces: 'native', note: 'Amboras ships subscriptions first-party',
    floorNote: 'Starter is $25 but only for new Shopify merchants under 50 subscribers, so Standard ($99 + 1.25%) is the floor any real prospect can actually be on',
    fingerprints: ['rechargeapps.com', 'rechargecdn.com', 'recharge-theme'], checkedOn: D },
  { id: 'skio', name: 'Skio', category: 'subscriptions', floorUsd: 599, pricing: 'published',
    replaces: 'native', note: 'Amboras ships subscriptions first-party',
    floorNote: 'Scale is the only published plan: $599/mo flat, plus 1% + 20c per transaction',
    fingerprints: ['skio.com'], checkedOn: D },

  // ---- Upsell / bundles — Amboras ships bundles, upsells, cross-sells ------
  { id: 'rebuy', name: 'Rebuy', category: 'upsell', floorUsd: 0, pricing: 'unknown',
    replaces: 'native', note: 'Amboras ships bundles, upsells and cross-sells first-party',
    floorNote: 'Priced against GMV/order volume; the Shopify listing returns 404 and no flat tier is published',
    fingerprints: ['rebuyengine.com'], checkedOn: D },
  { id: 'bundler', name: 'Bundler', category: 'upsell', floorUsd: 6.99, pricing: 'published',
    replaces: 'native', note: 'Amboras ships bundles first-party',
    fingerprints: ['bundler.app'], checkedOn: D },
  { id: 'zipify', name: 'Zipify OCU', category: 'upsell', floorUsd: 35, pricing: 'published',
    replaces: 'native', note: 'Amboras ships post-purchase upsells (Grow tier and above)',
    fingerprints: ['zipify.com', 'zipifypages'], checkedOn: D },

  // ---- Page building — Amboras edits the storefront by prompt --------------
  { id: 'shogun', name: 'Shogun', category: 'page-builder', floorUsd: 39, pricing: 'published',
    replaces: 'native', note: 'Amboras edits layout and sections by prompt',
    fingerprints: ['getshogun.com', 'shogun-cdn'], checkedOn: D },
  { id: 'pagefly', name: 'PageFly', category: 'page-builder', floorUsd: 24, pricing: 'published',
    replaces: 'native', note: 'Amboras edits layout and sections by prompt',
    fingerprints: ['pagefly.io'], checkedOn: D },
  { id: 'gempages', name: 'GemPages', category: 'page-builder', floorUsd: 29, pricing: 'published',
    replaces: 'native', note: 'Amboras edits layout and sections by prompt',
    fingerprints: ['gempages.net'], checkedOn: D },

  // ---- Analytics — Amboras ships first-party analytics ---------------------
  { id: 'hotjar', name: 'Hotjar', category: 'analytics', floorUsd: 32, pricing: 'published',
    replaces: 'partial', note: 'Amboras ships sessions/funnels/revenue; session replay is not equivalent',
    fingerprints: ['hotjar.com', 'static.hotjar'], checkedOn: D },
  { id: 'luckyorange', name: 'Lucky Orange', category: 'analytics', floorUsd: 39, pricing: 'published',
    replaces: 'partial', note: 'Amboras ships first-party funnels; session replay is not equivalent',
    fingerprints: ['luckyorange.com', 'luckyorange.net'], checkedOn: D },
  { id: 'clarity', name: 'Microsoft Clarity', category: 'analytics', floorUsd: 0, pricing: 'free',
    replaces: 'partial', note: 'Free — counted in the stack, never in the total',
    fingerprints: ['clarity.ms'], checkedOn: D },
  { id: 'triplewhale', name: 'Triple Whale', category: 'analytics', floorUsd: 129, pricing: 'published',
    replaces: 'partial', note: 'Amboras ships first-party revenue analytics; multi-channel attribution is not equivalent',
    fingerprints: ['triplewhale.com'], checkedOn: D },

  // ---- Search ------------------------------------------------------------
  { id: 'searchanise', name: 'Searchanise', category: 'search', floorUsd: 19, pricing: 'published',
    replaces: 'none', fingerprints: ['searchanise.com', 'searchserverapi'], checkedOn: D },
  { id: 'boostcommerce', name: 'Boost AI Search', category: 'search', floorUsd: 29, pricing: 'published',
    replaces: 'none', fingerprints: ['boostcommerce.net'], checkedOn: D },

  // ---- Things Amboras does NOT replace ------------------------------------
  // Listed deliberately. A tool that only surfaces what we replace is a sales
  // deck; one that shows the whole stack is a targeting instrument.
  { id: 'gorgias', name: 'Gorgias', category: 'helpdesk', floorUsd: 10, pricing: 'published',
    replaces: 'none', fingerprints: ['gorgias.chat', 'gorgias.com'], checkedOn: D },
  { id: 'gladly', name: 'Gladly', category: 'helpdesk', floorUsd: 0, pricing: 'unknown',
    replaces: 'none', floorNote: 'Enterprise, quote-only — no public price', fingerprints: ['gladly.com', 'gladly.qa'], checkedOn: D },
  { id: 'tidio', name: 'Tidio', category: 'helpdesk', floorUsd: 29, pricing: 'published',
    replaces: 'none', fingerprints: ['tidio.co', 'tidiochat'], checkedOn: D },
  { id: 'zendesk', name: 'Zendesk', category: 'helpdesk', floorUsd: 25, pricing: 'published',
    replaces: 'none', fingerprints: ['zdassets.com', 'zendesk.com'], checkedOn: D },
  { id: 'smile', name: 'Smile.io', category: 'loyalty', floorUsd: 49, pricing: 'published',
    replaces: 'none', fingerprints: ['smile.io'], checkedOn: D },
  { id: 'yotporewards', name: 'Yotpo Loyalty', category: 'loyalty', floorUsd: 199, pricing: 'published',
    replaces: 'none', fingerprints: ['swellrewards', 'yotpo-loyalty'], checkedOn: D },
  { id: 'postscript', name: 'Postscript', category: 'sms', floorUsd: 100, pricing: 'published',
    replaces: 'none', fingerprints: ['postscript.io'], checkedOn: D },
  { id: 'attentive', name: 'Attentive', category: 'sms', floorUsd: 0, pricing: 'unknown',
    replaces: 'none', floorNote: 'Enterprise, quote-only — no public price',
    fingerprints: ['attentivemobile.com'], checkedOn: D },
  { id: 'swym', name: 'Swym', category: 'wishlist', floorUsd: 19.99, pricing: 'published',
    replaces: 'none', fingerprints: ['swymrelay.com', 'swym.it'], checkedOn: D },
  { id: 'zapiet', name: 'Zapiet', category: 'logistics', floorUsd: 29.99, pricing: 'published',
    replaces: 'none', fingerprints: ['zapiet.com'], checkedOn: D },
  { id: 'route', name: 'Route', category: 'logistics', floorUsd: 0, pricing: 'unknown',
    replaces: 'none', floorNote: 'Charged to the shopper at checkout, not billed to the merchant',
    fingerprints: ['routeapp.io', 'route.com'], checkedOn: D },
  { id: 'loop', name: 'Loop Returns', category: 'logistics', floorUsd: 155, pricing: 'published',
    replaces: 'none', fingerprints: ['loopreturns.com'], checkedOn: D },
]

/** Markers that a storefront is Shopify at all. */
export const SHOPIFY_MARKERS = ['cdn.shopify.com', '/cdn/shop/', 'shopify.theme', 'shopifycloud', 'myshopify.com']

export const byId = (id: string): AppDef | undefined => APPS.find(a => a.id === id)
