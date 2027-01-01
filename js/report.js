// Report pages: the charts used by lesson views that carry `page` in place of tables (see lessons/dmmonths.js).
// Each function returns markup for a given width w, so phones get a chart drawn for a narrow screen instead of a shrunken one.
// Tones: '' = blue (the point of the chart), 'g' = gray (context), 'bad' = red (needs follow-up), 'r1' to 'r3' = lighter blues for ordered parts. Any mark with data-tip shows it on hover or tap.
export const LEGEND = [['var(--c1)', 'the point'], ['var(--c0)', 'context'], ['var(--bad)', 'needs follow-up']];
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const r1 = (n) => +n.toFixed(1);
export const num = (n, d = 0) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const compact = (n) => (Math.abs(n) >= 10000 ? `${num(n / 1000)}K` : num(n));

export const sheet = (title, sub, inner, note) => `<article class="sheet"><h4>${title}</h4><p class="sub">${sub}</p>${inner}${note ? `<footer>${note}</footer>` : ''}</article>`;
export const key = (...items) => `<div class="keys">${items.map(([tone, t]) => `<span><i class="${tone}"></i>${t}</span>`).join('')}</div>`;
export const tiles = (items) => `<div class="tiles">${items.map(([label, value, note, tone]) => `<div class="${tone || ''}"><small>${label}</small><b>${value}</b><span>${note}</span></div>`).join('')}</div>`;
export const panels = (...items) => `<div class="panels">${items.map(([t, inner]) => `<section><h5>${t}</h5>${inner}</section>`).join('')}</div>`;

// Boxes joined by arrows. rows: [heading, [[name, note, 'gap' for a dashed box]]].
export const flow = (...rows) => `<div class="flow">${rows.map(([h, s]) => `<div><h5>${h}</h5><ol>${s.map(([b, t, c]) => `<li class="${c || ''}"><b>${b}</b><small>${t}</small></li>`).join('')}</ol></div>`).join('')}</div>`;

const svg = (w, h, label, inner) => `<svg class="viz" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${attr(label)}">${inner}</svg>`;
const text = (x, y, t, cls = '', anchor = 'middle') => `<text x="${r1(x)}" y="${r1(y)}" class="${cls}" text-anchor="${anchor}">${t}</text>`;
function ticks(max) { const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw)), s = (max > 20 ? [1, 2, 2.5, 5, 10] : [1, 2, 5, 10]).find((k) => k * p >= raw) * p, out = []; for (let v = 0; v < max + s * 0.999; v += s) out.push(+v.toFixed(9)); return out; }
// A column with a rounded top and a square foot, or a bar with a rounded end.
const up = (x, y, w, h) => { const r = Math.min(4, w / 2, h); return `M${r1(x)},${r1(y + h)}v${r1(-(h - r))}q0,${-r} ${r},${-r}h${r1(w - 2 * r)}q${r},0 ${r},${r}v${r1(h - r)}z`; };
const across = (x, y, w, h) => { const s = Math.sign(w) || 1, l = Math.abs(w), r = Math.min(4, l, h / 2); return `M${r1(x)},${r1(y)}h${r1(s * (l - r))}q${s * r},0 ${s * r},${r}v${r1(h - 2 * r)}q0,${r} ${-s * r},${r}h${r1(-s * (l - r))}z`; };

// Room for the widest label, and a row label that breaks over two lines when it is wider than its column.
const room = (labels, min, pad = 12) => Math.max(min, ...labels.map((t) => String(t ?? '').length * 6.9 + pad));
const rowLabel = (lw, y, t) => {
  const cut = String(t).length * 6.7 > lw - 10 ? [...t].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 0).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0] : 0;
  return cut ? text(lw - 10, y - 3, t.slice(0, cut), 'lab', 'end') + text(lw - 10, y + 11, t.slice(cut + 1), 'lab', 'end') : text(lw - 10, y + 4, t, 'lab', 'end');
};
// Columns. data: [{ l: label, v, tone, t: cap label (optional), tip, goal }]; goal (optional) is a short line across the column, such as a budget, and moves the cap label inside the column. bar: the widest a column may be; ref: { v, t } draws a dashed reference line; span: values the axis must include, so two panels share a scale.
export function columns({ w, h = 250, data, ref, span = [], label, fmt = compact, unit = '', bar = 24 }) {
  const B = 24, T = 20, low = Math.min(0, ...span, ...data.map((d) => d.v)), high = Math.max(0, ...span, ...data.map((d) => Math.max(d.v, d.goal ?? 0)), ref?.v || 0), all = ticks(Math.max(high, -low)), s = all[1], tk = all.filter((v) => v < high + s * 0.999);
  for (let v = -s; v > low - s; v -= s) tk.unshift(+v.toFixed(9));
  const L = room(tk.map(fmt), 44), top = tk.at(-1), bot = tk[0], y = (v) => T + (h - T - B - (low < 0 ? 14 : 0)) * ((top - v) / (top - bot)), band = (w - L) / data.length, bw = Math.min(bar, band * 0.66), over = Math.min(5, (band - bw) / 2 - 2);
  const cap = (d, cx) => { if (d.goal == null) return text(Math.min(cx, w - String(d.t).length * 4.6), d.v < 0 ? y(d.v) + 14 : y(d.v) - 6, d.t, 'val'); const a = y(d.v), g = y(d.goal); return text(cx, (g > a && g < a + 20 ? g : a) + 17, d.t, `in ${d.tone || ''}`); };
  return svg(w, h, label, tk.map((v) => `<line class="${v || !low ? 'grid' : 'base'}" x1="${L}" x2="${w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>${text(L - 8, y(v) + 4, fmt(v), 'ax', 'end')}`).join('')
    + data.map((d, i) => { const cx = L + band * (i + 0.5), neg = d.v < 0; return `<g data-tip="${attr(d.tip || `${d.l}: ${num(d.v)}${unit}`)}"><rect class="hit" x="${r1(cx - band / 2)}" y="${T}" width="${r1(band)}" height="${h - T - B}"/>${neg ? `<rect class="m ${d.tone || ''}" x="${r1(cx - bw / 2)}" y="${r1(y(0))}" width="${r1(bw)}" height="${r1(y(d.v) - y(0))}" rx="2"/>` : d.v ? `<path class="m ${d.tone || ''}" d="${up(cx - bw / 2, y(d.v), bw, y(0) - y(d.v))}"/>` : ''}${d.goal == null ? '' : `<line class="mid" x1="${r1(cx - bw / 2 - over)}" x2="${r1(cx + bw / 2 + over)}" y1="${r1(y(d.goal))}" y2="${r1(y(d.goal))}"/>`}${d.t ? cap(d, cx) : ''}${text(cx, h - 6, d.l, 'ax')}</g>`; }).join('')
    + (ref ? `<line class="ref" x1="${L}" x2="${w}" y1="${r1(y(ref.v))}" y2="${r1(y(ref.v))}"/>${(ref.side === 'start' ? text(L + 4, y(ref.v) - 6, ref.t, 'note', 'start') : text(w, y(ref.v) - 6, ref.t, 'note', 'end'))}` : ''));
}

const day = (s) => Date.parse(`${s}T00:00Z`) / 864e5, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const nice = (s) => `${MON[+s.slice(5, 7) - 1]} ${+s.slice(8)}`;
// Columns on a true calendar axis. data: [{ d: '2026-08-31', v, tone, t, tip }]; cuts: [{ d, t, side }] draw a vertical line before that day.
export function timeline({ w, h = 250, from, to, data, cuts = [], label, fmt = compact }) {
  const L = 44, B = 24, T = 34, tk = ticks(Math.max(...data.map((d) => d.v))), top = tk.at(-1), a = day(from), step = (w - L) / (day(to) - a + 1), x = (s) => L + (day(s) - a) * step, y = (v) => T + (h - T - B) * (1 - v / top), bw = Math.max(3, Math.min(24, step - 2));
  const firsts = []; for (let d = a; d <= day(to); d++) { const s = new Date(d * 864e5).toISOString().slice(0, 10); if (d === a || s.endsWith('-01')) firsts.push(s); }
  return svg(w, h, label, tk.map((v) => `<line class="grid" x1="${L}" x2="${w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>${text(L - 8, y(v) + 4, fmt(v), 'ax', 'end')}`).join('')
    + firsts.map((s) => `<line class="tick" x1="${r1(x(s))}" x2="${r1(x(s))}" y1="${y(0)}" y2="${r1(y(0) + 6)}"/>${text(x(s) + 4, h - 6, firsts.length > 6 ? MON[+s.slice(5, 7) - 1].slice(0, w < 500 ? 1 : 3) : nice(s), 'ax', 'start')}`).join('')
    + cuts.map((c) => `<line class="ref" x1="${r1(x(c.d))}" x2="${r1(x(c.d))}" y1="12" y2="${y(0)}"/>${text(x(c.d) + (c.side === 'end' ? -6 : 6), 20, c.t, 'note', c.side || 'start')}`).join('')
    + data.map((d) => { const cx = x(d.d) + step / 2, hw = Math.max(step, 12); return `<g data-tip="${attr(d.tip || `${nice(d.d)}: ${num(d.v)}`)}"><rect class="hit" x="${r1(cx - hw / 2)}" y="${T}" width="${r1(hw)}" height="${h - T - B}"/><path class="m ${d.tone || ''}" d="${up(cx - bw / 2, y(d.v), bw, y(0) - y(d.v))}"/>${d.t ? text(cx, y(d.v) - 6, d.t, 'val') : ''}</g>`; }).join(''));
}

// Horizontal bars. rows: [{ l, v, t: end label, tone, tip }]. Negative values run left from zero. band: [lo, hi, text] shades a tolerance range.
export function hbars({ w, rows, label, lw = 150, rh = 28, max, ref, band }) {
  if (w < 500) lw = Math.min(room(rows.map((r) => r.l), 60, 22), w * 0.36);
  const T = ref || band ? 24 : 4, neg = Math.min(0, ...rows.map((r) => r.v), band?.[0] ?? 0), pos = max ?? Math.max(...rows.map((r) => r.v), ref?.v || 0, band?.[1] ?? 0), R = room(rows.map((r) => (r.v < 0 ? '' : r.t)), 62), NL = neg ? room(rows.map((r) => (r.v < 0 ? r.t : '')), 62) : 0, x = (v) => lw + NL + (w - lw - NL - R) * ((v - neg) / (pos - neg || 1)), h = T + rows.length * rh + 4, bh = Math.min(18, rh - 8);
  return svg(w, h, label, (band ? `<rect class="band" x="${r1(x(band[0]))}" y="${T - 4}" width="${r1(x(band[1]) - x(band[0]))}" height="${h - T}"/>${text((x(band[0]) + x(band[1])) / 2, 14, band[2], 'note')}` : '')
    + rows.map((r, i) => { const y = T + i * rh, end = x(r.v), left = r.v < 0; return `<g data-tip="${attr(r.tip || `${r.l}: ${r.t}`)}"><rect class="hit" x="0" y="${y}" width="${w}" height="${rh}"/>${rowLabel(lw, y + rh / 2, r.l)}${r.v ? `<path class="m ${r.tone || ''}" d="${across(x(0), y + (rh - bh) / 2, end - x(0), bh)}"/>` : ''}${text(ref && !left && end < x(ref.v) ? x(ref.v) + 7 : end + (left ? -7 : 7), y + rh / 2 + 4, r.t, 'val', left ? 'end' : 'start')}</g>`; }).join('')
    + `<line class="base" x1="${r1(x(0))}" x2="${r1(x(0))}" y1="${T - 4}" y2="${h}"/>`
    + (ref ? `<line class="ref" x1="${r1(x(ref.v))}" x2="${r1(x(ref.v))}" y1="${T - 4}" y2="${h}"/>${text(x(ref.v) + (ref.side === 'end' ? -5 : 5), 14, ref.t, 'note', ref.side || 'start')}` : ''));
}

// Bridge from one total to another. steps: [{ l: 'name|second line', v, t, tone, total }]; a step without `total` floats from where the last one ended.
export function bridge({ w, h = 260, steps, label, floor = 0 }) {
  const B = 40, T = 24; let run = 0;
  const s = steps.map((d) => { const a = d.total ? floor : run, b = d.total ? d.v : run + d.v; run = b; return { ...d, a, b }; }), top = Math.max(...s.map((d) => Math.max(d.a, d.b))), y = (v) => T + (h - T - B) * (1 - (v - floor) / (top - floor)), band = w / s.length, bw = Math.min(92, band * 0.62);
  return svg(w, h, label, s.map((d, i) => { const cx = band * (i + 0.5), hi = y(Math.max(d.a, d.b)), bh = Math.max(2, Math.abs(y(d.a) - y(d.b))), [l1, l2 = ''] = d.l.split('|');
    return `<g data-tip="${attr(d.tip || `${l1}: ${d.t}`)}"><rect class="m ${d.tone || ''}" x="${r1(cx - bw / 2)}" y="${r1(hi)}" width="${r1(bw)}" height="${r1(bh)}" rx="${bh > 8 ? 3 : 0}"/>${text(cx, hi - 7, d.t, 'val')}${text(cx, h - 23, l1, 'lab')}${text(cx, h - 7, l2, 'ax')}</g>${i < s.length - 1 ? `<line class="join" x1="${r1(cx + bw / 2)}" x2="${r1(cx + band - bw / 2)}" y1="${r1(y(d.b))}" y2="${r1(y(d.b))}"/>` : ''}`; }).join('') + `<line class="base" x1="0" x2="${w}" y1="${h - B}" y2="${h - B}"/>`);
}

// One dot per record. groups: [{ l, pts: [{ v, tone, tip }], mid }]; mid draws the median tick. Dots at a similar value spread sideways so none hide.
export function dots({ w, h = 270, groups, label, r = 3.6 }) {
  const L = 44, B = 24, T = 12, tk = ticks(Math.max(...groups.flatMap((g) => g.pts.map((p) => p.v)))), top = tk.at(-1), y = (v) => T + (h - T - B) * (1 - v / top), band = (w - L) / groups.length;
  return svg(w, h, label, tk.map((v) => `<line class="grid" x1="${L}" x2="${w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>${text(L - 8, y(v) + 4, compact(v), 'ax', 'end')}`).join('')
    + groups.map((g, i) => {
      const cx = L + band * (i + 0.5), rad = w < 500 ? 2 : r, half = band / 2 - rad - 1, put = [];
      return [...g.pts].sort((a, b) => a.v - b.v).map((p) => {
        const py = y(p.v); let dx = 0;
        for (let k = 1; k < 40 && put.some(([qx, qy]) => (qx - dx) ** 2 + (qy - py) ** 2 < (2 * rad) ** 2); k++) dx = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * rad;
        dx = Math.max(-half, Math.min(half, dx)); put.push([dx, py]);
        return `<circle class="m ${p.tone || ''}" cx="${r1(cx + dx)}" cy="${r1(py)}" r="${rad}" data-tip="${attr(p.tip)}"/>`;
      }).join('') + (g.mid != null ? `<line class="mid" x1="${r1(cx - band * 0.42)}" x2="${r1(cx + band * 0.42)}" y1="${r1(y(g.mid))}" y2="${r1(y(g.mid))}"/>${g.midT ? text(cx + band * 0.42, y(g.mid) - 6, g.midT, 'val', 'end') : ''}` : '') + text(cx, h - 6, g.l, 'ax');
    }).join(''));
}

// Two dates per record joined by a line. rows: [{ l, a, b, t, tone, tip, open }], a and b are ISO dates; cut marks a boundary. An open row has no second date yet: its line is dashed and has no end dot.
export function spans({ w, rows, from, to, cut, label, lw = 92, rh = 27 }) {
  const T = 24, h = T + rows.length * rh + 22, x = (s) => lw + (w - lw - 58) * ((day(s) - day(from)) / (day(to) - day(from)));
  return svg(w, h, label, (cut ? `<line class="ref" x1="${r1(x(cut.d))}" x2="${r1(x(cut.d))}" y1="6" y2="${h - 20}"/>${text(x(cut.d) - 6, 15, cut.l, 'note', 'end')}${text(x(cut.d) + 6, 15, cut.r, 'note', 'start')}` : '')
    + rows.map((r, i) => { const y = T + i * rh + rh / 2; return `<g data-tip="${attr(r.tip)}"><rect class="hit" x="0" y="${y - rh / 2}" width="${w}" height="${rh}"/>${text(lw - 12, y + 4, r.l, 'lab', 'end')}<line class="${r.open ? 'line dash' : 'span'} ${r.tone || ''}" x1="${r1(x(r.a))}" x2="${r1(x(r.b))}" y1="${y}" y2="${y}"/><circle class="m g" cx="${r1(x(r.a))}" cy="${y}" r="5"/>${r.open ? '' : `<circle class="m ${r.tone || ''}" cx="${r1(x(r.b))}" cy="${y}" r="5"/>`}${text(x(r.b) + 11, y + 4, r.t, 'val', 'start')}</g>`; }).join('')
    + [from, to].map((s, i) => text(x(s), h - 4, nice(s), 'ax', i ? 'end' : 'start')).join(''));
}

// One small square per record, filled row by row.
export function squares({ w, items, label, size = 13 }) {
  const per = Math.floor(w / (size + 3));
  return svg(w, Math.ceil(items.length / per) * (size + 3) + 4, label, items.map((d, i) => `<rect class="m ${d.tone}" x="${(i % per) * (size + 3)}" y="${Math.floor(i / per) * (size + 3)}" width="${size}" height="${size}" rx="2" data-tip="${attr(d.tip)}"/>`).join(''));
}

// Lines and areas on a numeric x axis; the first series is drawn on top. series: [{ pts: [[x, y]], tone, area, dash, step, n }]; xt: [[x, label]]; zones: [{ a, b, t }] shade a span of x;
// cuts: [{ x, t, side }] and ref: { v, t } draw dashed lines; tags: [{ x, y, t, side }] write on the plot; tip(x, i) is the hover text at the i-th point of the first series.
export function lines({ w, h = 260, x, xt, y, series, label, fmt = compact, zones = [], cuts = [], tags = [], ref, tip, xl }) {
  const B = xl ? 40 : 24, T = zones.length || cuts.length ? 30 : 16, R = 12, tk = y ? y[2] : ticks(Math.max(...series.flatMap((s) => s.pts.map((p) => p[1])))), lo = y ? y[0] : 0, hi = y ? y[1] : tk.at(-1), L = room(tk.map(fmt), 44);
  const X = (v) => L + (w - L - R) * ((v - x[0]) / (x[1] - x[0])), Y = (v) => T + (h - T - B) * (1 - (v - lo) / (hi - lo)), P = series[0].pts, hw = (i) => (i < 0 || i >= P.length ? 0 : X(P[i][0]));
  const path = (s) => s.pts.map(([a, b], i) => (i ? (s.step ? `H${r1(X(a))}V${r1(Y(b))}` : `L${r1(X(a))},${r1(Y(b))}`) : `M${r1(X(a))},${r1(Y(b))}`)).join('');
  return svg(w, h, label, zones.map((z) => `<rect class="band" x="${r1(X(z.a))}" y="${T}" width="${r1(X(z.b) - X(z.a))}" height="${h - T - B}"/>${text((X(z.a) + X(z.b)) / 2, 18, z.t, 'note')}`).join('')
    + tk.map((v) => `<line class="${v === 0 && lo < 0 ? 'base' : 'grid'}" x1="${L}" x2="${w - R}" y1="${r1(Y(v))}" y2="${r1(Y(v))}"/>${text(L - 8, Y(v) + 4, fmt(v), 'ax', 'end')}`).join('')
    + xt.map(([v, t]) => text(X(v), h - B + 18, t, 'ax', X(v) > w - 30 ? 'end' : 'middle')).join('') + (xl ? text((L + w - R) / 2, h - 5, xl, 'ax') : '')
    + [...series].reverse().map((s) => (s.area ? `<path class="area ${s.tone || ''}" d="${path(s)}L${r1(X(s.pts.at(-1)[0]))},${r1(Y(Math.max(0, lo)))}L${r1(X(s.pts[0][0]))},${r1(Y(Math.max(0, lo)))}z"/>` : '') + `<path class="line ${s.tone || ''}${s.dash ? ' dash' : ''}" d="${path(s)}"/>`).join('')
    + cuts.map((c) => `<line class="ref" x1="${r1(X(c.x))}" x2="${r1(X(c.x))}" y1="${T - 6}" y2="${h - B}"/>${text(X(c.x) + (c.side === 'end' ? -6 : 6), T - 10, c.t, 'note', c.side || 'start')}`).join('')
    + (ref ? `<line class="ref" x1="${L}" x2="${w - R}" y1="${r1(Y(ref.v))}" y2="${r1(Y(ref.v))}"/>${text(w - R, Y(ref.v) - 6, ref.t, 'note', 'end')}` : '')
    + tags.map((t) => `${t.dot ? `<circle class="m ${t.tone || ''}" cx="${r1(X(t.x))}" cy="${r1(Y(t.y))}" r="5"/>` : ''}${text(X(t.x) + (t.dx || 0), Y(t.y) + (t.dy ?? -9), t.t, 'val', t.side || 'middle')}`).join('')
    + (tip ? P.map(([a], i) => { const l = i ? (hw(i - 1) + hw(i)) / 2 : X(a), r = i < P.length - 1 ? (hw(i) + hw(i + 1)) / 2 : X(a) + 6; return `<g class="pt" data-tip="${attr(tip(a, i))}"><rect class="hit" x="${r1(l)}" y="${T}" width="${r1(Math.max(1, r - l))}" height="${h - T - B}"/>${series.map((s) => (s.pts[i] ? `<circle class="m ${s.tone || ''}" cx="${r1(X(s.pts[i][0]))}" cy="${r1(Y(s.pts[i][1]))}" r="4.5"/>` : '')).join('')}</g>`; }).join('') : ''));
}

// Bars split into parts. rows: [{ l, parts: [{ v, t: value label, n: name under the part, tone, tip }] }]. Labels that do not fit are dropped; the tooltip keeps them.
export function stacks({ w, rows, label, lw = 0, bh = 34, max }) {
  if (w < 500) lw = Math.min(lw, w * 0.3);
  const rh = bh + 50, m = max || Math.max(...rows.map((r) => r.parts.reduce((a, p) => a + p.v, 0))), k = (w - lw) / m, fits = (t, px) => t && String(t).length * 6.9 < px + 2;
  return svg(w, rows.length * rh, label, rows.map((r, i) => { let x = lw; const y = i * rh + 20; return (r.l ? rowLabel(lw, y + bh / 2, r.l) : '') + r.parts.map((p) => { const pw = p.v * k, x0 = x; x += pw; return `<g data-tip="${attr(p.tip || `${p.n}: ${p.t}`)}"><rect class="m ${p.tone || ''}" x="${r1(x0)}" y="${y}" width="${r1(Math.max(1.5, pw - 2))}" height="${bh}" rx="2"/>${fits(p.t, pw) ? text(x0 + pw / 2, y - 6, p.t, 'val') : ''}${fits(p.n, pw) ? text(x0 + pw / 2, y + bh + 16, p.n, 'ax') : ''}</g>`; }).join(''); }).join(''));
}

// Columns split into parts, stacked from the bottom. data: [{ l, parts: [{ v, tone, n }], t }].
export function stackcols({ w, h = 260, data, label, fmt = compact, unit = '', ref }) {
  const L = 44, B = 24, T = 20, sum = (d) => d.parts.reduce((a, p) => a + p.v, 0), tk = ticks(Math.max(...data.map(sum), ref?.v || 0)), top = tk.at(-1), y = (v) => T + (h - T - B) * (1 - v / top), band = (w - L) / data.length, bw = Math.min(46, band * 0.72);
  return svg(w, h, label, tk.map((v) => `<line class="grid" x1="${L}" x2="${w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>${text(L - 8, y(v) + 4, fmt(v), 'ax', 'end')}`).join('')
    + data.map((d, i) => { const cx = L + band * (i + 0.5); let at = 0; return d.parts.map((p) => { const y0 = y(at + p.v), ph = y(at) - y0; at += p.v; return p.v ? `<rect class="m ${p.tone || ''}" x="${r1(cx - bw / 2)}" y="${r1(y0)}" width="${r1(bw)}" height="${r1(Math.max(1, ph - 2))}" rx="1.5" data-tip="${attr(`${d.l}, ${p.n}: ${num(p.v, p.d ?? 0)}${unit}`)}"/>` : ''; }).join('') + (d.t ? text(cx, y(at) - 6, d.t, 'val') : '') + text(cx, h - 6, d.l, 'ax'); }).join('')
    + (ref ? `<line class="ref" x1="${L}" x2="${w}" y1="${r1(y(ref.v))}" y2="${r1(y(ref.v))}"/>${text(w, y(ref.v) - 6, ref.t, 'note', 'end')}` : ''));
}

// Bars over time. rows: [{ l, a, b, t, tone, tip }] with a and b in axis units; xt: [[value, label]].
export function gantt({ w, rows, x, xt, label, lw = 150, rh = 34, cuts = [] }) {
  if (w < 500) lw = Math.min(room(rows.map((r) => r.l), 60, 22), w * 0.34);
  const T = cuts.length ? 26 : 8, X = (v) => lw + (w - lw - 12) * ((v - x[0]) / (x[1] - x[0])); let h = T;
  // The value sits inside its bar, else to the right, else to the left, else on a line of its own below.
  const R = rows.map((r) => { const y = h, bw = Math.max(9, X(r.b) - X(r.a)), n = (r.t || '').length * 7, side = !r.t ? '' : n < bw - 10 ? 'in' : X(r.a) + bw + 8 + n <= w ? 'right' : X(r.a) - 8 - n >= lw ? 'left' : 'below'; h += rh + (side === 'below' ? 16 : 0); return { ...r, y, bw, n, side }; });
  h += 24;
  return svg(w, h, label, xt.map(([v, t]) => `<line class="grid" x1="${r1(X(v))}" x2="${r1(X(v))}" y1="${T}" y2="${h - 22}"/>${text(X(v), h - 6, t, 'ax', X(v) > w - 30 ? 'end' : 'middle')}`).join('')
    + R.map((r) => `<g data-tip="${attr(r.tip || `${r.l}: ${r.t}`)}"><rect class="hit" x="0" y="${r.y}" width="${w}" height="${rh}"/>${rowLabel(lw, r.y + rh / 2, r.l)}<rect class="m ${r.tone || ''}" x="${r1(X(r.a))}" y="${r.y + 6}" width="${r1(r.bw)}" height="${rh - 12}" rx="3"/>${{ in: () => text(X(r.a) + r.bw / 2, r.y + rh / 2 + 4, r.t, `in ${r.tone || ''}`), right: () => text(X(r.a) + r.bw + 8, r.y + rh / 2 + 4, r.t, 'val', 'start'), left: () => text(X(r.a) - 8, r.y + rh / 2 + 4, r.t, 'val', 'end'), below: () => text(Math.max(lw, Math.min(X(r.a), w - r.n)), r.y + rh + 9, r.t, 'val', 'start') }[r.side]?.() ?? ''}</g>`).join('')
    + cuts.map((c) => `<line class="ref" x1="${r1(X(c.x))}" x2="${r1(X(c.x))}" y1="${T - 6}" y2="${h - 22}"/>${text(X(c.x) + (c.side === 'end' ? -6 : 6), 15, c.t, 'note', c.side || 'start')}`).join(''));
}

export const art = (h, label, inner) => `<svg class="viz art" viewBox="0 0 440 ${h}" role="img" aria-label="${attr(label)}">${inner}</svg>`;
export const pin = (x, y, n) => `<g class="pin"><circle cx="${x}" cy="${y}" r="11"/><text x="${x}" y="${y + 4.5}" text-anchor="middle">${n}</text></g>`;
export const split = (drawing, notes, more = '') => `<div class="split"><div>${drawing}</div><div><ol class="notes">${notes.map(([b, t]) => `<li><b>${b}</b><span>${t}</span></li>`).join('')}</ol>${more}</div></div>`;

// A plain HTML grid. rows of cells; a cell is text or [text, class]. Classes: heat0-heat4, yes, no, part.
export const grid = (head, rows, cls = '') => `<div class="gridwrap"><table class="gridt ${cls}"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => { const [t, k = '', tip] = Array.isArray(c) ? c : [c]; return i ? `<td class="${k}"${tip ? ` data-tip="${attr(tip)}"` : ''}>${t}</td>` : `<th scope="row">${t}</th>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;

// One tooltip for every mark. pointerover also fires on a tap, so phones get it too.
export function tips(box) {
  const tip = Object.assign(document.createElement('div'), { className: 'viztip', hidden: true }); box.append(tip);
  box.addEventListener('pointerover', (e) => {
    const m = e.target.closest('[data-tip]'); tip.hidden = !m; if (!m) return;
    tip.textContent = m.dataset.tip;
    const b = box.getBoundingClientRect(), shape = m.querySelector('.m') || m, r = shape.getBoundingClientRect(), half = tip.offsetWidth / 2;
    tip.style.left = `${Math.max(half + 4, Math.min(b.width - half - 4, r.left + r.width / 2 - b.left))}px`; tip.style.top = `${Math.max(tip.offsetHeight + 4, r.top - b.top - 8)}px`;
  });
  box.addEventListener('pointerleave', () => { tip.hidden = true; });
  box.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') tip.hidden = true; });
}
