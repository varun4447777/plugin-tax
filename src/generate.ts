/**
 * One self-contained page per qualified prospect.
 *
 * Zero network requests — no fonts, no scripts, no images fetched. The page
 * opens from file://, survives being emailed as an attachment, and renders on
 * a phone on bad wifi. Same build discipline as the rest of my work: if it
 * needs the network to say something true, it can't be trusted to say it.
 *
 * The page argues the merchant's own numbers back at them. It never invents
 * one, and it says so on the page.
 */

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import type { Score } from './score.js'

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
const slug = (d: string) => d.replace(/^www\./, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase()
const money = (n: number) => `$${n % 1 === 0 ? n : n.toFixed(2)}`

function page(s: Score, generatedOn: string): string {
  const brand = s.domain.replace(/^www\./, '')
  const native = s.replaceable.filter(a => a.replaces === 'native')
  const partial = s.replaceable.filter(a => a.replaces === 'partial')
  const overlap = native.length + partial.length

  const row = (a: (typeof s.replaceable)[number], kind: string) => `
      <tr>
        <td class="app">${esc(a.name)}<span class="cat">${esc(a.category)}</span></td>
        <td class="price">${a.pricing === 'published' ? money(a.floorUsd) : `<span class="np">${a.pricing === 'free' ? 'free' : 'not published'}</span>`}</td>
        <td class="verdict ${kind}">${kind === 'native' ? 'Built in' : kind === 'partial' ? 'Mostly built in' : 'Keep'}</td>
      </tr>`

  return `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(brand)} — what you're paying for apps</title>
<style>
  :root{
    --bg:#fbfaf8; --card:#fff; --ink:#14100c; --mut:#6b6257; --line:#e8e2d9;
    --accent:#1c5d4a; --warn:#8a5a12; --rule:#d8cfc2;
  }
  @media (prefers-color-scheme:dark){:root{
    --bg:#12100e; --card:#1a1714; --ink:#f3efe9; --mut:#a49a8c; --line:#2c2722;
    --accent:#6dc4a5; --warn:#d9a441; --rule:#332d26;
  }}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--ink);
    font:16px/1.6 ui-sans-serif,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
    -webkit-text-size-adjust:100%}
  .wrap{max-width:660px;margin:0 auto;padding:44px 22px 72px}
  .eyebrow{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:0 0 14px}
  h1{font-size:clamp(26px,5.2vw,36px);line-height:1.18;margin:0 0 16px;letter-spacing:-.02em;font-weight:650}
  h1 em{font-style:normal;color:var(--accent)}
  .lede{color:var(--mut);margin:0 0 34px;font-size:17px}
  .figure{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:26px;margin:0 0 26px}
  .figure p.big{font-size:clamp(34px,8vw,52px);font-weight:680;letter-spacing:-.03em;
    line-height:1;margin:0 0 10px;color:var(--ink)}
  .figure p.big small{font-size:.32em;font-weight:500;color:var(--mut);letter-spacing:0}
  .figure p{margin:0;color:var(--mut);font-size:14.5px}
  table{width:100%;border-collapse:collapse;margin:0 0 8px}
  caption{text-align:left;font-size:13px;letter-spacing:.1em;text-transform:uppercase;
    color:var(--mut);padding:22px 0 10px}
  th{text-align:left;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);
    font-weight:600;padding:0 0 8px;border-bottom:1px solid var(--rule)}
  td{padding:11px 0;border-bottom:1px solid var(--line);vertical-align:top}
  .app{font-weight:560}
  .cat{display:block;font-weight:400;font-size:12.5px;color:var(--mut);margin-top:2px}
  .price{width:104px;font-variant-numeric:tabular-nums;color:var(--mut)}
  .np{font-size:13px;font-style:italic}
  .verdict{width:132px;font-size:13.5px;font-weight:560;text-align:right}
  .verdict.native{color:var(--accent)}
  .verdict.partial{color:var(--warn)}
  .verdict.keep{color:var(--mut);font-weight:400}
  .note{font-size:13.5px;color:var(--mut);border-left:2px solid var(--rule);padding:2px 0 2px 14px;margin:26px 0}
  footer{margin-top:44px;padding-top:20px;border-top:1px solid var(--line);
    font-size:12.5px;color:var(--mut)}
  footer code{font-size:12px}
</style>
<div class="wrap">
  <p class="eyebrow">Prepared for ${esc(brand)}</p>
  <h1>You're running ${s.appCount} app${s.appCount === 1 ? '' : 's'}.<br><em>${overlap === s.appCount ? `All ${overlap}` : overlap} of them ${overlap === 1 ? 'is' : 'are'} already in Amboras.</em></h1>
  <p class="lede">Read straight off your live storefront on ${esc(generatedOn)} — no login, no survey, nothing you had to tell us.</p>

  <div class="figure">
    <p class="big">${money(s.replaceableFloorUsd)}<small> / month, at minimum</small></p>
    <p>What the overlapping apps cost at their <em>cheapest published tier</em>. Your real bill is almost certainly higher — this is the floor, not an estimate.</p>
  </div>

  <table>
    <caption>The overlap</caption>
    <thead><tr><th>App</th><th>Floor</th><th>In Amboras</th></tr></thead>
    <tbody>${native.map(a => row(a, 'native')).join('')}${partial.map(a => row(a, 'partial')).join('')}</tbody>
  </table>
  ${partial.length ? `<p class="note">${partial.map(a => `<strong>${esc(a.name)}</strong> — ${esc(a.note ?? '')}`).join('<br>')}</p>` : ''}
  ${s.replaceable.filter(a => a.floorNote).length ? `<p class="note">${s.replaceable.filter(a => a.floorNote).map(a => `<strong>${esc(a.name)}</strong> — ${esc(a.floorNote!)}`).join('<br><br>')}</p>` : ''}

  ${s.remaining.length ? `
  <table>
    <caption>What you'd keep</caption>
    <thead><tr><th>App</th><th>Floor</th><th>In Amboras</th></tr></thead>
    <tbody>${s.remaining.map(a => row(a, 'keep')).join('')}</tbody>
  </table>
  <p class="note">Amboras doesn't replace these, and pretending otherwise would waste your time. They keep running alongside.</p>` : ''}

  ${s.unpriced.length ? `<p class="note">${s.unpriced.map(a => esc(a.name)).join(' and ')} ${s.unpriced.length > 1 ? 'do' : 'does'} not publish pricing, so ${s.unpriced.length > 1 ? 'they add' : 'it adds'} nothing to the figure above — even though you're paying for ${s.unpriced.length > 1 ? 'them' : 'it'}.</p>` : ''}

  <footer>
    Detected from ${s.pagesRead.map(p => `<code>${esc(p)}</code>`).join(' and ')} on ${esc(generatedOn)}.
    Prices are each vendor's lowest published plan, checked 2026-08-31, and drift.
    Nothing here was estimated, modelled or inferred — if we couldn't source a number, we left it out and said so.
  </footer>
</div>
`
}

export function generatePages(minFit = 40) {
  const results: Score[] = JSON.parse(readFileSync('data/results.json', 'utf8'))
  const qualified = results
    .filter(r => r.status === 'ok' && r.fit >= minFit)
    .sort((a, b) => b.fit - a.fit)

  rmSync('out', { recursive: true, force: true })
  mkdirSync('out', { recursive: true })

  const generatedOn = new Date().toISOString().slice(0, 10)
  for (const s of qualified) writeFileSync(`out/${slug(s.domain)}.html`, page(s, generatedOn))

  const index = `<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>plugin-tax — ${qualified.length} qualified prospects</title>
<style>
 :root{--bg:#fbfaf8;--ink:#14100c;--mut:#6b6257;--line:#e8e2d9;--accent:#1c5d4a}
 @media(prefers-color-scheme:dark){:root{--bg:#12100e;--ink:#f3efe9;--mut:#a49a8c;--line:#2c2722;--accent:#6dc4a5}}
 body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 ui-sans-serif,-apple-system,"Segoe UI",Roboto,sans-serif}
 .wrap{max-width:760px;margin:0 auto;padding:44px 22px}
 h1{font-size:30px;letter-spacing:-.02em;margin:0 0 6px}
 p.sub{color:var(--mut);margin:0 0 30px}
 table{width:100%;border-collapse:collapse}
 th{text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--mut);padding-bottom:8px;border-bottom:1px solid var(--line)}
 td{padding:11px 0;border-bottom:1px solid var(--line)}
 td.n{font-variant-numeric:tabular-nums;text-align:right}
 a{color:var(--accent)}
</style>
<div class="wrap">
<h1>${qualified.length} qualified prospects</h1>
<p class="sub">Shopify stores running apps Amboras ships natively. Sorted by fit. Figures are floors.</p>
<table>
<thead><tr><th>Store</th><th class="n">Apps</th><th class="n">Replaceable / mo</th><th class="n">Fit</th></tr></thead>
<tbody>
${qualified.map(s => `<tr><td><a href="${slug(s.domain)}.html">${esc(s.domain)}</a></td><td class="n">${s.appCount}</td><td class="n">${money(s.replaceableFloorUsd)}</td><td class="n">${s.fit}</td></tr>`).join('\n')}
</tbody></table>
</div>`
  writeFileSync('out/index.html', index)

  const floor = qualified.reduce((n, r) => n + r.replaceableFloorUsd, 0)
  console.log(`wrote ${qualified.length} pages + index to out/`)
  console.log(`pipeline: ${money(Math.round(floor))}/mo replaceable spend across qualified prospects, floor`)
}
