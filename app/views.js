// HTML for each page, built from the deal data. Every value is escaped before it goes into the
// page. Discounts and savings are computed from price and was, so the numbers on screen always
// add up. Verdict tiers: 50%+ DEEP CUT, 40-49% STRONG DEAL, 30-39% SOLID DEAL, 20-29% GOOD DEAL,
// under 20% MODEST CUT.

import { CHECKED_DAY, SALE_WINDOW, compareNotes } from './data.js';

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
const savings = (d) => d.was - d.price;
const checkedTime = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
const verdictClass = (d) => d.verdict.toLowerCase().replace(/ /g, '-');

export function categories(deals) {
  return [...new Set(deals.map((d) => d.category))].sort();
}

export function stores(deals) {
  return [...new Set(deals.map((d) => d.store))].sort();
}

export function applyFilters(deals, f) {
  const q = (f.q || '').trim().toLowerCase();
  let shown = deals.filter(
    (d) =>
      (f.category === 'all' || d.category === f.category) &&
      (f.store === 'all' || d.store === f.store) &&
      percentOff(d) >= (f.min || 0) &&
      (q === '' || `${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)),
  );
  if (f.sort === 'savings') shown = [...shown].sort((a, b) => savings(b) - savings(a));
  else if (f.sort === 'price') shown = [...shown].sort((a, b) => a.price - b.price);
  else shown = [...shown].sort((a, b) => percentOff(b) - percentOff(a));
  return shown;
}

function verdictPill(d) {
  return `<span class="verdict ${verdictClass(d)}">${escape(d.verdict)}</span>`;
}

function card(d) {
  return `<li class="card">
  <a class="card-title" href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a>
  <p class="card-meta"><span class="store">${escape(d.store)}</span> &middot; ${escape(d.category)}</p>
  <p class="card-price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
  <p class="card-save">You save ${usd(savings(d))} ${verdictPill(d)}</p>
  <p class="card-check">Checked ${checkedTime(d.checked)} &middot; ${escape(d.source)}</p>
  <p class="card-actions"><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">View at ${escape(d.store)} &rarr;</a>
  <a class="btn ghost" href="#/deal/${encodeURIComponent(d.id)}">Why this is a deal</a></p>
</li>`;
}

export function rows(deals) {
  if (deals.length === 0)
    return '<li class="empty">No deal matches these filters. <a href="#/">Clear all filters</a> and see the full list.</li>';
  return deals.map(card).join('');
}

function filterBar(f, deals) {
  const catOptions = ['all', ...categories(deals)]
    .map((c) => `<option value="${escape(c)}"${f.category === c ? ' selected' : ''}>${c === 'all' ? 'All categories' : escape(c)}</option>`)
    .join('');
  const storeOptions = ['all', ...stores(deals)]
    .map((s) => `<option value="${escape(s)}"${f.store === s ? ' selected' : ''}>${s === 'all' ? 'All stores' : escape(s)}</option>`)
    .join('');
  const minOptions = [0, 20, 30, 40, 50]
    .map((m) => `<option value="${m}"${f.min === m ? ' selected' : ''}>${m === 0 ? 'Any discount' : `${m}% off or more`}</option>`)
    .join('');
  const sortOptions = [
    ['discount', 'Biggest discount first'],
    ['savings', 'Biggest saving first'],
    ['price', 'Lowest price first'],
  ]
    .map(([v, label]) => `<option value="${v}"${f.sort === v ? ' selected' : ''}>${label}</option>`)
    .join('');
  return `<form class="filters" id="filters" action="#/" onsubmit="return false">
  <label>Search <input type="search" id="q" value="${escape(f.q || '')}" placeholder="Headphones, TV, Dyson&hellip;" autocomplete="off"></label>
  <label>Category <select id="category">${catOptions}</select></label>
  <label>Store <select id="store">${storeOptions}</select></label>
  <label>Discount <select id="min">${minOptions}</select></label>
  <label>Sort <select id="sort">${sortOptions}</select></label>
  <button type="button" class="btn ghost reset" id="reset-filters">Clear filters</button>
</form>`;
}

function compareSection() {
  const blocks = compareNotes
    .map((c) => {
      const cheapest = Math.min(...c.prices.map((p) => p.price));
      const cells = c.prices
        .map(
          (p) =>
            `<tr><td>${escape(p.store)}</td><td class="${p.price === cheapest ? 'cheapest' : ''}">${usd(p.price)}${p.price === cheapest ? ' &larr; cheapest' : ''}</td></tr>`,
        )
        .join('');
      return `<div class="compare-block"><h3>${escape(c.product)}</h3><table><tbody>${cells}</tbody></table></div>`;
    })
    .join('');
  return `<section class="compare"><h2>Same product, compared across stores</h2>
<p>Checked ${CHECKED_DAY}. The cheapest store for each product is marked.</p>${blocks}</section>`;
}

export function list(deals, f) {
  const shown = applyFilters(deals, f);
  const totalSave = shown.reduce((sum, d) => sum + savings(d), 0);
  const deepCuts = deals.filter((d) => percentOff(d) >= 50).length;
  return `<section class="hero">
  <h1>Black Friday deals, checked today</h1>
  <p>${deals.length} real deals from Walmart, Best Buy, Amazon and Sony &mdash; every price read at the store or a deals source on ${CHECKED_DAY}, ${SALE_WINDOW}. ${deepCuts} are half price or better.</p>
  <p class="hero-note">Every deal carries its check time, its source, and an honest verdict: a new low, a strong price, or a routine or inflated sale &mdash; with the evidence.</p>
</section>
${filterBar(f, deals)}
<p class="count"><strong>${shown.length} deal${shown.length === 1 ? '' : 's'}</strong> shown &middot; ${usd(totalSave)} total saving on this page</p>
<ul class="deals">${rows(shown)}</ul>
${compareSection()}
<section class="method"><h2>How the prices were checked</h2>
<p>Each price was read on ${CHECKED_DAY} at the store named, or in a deals source that names the store, and the source is printed on every deal. Where a store's &ldquo;usual price&rdquo; is a comparable value rather than a past selling price, the verdict says so plainly, and the saving against street price is given. Prices change fast: always check the final price at the store before you pay.</p></section>`;
}

export function deal(d) {
  const cheapestNote = d.compare
    ? `<section class="compare"><h2>Same product at other stores</h2>
<table><tbody>${d.compare
      .map((p) => `<tr><td>${escape(p.store)}</td><td class="${p.price === Math.min(...d.compare.map((x) => x.price)) ? 'cheapest' : ''}">${usd(p.price)}${p.price === Math.min(...d.compare.map((x) => x.price)) ? ' &larr; cheapest' : ''}</td></tr>`)
      .join('')}</tbody></table></section>`
    : '';
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <h1>${escape(d.title)}</h1>
  <p class="detail-meta"><span class="store">${escape(d.store)}</span> &middot; ${escape(d.category)}</p>
  <p class="detail-price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
  <p class="detail-save">You save ${usd(savings(d))} ${verdictPill(d)}</p>
  <section class="verdict-box"><h2>Is it really a deal?</h2><p>${escape(d.evidence)}</p></section>
  <dl class="facts">
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(d)}% off &mdash; you save ${usd(savings(d))}</dd>
    <dt>Price checked</dt><dd>${checkedTime(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p class="detail-actions"><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">Buy it at ${escape(d.store)} &rarr;</a></p>
  <p class="detail-note">No code or condition needed. Sale runs through ${escape(SALE_WINDOW)} unless the store ends it sooner. Check the final price at the store before you pay.</p>
</article>
${cheapestNote}`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
