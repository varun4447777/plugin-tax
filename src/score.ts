/**
 * Turn a detected app stack into a prospect score.
 *
 * The number this produces is a FLOOR, and that is the whole design. Every app
 * is priced at its cheapest published tier; anything unpriceable contributes
 * zero. So "at least $284/month" is a figure a merchant opens their own billing
 * page and confirms — not a headline they dismiss as a sales estimate.
 *
 * A tool that inflates to look impressive gets checked once and discarded.
 */

import type { AppDef } from './apps.js'
import type { Detection } from './detect.js'

export interface Score {
  domain: string
  /** ISO date the storefront was actually read. Not the report date. */
  scannedOn: string
  status: Detection['status']
  reason?: string
  appCount: number
  /** Apps Amboras ships natively or partially. */
  replaceable: AppDef[]
  /** Apps Amboras does not cover. Shown so the pitch stays honest. */
  remaining: AppDef[]
  /** USD/month floor across replaceable apps only. */
  replaceableFloorUsd: number
  /** USD/month floor across the whole detected stack. */
  totalFloorUsd: number
  /** Apps detected but not priced — named, never silently dropped. */
  unpriced: AppDef[]
  /** 0-100. Rewards replaceable spend, not stack size. */
  fit: number
  pagesRead: string[]
}

const round = (n: number) => Math.round(n * 100) / 100

/**
 * Local calendar date, not UTC. `toISOString()` would stamp a scan run on the
 * morning of the 7th in IST as the 6th, and a tool whose entire claim is "this
 * is the date we actually read the page" should not be off by one against the
 * clock of the person running it.
 */
const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function score(d: Detection): Score {
  const base = {
    domain: d.domain, scannedOn: today(),
    status: d.status, reason: d.reason, pagesRead: d.pagesRead,
    appCount: d.apps.length, replaceable: [] as AppDef[], remaining: [] as AppDef[],
    replaceableFloorUsd: 0, totalFloorUsd: 0, unpriced: [] as AppDef[], fit: 0,
  }
  if (d.status !== 'ok') return base

  const replaceable = d.apps.filter(a => a.replaces !== 'none')
  const remaining = d.apps.filter(a => a.replaces === 'none')
  const unpriced = d.apps.filter(a => a.pricing === 'unknown')

  const sum = (list: AppDef[]) => round(list.reduce((n, a) => n + a.floorUsd, 0))
  const replaceableFloorUsd = sum(replaceable)
  const totalFloorUsd = sum(d.apps)

  // Fit is driven by replaceable spend, because that is the only number that
  // maps to a reason to switch. A store running eight apps Amboras cannot
  // replace is a bad prospect no matter how bloated it looks.
  //   $200+/mo replaceable  -> 60 pts (the pitch writes itself)
  //   3+ replaceable apps   -> 25 pts (consolidation story)
  //   native (not partial)  -> 15 pts (like-for-like, not "close enough")
  const spendPts = Math.min(60, (replaceableFloorUsd / 200) * 60)
  const countPts = Math.min(25, (replaceable.length / 3) * 25)
  const nativePts = Math.min(15, (replaceable.filter(a => a.replaces === 'native').length / 3) * 15)

  return {
    ...base,
    replaceable, remaining, unpriced,
    replaceableFloorUsd, totalFloorUsd,
    fit: Math.round(spendPts + countPts + nativePts),
  }
}
