// Report pages: the charts used by lesson views that carry `page` in place of tables (see lessons/dmmonths.js).
// Each function returns markup for a given width w, so phones get a chart drawn for a narrow screen instead of a shrunken one.
// Tones: '' = blue (the point of the chart), 'g' = gray (context), 'bad' = red (needs follow-up). Any mark with data-tip shows it on hover or tap.
export const LEGEND = [['var(--c1)', 'the point'], ['var(--c0)', 'context'], ['var(--bad)', 'needs follow-up']];
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const r1 = (n) => +n.toFixed(1);
export const num = (n, d = 0) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const compact = (n) => (Math.abs(n) >= 10000 ? `${num(n / 1000)}K` : num(n));

export const sheet = (title, sub, inner, src) => `<article class="sheet"><h4>${title}</h4><p class="sub">${sub}</p>${inner}<footer>${src}</footer></article>`;
export const key = (...items) => `<div class="keys">${items.map(([tone, t]) => `<span><i class="${tone}"></i>${t}</span>`).join('')}</div>`;
export const tiles = (items) => `<div class="tiles">${items.map(([label, value, note, tone]) => `<div class="${tone || ''}"><small>${label}</small><b>${value}</b><span>${note}</span></div>`).join('')}</div>`;
export const panels = (...items) => `<div class="panels">${items.map(([t, inner]) => `<section><h5>${t}</h5>${inner}</section>`).join('')}</div>`;

// Boxes joined by arrows. rows: [heading, [[name, note, 'gap' for a dashed box]]].
export const flow = (...rows) => `<div class="flow">${rows.map(([h, s]) => `<div><h5>${h}</h5><ol>${s.map(([b, t, c]) => `<li class="${c || ''}"><b>${b}</b><small>${t}</small></li>`).join('')}</ol></div>`).join('')}</div>`;

const svg = (w, h, label, inner) => `<svg class="viz" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${attr(label)}">${inner}</svg>`;
const text = (x, y, t, cls = '', anchor = 'middle') => `<text x="${r1(x)}" y="${r1(y)}" class="${cls}" text-anchor="${anchor}">${t}</text>`;
function ticks(max) { const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].find((k) => k * p >= raw) * p, out = []; for (let v = 0; v < max + s * 0.999; v += s) out.push(v); return out; }
// A column with a rounded top and a square foot, or a bar with a rounded end.
const up = (x, y, w, h) => { const r = Math.min(4, w / 2, h); return `M${r1(x)},${r1(y + h)}v${r1(-(h - r))}q0,${-r} ${r},${-r}h${r1(w - 2 * r)}q${r},0 ${r},${r}v${r1(h - r)}z`; };
const across = (x, y, w, h) => { const s = Math.sign(w) || 1, l = Math.abs(w), r = Math.min(4, l, h / 2); return `M${r1(x)},${r1(y)}h${r1(s * (l - r))}q${s * r},0 ${s * r},${r}v${r1(h - 2 * r)}q0,${r} ${-s * r},${r}h${r1(-s * (l - r))}z`; };

// Columns. data: [{ l: label, v, tone, t: cap label (optional), tip }]; ref: { v, t } draws a dashed reference line.
export function columns({ w, h = 250, data, ref, label, fmt = compact, unit = '' }) {
  const L = 44, B = 24, T = 20, tk = ticks(Math.max(...data.map((d) => d.v), ref?.v || 0)), top = tk.at(-1), y = (v) => T + (h - T - B) * (1 - v / top), band = (w - L) / data.length, bw = Math.min(24, band * 0.66);
  return svg(w, h, label, tk.map((v) => `<line class="grid" x1="${L}" x2="${w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>${text(L - 8, y(v) + 4, fmt(v), 'ax', 'end')}`).join('')
    + data.map((d, i) => { const cx = L + band * (i + 0.5); return `<g data-tip="${attr(d.tip || `${d.l}: ${num(d.v)}${unit}`)}"><rect class="hit" x="${r1(cx - band / 2)}" y="${T}" width="${r1(band)}" height="${h - T - B}"/>${d.v ? `<path class="m ${d.tone || ''}" d="${up(cx - bw / 2, y(d.v), bw, y(0) - y(d.v))}"/>` : ''}${d.t ? text(cx, y(d.v) - 6, d.t, 'val') : ''}${text(cx, h - 6, d.l, 'ax')}</g>`; }).join('')
    + (ref ? `<line class="ref" x1="${L}" x2="${w}" y1="${r1(y(ref.v))}" y2="${r1(y(ref.v))}"/>${text(w, y(ref.v) - 6, ref.t, 'note', 'end')}` : ''));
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
  if (w < 500) lw = Math.min(lw, 120);
  const T = ref || band ? 24 : 4, neg = Math.min(0, ...rows.map((r) => r.v), band?.[0] ?? 0), pos = max ?? Math.max(...rows.map((r) => r.v), ref?.v || 0, band?.[1] ?? 0), R = 62, NL = neg ? 62 : 0, x = (v) => lw + NL + (w - lw - NL - R) * ((v - neg) / (pos - neg || 1)), h = T + rows.length * rh + 4, bh = Math.min(18, rh - 8);
  return svg(w, h, label, (band ? `<rect class="band" x="${r1(x(band[0]))}" y="${T - 4}" width="${r1(x(band[1]) - x(band[0]))}" height="${h - T}"/>${text((x(band[0]) + x(band[1])) / 2, 14, band[2], 'note')}` : '')
    + rows.map((r, i) => { const y = T + i * rh, end = x(r.v), left = r.v < 0; return `<g data-tip="${attr(r.tip || `${r.l}: ${r.t}`)}"><rect class="hit" x="0" y="${y}" width="${w}" height="${rh}"/>${text(lw - 10, y + rh / 2 + 4, r.l, 'lab', 'end')}${r.v ? `<path class="m ${r.tone || ''}" d="${across(x(0), y + (rh - bh) / 2, end - x(0), bh)}"/>` : ''}${text(ref && !left && end < x(ref.v) ? x(ref.v) + 7 : end + (left ? -7 : 7), y + rh / 2 + 4, r.t, 'val', left ? 'end' : 'start')}</g>`; }).join('')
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

// Two dates per record joined by a line. rows: [{ l, a, b, t, tone, tip }], a and b are ISO dates; cut marks a boundary.
export function spans({ w, rows, from, to, cut, label, lw = 92, rh = 27 }) {
  const T = 24, h = T + rows.length * rh + 22, x = (s) => lw + (w - lw - 58) * ((day(s) - day(from)) / (day(to) - day(from)));
  return svg(w, h, label, (cut ? `<line class="ref" x1="${r1(x(cut.d))}" x2="${r1(x(cut.d))}" y1="6" y2="${h - 20}"/>${text(x(cut.d) - 6, 15, cut.l, 'note', 'end')}${text(x(cut.d) + 6, 15, cut.r, 'note', 'start')}` : '')
    + rows.map((r, i) => { const y = T + i * rh + rh / 2; return `<g data-tip="${attr(r.tip)}"><rect class="hit" x="0" y="${y - rh / 2}" width="${w}" height="${rh}"/>${text(lw - 12, y + 4, r.l, 'lab', 'end')}<line class="span ${r.tone || ''}" x1="${r1(x(r.a))}" x2="${r1(x(r.b))}" y1="${y}" y2="${y}"/><circle class="m g" cx="${r1(x(r.a))}" cy="${y}" r="5"/><circle class="m ${r.tone || ''}" cx="${r1(x(r.b))}" cy="${y}" r="5"/>${text(x(r.b) + 11, y + 4, r.t, 'val', 'start')}</g>`; }).join('')
    + [from, to].map((s, i) => text(x(s), h - 4, nice(s), 'ax', i ? 'end' : 'start')).join(''));
}

// One small square per record, filled row by row.
export function squares({ w, items, label, size = 13 }) {
  const per = Math.floor(w / (size + 3));
  return svg(w, Math.ceil(items.length / per) * (size + 3) + 4, label, items.map((d, i) => `<rect class="m ${d.tone}" x="${(i % per) * (size + 3)}" y="${Math.floor(i / per) * (size + 3)}" width="${size}" height="${size}" rx="2" data-tip="${attr(d.tip)}"/>`).join(''));
}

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
