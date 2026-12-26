// SQL board: draws one view of a lesson step as source tables, join lines, the query result and the report built from it.
// Used by lessons whose steps carry `views` (see lessons/breaks.js) in place of an isometric scene.
export const viewName = (v, i) => v.name || ['Break', 'Check', 'Fix'][i];
// Short builders for lesson files. table('orders', 'po gallons', rows); result('a.po c.total', rows, marks), where the prefix is the
// column's colour (a = first table, b = second, c = calculated); report(title, big, tone, [[label, value, text, tone]], note).
export const table = (name, cols, rows) => ({ name, cols: cols.split(' '), rows });
export const result = (cols, rows, mark) => ({ cols: cols.split(' ').map((c) => c.slice(2)), src: cols.split(' ').map((c) => c[0]), rows, mark });
export const report = (title, big, tone, bars, note) => ({ title, big, tone, bars, note });
export const LEGEND = [['var(--ta)', 'first table'], ['var(--tb)', 'second table'], ['var(--tc)', 'calculated / third table'], ['var(--bad)', 'wrong or missing']];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const viewSql = (v) => (v.with || '') + v.main;

// Pairs of row numbers that the view's join connects, worked out from the rows themselves.
export function joinPairs(v) {
  if (!v.join) return [];
  const all = [...v.tables, ...(v.temp || [])], { left, right, key, rkey = key, norm = (x) => x, when = () => true } = v.join;
  const L = all.find((t) => t.name === left), R = all.find((t) => t.name === right), lk = L.cols.indexOf(key), rk = R.cols.indexOf(rkey);
  return L.rows.flatMap((a, i) => R.rows.flatMap((b, j) => (when(b, a) && norm(a[lk]) === norm(b[rk]) ? [[i, j]] : [])));
}

function cell(x, dec) {
  if (x === null) return '<span class="nul">NULL</span>';
  if (typeof x === 'number') return dec == null ? String(x) : x.toFixed(dec);
  return esc(x).replace(/ $/, '<span class="sp" title="trailing space">␣</span>');
}

export function boardHTML(v, w = 878) {
  if (v.page) return v.page(w);   // a report page (js/report.js) in place of tables
  const pairs = joinPairs(v), j = v.join, groups = new Map(); let keys = 0;
  // Rows joined to the same left key share a chip colour, so matches stay readable on phones, where the lines are hidden.
  if (j) pairs.forEach(([a, b]) => {
    const t = [...v.tables, ...(v.temp || [])].find((x) => x.name === j.left), k = t.rows[a][t.cols.indexOf(j.key)];
    if (!groups.has(k)) groups.set(k, keys++ % 4 + 1);
    [[j.left, a], [j.right, b]].forEach(([n, i]) => groups.set(`${n}:${i}`, groups.get(k)));
  });
  const isKey = (c) => (j ? c === j.key || c === j.rkey : c === (v.key || 'po')), dec = (c, inResult) => v.fmt?.[c] ?? (v.dec != null && (inResult || c === 'amount') ? v.dec : null);
  const draw = (t, tone) => {
    const joined = j && (t.name === j.left || t.name === j.right);
    const rows = t.rows.map((r, i) => {
      const id = `${t.name}:${i}`, g = groups.get(id), state = v.mark?.[id] || (joined && !g ? 'miss' : '');
      return `<tr class="${state}" data-r="${id}">${r.map((x, c) => `<td>${isKey(t.cols[c]) ? `<span class="key ${g ? `k${g}` : ''}">${cell(x)}</span>` : cell(x, dec(t.cols[c]))}</td>`).join('')}</tr>`;
    }).join('');
    // A source table joined to a temporary one moves next to it (board.css), so the lines never cross a table in between.
    const beside = j && v.tables.length > 1 && t.name === j.left && v.tables.includes(t) && v.temp?.some((x) => x.name === j.right);
    return `<div class="tbl ${tone}${beside ? ' beside' : ''}"><div class="tbl-h"><b>${t.name}</b><span>${t.rows.length} row${t.rows.length === 1 ? '' : 's'}</span></div><div class="tbl-s"><table><thead><tr>${t.cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
  };
  const zone = (name, cls, inner) => `<section class="zone ${cls}" aria-label="${name}"><h3>${name}${j && cls === 'z-db' ? '<span class="hint-k">same colour = joined</span>' : ''}</h3><div class="zone-in">${inner}</div></section>`;
  const r = v.result, p = v.report, max = Math.max(...p.bars.map((b) => Math.abs(b[1])), 0) || 1;
  const out = `<div class="tbl res"><div class="tbl-h"><b>result</b><span>${r.rows.length} row${r.rows.length === 1 ? '' : 's'}</span></div><div class="tbl-s"><table><thead><tr>${r.cols.map((c, i) => `<th scope="col" class="h${r.src[i]}">${c}</th>`).join('')}</tr></thead><tbody>${r.rows.map((row, i) => `<tr class="${r.mark?.[i] || ''}" style="--i:${i}">${row.map((x, c) => `<td class="c${r.src[c]}">${cell(x, dec(r.cols[c], true))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  const card = `<div class="rep ${p.tone}"><small>${p.title}</small><strong>${p.big}</strong>${p.bars.map(([l, n, t, tone = 'ok']) => `<div class="bar ${tone}"><span>${l}</span><i style="--w:${(Math.abs(n) / max * 100).toFixed(1)}%"></i><b>${t}</b></div>`).join('')}<p>${p.note}</p></div>`;
  return `<svg class="wires" aria-hidden="true"></svg>${zone('Database', 'z-db', v.tables.map((t, i) => draw(t, 'abc'[i])).join(''))}${v.temp ? zone('Temporary tables (WITH)', 'z-db', v.temp.map((t, i) => draw(t, v.temp.length === 1 ? 'b' : 'ab'[i])).join('')) : ''}${zone('Query result', 'z-res', out)}${zone('Report', 'z-rep', card)}`;
}

// Join lines, drawn from the right edge of a row to the left edge of its match. Skipped when the tables are stacked (phones).
export function drawWires(el, v) {
  const svg = el.querySelector('.wires'); if (!svg || !v.join) return;
  const box = el.getBoundingClientRect(), k = box.width / el.offsetWidth || 1;   // k undoes the zoom, so lines are stored in board units
  const at = (n, i) => { const r = el.querySelector(`[data-r="${n}:${i}"]`).getBoundingClientRect(); return { left: (r.left - box.left) / k, right: (r.right - box.left) / k, y: (r.top + r.height / 2 - box.top) / k, width: r.width / k }; };
  svg.innerHTML = joinPairs(v).map(([a, b], n) => {
    const A = at(v.join.left, a), B = at(v.join.right, b); if (B.left < A.right) return '';
    const x1 = A.right, y1 = A.y, x2 = B.left, y2 = B.y, m = Math.abs(y2 - y1) > A.width ? 60 : (x2 - x1) / 2;
    return `<path pathLength="1" style="--i:${n}" d="M${x1},${y1}C${x1 + m},${y1} ${x2 - m},${y2} ${x2},${y2}"/><circle cx="${x1}" cy="${y1}" r="3.5"/><circle cx="${x2}" cy="${y2}" r="3.5"/>`;
  }).join('');
}

const WORDS = /('[^']*')|\b(SELECT|DISTINCT|FROM|LEFT|JOIN|ON|USING|AND|OR|NOT|IN|EXISTS|OVER|PARTITION|WHERE|IS|NULL|GROUP|ORDER|BY|HAVING|UNION|ALL|WITH|AS|CASE|WHEN|THEN|ELSE|END|DESC)\b|\b(SUM|AVG|COUNT|MAX|MIN|ROW_NUMBER|LAG|NULLIF|COALESCE|ROUND|ABS|TRIM|LTRIM|UPPER)\b|\b(\d+(?:\.\d+)?)\b/g;
export function sqlHTML(v) {
  const paint = (l) => esc(l).replace(WORDS, (m, s, k, f) => `<span class="${s ? 's' : k ? 'k' : f ? 'f' : 'n'}">${m}</span>`);
  return viewSql(v).split('\n').map((l, i) => `<span class="ln ${v.hl?.includes(i + 1) ? 'hl' : ''}">${paint(l)}</span>`).join('');
}

// The SQL card. A view can add `alt: { name, code }` to show the same idea in DAX or Python above the SQL.
export function codeHTML(v) {
  const alt = v.alt ? `<h3>${v.alt.name}</h3><pre tabindex="0" aria-label="${v.alt.name} code"><code class="src">${v.alt.code.split('\n').map((l) => `<span class="ln">${esc(l)}</span>`).join('')}</code></pre>` : '';
  if (!v.main) return alt;
  const cells = (row, tag) => `<tr>${row.map((x) => `<${tag}>${x === null ? 'NULL' : esc(x)}</${tag}>`).join('')}</tr>`;
  const numbers = v.page ? `<details class="nums"><summary>Show the numbers (${v.result.rows.length} row${v.result.rows.length === 1 ? '' : 's'})</summary><div><table><thead>${cells(v.result.cols, 'th')}</thead><tbody>${v.result.rows.map((row) => cells(row, 'td')).join('')}</tbody></table></div></details>` : '';
  return `${alt}<h3>${v.alt ? 'Same thing in SQL' : v.page ? 'SQL behind the chart' : 'SQL'} <span>key lines highlighted</span></h3><pre tabindex="0" aria-label="SQL query"><code class="src">${sqlHTML(v)}</code></pre>${numbers}`;
}
