#!/usr/bin/env node
/**
 * plugin-tax — find Shopify stores paying for apps Amboras ships natively.
 *
 *   npx tsx src/cli.ts scan data/seeds.txt        scan a list, write data/results.json
 *   npx tsx src/cli.ts pages                      generate one page per qualified prospect
 *   npx tsx src/cli.ts selftest                   prove the checks fire, no network
 *
 * Scanning is deliberately slow: 2 concurrent, 1s apart. These are strangers'
 * production storefronts and we are reading two pages each. Nothing here is
 * worth hammering someone's origin for.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { detect } from './detect.js'
import { score, type Score } from './score.js'
import { generatePages } from './generate.js'
import { selftest } from './selftest.js'

const CONCURRENCY = 2
const DELAY_MS = 3000
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

async function scan(seedFile: string) {
  const domains = readFileSync(seedFile, 'utf8')
    .split('\n').map(l => l.trim())
    .filter(l => l && !l.startsWith('#'))

  console.log(`scanning ${domains.length} domains (${CONCURRENCY} at a time, ${DELAY_MS}ms apart)\n`)
  const results: Score[] = []

  for (let i = 0; i < domains.length; i += CONCURRENCY) {
    const batch = domains.slice(i, i + CONCURRENCY)
    const scored = await Promise.all(batch.map(async d => score(await detect(d))))
    for (const s of scored) {
      results.push(s)
      const tag =
        s.status === 'ok' ? `fit ${String(s.fit).padStart(3)} · ${s.appCount} apps · $${s.replaceableFloorUsd}/mo replaceable`
        : s.status === 'not-shopify' ? 'not shopify'
        : `unknown — ${s.reason}`
      console.log(`  ${s.domain.padEnd(34)} ${tag}`)
    }
    if (i + CONCURRENCY < domains.length) await sleep(DELAY_MS)
  }

  mkdirSync('data', { recursive: true })
  writeFileSync('data/results.json', JSON.stringify(results, null, 2))

  const ok = results.filter(r => r.status === 'ok')
  const unknown = results.filter(r => r.status === 'unknown')
  const qualified = ok.filter(r => r.fit >= 40).sort((a, b) => b.fit - a.fit)

  console.log(`\n${'-'.repeat(64)}`)
  console.log(`read ${ok.length}/${results.length} · ${unknown.length} unreadable · ${qualified.length} qualified (fit >= 40)`)
  if (qualified.length) {
    const floor = qualified.reduce((n, r) => n + r.replaceableFloorUsd, 0)
    console.log(`qualified pipeline: $${Math.round(floor)}/mo replaceable spend, floor`)
  }
  console.log(`\nwrote data/results.json`)
}

const [, , cmd, arg] = process.argv

if (cmd === 'scan') await scan(arg ?? 'data/seeds.txt')
else if (cmd === 'pages') generatePages()
else if (cmd === 'selftest') selftest()
else {
  console.log('usage: plugin-tax <scan [seedfile] | pages | selftest>')
  process.exit(1)
}
