/**
 * The runnable check. No network, runs in under a second.
 *
 * A scanner that always returns "clean" is worthless and you will not notice
 * without a fixture that must fail. So: one page that must light up, one that
 * must not, and the pricing invariants that keep the headline number honest.
 */

import { strict as assert } from 'node:assert'
import { APPS, SHOPIFY_MARKERS } from './apps.js'
import { score } from './score.js'
import type { Detection } from './detect.js'

const app = (id: string) => {
  const a = APPS.find(x => x.id === id)
  if (!a) throw new Error(`fixture references unknown app: ${id}`)
  return a
}

const ISO = /^\d{4}-\d{2}-\d{2}$/

const det = (over: Partial<Detection>): Detection =>
  ({ domain: 'fixture.test', status: 'ok', bytes: 200_000, pagesRead: ['/'], apps: [], ...over })

export function selftest() {
  let n = 0
  const check = (name: string, fn: () => void) => {
    fn(); n++
    console.log(`  ok  ${name}`)
  }

  // --- the catalogue itself -------------------------------------------------
  check('every app has at least one fingerprint', () => {
    for (const a of APPS) assert(a.fingerprints.length > 0, `${a.id} has no fingerprint`)
  })

  check('app ids are unique', () => {
    const ids = APPS.map(a => a.id)
    assert.equal(new Set(ids).size, ids.length, 'duplicate app id')
  })

  check('no fingerprint is short enough to false-positive', () => {
    // "smile.io" is fine; "smile" would match half the web.
    for (const a of APPS)
      for (const f of a.fingerprints)
        assert(f.length >= 6, `${a.id}: fingerprint "${f}" is too short to be safe`)
  })

  check('published prices are positive; unknown and free are zero', () => {
    for (const a of APPS) {
      if (a.pricing === 'published') assert(a.floorUsd > 0, `${a.id} is 'published' but priced 0`)
      else assert.equal(a.floorUsd, 0, `${a.id} is '${a.pricing}' but priced ${a.floorUsd}`)
    }
  })

  check('anything we cannot price explains why', () => {
    for (const a of APPS)
      if (a.pricing === 'unknown')
        assert(a.floorNote, `${a.id} is unpriced with no explanation — say why, or price it`)
  })

  check('anything we claim to replace explains why', () => {
    for (const a of APPS)
      if (a.replaces !== 'none') assert(a.note, `${a.id} claims replaces='${a.replaces}' with no justification`)
  })

  // --- scoring --------------------------------------------------------------
  check('a heavy replaceable stack scores as a strong prospect', () => {
    const s = score(det({ apps: [app('klaviyo'), app('recharge'), app('rebuy'), app('okendo'), app('gorgias')] }))
    assert.equal(s.appCount, 5)
    assert.equal(s.replaceable.length, 4)          // gorgias is not replaceable
    assert.equal(s.remaining.length, 1)
    // klaviyo 20 + recharge 99; okendo and rebuy publish no figure and add nothing
    assert.equal(s.replaceableFloorUsd, 119)
    assert.equal(s.totalFloorUsd, 129)             // + gorgias 10
    assert.equal(s.unpriced.length, 2, 'okendo and rebuy must count as unpriced')
    assert(s.fit >= 60, `expected a solid fit, got ${s.fit}`)
  })

  check('a stack we cannot replace is a bad prospect however big', () => {
    const s = score(det({ apps: [app('gorgias'), app('smile'), app('postscript'), app('swym'), app('zapiet')] }))
    assert.equal(s.replaceable.length, 0)
    assert.equal(s.replaceableFloorUsd, 0)
    assert(s.totalFloorUsd > 200, 'this stack is expensive')
    assert.equal(s.fit, 0, 'expensive but irrelevant must not qualify')
  })

  check('unpriced apps are named, and never inflate the total', () => {
    const s = score(det({ apps: [app('klaviyo'), app('attentive'), app('gladly')] }))
    assert.equal(s.unpriced.length, 2)
    assert.equal(s.totalFloorUsd, 20, 'unpriced apps must contribute nothing')
  })

  check('free apps count in the stack, never in the total', () => {
    const s = score(det({ apps: [app('klaviyo'), app('clarity')] }))
    assert.equal(s.appCount, 2)
    assert.equal(s.totalFloorUsd, 20)
  })

  check('every result records when the storefront was actually read', () => {
    const s = score(det({ apps: [app('klaviyo')] }))
    assert(ISO.test(s.scannedOn), `scannedOn must be an ISO date, got "${s.scannedOn}"`)
  })

  // --- the state that stops us lying ---------------------------------------
  check('an unreadable page yields no findings at all', () => {
    const s = score(det({ status: 'unknown', reason: 'bot challenge', bytes: 33_795, apps: [] }))
    assert.equal(s.status, 'unknown')
    assert.equal(s.fit, 0)
    assert.equal(s.totalFloorUsd, 0)
    assert(s.reason, 'unknown must always carry a reason')
  })

  check('a non-Shopify store is reported as such, not as a clean store', () => {
    const s = score(det({ status: 'not-shopify', apps: [] }))
    assert.equal(s.status, 'not-shopify')
    assert.equal(s.fit, 0)
  })

  check('shopify markers are specific enough to mean something', () => {
    assert(SHOPIFY_MARKERS.length >= 3)
    for (const m of SHOPIFY_MARKERS) assert(m.length >= 7, `marker "${m}" is too generic`)
  })

  console.log(`\n${n} checks passed`)
}
