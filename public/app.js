// Marginalia UI. Read-only: build.mjs inlines this file, lib/schema.mjs, lib/graph.mjs and the data
// snapshot into one static page. Nothing here writes; additions are made by Claude and logged.
import { indexDb, LINK_TYPES, SOURCE_TIERS, STATUSES, CHECK_OUTCOMES, deriveStatus } from '../lib/schema.mjs';
import { readingPath } from '../lib/graph.mjs';

let db = null;
let idx = null;
const $ = (s, el = document) => el.querySelector(s);
const main = $('#main');

// ---------- utilities ----------
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const fmtYear = (y) => (y == null ? '' : y < 0 ? `${-y} BCE` : y < 1000 ? `c. ${y}` : String(y));
const yrs = (a, b, open = '') => (b == null ? `${fmtYear(a)}–${open}` : a < 0 && b < 0 ? `${-a}–${-b} BCE` : a < 0 ? `${-a} BCE–${b < 1000 ? `${b} CE` : b}` : `${fmtYear(a)}–${b}`);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const span = (a, b) => (b && b !== a ? `${fmtYear(a)}–${String(b).slice(-2)}` : fmtYear(a));

const kindOf = (id) => idx.any(id)?.kind;
const titleOf = (id) => { const t = idx.any(id); return !t ? id : t.kind === 'works' ? t.rec.title : t.rec.name; };
const yearOfId = (id) => { const t = idx.any(id); return !t ? null : t.kind === 'works' ? t.rec.year : t.kind === 'thinkers' ? t.rec.born : t.rec.start; };
const authorName = (w) => idx.thinkers.get(w.author)?.name ?? w.author;
const hrefOf = (id) => `#/${kindOf(id)?.replace(/s$/, '')}/${id}`;
const worksBy = (tid) => db.works.filter((w) => w.author === tid).sort((a, b) => a.year - b.year);
const statusOf = (l) => l.status ?? deriveStatus(l, idx);

// Theme preference: 'system' (default, follows the OS), 'light' or 'dark'. Kept in localStorage so it
// survives closing the tab; index.html applies it before first paint to avoid a flash.
const THEME_KEY = 'marginalia-theme';
const getTheme = () => { try { const t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : 'system'; } catch { return 'system'; } };
function setTheme(t) {
  if (t === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  try { if (t === 'system') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t); } catch { /* storage off: still applies for this page */ }
  document.querySelectorAll('[data-theme-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeSet === t)));
}

const ICON = {
  verified: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8" cy="8" r="6.5"/><path d="m5 8.2 2 2 4-4.2"/></svg>',
  corroborated: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="6" cy="8" r="4.5"/><circle cx="10" cy="8" r="4.5"/></svg>',
  sourced: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 2.5h6l2.5 2.5v8.5h-8.5z"/><path d="M6 8h4.5M6 10.5h4.5"/></svg>',
  weak: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="8" cy="8" r="6.5"/><path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg>',
  unverified: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.4 2"><circle cx="8" cy="8" r="6.5"/></svg>',
  failed: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8" cy="8" r="6.5"/><path d="m5.5 5.5 5 5m0-5-5 5"/></svg>',
  system: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="3" width="12" height="8.5" rx="1.5"/><path d="M5.5 14h5M8 11.5V14"/></svg>',
  light: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/></svg>',
  dark: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M13.5 9.6A5.5 5.5 0 1 1 6.4 2.5a4.5 4.5 0 0 0 7.1 7.1z"/></svg>',
  chev: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5"/></svg>',
  ext: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M9 3h4v4M13 3 7 9M11 9.5V13H3V5h3.5"/></svg>',
};
const badge = (status) => `<span class="status ${status}" data-tip="${esc(STATUSES[status].desc)}">${ICON[status]}${STATUSES[status].label}</span>`;
const tierBadge = (tier) => `<span class="tier ${tier}" data-tip="${esc(`${SOURCE_TIERS[tier].label}: ${SOURCE_TIERS[tier].desc}`)}">${tier}</span>`;
const typeLabel = (t) => LINK_TYPES[t]?.label ?? t;

function citeList(cites = []) {
  return cites.map((c) => {
    const s = idx.sources.get(c.source);
    if (!s) return `<span class="cite">${esc(c.source)}</span>`;
    const inner = `${tierBadge(s.tier)}<span>${s.author ? esc(`${s.author}, `) : ''}<em>${esc(s.title)}</em>${c.locator ? ` · ${esc(c.locator)}` : ''}</span>`;
    return s.url ? `<a class="cite lnk" href="${esc(s.url)}" target="_blank" rel="noopener">${inner}${ICON.ext}</a>` : `<span class="cite"${s.note ? ` data-tip="${esc(s.note)}"` : ''}>${inner}</span>`;
  }).join('<span aria-hidden="true">·</span>');
}

const STATUS_ORDER = ['verified', 'corroborated', 'sourced', 'weak', 'unverified', 'failed'];
const outcomeClass = { confirmed: 'verified', corroborated: 'corroborated', partial: 'weak', elsewhere: 'failed', not_found: 'failed', error: 'failed' };

// The audit trail for one reference: every automated check that ran, what it looked for, where, and what it found.
function trail(l) {
  const checks = idx.checks.get(l.id) || [];
  const st = statusOf(l);
  const why = {
    sourced: 'No machine check was possible: the cited text is still in copyright, so no public-domain edition could be searched, and no independent page that says this was found. The status rests on the cited source and locator.',
    weak: 'No machine check confirmed this, and the citation has no precise place. Read it as a pointer.',
    unverified: 'Only an AI reading supports this. Treat it as a lead.',
  }[st];
  const items = checks.map((c) => {
    const where = c.kind === 'text'
      ? `Searched <a class="lnk" href="${esc(c.source_url)}" target="_blank" rel="noopener">${esc(c.edition)}${ICON.ext}</a>`
      : `Fetched <a class="lnk" href="${esc(c.source_url)}" target="_blank" rel="noopener">${esc(idx.sources.get(c.source)?.title || c.source_url)}${idx.sources.get(c.source) ? ` (${esc(idx.sources.get(c.source).publisher || '')})` : ''}${ICON.ext}</a>`;
    const f = c.found?.[0];
    return `<li class="check">
      <div class="check-head"><span class="status ${outcomeClass[c.outcome]}">${esc(CHECK_OUTCOMES[c.outcome])}</span><span class="muted">${esc(c.ran_at)} · ${esc(c.by)}</span></div>
      <div>${where}</div>
      <div class="muted">Looked for ${c.patterns.map((p) => `<code class="mono">${esc(p)}</code>`).join(' + ')}${c.expected ? ` at <strong>${esc(c.expected)}</strong>` : ''}${c.kind === 'web' ? ' close together on the page' : ' in one passage'}</div>
      ${f ? `<blockquote><span class="muted">${esc(f.locator)}:</span> ${esc(f.excerpt)}</blockquote>` : ''}
      ${c.note ? `<div class="muted">${esc(c.note)}</div>` : ''}
      ${c.error ? `<div class="muted">${esc(c.error)}</div>` : ''}
    </li>`;
  }).join('');
  return `<details class="trail disclose"><summary>${ICON.chev}How this was checked <span class="muted">· ${checks.length ? `${checks.length} automated ${checks.length === 1 ? 'check' : 'checks'}` : 'no machine check possible'}</span></summary>
    ${items ? `<ul>${items}</ul>` : ''}${why ? `<p class="muted">${esc(why)}</p>` : ''}
    <p class="muted">Added by ${esc(l.added_by)} on ${esc(l.added_at)}. Rerun with <code class="mono">node cli.mjs verify ${esc(l.id)}</code>.</p>
  </details>`;
}

// ---------- components ----------
// Tooltip: one styled bubble for every [data-tip], in place of the browser's native title tooltips.
// Hover shows it after a short delay; keyboard focus shows it at once; touch never shows it.
const tipEl = Object.assign(document.createElement('div'), { className: 'tip', id: 'tip' });
tipEl.setAttribute('role', 'tooltip');
document.body.append(tipEl);
let tipFor = null, tipTimer = 0, tipShownAt = 0;
function showTip(el) {
  tipFor = el; tipEl.textContent = el.dataset.tip; tipEl.classList.add('on'); tipShownAt = performance.now();
  const r = el.getBoundingClientRect(), t = tipEl.getBoundingClientRect();
  let top = r.top - t.height - 8; if (top < 8) top = r.bottom + 8;
  const left = Math.min(Math.max(8, r.left + r.width / 2 - t.width / 2), innerWidth - t.width - 8);
  tipEl.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}
function hideTip() { clearTimeout(tipTimer); tipFor = null; tipEl.classList.remove('on'); }
document.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'touch') return;
  const el = e.target.closest?.('[data-tip]');
  if (el === tipFor) return;
  hideTip();
  if (el?.dataset.tip) {
    // Once one tooltip has shown, adjacent tooltips open instantly.
    const delay = performance.now() - tipShownAt < 500 ? 0 : 300;
    tipTimer = setTimeout(() => showTip(el), delay);
  }
});
document.addEventListener('pointerout', (e) => { if (tipFor && !tipFor.contains(e.relatedTarget)) hideTip(); else if (!tipFor) clearTimeout(tipTimer); });
document.addEventListener('focusin', (e) => { const el = e.target.closest?.('[data-tip]'); hideTip(); if (el?.dataset.tip && el.matches(':focus-visible')) showTip(el); });
document.addEventListener('focusout', hideTip);
document.addEventListener('pointerdown', hideTip);
addEventListener('scroll', hideTip, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });

const ICON_SEARCH = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>';
const ICON_X = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8"/></svg>';
const ICON_DOWN = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';
const ICON_CHECK = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>';

// Search field: a text input with a search icon and its own clear button (the native one is hidden).
const searchBox = (id, label, placeholder, value = '', cls = '') => `<div class="search-box ${cls}"><label class="sr-only" for="${id}">${esc(label)}</label>${ICON_SEARCH}
  <input class="input" id="${id}" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="${esc(placeholder)}" value="${esc(value)}">
  <button type="button" class="search-clear" data-clear="${id}" aria-label="Clear ${esc(label.toLowerCase())}" ${value ? '' : 'hidden'}>${ICON_X}</button></div>`;
// Call after the field is in the page; onInput gets the new value.
function wireSearch(id, onInput) {
  const input = $(`#${id}`), clear = $(`[data-clear="${id}"]`);
  const set = (v) => { input.value = v; clear.hidden = !v; onInput(v); };
  input.addEventListener('input', () => { clear.hidden = !input.value; onInput(input.value); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && input.value) { e.preventDefault(); e.stopPropagation(); set(''); } });
  clear.addEventListener('click', () => { set(''); input.focus(); });
}

// Thinker picker: a select-style trigger that opens a searchable, filterable list (Kumo's Combobox
// pattern). Search matches a thinker's name, origin and the titles of their books. Filters narrow by
// when they were born. Keyboard: arrows move, Enter picks, Escape closes.
const ERAS = [
  ['all', 'All', () => true],
  ['early', 'Before 1700', (t) => t.born < 1700],
  ['c18', '1700s', (t) => t.born >= 1700 && t.born < 1800],
  ['c19', '1800s', (t) => t.born >= 1800 && t.born < 1900],
  ['c20', '1900s', (t) => t.born >= 1900],
];
const pickerState = { era: 'all' };
function thinkerPicker(id, current, label) {
  const t = idx.thinkers.get(current);
  return `<div class="picker" id="${id}">
    <span class="picker-label" id="${id}-label">${esc(label)}</span>
    <button type="button" class="picker-btn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="${id}-label ${id}-val">
      <span class="picker-val" id="${id}-val"><span class="picker-name">${esc(t.name)}</span><span class="muted">${yrs(t.born, t.died)}</span></span>${ICON_DOWN}
    </button>
    <div class="picker-pop" hidden>
      <div class="search-box picker-search">${ICON_SEARCH}<input class="input" type="text" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="${id}-list" aria-label="Search thinkers or their books" placeholder="Search thinkers or their books" autocomplete="off" spellcheck="false"></div>
      <div class="picker-filters" role="group" aria-label="Born"></div>
      <ul class="picker-list" role="listbox" id="${id}-list" aria-label="${esc(label)}"></ul>
      <div class="picker-foot" aria-hidden="true"><span><span class="kbd">↑</span><span class="kbd">↓</span> move</span><span><span class="kbd">↵</span> choose</span><span><span class="kbd">esc</span> close</span></div>
    </div>
  </div>`;
}
function wirePicker(id, current, onPick) {
  const root = $(`#${id}`), btn = $('.picker-btn', root), pop = $('.picker-pop', root), q = $('input', pop), list = $('.picker-list', pop), filters = $('.picker-filters', pop);
  const all = db.thinkers.slice().sort((a, b) => a.born - b.born).map((t) => {
    const ws = worksBy(t.id);
    return { t, ws, name: t.name.toLowerCase(), hay: `${t.name} ${t.origin || ''} ${ws.map((w) => `${w.title} ${w.original_title || ''}`).join(' ')}`.toLowerCase() };
  });
  let shown = [], active = 0;
  const mark = (s, needle) => { if (!needle) return esc(s); const i = s.toLowerCase().indexOf(needle); return i < 0 ? esc(s) : `${esc(s.slice(0, i))}<mark>${esc(s.slice(i, i + needle.length))}</mark>${esc(s.slice(i + needle.length))}`; };
  const draw = () => {
    const needle = q.value.trim().toLowerCase();
    const bySearch = all.filter((x) => !needle || x.hay.includes(needle));
    filters.innerHTML = ERAS.map(([k, l, f]) => `<button type="button" class="fchip" data-era="${k}" aria-pressed="${pickerState.era === k}">${l}<span class="n">${bySearch.filter((x) => f(x.t)).length}</span></button>`).join('');
    const f = ERAS.find(([k]) => k === pickerState.era)[2];
    shown = bySearch.filter((x) => f(x.t));
    // Name matches first, then matches on a book title.
    if (needle) shown.sort((a, b) => (b.name.includes(needle) - a.name.includes(needle)) || a.t.born - b.t.born);
    active = Math.max(0, Math.min(active, shown.length - 1));
    list.innerHTML = shown.map((x, i) => {
      const viaBook = needle && !x.name.includes(needle) && x.ws.find((w) => `${w.title} ${w.original_title || ''}`.toLowerCase().includes(needle));
      const sub = viaBook ? `Wrote ${mark(viaBook.title, needle)}` : `${yrs(x.t.born, x.t.died)}${x.t.origin ? ` · ${esc(x.t.origin)}` : ''}`;
      return `<li role="option" id="${id}-o-${i}" data-id="${x.t.id}" aria-selected="${x.t.id === current}" class="${i === active ? 'active' : ''}">
        <span class="opt-main"><span class="opt-name">${mark(x.t.name, needle)}</span><span class="opt-sub">${sub}</span></span>
        <span class="opt-meta">${x.ws.length ? plural(x.ws.length, 'work') : 'No works yet'}</span><span class="opt-check">${x.t.id === current ? ICON_CHECK : ''}</span></li>`;
    }).join('') || `<li class="picker-empty" aria-disabled="true"><strong>No thinker matches${needle ? ` “${esc(q.value.trim())}”` : ''}</strong><button type="button" class="btn sm" data-reset>Clear search and filters</button></li>`;
    q.setAttribute('aria-activedescendant', shown.length ? `${id}-o-${active}` : '');
  };
  const move = (i) => { active = i; list.querySelectorAll('[role=option]').forEach((li, k) => li.classList.toggle('active', k === active)); q.setAttribute('aria-activedescendant', `${id}-o-${active}`); $(`#${id}-o-${active}`)?.scrollIntoView({ block: 'nearest' }); };
  const open = () => {
    pop.style.left = `${btn.offsetLeft}px`; pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); q.value = ''; draw();
    move(Math.max(0, shown.findIndex((x) => x.t.id === current)));
    q.focus();
    document.addEventListener('pointerdown', outside, true);
  };
  const close = (refocus = true) => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside, true); if (refocus) btn.focus(); };
  const outside = (e) => { if (!root.contains(e.target)) close(false); };
  // onPick either changes the hash (focus returns in the hashchange handler) or re-renders in place and clears pendingFocus itself.
  const pick = (tid) => { close(); if (tid && tid !== current) { pendingFocus = `#${id} .picker-btn`; onPick(tid); } };
  btn.addEventListener('click', () => (pop.hidden ? open() : close()));
  btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
  q.addEventListener('input', () => { active = 0; draw(); });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) move((active + 1) % shown.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) move((active - 1 + shown.length) % shown.length); }
    else if (e.key === 'PageDown') { e.preventDefault(); if (shown.length) move(Math.min(shown.length - 1, active + 8)); }
    else if (e.key === 'PageUp') { e.preventDefault(); if (shown.length) move(Math.max(0, active - 8)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (shown[active]) pick(shown[active].t.id); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (q.value) { q.value = ''; draw(); } else close(); }
    else if (e.key === 'Tab') close(false);
  });
  filters.addEventListener('click', (e) => { const b = e.target.closest('[data-era]'); if (!b) return; pickerState.era = b.dataset.era; active = 0; draw(); q.focus(); });
  list.addEventListener('pointermove', (e) => { const li = e.target.closest('[role=option]'); if (li) { const i = [...list.children].indexOf(li); if (i !== active) move(i); } });
  list.addEventListener('click', (e) => {
    if (e.target.closest('[data-reset]')) { q.value = ''; pickerState.era = 'all'; draw(); q.focus(); return; }
    const li = e.target.closest('[role=option]'); if (li) pick(li.dataset.id);
  });
}

// ---------- data ----------
// The snapshot is inlined by build.mjs as JSON in <script id="data">.
function load() {
  const snap = JSON.parse(document.getElementById('data').textContent);
  db = snap; idx = indexDb(db);
  route();
}

// ---------- shell ----------
const NI = {
  start: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2.5 3.5h4a2 2 0 0 1 2 2v8a1.5 1.5 0 0 0-1.5-1.5h-4.5zM13.5 3.5h-4a2 2 0 0 0-1 .3M13.5 3.5V12H9.5"/></svg>',
  lineage: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="2"/><circle cx="2.5" cy="4" r="1.5"/><circle cx="2.5" cy="12" r="1.5"/><circle cx="13.5" cy="8" r="1.5"/><path d="M4 4.7 6.3 7M4 11.3 6.3 9M10 8h2"/></svg>',
  timeline: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1.5 12.5h13M3 9.5h4M6 6.5h6M9 3.5h4"/></svg>',
  catalog: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 6h12M2 9.5h12M6 2.5v11"/></svg>',
  sources: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 2.5h6l2.5 2.5v8.5h-8.5z"/><path d="M6 8h4.5M6 10.5h4.5"/></svg>',
  checks: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 1.8 13.5 4v4c0 3-2.4 5.3-5.5 6.2C4.9 13.3 2.5 11 2.5 8V4z"/><path d="m5.5 8 1.8 1.8L10.8 6"/></svg>',
};
const NAV = [
  ['Read', [['start', 'Start here', '#/start'], ['lineage', 'Lineage', '#/lineage/dostoevsky'], ['timeline', 'Timeline', '#/timeline/dostoevsky']]],
  ['Browse', [['catalog', 'Catalog', '#/catalog/works']]],
  ['Evidence', [['sources', 'Sources & method', '#/sources'], ['checks', 'Verification', '#/checks']]],
];
function renderTabs(active) {
  const th = getTheme();
  $('#tabs').innerHTML = NAV.map(([g, items]) => `<div class="nav-group">${g}</div>${items.map(([k, label, href]) => `<a class="tab" href="${href}" ${k === active ? 'aria-current="page"' : ''}>${NI[k]}<span>${label}</span></a>`).join('')}`).join('') + `<div class="theme" role="group" aria-label="Colour theme"><span>Theme</span><div class="seg">${[['system', 'Match system'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<button type="button" data-theme-set="${v}" aria-pressed="${th === v}" aria-label="${l}" data-tip="${l}">${ICON[v]}</button>`).join('')}</div></div>`;
}

let navCleanup = null;
const pageNav = (items) => `<nav class="page-nav" aria-label="On this page">${items.filter(Boolean).map(([id, label, count]) => `<button type="button" class="page-nav-btn" data-jump="${esc(id)}">${esc(label)}${count != null ? `<span class="count">${count}</span>` : ''}</button>`).join('')}</nav>`;
// Sticky, tappable section links for narrow layouts where long pages stack into one column.
function wirePageNav() {
  if (navCleanup) { navCleanup(); navCleanup = null; }
  const nav = $('.page-nav'); if (!nav) return;
  const links = [...nav.querySelectorAll('[data-jump]')];
  const entries = links.map((b) => [b, document.getElementById(b.dataset.jump)]).filter(([, t]) => t);
  if (!entries.length) return;
  const setActive = (id) => links.forEach((b) => { const on = b.dataset.jump === id; b.classList.toggle('active', on); if (on) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
  links.forEach((b) => b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.jump); if (!t) return;
    setActive(b.dataset.jump);
    t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    const focusEl = t.querySelector('h1, h2') || t;
    if (!focusEl.hasAttribute('tabindex')) focusEl.setAttribute('tabindex', '-1');
    focusEl.focus({ preventScroll: true });
  }));
  let raf = 0;
  const update = () => {
    raf = 0;
    const navBottom = nav.getBoundingClientRect().bottom;
    const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const line = (parseFloat(getComputedStyle(entries[0][1]).scrollMarginTop) || navBottom + 12) + 4;
    let current = entries[0][0];
    if (atBottom) current = entries[entries.length - 1][0];
    else for (const [b, t] of entries) if (t.getBoundingClientRect().top <= line) current = b;
    setActive(current.dataset.jump);
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  navCleanup = () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf); };
  update();
}

function route() {
  if (!db) return;
  if (navCleanup) { navCleanup(); navCleanup = null; }
  const [, view = 'start', a, b] = location.hash.split('/');
  const views = { start: viewStart, lineage: () => viewLineage(a || 'dostoevsky'), timeline: () => viewTimeline(a), catalog: () => viewCatalog(a || 'works'), work: () => viewWork(a), thinker: () => viewThinker(a), movement: () => viewMovement(a), sources: viewSources, checks: () => viewChecks(a), review: () => viewChecks(a) };
  const active = ['work', 'thinker', 'movement'].includes(view) ? 'catalog' : views[view] ? view : 'start';
  renderTabs(active);
  (views[view] || views.start)(b);
  document.title = view === 'start' ? 'Marginalia — what to read before you read' : `${$('h1', main)?.textContent || 'Marginalia'} — Marginalia`;
}
// A control that navigates (the thinker picker) asks for focus to come back to it after the re-render.
let pendingFocus = null;
window.addEventListener('hashchange', () => { route(); const f = pendingFocus && $(pendingFocus); pendingFocus = null; window.scrollTo(0, 0); (f || main).focus({ preventScroll: true }); });

// ---------- Lineage ----------
let lineageFilter = 'all';
function viewLineage(tid) {
  const t = idx.thinkers.get(tid);
  if (!t) return notFound('thinker', tid);
  const mine = worksBy(tid);
  const sur = t.name.split(' ').pop();
  const mineIds = new Set(mine.map((w) => w.id));
  const keep = (l) => lineageFilter === 'all' || ['verified', 'corroborated'].includes(statusOf(l));

  // Upstream: what his works point to. Downstream: what points at him or his works.
  const group = (links, key) => {
    const m = new Map();
    for (const l of links.filter(keep)) { const k = l[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(l); }
    return [...m.entries()].map(([id, ls]) => ({ id, links: ls, year: yearOfId(id) ?? 0 })).sort((a, b) => a.year - b.year);
  };
  const up = group(db.links.filter((l) => mineIds.has(l.from) && l.to !== tid && !mineIds.has(l.to)), 'to');
  const down = group(db.links.filter((l) => (mineIds.has(l.to) || l.to === tid) && !mineIds.has(l.from)), 'from');

  const nextRing = (id, dir) => {
    const ls = dir === 'up' ? db.links.filter((l) => l.from === id) : db.links.filter((l) => l.to === id);
    if (dir === 'up' && kindOf(id) === 'thinkers') {
      const ws = new Set(worksBy(id).map((w) => w.id));
      ls.push(...db.links.filter((l) => ws.has(l.from)));
    }
    const ids = [...new Set(ls.map((l) => (dir === 'up' ? l.to : l.from)))].filter((x) => x !== id && x !== tid && !mineIds.has(x));
    if (!ids.length) return '';
    const label = dir === 'up' ? 'Which in turn drew on' : 'Which was answered by';
    return `<div class="next-ring">${label}: ${ids.sort((a, b) => (yearOfId(a) ?? 0) - (yearOfId(b) ?? 0)).map((x) => `<a href="${hrefOf(x)}">${esc(titleOf(x))}</a>`).join(', ')}</div>`;
  };

  const node = (g, dir) => {
    const k = kindOf(g.id);
    const rec = idx.any(g.id)?.rec;
    const sub = k === 'works' ? authorName(rec) : k === 'movements' ? `Movement, ${yrs(rec.start, rec.end)}` : `Thinker, ${yrs(rec.born, rec.died)}`;
    const statuses = g.links.map(statusOf);
    const best = STATUS_ORDER.find((s) => statuses.includes(s));
    const via = dir === 'up'
      ? `in ${[...new Set(g.links.map((l) => idx.works.get(l.from)?.title))].map(esc).join(', ')}`
      : `on ${[...new Set(g.links.map((l) => titleOf(l.to)))].map(esc).join(', ')}`;
    const author = k === 'works' ? rec.author : k === 'thinkers' ? g.id : null;
    return `<details class="node">
      <summary>
        <span class="yr">${fmtYear(g.year)}</span>
        <span><span class="name">${esc(titleOf(g.id))}</span> <span class="muted">· ${esc(sub)}</span><div class="via">${dir === 'up' ? 'Named ' : 'Writes '}${via}</div></span>
        <span style="display:flex;gap:8px;align-items:center">${badge(best)}<span class="chev">${ICON.chev}</span></span>
      </summary>
      <div class="node-body">
        ${g.links.map((l) => `<div class="claim">
          <div class="meta"><strong style="color:var(--fg)">${esc(typeLabel(l.type))}</strong>${dir === 'up' ? `<span>in <a class="lnk" href="#/work/${l.from}">${esc(titleOf(l.from))}</a></span>` : `<span>on <a class="lnk" href="${hrefOf(l.to)}">${esc(titleOf(l.to))}</a></span>`}${l.locator ? `<span>· ${esc(l.locator)}</span>` : ''}${badge(statusOf(l))}</div>
          <p>${esc(l.claim)}</p>
          <div class="meta">${citeList(l.sources)}</div>
          ${trail(l)}
        </div>`).join('')}
        ${nextRing(g.id, dir)}
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <a class="btn sm" href="${hrefOf(g.id)}">Open ${k === 'works' ? 'work' : k === 'thinkers' ? 'thinker' : 'movement'}</a>
          ${author && author !== tid ? `<a class="btn sm ghost" href="#/lineage/${author}">Center on ${esc(idx.thinkers.get(author).name)}</a>` : ''}
        </div>
      </div>
    </details>`;
  };

  main.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow">Lineage</div>
        <h1>${esc(t.name)}</h1>
        <p><strong>Read before</strong> lists what ${esc(sur)} read, borrowed from and argued against. <strong>Read after</strong> lists later writers who answered ${esc(sur)}. Open any entry for the passage and its evidence, or re-center the map on another thinker.</p>
      </div>
    </div>
    <div class="lineage-bar">
      ${thinkerPicker('center-pick', tid, 'Center on')}
      <div class="seg" role="group" aria-label="Evidence filter">
        <button data-lf="all" aria-pressed="${lineageFilter === 'all'}">All links</button>
        <button data-lf="strong" aria-pressed="${lineageFilter === 'strong'}">Checked only</button>
      </div>
    </div>
    ${pageNav([['lineage-before', 'Read before', up.length], ['lineage-after', 'Read after', down.length]])}
    <div class="lineage">
      <section aria-labelledby="up-h" id="lineage-before" class="nav-target">
        <div class="col-head"><h2 id="up-h">Read before</h2><span class="count">${up.length}</span></div>
        <p class="col-sub">Earlier works, people and movements that ${esc(sur)}’s books reference, oldest first.</p>
        ${up.map((g) => node(g, 'up')).join('') || `<div class="card empty"><strong>No upstream references yet</strong>This thinker is on the expansion frontier; see Verification.</div>`}
      </section>
      <aside class="card center-card" aria-label="${esc(t.name)}">
        <div class="card-body">
          <div><div class="kind">${esc(t.origin || '')} · ${yrs(t.born, t.died)}</div><h2>${esc(t.name)}</h2></div>
          <p class="muted" style="margin:0">${esc(t.summary)}</p>
          ${(t.movements || []).length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${t.movements.map((m) => `<a class="chip" href="#/movement/${m}">${esc(idx.movements.get(m)?.name)}</a>`).join('')}</div>` : ''}
          <details class="works-more disclose" ${main.clientWidth > 1140 ? 'open' : ''}><summary><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 4 4 4-4 4"/></svg>Works in the catalog <span class="count">${mine.length}</span></summary>
          <ul class="work-list">${mine.map((w) => `<li><a href="#/work/${w.id}"><span class="yr">${fmtYear(w.year)}</span><span>${esc(w.title)}</span></a></li>`).join('') || '<li class="muted">None yet.</li>'}</ul></details>
          <div><a class="btn sm" href="#/thinker/${tid}">Thinker page</a></div>
        </div>
      </aside>
      <section aria-labelledby="down-h" id="lineage-after" class="nav-target">
        <div class="col-head"><h2 id="down-h">Read after</h2><span class="count">${down.length}</span></div>
        <p class="col-sub">Later works that reference ${esc(sur)} or ${esc(sur)}’s books, oldest first.</p>
        ${down.map((g) => node(g, 'down')).join('') || `<div class="card empty"><strong>No later responses yet</strong>Later readers of this thinker have not been catalogued yet.</div>`}
      </section>
    </div>`;
  wirePicker('center-pick', tid, (id) => { location.hash = `#/lineage/${id}`; });
  main.querySelectorAll('[data-lf]').forEach((b) => (b.onclick = () => { lineageFilter = b.dataset.lf; viewLineage(tid); }));
  wirePageNav();
}

// ---------- Timeline ----------
// Piecewise scale: antiquity and the early modern period are compressed so the
// 19th and 20th centuries, where most of the catalog lives, get the room.
const BREAKS = [[-900, 0], [100, 0.07], [1540, 0.1], [1690, 0.15], [1760, 0.2], [1990, 1]];
function makeX(x0, x1) {
  return (y) => {
    for (let i = 1; i < BREAKS.length; i++) {
      const [ya, fa] = BREAKS[i - 1], [yb, fb] = BREAKS[i];
      if (y <= yb || i === BREAKS.length - 1) { const f = fa + ((Math.max(y, ya) - ya) / (yb - ya)) * (fb - fa); return x0 + f * (x1 - x0); }
    }
    return x1;
  };
}
// The timeline opens on a thinker (Dostoevsky by default) and draws the references of all their
// works; picking a dot narrows it to one work. URL: #/timeline/<thinker-id> or #/timeline/<work-id>.
let tlFocus = 'dostoevsky', tlSelected = null;
function viewTimeline(arg) {
  if (arg && idx.works.get(arg)) { tlSelected = arg; tlFocus = idx.works.get(arg).author; }
  else { tlFocus = arg && idx.thinkers.get(arg) ? arg : 'dostoevsky'; tlSelected = null; }
  const t = idx.thinkers.get(tlFocus), ws = worksBy(tlFocus);
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Timeline</div><h1>Who wrote what, when</h1>
    <p>Each row is a life; dots are works. The map opens on one thinker and draws the references of all their works: green lines go to what they reference, grey lines come from later works that reference them. Pick a work to narrow it down. Dashed lines have weaker evidence. Years before 1760 are compressed.</p></div></div>
    <div class="tl-bar">
      ${thinkerPicker('tl-pick', tlFocus, 'Focus on')}
      <div class="tl-works" role="group" aria-label="Works by ${esc(t.name)}">${ws.length ? `<button type="button" class="fchip" data-tl-work="" aria-pressed="${!tlSelected}">All works<span class="n">${ws.length}</span></button>${ws.map((w) => `<button type="button" class="fchip" data-tl-work="${w.id}" aria-pressed="${w.id === tlSelected}">${esc(w.title)}<span class="n">${fmtYear(w.year)}</span></button>`).join('')}` : `<span class="muted">No works by ${esc(t.name)} in the catalog yet; the lines show where they are named.</span>`}</div>
    </div>
    <div class="tl-wrap">
      <div>
        <div class="tl-scroll tl" id="tl"></div>
        <div class="legend" aria-hidden="true">
          <span><svg width="24" height="8"><path d="M0 4h24" stroke="var(--accent)" stroke-width="1.5"/></svg>References (checked)</span>
          <span><svg width="24" height="8"><path d="M0 4h24" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 3"/></svg>Not machine-checked</span>
          <span><svg width="24" height="8"><path d="M0 4h24" stroke="var(--fg-2)" stroke-width="1.5"/></svg>Referenced by a later work</span>
          <span><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="var(--accent)"/></svg>In focus</span>
          <span><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="var(--bg)" stroke="var(--fg-2)" stroke-width="1.5"/></svg>Work</span>
        </div>
      </div>
      <aside class="card tl-side" id="tl-side" aria-live="polite"></aside>
    </div>`;
  wirePicker('tl-pick', tlFocus, (id) => { history.replaceState(null, '', `#/timeline/${id}`); viewTimeline(id); pendingFocus = null; $('#tl-pick .picker-btn').focus(); });
  main.querySelectorAll('[data-tl-work]').forEach((b) => (b.onclick = () => tlPick(b.dataset.tlWork)));
  drawTimeline();
}
// Select one work (or '' for all of the focused thinker's works) without rebuilding the page.
function tlPick(workId) {
  tlSelected = workId || null;
  history.replaceState(null, '', `#/timeline/${tlSelected || tlFocus}`);
  main.querySelectorAll('[data-tl-work]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.tlWork || null) === tlSelected)));
  const host = $('#tl'); delete host.dataset.scrolled;
  drawTimeline();
}
function drawTimeline() {
  const host = $('#tl');
  const W = Math.max(host.clientWidth, 1000);
  const narrow = host.clientWidth < 600;
  const labelW = narrow ? 112 : 170, x = makeX(labelW + 10, W - 24);
  const rowName = (t) => { if (!narrow) return t.name; const p = t.name.split(' '); return p.length < 2 || / of /.test(t.name) ? p[0] : `${p[0][0]}. ${p[p.length - 1]}`; };
  // Movement bands packed into lanes.
  const lanes = [];
  const bands = db.movements.slice().sort((a, b) => a.start - b.start).map((m) => {
    const x1 = x(m.start), x2 = Math.max(x(m.end ?? 1990), x1 + m.name.length * 6.2 + 16);
    let lane = lanes.findIndex((end) => end < x1 - 4);
    if (lane === -1) { lane = lanes.length; lanes.push(0); }
    lanes[lane] = x2 + 4;
    return { m, x1, x2, lane };
  });
  const bandTop = 12, bandH = 20, rowH = 24;
  const rowsTop = bandTop + lanes.length * (bandH + 4) + 16;
  const thinkers = db.thinkers.slice().sort((a, b) => a.born - b.born);
  const rowY = new Map(thinkers.map((t, i) => [t.id, rowsTop + i * rowH + rowH / 2]));
  const H = rowsTop + thinkers.length * rowH + 16;

  const pos = new Map();
  for (const t of thinkers) {
    const ws = worksBy(t.id); const seen = {};
    for (const w of ws) { const k = Math.round(x(w.year)); seen[k] = (seen[k] || 0) + 1; pos.set(w.id, [x(w.year) + (seen[k] - 1) * 7, rowY.get(t.id)]); }
  }
  // In focus: one selected work, or every work by the focused thinker.
  const sel = idx.works.get(tlSelected) ? tlSelected : null;
  const focus = new Set(sel ? [sel] : worksBy(tlFocus).map((w) => w.id));
  const outL = db.links.filter((l) => focus.has(l.from));
  const inL = db.links.filter((l) => !focus.has(l.from) && (focus.has(l.to) || (!sel && l.to === tlFocus)));
  const hit = new Set([...focus, ...outL.map((l) => l.to), ...inL.map((l) => l.from)]);
  const hitRows = new Set([tlFocus, ...[...hit].map((id) => (kindOf(id) === 'works' ? idx.works.get(id).author : kindOf(id) === 'thinkers' ? id : null)).filter(Boolean)]);
  const on = true; // something is always in focus, so unrelated rows always dim

  const pointFor = (id, refYear) => {
    const k = kindOf(id);
    if (k === 'works') return pos.get(id);
    if (k === 'thinkers') { const t = idx.thinkers.get(id); return [x(Math.min(Math.max(refYear, t.born + 15), t.died ?? refYear)), rowY.get(id)]; }
    const b = bands.find((bb) => bb.m.id === id);
    return [Math.min(Math.max(x(refYear), b.x1 + 8), b.x2 - 8), bandTop + b.lane * (bandH + 4) + bandH];
  };
  const arc = ([x1, y1], [x2, y2], cls) => {
    const bulge = Math.min(24 + Math.abs(y2 - y1) * 0.12, 72);
    const cx = Math.min(Math.max(x1, x2) + bulge, W - 8);
    return `<path class="arc ${cls}" d="M${x1},${y1} C${cx},${y1} ${cx},${y2} ${x2},${y2}"/>`;
  };
  const ticks = [-400, 1550, 1700, 1760, 1780, 1800, 1820, 1840, 1860, 1880, 1900, 1920, 1940, 1960, 1980];
  const axis = `<div class="tl-axis tl-body"><svg width="${W}" height="26" aria-hidden="true"><g class="axis">
    <rect class="compressed" x="${labelW + 10}" y="0" width="${x(1760) - labelW - 10}" height="26"/>
        ${ticks.map((y) => `<text x="${x(y)}" y="17" text-anchor="middle">${y < 0 ? `${-y} BCE` : y}</text>`).join('')}</g></svg><div class="tl-labels tl-year" style="width:${labelW + 10}px">Year</div></div>`;
  const names = `<svg class="tl-labels" width="${labelW + 10}" height="${H}"><rect class="tl-label-bg" width="${labelW + 10}" height="${H}"/>${thinkers.map((t) => { const y = rowY.get(t.id); const dim = on && !hitRows.has(t.id) ? 'dim' : ''; return `<g class="${dim}"><a href="#/lineage/${t.id}" aria-label="${esc(t.name)}, lineage"><text class="row-label ${hitRows.has(t.id) ? 'on' : ''}" x="12" y="${y + 4}">${esc(rowName(t))}</text></a></g>`; }).join('')}</svg>`;
  const svg = `${axis}<div class="tl-body"><svg width="${W}" height="${H}" role="img" aria-label="Timeline of ${thinkers.length} thinkers and ${db.works.length} works. The catalog lists the same data as a table.">
    <rect class="compressed" x="${labelW + 10}" y="0" width="${x(1760) - labelW - 10}" height="${H}"/>
    <text x="${(labelW + 10 + x(1760)) / 2}" y="${H - 6}" text-anchor="middle" fill="var(--muted)" font-size="10">compressed</text>
    <g class="axis">${ticks.map((y) => `<line class="grid" x1="${x(y)}" x2="${x(y)}" y1="0" y2="${H}"/>`).join('')}</g>
    ${bands.map((b) => `<g class="band ${hit.has(b.m.id) ? 'hit' : ''}"><a href="#/movement/${b.m.id}"><rect x="${b.x1}" y="${bandTop + b.lane * (bandH + 4)}" width="${b.x2 - b.x1}" height="${bandH}" rx="4"/><text x="${b.x1 + 8}" y="${bandTop + b.lane * (bandH + 4) + 14}">${esc(b.m.name)}</text></a></g>`).join('')}
    ${thinkers.map((t) => { const y = rowY.get(t.id); const dim = on && !hitRows.has(t.id) ? 'dim' : ''; return `<g class="${dim}">
      <line class="life" x1="${x(t.born)}" x2="${x(t.died ?? 2000)}" y1="${y}" y2="${y}"/></g>`; }).join('')}
    ${outL.map((l) => { const p = pointFor(l.to, idx.works.get(l.from).year); return p ? arc(pos.get(l.from), p, `out ${statusOf(l)}`) : ''; }).join('')}
    ${inL.map((l) => { const p = pos.get(l.from), q = pointFor(l.to, idx.works.get(l.from).year); return p && q ? arc(p, q, `in ${statusOf(l)}`) : ''; }).join('')}
    ${db.works.map((w) => { const [cx, cy] = pos.get(w.id); const cls = focus.has(w.id) ? 'sel' : hit.has(w.id) ? 'hit' : ''; const dim = !hit.has(w.id) && !hitRows.has(w.author) ? 'dim' : '';
      return `<g data-work="${w.id}" tabindex="0" role="button" aria-pressed="${w.id === sel}" aria-label="${esc(`${w.title}, ${authorName(w)}, ${fmtYear(w.year)}`)}" class="${dim}" data-tip="${esc(`${w.title} (${fmtYear(w.year)}) · ${authorName(w)}`)}"><circle class="dot ${cls}" cx="${cx}" cy="${cy}" r="${focus.has(w.id) ? 6 : 4.5}"/><circle cx="${cx}" cy="${cy}" r="12" fill="transparent"/></g>`; }).join('')}
  </svg>${names}</div>`;
  host.innerHTML = svg;
  host.querySelectorAll('[data-work]').forEach((g) => {
    // Picking a work by another thinker moves the focus to that thinker; picking the selected work again clears it.
    const pick = () => {
      const id = g.dataset.work, w = idx.works.get(id);
      if (w.author !== tlFocus) { history.replaceState(null, '', `#/timeline/${id}`); const y = host.scrollTop, xx = host.scrollLeft; viewTimeline(id); const h = $('#tl'); h.dataset.scrolled = '1'; h.scrollTop = y; h.scrollLeft = xx; }
      else tlPick(id === tlSelected ? '' : id);
      $(`[data-work="${id}"]`, $('#tl'))?.focus({ preventScroll: true });
    };
    g.addEventListener('click', pick);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  // Bring the focus into view once: the focused row vertically, the middle of its works horizontally.
  if (!host.dataset.scrolled) {
    const ps = [...focus].map((id) => pos.get(id)).filter(Boolean);
    const t = idx.thinkers.get(tlFocus);
    const cx = ps.length ? (Math.min(...ps.map((p) => p[0])) + Math.max(...ps.map((p) => p[0]))) / 2 : x(Math.min(t.died ?? 1990, t.born + 40));
    host.scrollTop = Math.max(0, rowY.get(tlFocus) - host.clientHeight / 2);
    host.scrollLeft = Math.max(0, cx - labelW - 10 - (host.clientWidth - labelW - 10) / 2);
    host.dataset.scrolled = '1';
  }
  renderTlSide(sel, outL, inL);
}
function renderTlSide(sel, outL, inL) {
  const side = $('#tl-side');
  const t = idx.thinkers.get(tlFocus);
  const item = (l, dir) => {
    const other = dir === 'out' ? l.to : l.from;
    const where = dir === 'out' && !sel ? `in ${esc(titleOf(l.from))}${l.locator ? ` · ${esc(l.locator)}` : ''}` : `${esc(typeLabel(l.type))}${l.locator && l.locator !== typeLabel(l.type) ? ` · ${esc(l.locator)}` : ''}`;
    return `<li><div class="tl-item-head"><a class="lnk" href="${hrefOf(other)}">${esc(titleOf(other))}</a>${badge(statusOf(l))}</div><div class="muted">${dir === 'in' ? `${fmtYear(yearOfId(other))} · ` : ''}${where}</div></li>`;
  };
  const lists = `
    <div><h3>References <span class="count">${outL.length}</span></h3><ul class="tl-list">${outL.slice().sort((a, b) => (yearOfId(a.to) ?? 0) - (yearOfId(b.to) ?? 0)).map((l) => item(l, 'out')).join('') || '<li class="muted">None recorded.</li>'}</ul></div>
    <div><h3>Referenced by <span class="count">${inL.length}</span></h3><ul class="tl-list">${inL.slice().sort((a, b) => (yearOfId(a.from) ?? 0) - (yearOfId(b.from) ?? 0)).map((l) => item(l, 'in')).join('') || '<li class="muted">None recorded.</li>'}</ul></div>`;
  if (!sel) {
    const ws = worksBy(tlFocus);
    side.innerHTML = `<div class="card-body tl-side-body">
      <div><div class="kind">${esc(t.origin || '')} · ${yrs(t.born, t.died)}</div><h2>${esc(t.name)}</h2></div>
      <p class="muted">${esc(t.summary)}</p>
      ${ws.length ? `<div><h3>Works <span class="count">${ws.length}</span></h3><ul class="tl-list">${ws.map((w) => { const o = db.links.filter((l) => l.from === w.id).length, c = db.links.filter((l) => l.to === w.id).length; return `<li><button type="button" class="tl-work" data-tl-side="${w.id}"><span>${esc(w.title)}</span><span class="muted">${fmtYear(w.year)} · ${plural(o, 'reference')}${c ? ` · cited by ${c}` : ''}</span></button></li>`; }).join('')}</ul></div>` : ''}
      ${lists}
      <div class="tl-actions"><a class="btn" href="#/lineage/${t.id}">Open lineage</a><a class="btn ghost" href="#/thinker/${t.id}">Thinker page</a></div>
    </div>`;
    side.querySelectorAll('[data-tl-side]').forEach((b) => (b.onclick = () => tlPick(b.dataset.tlSide)));
    return;
  }
  const w = idx.works.get(sel);
  side.innerHTML = `<div class="card-body tl-side-body">
    <button type="button" class="btn sm ghost tl-back" data-tl-back><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>All of ${esc(t.name.split(' ').pop())}</button>
    <div><div class="kind">${esc(w.form)} · ${span(w.year, w.year_end)}</div><h2>${esc(w.title)}</h2><a class="muted lnk" href="#/lineage/${w.author}">${esc(authorName(w))}</a></div>
    <p class="muted">${esc(w.overview)}</p>
    ${lists}
    <div class="tl-actions"><a class="btn" href="#/work/${w.id}">Open full page</a></div>
  </div>`;
  $('[data-tl-back]', side).onclick = () => tlPick('');
}
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if ($('#tl')) drawTimeline(); }, 150); });

// ---------- Catalog ----------
let catQuery = '';
let catSort = { key: 'year', dir: 1 };
function viewCatalog(kind) {
  const k = ['works', 'thinkers', 'movements'].includes(kind) ? kind : 'works';
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Catalog</div><h1>Everything in the map</h1><p>${db.works.length} works, ${db.thinkers.length} thinkers, ${db.movements.length} movements and ${db.links.length} cited references.</p></div></div>
    <div class="card">
      <div class="toolbar">
        <div class="seg" role="group" aria-label="Record type">${['works', 'thinkers', 'movements'].map((x) => `<button onclick="location.hash='#/catalog/${x}'" aria-pressed="${x === k}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div>
        ${searchBox('cat-q', 'Filter', 'Filter by title, name or form', catQuery)}
        <span class="muted" id="cat-n" aria-live="polite"></span>
      </div>
      <div style="overflow-x:auto"><table id="cat-t"></table></div>
    </div>`;
  const draw = () => {
    const q = catQuery.toLowerCase();
    const outCount = (id) => db.links.filter((l) => l.from === id).length;
    const inCount = (id) => db.links.filter((l) => l.to === id).length;
    let cols, rows;
    if (k === 'works') {
      cols = [['title', 'Title'], ['author', 'Author'], ['year', 'Year'], ['form', 'Form', 'hide-sm'], ['out', 'References'], ['in', 'Cited by', 'hide-sm'], ['ev', 'Evidence', 'hide-sm']];
      rows = db.works.map((w) => ({ id: w.id, href: `#/work/${w.id}`, title: w.title, author: authorName(w), year: w.year, form: w.form, out: outCount(w.id), in: inCount(w.id), sub: w.original_title, text: `${w.title} ${w.original_title || ''} ${authorName(w)} ${w.form}` }));
    } else if (k === 'thinkers') {
      cols = [['title', 'Name'], ['year', 'Lived'], ['origin', 'Origin', 'hide-sm'], ['works', 'Works'], ['in', 'Cited by', 'hide-sm']];
      rows = db.thinkers.map((t) => ({ id: t.id, href: `#/thinker/${t.id}`, title: t.name, year: t.born, died: t.died, origin: t.origin, works: worksBy(t.id).length, in: db.links.filter((l) => l.to === t.id || worksBy(t.id).some((w) => w.id === l.to)).length, text: `${t.name} ${t.origin || ''}` }));
    } else {
      cols = [['title', 'Movement'], ['year', 'Period'], ['works', 'Key works'], ['in', 'Cited by']];
      rows = db.movements.map((m) => ({ id: m.id, href: `#/movement/${m.id}`, title: m.name, year: m.start, died: m.end, works: (m.key_works || []).length, in: inCount(m.id), text: m.name }));
    }
    rows = rows.filter((r) => r.text.toLowerCase().includes(q));
    rows.sort((a, b) => { const va = a[catSort.key], vb = b[catSort.key]; return (typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb))) * catSort.dir; });
    $('#cat-n').textContent = `${rows.length} shown`;
    const evBar = (id) => {
      const ls = db.links.filter((l) => l.from === id); if (!ls.length) return '<span class="muted">—</span>';
      const c = {}; ls.forEach((l) => { const s = statusOf(l); c[s] = (c[s] || 0) + 1; });
      const color = { verified: 'var(--ok)', corroborated: 'var(--cor)', sourced: 'var(--fg-2)', weak: 'var(--warn)', unverified: 'var(--lead)', failed: 'var(--bad)' };
      const label = Object.entries(c).map(([s, n]) => `${n} ${s}`).join(', ');
      return `<div class="bar" role="img" aria-label="${label}" data-tip="${label}">${Object.entries(c).map(([s, n]) => `<span style="width:${(n / ls.length) * 100}%;background:${color[s]}"></span>`).join('')}</div>`;
    };
    $('#cat-t').innerHTML = `<thead><tr>${cols.map(([key, label, cls]) => `<th class="${cls || ''}" ${catSort.key === key ? `aria-sort="${catSort.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button data-sort="${key}">${label}${catSort.key === key ? (catSort.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr data-href="${r.href}">${cols.map(([key, , cls]) => {
        const v = key === 'title' ? `<a class="tcell-title" href="${r.href}">${esc(r.title)}</a>${r.sub ? `<div class="tcell-sub">${esc(r.sub)}</div>` : ''}`
          : key === 'year' ? (k === 'works' ? fmtYear(r.year) : `${yrs(r.year, r.died)}`)
          : key === 'ev' ? evBar(r.id) : esc(r[key] ?? '');
        return `<td class="${['year', 'out', 'in', 'works'].includes(key) ? 'num' : ''} ${cls || ''}">${v}</td>`; }).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}"><div class="empty"><strong>Nothing matches “${esc(catQuery)}”</strong>Try a shorter word.</div></td></tr>`}</tbody>`;
    main.querySelectorAll('[data-sort]').forEach((b) => (b.onclick = () => { catSort = { key: b.dataset.sort, dir: catSort.key === b.dataset.sort ? -catSort.dir : 1 }; draw(); }));
    main.querySelectorAll('tr[data-href]').forEach((tr) => (tr.onclick = (e) => { if (!e.target.closest('a')) location.hash = tr.dataset.href; }));
  };
  wireSearch('cat-q', (v) => { catQuery = v; draw(); });
  draw();
}

// ---------- Detail pages ----------
function refRow(l, dir) {
  const other = dir === 'out' ? l.to : l.from;
  return `<div class="ref">
    <div><span class="kind">${esc(kindOf(other)?.replace(/s$/, '') || '')}</span><div class="ref-title"><a class="lnk" href="${hrefOf(other)}">${esc(titleOf(other))}</a> <span class="ref-type">· ${esc(typeLabel(l.type))}${dir === 'in' ? ` · ${fmtYear(yearOfId(other))}` : ''}</span></div></div>
    <div>${badge(statusOf(l))}</div>
    <p>${esc(l.claim)}${l.quote ? `<br><q>${esc(l.quote)}</q>` : ''}</p>
    <div class="meta">${l.locator ? `<span class="chip">${esc(l.locator)}</span>` : '<span class="chip">No locator</span>'}${citeList(l.sources)}</div>
    ${trail(l)}
  </div>`;
}

// ---------- Work page: the reader's main question, "what should I read first?" ----------
const roman2n = (r) => { const v = { I: 1, V: 5, X: 10, L: 50, C: 100 }; let n = 0; for (let i = 0; i < r.length; i++) { const a = v[r[i]], b = v[r[i + 1]] || 0; n += a < b ? -a : a; } return n; };
const toRoman = (n) => { const m = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let r = ''; for (const [v, x] of m) while (n >= v) { r += x; n -= v; } return r; };
const GROUP_LABEL = { part: (g) => `Part ${toRoman(g)}`, book: (g) => `Book ${toRoman(g)}`, chapter: (g) => String(g).toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) };

// Where in the book a reference happens: the confirmed passage if a text check found one, else the locator.
function placeOf(l, o) {
  const hit = (idx.checks.get(l.id) || []).find((c) => c.outcome === 'confirmed' && c.found?.[0]?.where);
  const where = hit ? hit.found[0].where : {};
  if (!hit) {
    const loc = l.locator || '';
    const part = loc.match(/Part ([IVX]+)/); const book = loc.match(/Book ([IVXL]+)/); const ch = loc.match(/ch\. (\d+)/); const letter = loc.match(/(?:letter|Letter) of ([A-Z][a-z]+ \d+\w*)/);
    if (part) where.part = roman2n(part[1]); if (book) where.book = roman2n(book[1]); if (ch) where.chapter = +ch[1]; if (letter) where.letter = letter[1];
  }
  const i = o.units.findIndex((u) => (o.group == null || u.g === where[o.group]) && u.n === where[o.unit]);
  return i < 0 ? null : i;
}

function chapterMap(w, out) {
  const o = db.outlines?.[w.id];
  if (!o) return { html: '', count: 0 };
  const placed = out.map((l) => ({ l, i: placeOf(l, o) })).filter((p) => p.i != null).sort((a, b) => a.i - b.i);
  if (!placed.length) return { html: '', count: 0 };
  const W = vizWidth(), top = 22, h = 18;
  let x = 0; const xs = o.units.map((u, i) => { const gap = i && o.group && o.units[i - 1].g !== u.g ? 6 : 0; x += gap; const r = [x, u.w * W]; x += r[1]; return r; });
  const scale = W / x;
  const groups = []; o.units.forEach((u, i) => { if (!groups.length || groups[groups.length - 1].g !== u.g) groups.push({ g: u.g, x: xs[i][0] * scale }); });
  const hitSet = new Set(placed.map((p) => p.i));
  // Put each pin in the first vertical lane where it clears its neighbours, then size the
  // viewBox to the tallest stack so pins never spill over the note and list below.
  const pins = []; placed.forEach((p, k) => { const [ux, uw] = xs[p.i]; const cx = (ux + uw / 2) * scale; let lift = 0; while (pins.some((q) => q.lift === lift && Math.abs(q.cx - cx) < 18)) lift++; pins.push({ cx, k, lift }); });
  const maxLift = pins.reduce((m, p) => Math.max(m, p.lift), 0);
  const unitLabel = (i) => { const u = o.units[i]; const g = o.group ? `${(GROUP_LABEL[o.group] || String)(u.g)}, ` : ''; return o.unit === 'letter' ? `Letter of ${u.n}` : o.unit === 'section' ? `${g}§${u.n}` : `${g}ch. ${u.n}`; };
  const svg = `<svg viewBox="-4 0 ${W + 8} ${top + h + 44 + maxLift * 16}" role="img" aria-label="Map of ${esc(w.title)} by ${o.group || o.unit}, with ${placed.length} references marked. The same references are listed below in reading order.">
    ${o.group ? groups.map((g, i) => { const avail = (groups[i + 1]?.x ?? W + 40) - g.x; const full = (GROUP_LABEL[o.group] || String)(g.g); const short = typeof g.g === 'number' ? toRoman(g.g) : ''; const t = full.length * 6.2 + 6 < avail ? full : short.length * 6.2 + 4 < avail ? short : ''; return t ? `<text x="${g.x}" y="12">${esc(t)}</text>` : ''; }).join('') : `<text x="0" y="12">Start</text><text x="${W}" y="12" text-anchor="end">End</text>`}
    ${xs.map(([ux, uw], i) => `<rect class="unit ${hitSet.has(i) ? 'hit' : ''}" x="${ux * scale}" y="${top}" width="${Math.max(uw * scale, 1)}" height="${h}" rx="2" data-tip="${esc(unitLabel(i))}"/>`).join('')}
    ${pins.map((p) => `<line class="pin-line" x1="${p.cx}" x2="${p.cx}" y1="${top + h}" y2="${top + h + 10 + p.lift * 16}"/><circle class="pin" cx="${p.cx}" cy="${top + h + 18 + p.lift * 16}" r="8"/><text x="${p.cx}" y="${top + h + 22 + p.lift * 16}" text-anchor="middle" style="fill:#fff;font-weight:600;font-size:10px">${p.k + 1}</text>`).join('')}
  </svg>`;
  const list = placed.map((p, k) => `<li><span class="where"><span class="pin-n" aria-hidden="true">${k + 1}</span>${esc(unitLabel(p.i))}</span><span><a class="lnk" href="${hrefOf(p.l.to)}">${esc(titleOf(p.l.to))}</a> <span class="muted">· ${esc(typeLabel(p.l.type))}</span><br><span class="muted">${esc(p.l.claim)}</span></span></li>`).join('');
  const unplaced = out.length - placed.length;
  return { count: placed.length, html: `<section id="work-map" class="nav-target"><div class="card"><div class="card-head"><h2 style="margin:0">Where references come up in the book</h2><span class="count">${placed.length}</span></div><div class="viz">
    ${svg}<p class="viz-note">Each block is a ${o.unit}, sized by its length in ${esc(o.edition)}. Read the item before you reach its number.${unplaced ? ` ${unplaced} more ${unplaced === 1 ? 'reference runs' : 'references run'} through the whole book or ${unplaced === 1 ? 'has' : 'have'} no single place.` : ''}</p>
    <ol class="along">${list}</ol></div></div></section>` };
}

const vizWidth = () => { const cs = getComputedStyle(main); const inner = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); return Math.max(280, Math.min(1000, (innerWidth > 1100 ? inner - 364 : inner) - 34)); };
let vizResize;
window.addEventListener('resize', () => { clearTimeout(vizResize); vizResize = setTimeout(() => { if (location.hash.startsWith('#/work/')) { const y = scrollY; route(); scrollTo(0, y); } }, 200); });

// How far back each item on the reading path sits from the book (log scale: decades near, centuries far).
function pathChronology(w, path) {
  const items = path.filter((p) => p.year != null && p.year <= w.year);
  if (items.length < 2) return '';
  const W = vizWidth(), H = 168, base = 130, x = (y) => W - 40 - (Math.log10(1 + w.year - y) / Math.log10(1 + w.year - Math.min(...items.map((p) => p.year)))) * (W - 80);
  let lastTick = Infinity; const ticks = [10, 50, 100, 500, 1000, 2000].filter((d) => w.year - d >= Math.min(...items.map((p) => p.year)) - 1).filter((d) => { const tx = x(w.year - d); if (lastTick - tx < 44) return false; lastTick = tx; return true; });
  const ordered = items.slice().sort((a, b) => x(a.year) - x(b.year));
  // Labels: essential items first, each placed right of its dot (or left, near the edge) in the
  // first lane where it overlaps nothing; truncated to the room available, dropped if none.
  const lanes = [[], [], [], [], []];
  const free = (lane, a, b) => lanes[lane].every(([x0, x1]) => b < x0 - 6 || a > x1 + 6);
  const order = { essential: 0, helpful: 1 };
  const lab = ordered.filter((p) => p.tier !== 'background').sort((a, b) => order[a.tier] - order[b.tier]).map((p) => {
    const px = x(p.year); const full = p.kind === 'works' ? `${p.rec.title} (${authorName(p.rec).split(' ').pop()})` : p.rec.name;
    const room = Math.max(W - 50 - px, px - 4);
    const maxChars = Math.max(8, Math.min(30, Math.floor(room / 6.4) - 1));
    const shown = full.length > maxChars ? full.slice(0, maxChars - 1) + '…' : full;
    const tw = shown.length * 6.4; const flip = px + 4 + tw > W - 50;
    const [a0, a1] = flip ? [px - 4 - tw, px] : [px, px + 4 + tw];
    if (a0 < 0) return null;
    const lane = lanes.findIndex((_, i) => free(i, a0, a1));
    if (lane < 0) return null;
    lanes[lane].push([a0, a1]);
    return { p, px, lane, name: shown, flip };
  }).filter(Boolean);
  return `<div class="viz" style="border-bottom:1px solid var(--border)"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${items.length} items to read before ${esc(w.title)}, placed by how many years earlier they appeared. Listed in full below.">
    <line class="base" x1="20" x2="${W - 20}" y1="${base}" y2="${base}"/>
    ${ticks.map((d) => `<g class="axis"><line class="base" x1="${x(w.year - d)}" x2="${x(w.year - d)}" y1="${base}" y2="${base + 5}"/><text x="${x(w.year - d)}" y="${base + 18}" text-anchor="middle">${d} yrs</text></g>`).join('')}
    <text x="${W - 40}" y="${base + 18}" text-anchor="middle" style="fill:var(--accent);font-weight:600">${fmtYear(w.year)}</text>
    ${lab.map(({ px, lane, name, p, flip }) => `<line class="base" x1="${px}" x2="${px}" y1="${base - 8}" y2="${16 + lane * 22 + 4}" stroke-dasharray="2 2"/><text class="lbl ${p.tier === 'essential' ? 'e' : ''}" x="${flip ? px - 4 : px + 4}" text-anchor="${flip ? 'end' : 'start'}" y="${16 + lane * 22}">${esc(name)}</text>`).join('')}
    ${items.map((p) => `<circle class="${p.tier === 'essential' ? 'dot-e' : p.tier === 'helpful' ? 'dot-h' : 'dot-b'}" cx="${x(p.year)}" cy="${base}" r="${p.tier === 'essential' ? 6 : 5}" data-tip="${esc(`${p.kind === 'works' ? p.rec.title : p.rec.name} (${fmtYear(p.year)}), ${p.tier}`)}"/>`).join('')}
    <path class="book-mark" d="M${W - 46} ${base - 9}h12v18l-6-4-6 4z"/>
  </svg><div class="legend" aria-hidden="true"><span><svg width="12" height="12"><circle cx="6" cy="6" r="5" class="dot-e" fill="var(--fg)"/></svg>Essential</span><span><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="var(--bg)" stroke="var(--fg-2)" stroke-width="1.5"/></svg>Helpful</span><span><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="var(--bg)" stroke="var(--border-2)" stroke-width="1.5"/></svg>Background</span><span>Distance back in time is on a log scale.</span></div></div>`;
}

let workRefState = { work: null, q: '', facet: '' };
const refText = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const surnameOf = (name) => { const p = String(name || '').trim().split(/\s+/); return p.length > 1 ? p[p.length - 1] : name; };

function viewWork(id) {
  const w = idx.works.get(id);
  if (!w) return notFound('work', id);
  if (workRefState.work !== id) workRefState = { work: id, q: '', facet: '' };
  const out = db.links.filter((l) => l.from === id);
  const inn = db.links.filter((l) => l.to === id).sort((a, b) => yearOfId(a.from) - yearOfId(b.from));
  // Facets group references by author (the person plus their referenced books) and also expose
  // each referenced book and movement on its own, with counts.
  const facets = (() => {
    const authors = new Map(), books = new Map(), movements = new Map();
    const add = (map, key, label, extra = {}) => { if (!map.has(key)) map.set(key, { id: key, label, n: 0, ...extra }); map.get(key).n++; };
    for (const l of out) {
      const t = idx.any(l.to); if (!t) continue;
      if (t.kind === 'works') {
        add(books, l.to, t.rec.title, { by: idx.thinkers.get(t.rec.author)?.name || t.rec.author });
        add(authors, t.rec.author, idx.thinkers.get(t.rec.author)?.name || t.rec.author);
      } else if (t.kind === 'thinkers') add(authors, l.to, t.rec.name);
      else if (t.kind === 'movements') add(movements, l.to, t.rec.name);
    }
    const sort = (m) => [...m.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
    return { authors: sort(authors), books: sort(books), movements: sort(movements) };
  })();
  const refMatches = (l) => {
    if (workRefState.facet) {
      const sep = workRefState.facet.indexOf(':');
      const kind = workRefState.facet.slice(0, sep), fid = workRefState.facet.slice(sep + 1);
      if (kind === 'work' || kind === 'movement') { if (l.to !== fid) return false; }
      else {
        const t = idx.any(l.to);
        const author = t?.kind === 'works' ? t.rec.author : t?.kind === 'thinkers' ? t.rec.id : null;
        if (author !== fid) return false;
      }
    }
    const q = refText(workRefState.q.trim());
    if (q) {
      const t = idx.any(l.to);
      const author = t?.kind === 'works' ? authorName(t.rec) : t?.kind === 'thinkers' ? t.rec.name : '';
      const hay = refText(`${titleOf(l.to)} ${author} ${t?.kind || ''} ${typeLabel(l.type)} ${l.locator || ''} ${l.claim || ''} ${l.quote || ''}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  };
  const facetBtn = (kind, f) => `<button type="button" class="fchip" data-ref-facet="${kind}:${esc(f.id)}" aria-pressed="${workRefState.facet === `${kind}:${f.id}`}">${esc(f.label)}${f.by ? ` <span class="ref-chip-by">${esc(surnameOf(f.by))}</span>` : ''}<span class="n">${f.n}</span></button>`;
  const facetRows = [
    facets.authors.length ? `<div class="ref-facet-row"><span class="ref-filter-label">Authors</span><div class="ref-chips" role="group" aria-label="Filter by referenced author">${facets.authors.map((f) => facetBtn('author', f)).join('')}</div></div>` : '',
    facets.books.length ? `<div class="ref-facet-row"><span class="ref-filter-label">Books</span><div class="ref-chips" role="group" aria-label="Filter by referenced book">${facets.books.map((f) => facetBtn('work', f)).join('')}</div></div>` : '',
    facets.movements.length ? `<div class="ref-facet-row"><span class="ref-filter-label">Movements</span><div class="ref-chips" role="group" aria-label="Filter by referenced movement">${facets.movements.map((f) => facetBtn('movement', f)).join('')}</div></div>` : '',
  ].join('');
  const path = readingPath(db, idx, id);
  const order = { essential: 0, helpful: 1, background: 2 };
  const steps = path.slice().sort((a, b) => order[a.tier] - order[b.tier] || a.year - b.year);
  const map = chapterMap(w, out);
  const step = (p) => {
    const direct = p.via.map((v) => db.links.find((l) => l.id === v.link)).filter((l) => l && l.from === id);
    const name = p.kind === 'works' ? p.rec.title : p.rec.name;
    const sub = p.kind === 'works' ? `${authorName(p.rec)} · ${fmtYear(p.year)}` : p.kind === 'movements' ? `Movement · from ${fmtYear(p.year)}` : `Thinker · ${yrs(p.rec.born, p.rec.died)}`;
    const why = direct.length ? direct.map((l) => l.claim)[0] : `Background: ${[...new Set(p.via.map((v) => titleOf(v.from)))].join(', ')} draws on it.`;
    const at = [...new Set(direct.map((l) => l.locator).filter((x) => x && x !== 'Throughout'))];
    const weakest = direct.map(statusOf).sort((a, b) => STATUS_ORDER.indexOf(b) - STATUS_ORDER.indexOf(a))[0];
    return `<li class="${p.tier}"><div><a class="ttl lnk" href="${hrefOf(p.id)}">${esc(name)}</a> <span class="muted" style="font-size:13px">· ${esc(sub)}</span></div><span class="tier-tag ${p.tier}">${p.tier}</span>
      <div class="why">${esc(why)}</div>
      ${at.length ? `<div class="at">Comes up in <strong>${esc(at.join('; '))}</strong></div>` : ''}
      ${weakest && !['verified', 'corroborated'].includes(weakest) ? `<div class="at">${badge(weakest)}</div>` : ''}</li>`;
  };
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow"><a class="lnk" href="#/catalog/works">Works</a> / ${esc(w.form)}</div><h1>${esc(w.title)}</h1>
      <p><a class="lnk" href="#/lineage/${w.author}">${esc(authorName(w))}</a> · ${span(w.year, w.year_end)}${w.original_title ? ` · <span lang="">${esc(w.original_title)}</span>` : ''}</p></div></div>
    <p class="lede">${esc(w.overview)}</p>
    ${pageNav([
      ['work-before', 'Read before', steps.length],
      map.html ? ['work-map', 'Where they appear', map.count] : null,
      ['work-refs', 'References', out.length],
      ['work-after', 'Read after', inn.length],
      ['work-facts', 'Key points & facts'],
    ])}
    <div class="detail">
      <div>
        <section id="work-before" class="nav-target"><div class="card"><div class="card-head"><h2 style="margin:0">Read before this</h2><span class="count">${steps.length}</span><span class="spacer"></span><span class="muted" style="font-size:12px">Nothing published after ${fmtYear(w.year)}</span></div>
          ${pathChronology(w, path)}
          ${steps.length ? `<ol class="path">${steps.map(step).join('')}</ol>` : '<div class="empty"><strong>Nothing to read first, yet</strong>No references from this book have been catalogued.</div>'}
        </div></section>
        ${map.html}
        <section id="work-refs" class="nav-target"><div class="card"><div class="card-head"><h2 style="margin:0">Every reference, with its evidence</h2><span class="count" id="work-ref-count">${out.length}</span></div>
          ${out.length ? `<div class="ref-tools">
            <div class="ref-tools-top">${searchBox('ref-q', 'Filter references', 'Filter by author, book or claim', workRefState.q)}
              <button type="button" class="fchip" data-ref-facet="" aria-pressed="${!workRefState.facet}">All<span class="n">${out.length}</span></button>
              <span class="spacer"></span><span class="ref-shown" id="ref-shown" aria-live="polite">Showing ${out.length} of ${out.length}</span>
              <button type="button" class="btn sm ghost" id="ref-clear" hidden>Clear filters</button>
            </div>
            ${facetRows}
          </div>` : ''}
          <div class="ref-list" id="work-ref-list"></div></div></section>
        <section id="work-after" class="nav-target"><div class="card"><div class="card-head"><h2 style="margin:0">Read after: later works that answer it</h2><span class="count">${inn.length}</span></div>
          <div class="ref-list">${inn.map((l) => refRow(l, 'in')).join('') || '<div class="empty"><strong>No later responses recorded</strong></div>'}</div></div></section>
      </div>
      <aside id="work-facts" class="nav-target">
        <div class="card" style="margin-bottom:16px"><div class="card-head"><h2 style="margin:0">Key points</h2></div><div class="card-body"><ul class="points" style="margin:0">${w.key_points.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></div></div>
        <div class="card"><div class="card-body"><dl class="facts">
          <dt>Author</dt><dd><a class="lnk" href="#/thinker/${w.author}">${esc(authorName(w))}</a></dd>
          <dt>Published</dt><dd>${span(w.year, w.year_end)}</dd>
          <dt>Form</dt><dd>${esc(w.form)}</dd>
          ${(w.movements || []).length ? `<dt>Movements</dt><dd>${w.movements.map((m) => `<a class="lnk" href="#/movement/${m}">${esc(idx.movements.get(m)?.name)}</a>`).join(', ')}</dd>` : ''}
          <dt>Dates from</dt><dd>${w.sources?.length ? citeList(w.sources) : '<span class="muted">No source yet</span>'}</dd>
        </dl></div></div>
      </aside>
    </div>`;
  if (out.length) {
    const listEl = $('#work-ref-list'), shownEl = $('#ref-shown'), clearBtn = $('#ref-clear'), countEl = $('#work-ref-count');
    const clearAll = () => {
      workRefState.q = ''; workRefState.facet = '';
      const q = $('#ref-q'); if (q) q.value = '';
      const clearQ = $('[data-clear="ref-q"]'); if (clearQ) clearQ.hidden = true;
      apply();
    };
    const apply = () => {
      const shown = out.filter(refMatches);
      listEl.innerHTML = shown.map((l) => refRow(l, 'out')).join('') || '<div class="empty"><strong>No references match these filters</strong><button type="button" class="btn sm ghost" id="ref-empty-clear">Clear filters</button></div>';
      countEl.textContent = shown.length;
      shownEl.textContent = `Showing ${shown.length} of ${out.length}`;
      clearBtn.hidden = !(workRefState.facet || workRefState.q.trim());
      main.querySelectorAll('[data-ref-facet]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.refFacet || '') === workRefState.facet)));
      const emptyClear = $('#ref-empty-clear');
      if (emptyClear) emptyClear.onclick = clearAll;
    };
    wireSearch('ref-q', (v) => { workRefState.q = v; apply(); });
    main.querySelectorAll('[data-ref-facet]').forEach((b) => (b.onclick = () => {
      const f = b.dataset.refFacet || '';
      workRefState.facet = f && workRefState.facet === f ? '' : f;
      apply();
    }));
    clearBtn.onclick = clearAll;
    apply();
  } else {
    $('#work-ref-list').innerHTML = '<div class="empty"><strong>No references recorded yet</strong></div>';
  }
  wirePageNav();
}

// ---------- Start: pick the book you are about to read ----------
let startQuery = '';
function viewStart() {
  const prereqs = new Map(db.works.map((w) => [w.id, readingPath(db, idx, w.id)]));
  const authors = db.thinkers.map((t) => ({ t, ws: worksBy(t.id).filter((w) => prereqs.get(w.id).length) }))
    .filter((a) => a.ws.length)
    .sort((a, b) => (a.t.id === 'dostoevsky' ? -1 : b.t.id === 'dostoevsky' ? 1 : a.t.id === 'camus' ? -1 : b.t.id === 'camus' ? 1 : b.ws.length - a.ws.length || a.t.born - b.t.born));
  const card = (w) => {
    const p = prereqs.get(w.id).slice().sort((a, b) => ({ essential: 0, helpful: 1, background: 2 })[a.tier] - ({ essential: 0, helpful: 1, background: 2 })[b.tier]); const e = p.filter((x) => x.tier === 'essential').length; const h = p.filter((x) => x.tier === 'helpful').length;
    return `<a class="book" href="#/work/${w.id}" data-q="${esc(`${w.title} ${w.original_title || ''} ${authorName(w)}`.toLowerCase())}"><span class="t">${esc(w.title)}</span><span class="m">${span(w.year, w.year_end)} · ${esc(w.form)}</span>
      <span class="meter" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => p[i]).map((x) => `<span class="${!x ? '' : x.tier === 'essential' ? 'e' : x.tier === 'helpful' ? 'h' : 'b'}"></span>`).join('')}</span>
      <span class="pre">${e ? `${e} essential` : ''}${e && h ? ', ' : ''}${h ? `${h} helpful` : ''}${!e && !h ? `${p.length} background` : ''} to read first</span></a>`;
  };
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Start here</div><h1>What are you about to read?</h1>
      <p>Pick the book. You get what to read first, in order, and where in the book each reference comes up. Every reference was checked; open one to see how.</p></div></div>
    <div class="start-search">${searchBox('start-q', 'Filter books', 'Filter by title or author', startQuery)}</div>
    <div id="shelves">${authors.map(({ t, ws }) => `<section class="shelf"><div class="shelf-head"><h2>${esc(t.name)}</h2><span class="muted" style="font-size:12px">${yrs(t.born, t.died)}</span><span class="spacer"></span><a class="lnk" style="font-size:13px" href="#/lineage/${t.id}">Lineage</a></div><div class="books">${ws.map(card).join('')}</div></section>`).join('')}</div>
    <p class="muted" id="start-none" hidden>No book matches. Try the search (⌘K) for thinkers and movements.</p>`;
  const filter = () => { const q = startQuery.toLowerCase().trim(); let any = false; main.querySelectorAll('.shelf').forEach((sh) => { let n = 0; sh.querySelectorAll('.book').forEach((b) => { const on = !q || b.dataset.q.includes(q); b.hidden = !on; n += on; }); sh.hidden = !n; any ||= n > 0; }); $('#start-none').hidden = any; };
  wireSearch('start-q', (v) => { startQuery = v; filter(); });
  filter();
}

function viewThinker(id) {
  const t = idx.thinkers.get(id);
  if (!t) return notFound('thinker', id);
  const ws = worksBy(id);
  const direct = db.links.filter((l) => l.to === id);
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow"><a class="lnk" href="#/catalog/thinkers">Thinkers</a> / ${esc(t.origin || '')}</div><h1>${esc(t.name)}</h1><p>${yrs(t.born, t.died)}</p></div>
      <span class="spacer"></span><a class="btn primary" href="#/lineage/${id}">Open lineage</a></div>
    ${pageNav([['thinker-works', 'Works', ws.length], direct.length ? ['thinker-named', 'Named as a person', direct.length] : null, ['thinker-facts', 'Facts']])}
    <div class="detail"><div>
      <section class="prose"><p>${esc(t.summary)}</p></section>
      <section id="thinker-works" class="nav-target"><div class="card"><div class="card-head"><h2 style="margin:0">Works</h2><span class="count">${ws.length}</span></div>
        <div class="ref-list">${ws.map((w) => `<a class="ref" href="#/work/${w.id}"><div><div class="ref-title">${esc(w.title)} <span class="ref-type">· ${span(w.year, w.year_end)} · ${esc(w.form)}</span></div></div><div class="muted" style="font-size:13px">${(() => { const o = db.links.filter((l) => l.from === w.id).length, c = db.links.filter((l) => l.to === w.id).length; return `${plural(o, 'reference')}${c ? ` · cited by ${c}` : ''}`; })()}</div><p>${esc(w.overview)}</p></a>`).join('') || '<div class="empty"><strong>No works yet</strong></div>'}</div></div></section>
      ${direct.length ? `<section id="thinker-named" class="nav-target"><div class="card"><div class="card-head"><h2 style="margin:0">Named as a person in</h2><span class="count">${direct.length}</span></div><div class="ref-list">${direct.map((l) => refRow(l, 'in')).join('')}</div></div></section>` : ''}
    </div><aside id="thinker-facts" class="nav-target"><div class="card"><div class="card-body"><dl class="facts">
      <dt>Lived</dt><dd>${yrs(t.born, t.died)}</dd><dt>Origin</dt><dd>${esc(t.origin || '—')}</dd>
      ${(t.movements || []).length ? `<dt>Movements</dt><dd>${t.movements.map((m) => `<a class="lnk" href="#/movement/${m}">${esc(idx.movements.get(m)?.name)}</a>`).join(', ')}</dd>` : ''}
      <dt>Wikidata</dt><dd>${t.wikidata ? `<a class="lnk" href="https://www.wikidata.org/wiki/${esc(t.wikidata)}" target="_blank" rel="noopener">${esc(t.wikidata)} ${ICON.ext}</a> <span class="muted">· dates cross-checked</span>` : '<span class="muted">Not linked; dates unchecked</span>'}</dd>
    </dl></div></div></aside></div>`;
  wirePageNav();
}

function viewMovement(id) {
  const m = idx.movements.get(id);
  if (!m) return notFound('movement', id);
  const members = db.thinkers.filter((t) => (t.movements || []).includes(id));
  const refs = db.links.filter((l) => l.to === id).sort((a, b) => yearOfId(a.from) - yearOfId(b.from));
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow"><a class="lnk" href="#/catalog/movements">Movements</a></div><h1>${esc(m.name)}</h1><p>${yrs(m.start, m.end, 'present')}</p></div>
</div>
    ${pageNav([['movement-ideas', 'Key ideas'], ['movement-refs', 'Where it shows up', refs.length], ['movement-facts', 'Key works & thinkers']])}
    <div class="detail"><div>
      <section class="prose"><p>${esc(m.summary)}</p></section>
      <section id="movement-ideas" class="nav-target"><h2>Key ideas</h2><ul class="points">${m.key_ideas.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></section>
      <section id="movement-refs" class="nav-target"><div class="card"><div class="card-head"><h2 style="margin:0">Where it shows up in the literature</h2><span class="count">${refs.length}</span></div><div class="ref-list">${refs.map((l) => refRow(l, 'in')).join('') || '<div class="empty"><strong>No references yet</strong></div>'}</div></div></section>
    </div><aside id="movement-facts" class="nav-target">
      <div class="card" style="margin-bottom:16px"><div class="card-head"><h2 style="margin:0">Key works</h2></div><div class="card-body tierlist">${(m.key_works || []).map((w) => { const r = idx.works.get(w); return `<a class="rp" href="#/work/${w}"><span class="muted">${r.year}</span><span>${esc(r.title)} <span class="muted">· ${esc(authorName(r))}</span></span></a>`; }).join('') || '<span class="muted">None listed.</span>'}</div></div>
      <div class="card"><div class="card-head"><h2 style="margin:0">Thinkers</h2></div><div class="card-body tierlist">${members.map((t) => `<a class="rp" href="#/lineage/${t.id}"><span class="muted">${fmtYear(t.born)}</span><span>${esc(t.name)}</span></a>`).join('') || '<span class="muted">None tagged.</span>'}</div></div>
    </aside></div>`;
  wirePageNav();
}

// ---------- Sources & method ----------
function viewSources() {
  const used = (sid) => db.links.filter((l) => (l.sources || []).some((c) => c.source === sid)).length;
  const order = { A: 0, B: 1, C: 2, D: 3 };
  const rows = db.sources.slice().sort((a, b) => order[a.tier] - order[b.tier] || a.title.localeCompare(b.title));
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Sources & method</div><h1>Where every claim comes from</h1>
      <p>Every reference cites sources, and Claude runs automated checks against them. A reference's status is computed from those checks and citations, never typed in, so a claim can't look stronger than its evidence.</p></div></div>
    ${pageNav([['sources-tiers', 'Evidence tiers', 4], ['sources-status', 'Status rules'], ['sources-list', 'All sources', rows.length]])}
    <section class="tier-grid nav-target" id="sources-tiers">
      ${Object.entries(SOURCE_TIERS).map(([k, v]) => `<div class="card"><div class="card-body"><div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">${tierBadge(k)}<h3>${v.label}</h3><span class="spacer"></span><span class="muted">${db.sources.filter((s) => s.tier === k).length}</span></div><p class="muted" style="margin:0;font-size:13px">${esc(v.desc)}</p></div></div>`).join('')}
    </section>
    <section class="card nav-target" id="sources-status" style="margin-bottom:24px"><div class="card-head"><h2 style="margin:0">How a link's status is decided</h2></div><div class="card-body" style="display:grid;gap:10px">
      ${STATUS_ORDER.map((s) => `<div style="display:grid;grid-template-columns:130px 1fr;gap:12px;align-items:center">${badge(s)}<span class="muted">${esc(STATUSES[s].desc)}</span></div>`).join('')}
      <p class="muted" style="margin:6px 0 0;font-size:13px">A text check downloads a public-domain translation from Project Gutenberg, splits it into parts, books, chapters and letters, and passes only if the passage sits where the reference says. A web check fetches a scholarly or reference page and looks for the claim's key terms close together. The validator also checks that no book cites something published after it, that every id resolves, and that thinkers' dates and names match Wikidata.</p>
    </div></section>
    <div class="card nav-target" id="sources-list"><div style="overflow-x:auto"><table>
      <thead><tr><th>Tier</th><th>Source</th><th class="hide-sm">Kind</th><th>Used in</th><th class="hide-sm">Link</th></tr></thead>
      <tbody>${rows.map((s) => `<tr><td>${tierBadge(s.tier)}</td><td><div class="tcell-title">${esc(s.title)}</div><div class="tcell-sub">${esc([s.author, s.publisher, s.year].filter(Boolean).join(' · '))}${s.note ? ` — ${esc(s.note)}` : ''}</div></td><td class="hide-sm muted">${esc(s.kind.replace('_', ' '))}</td><td class="num">${used(s.id)} ${used(s.id) === 1 ? 'link' : 'links'}</td><td class="hide-sm">${s.url ? `<a class="lnk" href="${esc(s.url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Open ${ICON.ext}</a>` : '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody>
    </table></div></div>`;
  wirePageNav();
}

// ---------- Verification ----------
let checkFilter = null;
function viewChecks() {
  const counts = {}; db.links.forEach((l) => { const s = statusOf(l); counts[s] = (counts[s] || 0) + 1; });
  const list = db.links.filter((l) => !checkFilter || statusOf(l) === checkFilter)
    .sort((a, b) => STATUS_ORDER.indexOf(statusOf(b)) - STATUS_ORDER.indexOf(statusOf(a)) || a.from.localeCompare(b.from));
  const runs = db.verifications;
  const texts = [...new Set(runs.filter((r) => r.kind === 'text').map((r) => r.edition))];
  const pages = [...new Set(runs.filter((r) => r.kind === 'web').map((r) => r.source_url))];
  const issues = db.issues.filter((i) => i.level !== 'info');
  const f = db.frontier;
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Verification</div><h1>How the catalog was checked</h1>
      <p>Claude checked every reference it could, automatically and reproducibly. It ran ${runs.length} checks: ${texts.length} public-domain texts were searched passage by passage and ${pages.length} scholarly or reference pages were fetched. Last run ${esc(db.meta.checked_at)}. Open any reference to see its trail.</p></div></div>
    ${pageNav([['checks-filter', 'Status filter'], ['checks-list', 'References', list.length], f ? ['checks-expansion', 'Expansion order'] : null, ['checks-texts', 'Texts searched', texts.length], ['checks-validator', 'Validator'], ['checks-log', 'Recent changes']])}
    <div class="card stats nav-target" id="checks-filter" role="group" aria-label="Filter by status">${STATUS_ORDER.map((s) => `<button class="stat" data-cf="${s}" aria-pressed="${checkFilter === s}"><span class="n">${counts[s] || 0}</span>${badge(s)}</button>`).join('')}</div>
    <div class="detail"><div>
      <div class="card nav-target" id="checks-list"><div class="card-head"><h2 style="margin:0">${checkFilter ? STATUSES[checkFilter].label : 'All references, least certain first'}</h2><span class="count">${list.length}</span><span class="spacer"></span>${checkFilter ? '<button class="btn sm ghost" data-cf="">Show all</button>' : ''}</div>
        <div class="ref-list">${list.map((l) => `<div style="padding:10px 16px 0;font-size:12px" class="muted">In <a class="lnk" href="#/work/${l.from}">${esc(titleOf(l.from))}</a> (${esc(authorName(idx.works.get(l.from)))})</div>${refRow(l, 'out')}`).join('') || '<div class="empty"><strong>Nothing in this group</strong></div>'}</div></div>
    </div><aside>
      ${f ? `<div class="card nav-target" id="checks-expansion" style="margin-bottom:16px"><div class="card-head"><h2 style="margin:0">Expansion order</h2></div><div class="card-body" style="display:grid;gap:10px">
        <p class="muted" style="margin:0;font-size:13px">${esc(f.rule)}</p>
        <ol class="frontier">${f.rings.map((r) => `<li><strong>${esc(r.label)}</strong> <span class="status ${r.state === 'done' ? 'verified' : r.state === 'next' ? 'weak' : 'sourced'}">${esc(r.state)}</span><div class="muted">${r.thinkers.length ? r.thinkers.map((t) => idx.thinkers.has(t) ? `<a class="lnk" href="#/lineage/${t}">${esc(idx.thinkers.get(t).name)}</a>` : esc(t)).join(', ') : 'Chosen from the catalog when this ring starts.'}</div>${r.note ? `<div class="muted">${esc(r.note)}</div>` : ''}</li>`).join('')}</ol>
      </div></div>` : ''}
      <div class="card nav-target" id="checks-texts" style="margin-bottom:16px"><div class="card-head"><h2 style="margin:0">Texts searched</h2><span class="count">${texts.length}</span></div><div class="card-body"><ul class="plain">${texts.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div></div>
      <div class="card nav-target" id="checks-validator" style="margin-bottom:16px"><div class="card-head"><h2 style="margin:0">Validator</h2><span class="spacer"></span><span class="muted" style="font-size:12px">${db.issues.filter((i) => i.level === 'error').length} errors · ${db.issues.filter((i) => i.level === 'warning').length} warnings</span></div>
        ${issues.map((i) => `<div class="issue"><span class="lvl ${i.level}">${i.level}</span><span><span class="mono">${esc(i.id)}</span> <span class="muted">${esc(i.field)}</span><br>${esc(i.message)}</span></div>`).join('') || '<div class="empty" style="padding:16px"><strong>No errors or warnings</strong>Integrity, chronology and Wikidata dates all pass.</div>'}
      </div>
      <div class="card nav-target" id="checks-log"><div class="card-head"><h2 style="margin:0">Recent changes</h2></div><div class="card-body"><ul class="log">${db.changelog.map((e) => `<li><span class="muted mono" style="white-space:nowrap">${esc(e.at.slice(0, 10))}</span><span>${esc(e.by)} ${esc(e.action)}d <span class="mono">${esc(e.collection)}/${esc(e.id)}</span>${e.note ? ` <span class="muted">· ${esc(e.note)}</span>` : ''}</span></li>`).join('') || '<li class="muted">No changes yet.</li>'}</ul></div></div>
    </aside></div>`;
  main.querySelectorAll('[data-cf]').forEach((b) => (b.onclick = () => { checkFilter = b.dataset.cf === checkFilter ? null : b.dataset.cf || null; viewChecks(); }));
  wirePageNav();
}

function notFound(kind, id) {
  main.innerHTML = `<div class="empty"><strong>No ${kind} called “${esc(id)}”</strong>It may have been renamed or deleted. <a class="lnk" href="#/catalog/works">Back to the catalog</a></div>`;
}

// ---------- palette ----------
const pal = $('#palette'), palIn = $('#pal-input'), palRes = $('#pal-results');
let palSel = 0, palItems = [];
function openPalette() { palIn.value = ''; drawPalette(); pal.showModal(); palIn.focus(); }
function drawPalette() {
  const q = palIn.value.toLowerCase().trim();
  const all = [
    ...db.works.map((w) => ({ label: w.title, sub: `${authorName(w)} · ${fmtYear(w.year)}`, href: `#/work/${w.id}`, t: `${w.title} ${w.original_title || ''} ${authorName(w)}` })),
    ...db.thinkers.map((t) => ({ label: t.name, sub: 'Lineage', href: `#/lineage/${t.id}`, t: t.name })),
    ...db.movements.map((m) => ({ label: m.name, sub: 'Movement', href: `#/movement/${m.id}`, t: m.name })),
  ];
  palItems = (q ? all.filter((x) => x.t.toLowerCase().includes(q)) : all.slice(0, 0).concat(db.thinkers.filter((t) => ['dostoevsky', 'camus', 'nietzsche', 'kierkegaard'].includes(t.id)).map((t) => ({ label: t.name, sub: 'Lineage', href: `#/lineage/${t.id}` })))).slice(0, 12);
  palSel = 0;
  palRes.innerHTML = palItems.map((x, i) => `<li role="option" id="po-${i}" aria-selected="${i === palSel}" data-i="${i}"><span>${esc(x.label)}</span><span class="muted">${esc(x.sub)}</span></li>`).join('') || `<li class="muted" aria-disabled="true">Nothing called “${esc(q)}” in the catalog yet.</li>`;
  palIn.setAttribute('aria-activedescendant', palItems.length ? 'po-0' : '');
}
palIn.addEventListener('input', drawPalette);
palIn.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); palSel = (palSel + (e.key === 'ArrowDown' ? 1 : -1) + palItems.length) % Math.max(palItems.length, 1);
    palRes.querySelectorAll('li').forEach((li, i) => li.setAttribute('aria-selected', String(i === palSel)));
    palIn.setAttribute('aria-activedescendant', `po-${palSel}`); $(`#po-${palSel}`)?.scrollIntoView({ block: 'nearest' });
  }
  if (e.key === 'Enter' && palItems[palSel]) { location.hash = palItems[palSel].href; pal.close(); }
});
palRes.addEventListener('pointermove', (e) => {
  const li = e.target.closest('[data-i]'); if (!li) return;
  const i = Number(li.dataset.i); if (i === palSel) return;
  palSel = i;
  palRes.querySelectorAll('li').forEach((el, k) => el.setAttribute('aria-selected', String(k === palSel)));
  palIn.setAttribute('aria-activedescendant', `po-${palSel}`);
});
palRes.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) { location.hash = palItems[li.dataset.i].href; pal.close(); } });
pal.addEventListener('click', (e) => { if (e.target === pal) pal.close(); });

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
  else if (e.key === '/' && !e.target.closest('input,textarea,select,dialog')) { e.preventDefault(); openPalette(); }
});
document.addEventListener('click', (e) => { if (e.target.closest('[data-action="palette"]')) openPalette(); });
// Mobile navigation sheet (Kumo renders the sidebar as a modal sheet below 768px).
const side = $('.side'), menuBtn = $('#menu-btn');
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-theme-set]'); if (b) setTheme(b.dataset.themeSet); });
const mobileNav = matchMedia('(max-width: 767px)');
const setMenu = (open) => {
  if (open && !mobileNav.matches) return;
  side.classList.toggle('open', open);
  document.body.classList.toggle('nav-open', open);
  main.inert = open;
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  if (open) $('#tabs a[aria-current]')?.focus();
};
menuBtn.addEventListener('click', () => setMenu(!side.classList.contains('open')));
$('#side-backdrop').addEventListener('click', () => setMenu(false));
$('#tabs').addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
mobileNav.addEventListener('change', (e) => { if (!e.matches) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

load();
