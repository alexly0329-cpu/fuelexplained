import { makeScene, spriteHTML, ic } from './iso.js';
import { boardHTML, codeHTML, drawWires, viewName } from './board.js';
import { tips } from './report.js';
import { makeZoom } from './zoom.js';
import crude from './lessons/crude.js';
import quality from './lessons/quality.js';
import conversion from './lessons/conversion.js';
import crack from './lessons/crack.js';
import refineries from './lessons/refineries.js';
import midstream from './lessons/midstream.js';
import terminals from './lessons/terminals.js';
import prices from './lessons/prices.js';
import forces from './lessons/forces.js';
import gasprice from './lessons/gasprice.js';
import rvos from './lessons/rvos.js';
import asphalt from './lessons/asphalt.js';
import o2c from './lessons/o2c.js';
import breaks from './lessons/breaks.js';
import kpis from './lessons/kpis.js';
import star from './lessons/star.js';
import dax from './lessons/dax.js';
import sqlmatch from './lessons/sqlmatch.js';
import role from './lessons/role.js';
import tools from './lessons/tools.js';
import glossary from './lessons/glossary.js';
import rootcause from './lessons/rootcause.js';
import budget from './lessons/budget.js';
import sqladv from './lessons/sqladv.js';
import dmlines from './lessons/dmlines.js';
import dmoverview from './lessons/dmoverview.js';
import dmjoin from './lessons/dmjoin.js';
import dmflags from './lessons/dmflags.js';
import dmmonths from './lessons/dmmonths.js';
import dmnext from './lessons/dmnext.js';
import hedging from './lessons/hedging.js';
import pricerisk from './lessons/pricerisk.js';
import hedgeprog from './lessons/hedgeprog.js';
import currency from './lessons/currency.js';
import origins from './lessons/origins.js';
import finding from './lessons/finding.js';
import drilling from './lessons/drilling.js';
import declines from './lessons/declines.js';
import wellmoney from './lessons/wellmoney.js';
import reserves from './lessons/reserves.js';
import natgas from './lessons/natgas.js';
import signals from './lessons/signals.js';

// Add a lesson = import it above and list it in a group below. A lesson with track: 'work' gets the WORK badge and shows under the Work filter.
const ROLE = [role, tools];                                                // 01 core: the Marketing Operations Data Analyst role and its tools
const WELL = [origins, finding, drilling, declines, wellmoney, reserves, natgas];  // 02 core: how a barrel is found, produced and paid for before it reaches a refinery
const BARREL = [crude, quality, conversion, crack, refineries];          // 03 core: what a refinery does and how it earns money
const MOVING = [midstream, terminals, prices, forces, gasprice, rvos, asphalt, glossary];  // 04 core: how product reaches customers, how it is priced, and the vocabulary
const RISK = [pricerisk, hedging, hedgeprog, currency];  // 05 core: price and currency risk, the contracts that manage it and the program around them
const MKTOPS = [o2c, breaks, kpis, rootcause, budget, signals];                           // 06 core: the data a marketing-operations analyst owns
const DESK = [star, dax, sqlmatch, sqladv];                              // 07 core: the analyst's tools
const WORK = [dmoverview, dmjoin, dmlines, dmflags, dmmonths, dmnext];   // 08 work: case study built on the Columbus Diesel Monitor; every lesson carries track: 'work'
const LESSONS = [...ROLE, ...WELL, ...BARREL, ...MOVING, ...RISK, ...MKTOPS, ...DESK, ...WORK];
const BRAND = 'FUEL / EXPLAINED';
const TAB_TITLE = 'Fuel Explained';       // browser tab title, the same on every page
const LANDING = 'role';                   // lesson shown when the page opens without a #/lesson link
const GROUPS = [['01', 'The role', ROLE], ['02', 'Rock to barrel', WELL], ['03', 'The barrel', BARREL], ['04', 'Moving & pricing', MOVING], ['05', 'Risk & hedging', RISK], ['06', 'Marketing operations data', MKTOPS], ['07', 'Analyst desk', DESK], ['08', 'Work: Diesel Monitor', WORK]];
const SOON = [];

const $ = (s, r = document) => r.querySelector(s);
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const md = (t) => t.replace(/`([^`]+)`/g, '<code>$1</code>');
const pad = (n) => String(n).padStart(2, '0');

document.getElementById('app').innerHTML = `${spriteHTML()}
<header class="topbar">
  <button class="iconbtn" id="menu" aria-label="Lessons">${ic('menu')}</button>
  <div class="brand"><i></i><span>${BRAND}</span></div>
  <button class="search" id="search">${ic('search')}<span>Search lessons &amp; concepts…</span><kbd>⌘K</kbd></button>
  <button class="iconbtn" id="theme" aria-label="Toggle theme"></button>
</header>
<div class="layout" id="page"></div>
<div class="scrim" id="scrim"></div>
<nav class="drawer" id="drawer" aria-label="Lessons"></nav>
<div class="zoomwrap" id="zoom" role="dialog" aria-label="Chart" aria-hidden="true"><div class="zoombox" id="zb"></div></div>
<div class="modal" id="modal"><input id="q" placeholder="Search lessons…" autocomplete="off" aria-label="Search lessons"/><div id="results"></div></div>`;

let zoomer, L, step = 0, view = 0, vars = [], paused = false, playing = false, timer = null, speed = 1;
const done = new Set(store.get('fuel-done', []));

// ---------- theme ----------
const root = document.documentElement;
const setTheme = (t) => { root.dataset.theme = t; store.set('fuel-theme', t); $('#theme').innerHTML = ic(t === 'dark' ? 'sunmode' : 'moon'); $('meta[name=theme-color]').content = t === 'dark' ? '#2a0e16' : '#8b2f45'; };
setTheme(root.dataset.theme || 'light');
$('#theme').onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');

// ---------- drawer & search ----------
const open = (el, v) => { el.classList.toggle('open', v); $('#scrim').classList.toggle('open', v); };
// phones: tap a chart card to read it at a legible size
const zoomEl = () => $('#zoom');
const closeZoom = () => { zoomEl().classList.remove('open'); zoomEl().setAttribute('aria-hidden', 'true'); };
document.addEventListener('click', (e) => {
  const card = e.target.closest('#scene .chartcard');
  if (card && matchMedia('(max-width:1000px)').matches) {
    const g = card.cloneNode(true); g.removeAttribute('transform');
    const bg = g.querySelectorAll('rect.bg')[1], w = +bg.getAttribute('width') + 6, h = +bg.getAttribute('height') + 6;
    $('#zb').innerHTML = `<button class="zoomx" aria-label="Close chart">Close ×</button><svg class="scene" viewBox="-2 -2 ${w} ${h}">${g.outerHTML}</svg>`;
    zoomEl().classList.add('open'); zoomEl().setAttribute('aria-hidden', 'false'); return;
  }
  if (e.target.closest('.zoomx') || e.target === zoomEl()) closeZoom();
  if (!e.target.closest('.speedbox')) closeSpeed();
});
const closeAll = () => { closeZoom(); $('#drawer').classList.remove('open'); $('#modal').classList.remove('open'); $('#scrim').classList.remove('open'); };
$('#scrim').onclick = closeAll;
$('#menu').onclick = () => { drawNav(); open($('#drawer'), true); };
const openSearch = () => { $('#modal').classList.add('open'); $('#scrim').classList.add('open'); $('#q').value = ''; results(''); $('#q').focus(); };
$('#search').onclick = openSearch;
const link = (l, i) => `<button class="lesson-link ${L && l.id === L.id ? 'cur' : ''}" data-go="${l.id}"><span class="n">${done.has(l.id) ? '✓' : pad(i + 1)}</span><span><span class="t">${l.title}</span><small>${l.tagline}</small></span>${l.track === 'work' ? '<i class="bd">WORK</i>' : ''}</button>`;
// Drawer: one accordion per lesson group, listed one under another.
const openGroups = new Set();
let navFilter = store.get('fuel-filter', 'core'); // all | core | work; the menu opens on Core until the reader picks another view
const showIn = (l) => navFilter === 'all' || (navFilter === 'work') === (l.track === 'work');
function drawNav() {
  const groups = GROUPS.map(([n, name, list]) => [n, name, list, list.filter(showIn)]).filter((g) => g[3].length);
  // Only one group is open at a time: keep the open one if the filter still shows it, else the current lesson's group, else the first.
  const keep = groups.find((g) => openGroups.has(g[0])), cur = L && groups.find((g) => g[2].includes(L)), pick = keep || cur || groups[0];
  openGroups.clear(); if (pick) openGroups.add(pick[0]);
  const inner = groups
    .map(([n, name, list, shown]) => `<details class="acc inner" data-g="${n}" ${openGroups.has(n) ? 'open' : ''}><summary><span class="gn">${n}</span><span class="gt">${name}</span><em>${shown.length}</em></summary>${shown.map((l, i) => link(l, i)).join('')}</details>`).join('');
  const seg = `<div class="seg" role="group" aria-label="Filter lessons">${[['all', 'All'], ['core', 'Core'], ['work', 'Work']].map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${navFilter === k}">${t}</button>`).join('')}</div>`;
  $('#drawer').innerHTML = `<div class="brand"><i></i><span>${BRAND}</span></div>${seg}<div class="accs">${inner}</div>`
    + `<p class="disclaimer">GasExample Company is a stand-in name, not a real company. Its figures, sites and deals come from a real oil company’s public reports up to the third quarter of 2026. This is an independent study site, not affiliated with or endorsed by any company named here.</p>`
    + (SOON.length ? `<h4>Coming soon</h4>${SOON.map((t) => `<div class="lesson-link soon"><span class="n">–</span><span><span class="t">${t}</span></span></div>`).join('')}` : '');
  $('#drawer .seg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; navFilter = b.dataset.f; store.set('fuel-filter', navFilter); drawNav(); };
}
document.addEventListener('toggle', (e) => {
  const d = e.target; if (!d.matches?.('#drawer details.acc')) return;
  if (d.open) { // opening a group closes the others
    openGroups.clear(); openGroups.add(d.dataset.g);
    document.querySelectorAll('#drawer details.acc[open]').forEach((x) => { if (x !== d) x.open = false; });
  } else openGroups.delete(d.dataset.g);
}, true);
function results(q) {
  const m = LESSONS.filter((l) => (l.title + l.tagline + (l.steps || []).flatMap((s) => s.views || [s]).map((s) => s.title + s.body.join(' ')).join(' ')).toLowerCase().includes(q.toLowerCase()));
  $('#results').innerHTML = m.map((l) => link(l, LESSONS.indexOf(l))).join('') || '<p style="color:var(--muted)">No match.</p>';
}
$('#q').oninput = (e) => results(e.target.value);
$('#q').onkeydown = (e) => { if (e.key === 'Enter') { const b = $('#results [data-go]'); if (b) b.click(); } };
document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { location.hash = `#/${b.dataset.go}/1`; closeAll(); } });

// ---------- lesson page ----------
const controls = () => `<div class="ctrls" role="group" aria-label="Playback">
  <div class="speedbox"><button class="cbtn c-spd" type="button" aria-haspopup="menu" aria-expanded="false" title="Playback speed"><span class="c-spl">${speed}×</span><svg viewBox="0 0 10 6" width="9" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <div class="speedmenu c-spm" role="menu" aria-label="Playback speed" hidden>${[0.5, 1, 1.5, 2].map((v) => `<button type="button" role="menuitemradio" data-speed="${v}" aria-checked="${v === speed}"><i>${ic('check')}</i>${v}×</button>`).join('')}</div></div>
  <button class="cbtn c-prev" type="button" aria-label="Previous step" title="Previous step">${ic('back')}</button>
  <button class="cbtn play c-play" type="button" aria-label="Play or pause (Space)" title="Play / pause (Space)"></button>
  <button class="cbtn c-stp" type="button" title="Next step">Step</button>
  <button class="cbtn c-rst" type="button" title="Back to step 1">${ic('replay')} Reset</button></div>`;
function mount(l) {
  stopPlay();
  L = l;
  const sql = !l.sandbox && !!l.steps[0].views;                 // SQL board lessons: tables and queries in place of the isometric scene
  $('#page').className = l.sandbox ? 'layout' : sql ? 'layout sql' : 'layout fit';   // "fit": on desktop the lesson fills the window height
  if (l.track === 'work' && navFilter === 'core') navFilter = 'all';   // a shared link to a Work lesson opens with it visible in the menu
  const [gn, gname, glist] = GROUPS.find((g) => g[2].includes(l));
  const vis = glist.filter((x) => showIn(x) || x === l);   // lesson numbers follow the menu filter
  openGroups.clear(); openGroups.add(gn);                   // the menu opens on the current lesson's group
  if (l.sandbox) { // interactive model: it mounts its own controls instead of steps
    $('#page').innerHTML = `<section class="card stage-card"><div class="crumb">${gn}. ${gname} <span style="opacity:.5">/</span> <b>Lesson ${vis.indexOf(l) + 1} of ${vis.length}</b></div><div class="titlerow"><h1>${l.title}</h1><span class="chip">${ic('clock')} ${l.time} min</span><span class="chip s">${ic('layers')} interactive</span></div><p class="tagline">${l.tagline}</p><div id="sbx-main"></div></section><aside class="side" id="sbx-side"></aside>`;
    document.title = TAB_TITLE; l.mount($('#sbx-main'), $('#sbx-side'));
    if (!done.has(l.id)) { done.add(l.id); store.set('fuel-done', [...done]); }
    drawNav(); return;
  }
  const s = sql ? null : makeScene(); if (s) l.build(s);
  const legend = `<div class="legend">${l.legend.map((x) => `<span><i style="background:${x[0]}"></i>${x[1]}</span>`).join('')}</div>`;
  const learn = `<div class="card learn"><h3>Knowledge Check</h3><ul id="learn">${l.learn.map((x) => `<li><i></i>${x.t}</li>`).join('')}</ul></div>`;
  $('#page').innerHTML = `
  <section class="card stage-card">
    <div class="crumb">${gn}. ${gname} <span style="opacity:.5">/</span> <b>Lesson ${vis.indexOf(l) + 1} of ${vis.length}</b></div>
    <div class="titlerow"><h1>${l.title}</h1><span class="chip">${ic('clock')} ${l.time} min</span><span class="chip">${ic('gauge')} ${l.level}</span><span class="chip s">${ic('layers')} ${l.steps.length} steps</span>${l.track === 'work' ? '<span class="chip t">WORK</span>' : ''}${sql ? legend : ''}</div>
    <p class="tagline">${l.tagline}</p>
    <div class="stage">
      ${sql ? `<div class="phases" id="phases" role="group" aria-label="View"></div><div class="canvas" id="canvas"><div class="board" id="board"></div></div>`
    : `<div class="stats">${l.stats.map((x) => `<div class="stat" data-stat="${x.id}"><small>${ic(x.icon)} ${x.label}</small><b>—</b></div>`).join('')}</div>
      <svg class="scene" id="scene" viewBox="${s.vb.join(' ')}" role="img" aria-label="${l.title} diagram">${s.render()}</svg>`}
      <div class="stagefoot">${sql ? '' : legend}${sql ? `<span class="panhint">drag to move · scroll to zoom · double-click to fit</span><div class="zoombar" role="group" aria-label="Zoom"><button class="cbtn" type="button" data-z="0.8" aria-label="Zoom out" title="Zoom out (-)">−</button><button class="cbtn" type="button" data-z="fit" title="Fit to window (F)">Fit</button><button class="cbtn" type="button" data-z="1.25" aria-label="Zoom in" title="Zoom in (+)">+</button></div>` : '<span class="zoomhint">tap a chart to enlarge</span>'}
        ${controls()}</div>
      <div class="pbar" aria-hidden="true"><i class="pfill"></i></div>
    </div>
    <div class="stepper"><div class="stepper-head"><b>In this lesson</b><span id="sc"></span></div><div class="dots" id="dots">${l.steps.map((st, i) => `<button class="dot" data-i="${i}" aria-label="Step ${i + 1}: ${st.short}"><i>${i + 1}</i><span>${st.short}</span></button>`).join('')}</div></div>
  </section>
  <aside class="side">
    <div class="card playcard"><span class="mono">Playback</span>${controls()}<div class="pbar" aria-hidden="true"><i class="pfill"></i></div></div>
    <div class="card step"><div class="step-top"><span id="stn"></span><span class="tag" id="tag"></span></div><h2 id="tt"></h2><div class="step-body" id="bd"></div>
      <div class="navrow"><button class="btn" id="bk">${ic('back')} Back</button><button class="btn primary" id="nx"></button></div>
      <div class="hint"><span><kbd>←</kbd><kbd>→</kbd> step</span><span><kbd>Space</kbd> play / pause</span><span><kbd>R</kbd> replay step</span></div></div>
    ${sql ? '<div class="card sqlcard" id="sql"></div>' : ''}
    ${learn}
  </aside>`;
  document.title = TAB_TITLE;
  $('#bk').onclick = back; $('#nx').onclick = next;
  $('#dots').onclick = (e) => { const b = e.target.closest('.dot'); if (b) go(+b.dataset.i); };
  if (sql) {
    $('#phases').onclick = (e) => { const b = e.target.closest('button'); if (b) go(step, +b.dataset.v); };
    zoomer = makeZoom($('#canvas'), $('#board')); tips($('#canvas'));
    $('.zoombar').onclick = (e) => { const z = e.target.closest('button')?.dataset.z; if (z) z === 'fit' ? zoomer.fit() : zoomer.zoom(+z); };
    new ResizeObserver(() => L === l && drawWires($('#board'), L.steps[step].views[view])).observe($('#board'));
  }
  stopPlay(); updatePlayUI();
  document.querySelectorAll('.c-play').forEach((x) => { x.onclick = togglePlay; });
  document.querySelectorAll('.c-stp').forEach((x) => { x.onclick = () => next(false); });
  document.querySelectorAll('.c-prev').forEach((x) => { x.onclick = back; });
  document.querySelectorAll('.c-rst').forEach((x) => { x.onclick = () => { stopPlay(); go(0); replay(); }; });
  document.querySelectorAll('.c-spd').forEach((x) => { x.onclick = (e) => { e.stopPropagation(); const menu = x.parentNode.querySelector('.c-spm'), open = menu.hidden; closeSpeed(); menu.hidden = !open; x.setAttribute('aria-expanded', open);
    if (open) { menu.classList.remove('down'); const hb = $('.topbar').getBoundingClientRect().bottom; if (menu.getBoundingClientRect().top < hb + 8) menu.classList.add('down'); } }; }); // menu opens upward; flips below the button when the header is in the way
  document.querySelectorAll('.c-spm').forEach((menu) => { menu.onclick = (e) => { const b = e.target.closest('[data-speed]'); if (!b) return; speed = +b.dataset.speed; document.querySelectorAll('.c-spl').forEach((s) => { s.textContent = `${speed}×`; }); document.querySelectorAll('.c-spm [data-speed]').forEach((x) => x.setAttribute('aria-checked', +x.dataset.speed === speed)); closeSpeed(); if (playing) schedule(); }; });
}

const phone = matchMedia('(max-width:860px)');
phone.addEventListener('change', () => { if (L?.steps?.[step].views) paintBoard(now()); });   // charts are drawn for their width
const views = (i = step) => L.steps[i].views?.length || 1;
const now = () => L.steps[step].views?.[view] || L.steps[step];   // the text on screen: a view of the step, or the step itself
function paintBoard(v) {
  $('#sql').innerHTML = codeHTML(v); $('#sql').hidden = !$('#sql').innerHTML;
  const all = L.steps[step].views, tabs = $('#phases'), key = `${L.id}/${step}`;
  tabs.hidden = all.length === 1;
  if (tabs.dataset.key !== key) { tabs.dataset.key = key; tabs.innerHTML = all.map((x, i) => `<button type="button" data-v="${i}"><i class="${x.tone || x.report.tone}"></i>${viewName(x, i)}</button>`).join(''); }   // rebuilt per step only, so a clicked tab keeps focus
  tabs.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === view));
  $('#board').innerHTML = boardHTML(v, phone.matches ? $('#canvas').clientWidth - 48 : 878); zoomer.fit(); drawWires($('#board'), v);
}
function paintScene(st) {
  const svg = $('#scene');
  svg.dataset.state = st.state || '';
  vars.forEach((k) => svg.style.removeProperty(k)); vars = [];
  for (const [k, v] of Object.entries(st.vars || {})) { svg.style.setProperty(k, v); vars.push(k); }
  svg.querySelectorAll('.el').forEach((el) => {
    const id = el.dataset.id, hidden = step < +el.dataset.from || step > +el.dataset.until;
    el.classList.toggle('hide', hidden);
    if (el.classList.contains('flowel')) el.classList.toggle('on', !hidden && (st.flows || []).includes(id));
    else if (id.endsWith(':l')) el.classList.toggle('dim', !(st.focus ? st.focus.includes(id.slice(0, -2)) : +el.dataset.from === step)); // labels: only for what this step talks about
    else el.classList.toggle('dim', !hidden && !!st.focus && !el.dataset.always && !st.focus.includes(id));
  });
}
function apply() {
  if (L.sandbox) return;
  const st = L.steps[step], tx = now();
  if (st.views) paintBoard(tx); else paintScene(st);
  // stats accumulate: each shows the latest value set at or before this step
  L.stats.forEach((x) => {
    let v = null; for (let j = 0; j <= step; j++) if (L.steps[j].stats?.[x.id] != null) v = L.steps[j].stats[x.id];
    const el = $(`[data-stat=${x.id}]`), b = $('b', el);
    el.classList.toggle('set', v != null);
    if (b.textContent !== (v ?? '—')) { b.textContent = v ?? '—'; el.classList.remove('pulse'); void el.offsetWidth; if (v != null) el.classList.add('pulse'); }
  });
  $('#stn').textContent = `STEP ${pad(step + 1)} / ${pad(L.steps.length)}${views() > 1 ? ` · ${viewName(tx, view)}` : ''}`;
  $('#tag').textContent = st.tag; $('#tag').className = `tag ${st.tag}`;
  $('#tt').textContent = tx.title;
  const c = tx.callout;
  $('#bd').innerHTML = tx.body.map((p) => `<p>${md(p)}</p>`).join('') + (c ? `<div class="callout ${c.k}"><small>${{ key: 'Key idea', know: 'Good to know', warn: 'Watch out' }[c.k]}</small>${md(c.t)}</div>` : '');
  $('#bd').scrollTop = 0; $('.side').scrollTop = 0;
  const more = view < views() - 1, last = !more && step === L.steps.length - 1, nxt = nextLesson();
  $('#bk').disabled = step === 0 && view === 0;
  $('#nx').disabled = last && !nxt;
  $('#nx').innerHTML = more ? `Next: ${viewName(st.views[view + 1], view + 1)} <span>→</span>` : last ? (nxt ? `Next lesson: ${nxt.title.length > 24 ? nxt.title.slice(0, 23).trimEnd() + '…' : nxt.title} <span>→</span>` : 'You made it <span>✓</span>') : `Next: ${L.steps[step + 1].short} <span>→</span>`;
  $('#sc').textContent = `${pad(step + 1)} of ${pad(L.steps.length)}`;
  document.querySelectorAll('.dot').forEach((d, i) => { d.classList.toggle('done', i < step); d.classList.toggle('cur', i === step); });
  document.querySelectorAll('#learn li').forEach((li, i) => li.classList.toggle('got', step >= L.learn[i].at));
  if (!st.views) declutter();
  if (playing) schedule(); else setBar(0);
  if (last && !done.has(L.id)) { done.add(L.id); store.set('fuel-done', [...done]); drawNav(); }
}
// Push overlapping visible pills apart (the lower one moves down) so labels never stack.
function declutter() {
  const pills = [...$('#scene').querySelectorAll('.el[data-id$=":l"]:not(.hide):not(.dim) .pill')].map((p) => {
    if (!p.dataset.t) p.dataset.t = p.getAttribute('transform').match(/-?[\d.]+/g).join(',');
    const [x, y] = p.dataset.t.split(',').map(Number);
    return { p, x, y, w: p.getBBox().width, ny: y };
  }).sort((a, b) => a.y - b.y);
  for (let i = 0; i < pills.length; i++) for (let j = 0; j < i; j++) {
    const A = pills[j], B = pills[i];
    if (Math.abs(A.x - B.x) < (A.w + B.w) / 2 + 2 && Math.abs(A.ny - B.ny) < 27) B.ny = A.ny + 27;
  }
  pills.forEach((l) => l.p.setAttribute('transform', `translate(${l.x},${l.ny})`));
}
// The next lesson follows the menu filter, so Core readers are not sent into Work lessons.
function nextLesson() { const pool = LESSONS.filter((x) => showIn(x) || x === L); return pool[pool.indexOf(L) + 1]; }
function go(i, v = 0) { i = Math.max(0, Math.min(L.steps.length - 1, i)); location.hash = `#/${L.id}/${i + 1}${v ? `/${v + 1}` : ''}`; }
function back() { if (view) go(step, view - 1); else if (step) go(step - 1, views(step - 1) - 1); }
function next(cross = true) { if (view < views() - 1) go(step, view + 1); else if (step < L.steps.length - 1) go(step + 1); else if (cross) { const n = nextLesson(); if (n) location.hash = `#/${n.id}/1`; } }
// ---------- playback: Play runs steps 1…n on a timer sized to the step's text ----------
const DWELL = (st) => 3500 + (st.body.join('').length + (st.callout?.t.length || 0)) * 9;   // ms at 1×
function setBar(ms) { document.querySelectorAll('.pfill').forEach((f) => { f.style.transition = 'none'; f.style.width = '0'; if (ms) { void f.offsetWidth; f.style.transition = `width ${ms}ms linear`; f.style.width = '100%'; } }); }
function updatePlayUI() { document.querySelectorAll('.c-play').forEach((b) => { b.innerHTML = playing ? `${ic('pause')} Pause` : `${ic('play')} Play`; b.setAttribute('aria-pressed', playing); b.classList.toggle('on', playing); }); }
function closeSpeed() { document.querySelectorAll('.c-spm').forEach((x) => { x.hidden = true; }); document.querySelectorAll('.c-spd').forEach((x) => x.setAttribute('aria-expanded', 'false')); }
function stopPlay() { playing = false; clearTimeout(timer); setBar(0); updatePlayUI(); }
function schedule() {
  clearTimeout(timer); if (!playing || !L || L.sandbox) return;
  const d = DWELL(now()) / speed; setBar(d);
  timer = setTimeout(() => { if (step < L.steps.length - 1 || view < views() - 1) next(false); else stopPlay(); }, d);
}
function togglePlay() {
  if (playing) return stopPlay();
  playing = true; updatePlayUI();
  if (step === L.steps.length - 1 && view === views() - 1) go(0); else schedule();                  // finished lesson: Play restarts from step 1
}
function replay() {
  if (L.steps[step].views) return paintBoard(now());
  const svg = $('#scene');
  svg.querySelectorAll('.el').forEach((el) => { if (+el.dataset.from === step || el.classList.contains('on')) { el.classList.add('hide'); el.classList.remove('on'); } });
  void svg.getBoundingClientRect(); requestAnimationFrame(apply);
}
function togglePause() { paused = !paused; $('#scene').classList.toggle('paused', paused); $('#pause').innerHTML = ic(paused ? 'play' : 'pause'); }

function route() {
  const m = location.hash.match(/^#\/([a-z0-9]+)(?:\/(\d+))?(?:\/(\d+))?/);   // #/lesson, #/lesson/step or #/lesson/step/view
  const l = (m && LESSONS.find((x) => x.id === m[1])) || L || LESSONS.find((x) => x.id === LANDING) || LESSONS[0];
  const fresh = l !== L;
  if (fresh) { mount(l); paused = false; }
  step = l.sandbox ? 0 : Math.max(0, Math.min(l.steps.length - 1, m?.[2] ? parseInt(m[2], 10) - 1 : 0));
  view = l.sandbox ? 0 : Math.max(0, Math.min(views() - 1, m?.[3] ? parseInt(m[3], 10) - 1 : 0));
  apply();
  if (!fresh && L.steps?.[step].views && matchMedia('(max-width:860px)').matches) $('.step').scrollIntoView();   // phones: back up to the new explanation
}
window.addEventListener('hashchange', route);
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
  if (e.key === 'Escape') return closeAll();
  if (e.target.tagName === 'INPUT' || L.sandbox) return;
  if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') back();
  else if (L.steps[step].views && '+=-f'.includes(e.key.toLowerCase()) && !e.metaKey && !e.ctrlKey) { if (e.key.toLowerCase() === 'f') zoomer.fit(); else zoomer.zoom(e.key === '-' ? 0.8 : 1.25); }
  else if (e.key.toLowerCase() === 'r') replay(); else if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); togglePlay(); }
});
route();
