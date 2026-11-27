// Friday Scout: the deal finder. Hash routes, so every view has an address a screenshot can
// open directly:
//
//   #/                                  the deal list
//   #/?store=Best+Buy&min=50           the list, filtered (filters live in the address)
//   #/deal/<id>                         one deal, with its verdict and evidence
//
// window.__shotReady is false while a page renders and true once it is on screen, so a
// screenshot script knows when to capture.

import { deals } from './data.js';
import { applyFilters, deal, list, missing, rows } from './views.js';

const app = document.getElementById('app');

const DEFAULT_FILTERS = { q: '', category: 'all', store: 'all', min: 0, sort: 'discount' };

function readFilters() {
  const f = { ...DEFAULT_FILTERS };
  const query = location.hash.split('?')[1] || '';
  for (const [key, value] of new URLSearchParams(query)) {
    if (key === 'q') f.q = value;
    if (key === 'category') f.category = value;
    if (key === 'store') f.store = value;
    if (key === 'min') f.min = [0, 20, 30, 40, 50].includes(Number(value)) ? Number(value) : 0;
    if (key === 'sort' && ['discount', 'savings', 'price'].includes(value)) f.sort = value;
  }
  return f;
}

function writeFilters(f) {
  const params = new URLSearchParams();
  if (f.q) params.set('q', f.q);
  if (f.category !== 'all') params.set('category', f.category);
  if (f.store !== 'all') params.set('store', f.store);
  if (f.min) params.set('min', String(f.min));
  if (f.sort !== 'discount') params.set('sort', f.sort);
  const query = params.toString();
  history.replaceState(null, '', `#/${query ? `?${query}` : ''}`);
}

function wireFilters(f) {
  const form = document.getElementById('filters');
  if (!form) return;
  const refresh = () => {
    const shown = document.querySelector('.deals');
    const count = document.querySelector('.count');
    const next = applyFilters(deals, f);
    shown.innerHTML = rows(next);
    const totalSave = next.reduce((sum, d) => sum + (d.was - d.price), 0);
    count.innerHTML = `<strong>${next.length} deal${next.length === 1 ? '' : 's'}</strong> shown &middot; $${totalSave.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} total saving on this page`;
    writeFilters(f);
  };
  form.querySelector('#q').addEventListener('input', (event) => {
    f.q = event.target.value;
    refresh();
  });
  form.querySelector('#category').addEventListener('change', (event) => {
    f.category = event.target.value;
    refresh();
  });
  form.querySelector('#store').addEventListener('change', (event) => {
    f.store = event.target.value;
    refresh();
  });
  form.querySelector('#min').addEventListener('change', (event) => {
    f.min = Number(event.target.value);
    refresh();
  });
  form.querySelector('#sort').addEventListener('change', (event) => {
    f.sort = event.target.value;
    refresh();
  });
  form.querySelector('#reset-filters').addEventListener('click', () => {
    f.q = '';
    f.category = 'all';
    f.store = 'all';
    f.min = 0;
    f.sort = 'discount';
    render();
  });
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Not found'} | Friday Scout`;
    app.innerHTML = found ? deal(found) : missing();
  } else {
    const f = readFilters();
    document.title = 'Friday Scout — Black Friday deals, checked today';
    app.innerHTML = list(deals, f);
    wireFilters(f);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
