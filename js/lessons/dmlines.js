import { DATA, MONTH_NAMES, SRC, inMonth, order } from './dmorders.js';
import { LINES, line } from './dmpolines.js';
import { LEGEND, columns, dots, grid, hbars, key, num, panels, sheet, tiles } from '../report.js';

// Work. The 976 real lines on the Diesel Monitor's 348 orders. Tax-per-gallon figures are computed for this lesson and are not published on the Monitor.
// Rates: federal diesel excise 24.4 cents per gallon (EIA, Jan 2026); Ohio state diesel tax 47 cents per gallon standard, with a state motor fuel tax holiday from Oct 4, 2026 to Jan 2, 2027 (Ohio Department of Taxation).
const usd = (n, d = 2) => `$${num(n, d)}`, half = (w) => (w > 500 ? (w - 28) / 2 : w), res = (cols, rows) => ({ cols: cols.split(' '), rows });
const short = (p, w) => (w < 500 ? p.replace('Biodiesel', 'Bio') : p), isFuel = (p) => /^Diesel t(ank|ransport)/.test(p);
const kinds = [...new Set(line.map((l) => l.product))].map((p) => { const r = line.filter((l) => l.product === p); return { p, n: r.length, usd: +r.reduce((a, l) => a + l.amount, 0).toFixed(2), same: r.filter((l) => l.qty === l.amount).length }; }).sort((a, b) => b.n - a.n);
const tax = kinds.filter((k) => /taxes/.test(k.p)), fuel = kinds.filter((k) => isFuel(k.p)), extra = kinds.filter((k) => !/taxes/.test(k.p) && !isFuel(k.p)), count = (a) => a.reduce((s, k) => s + k.n, 0);
const winter = extra.filter((k) => /winterizer/.test(k.p)), money = (a) => a.reduce((s, k) => s + k.usd, 0);

const START = '2026-10-04', LOW = 5, rate = (o) => 100 * o.tax_usd / o.gallons;   // cents of tax per diesel gallon
const median = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length / 2; return s.length % 2 ? s[h - 0.5] : (s[h - 1] + s[h]) / 2; };
const all = order.map(rate), example = order.find((o) => o.po === 'PO585255'), dieselTax = order.filter((o) => o.tax_line === 'Diesel');
const before = dieselTax.filter((o) => o.listed_date < START), after = dieselTax.filter((o) => o.listed_date >= START), med = [before, after].map((r) => +median(r.map(rate)).toFixed(1));
const low = (r) => r.filter((o) => rate(o) < LOW).length, lowBefore = low(before);
const periods = [...MONTH_NAMES.map((l, i) => ({ l: i === 9 ? 'Oct 2' : l, k: `2026-${String(i + 1).padStart(2, '0')}`, r: inMonth(i, before) })), { l: 'Oct 26', k: 'after', r: after }];
const july = periods[6];

export default {
  id: 'dmlines', group: 'work', track: 'work', title: 'What Is on a Purchase Order: Taxes, Blends, Add-ons', icon: 'receipt', time: 14, level: 'Intermediate',
  tagline: 'The lines that sit around the diesel line on the Monitor’s 348 orders: tax, biodiesel and winterizer, the 2026 Ohio tax holiday, and why dollars per diesel gallon is a trap.',
  stats: [], legend: LEGEND,
  learn: [
    { t: 'What kinds of lines a fuel purchase order carries', at: 0 }, { t: 'How tax lines are recorded on the Monitor’s orders', at: 1 },
    { t: 'What biodiesel and winterizer lines are', at: 2 }, { t: 'Why a tax-per-gallon ratio mixes definitions', at: 3 },
    { t: 'What the Ohio tax holiday can and cannot explain in the data', at: 4 }, { t: 'What an analyst does when a rule changes mid-series', at: 5 },
  ],
  steps: [
    { short: 'Lines', tag: 'DATA', views: [
      { name: 'Lines', tone: 'ok', title: 'An order is more than its diesel line',
        body: [`Each purchase order in the public records has several lines. Across the ${order.length} selected orders, the Monitor classifies ${count(fuel)} main diesel lines (one order has two), ${count(tax)} tax lines (exactly one per order) and ${count(extra)} other lines. Only the diesel lines feed the gallon count.`, 'Classifying lines by kind is the first transform step. It decides what counts as volume and what counts as money.'],
        page: (w) => sheet(`Only ${count(fuel)} of the ${line.length} order lines are diesel fuel`, 'Purchase-order lines by product', key(['', 'counted as diesel gallons'], ['g', 'kept out of the gallon figure'])
          + hbars({ w, lw: 170, rh: 27, label: 'Lines by product', rows: kinds.map((k) => ({ l: short(k.p, w), v: k.n, t: k.n, tone: isFuel(k.p) ? '' : 'g', tip: `${k.p}: ${k.n} lines, ${usd(k.usd)}` })) }), SRC),
        data: [LINES], main: `SELECT product, COUNT(*) AS lines\nFROM po_lines\nGROUP BY product\nORDER BY lines DESC;`, hl: [1, 3], result: res('product lines', kinds.map((k) => [k.p, k.n])) },
    ] },

    { short: 'Tax', tag: 'DATA', views: [
      { name: 'Tax', tone: 'warn', title: 'Tax shows up as a separate dollar line',
        body: [`The tax line is labelled either “Biodiesel Taxes” (${tax[0].n} orders) or “Diesel Taxes” (${tax[1].n} orders). On these lines the quantity equals the dollar amount, so the line records dollars and holds no gallons.`, 'Federal excise tax on diesel is 24.4 cents per gallon (U.S. Energy Information Administration, January 2026), and states add their own. The public order lines do not break the tax line into those parts.'],
        callout: { k: 'warn', t: 'Summing the quantity column over all lines would add tax dollars to gallons. The product name is the only thing that tells them apart.' },
        page: () => sheet('On every tax line, the quantity is a dollar amount', 'Lines where quantity and dollars are the same number, by product', grid(['Product', 'Lines', 'Quantity equals dollars', 'So the quantity means'], kinds.map((k) => [k.p, k.n, [`${k.same} of ${k.n}`, k.same ? 'late' : ''], k.same ? 'dollars of tax' : 'units, read as gallons'])), `${SRC} The export has no unit field, so gallons are an inference.`),
        data: [LINES], main: `SELECT product, COUNT(*) AS lines,\n       SUM(qty = amount) AS same\nFROM po_lines\nGROUP BY product\nORDER BY lines DESC;`, hl: [2], result: res('product lines same', kinds.map((k) => [k.p, k.n, k.same])) },
    ] },

    { short: 'Blends', tag: 'CONCEPT', views: [
      { name: 'Blends', tone: 'ok', title: 'Biodiesel and winterizer lines',
        body: [`Many orders also carry biodiesel lines (a blend component, listed as tank wagon, transport or winterizer) and winterizer lines for diesel. A winterizer is a cold-weather additive.`, `Counting lines makes winterizer look important, with ${count(winter)} of the ${count(extra)} add-on lines. In dollars it is ${usd(money(winter), 0)} of ${usd(money(extra), 0)}. Biodiesel fuel is nearly all of the money.`, 'The Monitor keeps these lines visible on each order but out of the diesel-gallon figure.'],
        callout: { k: 'know', t: 'Whole-order totals include tax and add-ons. They are not diesel revenue, and the Monitor says so wherever it shows them.' },
        page: (w) => sheet(`Winterizer is ${num(100 * count(winter) / count(extra))}% of the add-on lines and under 1% of the dollars`, 'The same four products, counted two ways', key(['', 'winterizer'], ['g', 'biodiesel fuel'])
          + panels(...[['Number of lines', 'n', (k) => k.n], ['Dollars', 'usd', (k) => `$${k.usd > 9999 ? `${num(k.usd / 1000)}K` : num(k.usd)}`]].map(([h, f, t]) => [h, hbars({ w: half(w), lw: 160, rh: 36, label: h, rows: extra.map((k) => ({ l: short(k.p, 0), v: k[f], t: t(k), tone: /winter/.test(k.p) ? '' : 'g', tip: `${k.p}: ${k.n} lines, ${usd(k.usd)}` })) })])), SRC),
        data: [LINES], main: `SELECT product, COUNT(*) AS lines,\n       ROUND(SUM(amount), 2) AS usd\nFROM po_lines\nWHERE product NOT LIKE '%taxes'\n  AND product NOT LIKE 'Diesel t%'\nGROUP BY product\nORDER BY lines DESC;`, hl: [1, 2], result: res('product lines usd', extra.map((k) => [k.p, k.n, k.usd])) },
    ] },

    { short: 'Ratio', tag: 'PROBLEM', views: [
      { name: 'One order', tone: 'warn', title: 'Dollars per diesel gallon is a trap',
        body: ['It is tempting to divide an order’s tax by its gallons to get a rate. But the tax can belong to the biodiesel or the diesel line, while the gallons count only diesel tank-wagon and transport lines, so the ratio mixes two definitions.', `PO585255 shows $399.00 of tax on 503 diesel units, about ${num(rate(example))} cents a gallon. Federal 24.4 plus Ohio’s standard 47 cents would be 71.4 cents. The public records do not explain the difference, so the Monitor reports the amount as recorded and does not guess.`],
        page: (w) => sheet('One order’s ratio lands near the tax rate, but does not equal it', 'Cents per gallon, PO585255 against the published rates', key(['', 'computed from the order'], ['g', 'published rates'])
          + hbars({ w, lw: 190, rh: 40, label: 'Cents per gallon', rows: [['Tax ÷ gallons', rate(example), ''], ['Federal + Ohio', 71.4, 'g'], ['Ohio, standard', 47, 'g'], ['Federal', 24.4, 'g']].map(([l, v, tone]) => ({ l, v, t: `${num(v, 1)}¢`, tone, tip: `${l}: ${num(v, 1)} cents a gallon` })) }), 'Source: Columbus City Auditor exports; U.S. EIA (Jan 2026); Ohio Department of Taxation.'),
        data: DATA, main: `SELECT tax_usd, gallons,\n  ROUND(100.0 * tax_usd / gallons, 1) AS cents\nFROM orders\nWHERE po = 'PO585255';`, hl: [2], result: res('tax_usd gallons cents', [[example.tax_usd, example.gallons, +rate(example).toFixed(1)]]) },
      { name: 'Every order', tone: 'bad', title: 'Plot every order before trusting the ratio',
        body: [`A tax rate would draw a flat band across this chart. The real points run from ${num(Math.min(...all), 1)} cents to ${num(Math.max(...all))} cents a gallon, and the monthly median jumps from one month to the next.`, 'So one order landing near 71 cents says little. The amounts are as recorded, and what the ratio measures is unknown.'],
        callout: { k: 'warn', t: 'A ratio that looks like a rate is not one until numerator and denominator describe the same thing.' },
        page: (w) => sheet(`Tax per diesel gallon runs from ${num(Math.min(...all), 1)} cents to $${num(Math.max(...all) / 100, 2)}`, `Cents per diesel gallon, one dot per order (${order.length}); the line is each month’s median`,
          dots({ w, h: 280, label: 'Tax per diesel gallon by order', groups: MONTH_NAMES.map((l, i) => { const r = inMonth(i); return { l, mid: median(r.map(rate)), pts: r.map((o) => ({ v: rate(o), tone: 'g', tip: `${o.po}: ${usd(o.tax_usd)} on ${num(o.gallons)} gal, ${num(rate(o), 1)} cents` })) }; }) }), SRC),
        data: DATA, main: `SELECT substr(listed_date, 6, 2) AS month,\n  ROUND(MIN(100.0 * tax_usd / gallons), 1) AS low,\n  ROUND(MAX(100.0 * tax_usd / gallons), 1) AS high\nFROM orders\nGROUP BY month\nORDER BY month;`, hl: [2, 3], result: res('month low high', MONTH_NAMES.map((_, i) => { const r = inMonth(i).map(rate); return [String(i + 1).padStart(2, '0'), +Math.min(...r).toFixed(1), +Math.max(...r).toFixed(1)]; })) },
    ] },

    { short: 'Holiday', tag: 'NUMBERS', views: [
      { name: 'Before and after', tone: 'warn', title: 'A rate change inside the data window',
        body: ['Ohio’s state motor fuel tax, normally 47 cents a gallon on diesel, was set to drop to almost nothing from October 4, 2026 through January 2, 2027 (Ohio Department of Taxation). Only 17 of the 348 orders are listed on or after October 4, all on October 26.', `Among orders with a diesel tax line, the median tax per diesel gallon is ${med[0]} cents for ${before.length} orders before October 4 and ${med[1]} cents for ${after.length} orders after it. It is tempting to stop here and credit the holiday.`],
        page: (w) => sheet(`The median falls from ${med[0]} to ${med[1]} cents after October 4`, 'Median tax per diesel gallon, orders with a diesel tax line', hbars({ w, lw: 150, rh: 54, label: 'Median cents per gallon', rows: [{ l: `Before (${before.length})`, v: med[0], t: `${med[0]}¢`, tone: 'g', tip: `${before.length} orders, January 2 to October 2` }, { l: `After (${after.length})`, v: med[1], t: `${med[1]}¢`, tip: `${after.length} orders, all listed October 26` }] }), `${SRC} Number of orders in brackets.`),
        data: DATA, with: `WITH r AS (\n  SELECT listed_date >= '${START}' AS holiday,\n    100.0 * tax_usd / gallons AS cents\n  FROM orders WHERE tax_line = 'Diesel'\n), s AS (\n  SELECT holiday, cents,\n    ROW_NUMBER() OVER (PARTITION BY holiday\n      ORDER BY cents) AS n,\n    COUNT(*) OVER (PARTITION BY holiday) AS c\n  FROM r\n)\n`,
        main: `SELECT holiday, c AS orders,\n  ROUND(AVG(cents), 1) AS median\nFROM s\nWHERE n IN ((c + 1) / 2, (c + 2) / 2)\nGROUP BY holiday, c;`, hl: [2, 15], result: res('holiday orders median', [[0, before.length, med[0]], [1, after.length, med[1]]]) },
      { name: 'Look further back', tone: 'bad', title: 'The same low figures appear in July',
        body: [`Count the orders under ${LOW} cents a gallon in each period. After October 4 it is ${low(after)} of ${after.length}. But ${lowBefore} of the ${before.length} earlier orders were just as low, including ${low(july.r)} of ${july.r.length} in July, long before the holiday.`, 'The holiday may still have played a part. This data cannot show it, because something else had already produced near-zero tax lines, and the export does not say what.'],
        callout: { k: 'key', t: 'Before you credit an event, check whether the same thing happened without it.' },
        page: (w) => sheet(`${lowBefore} orders were already under ${LOW} cents before the holiday`, `Share of diesel-tax orders under ${LOW} cents a gallon, by listed month`, key(['', 'after October 4'], ['g', 'before the holiday'])
          + hbars({ w, lw: 66, rh: 25, max: 100, label: 'Share of orders under five cents', rows: periods.map((p) => ({ l: p.l, v: 100 * low(p.r) / p.r.length, t: `${low(p.r)} of ${p.r.length}`, tone: p.k === 'after' ? '' : 'g', tip: `${p.l}: ${low(p.r)} of ${p.r.length} orders under ${LOW} cents` })) }), SRC),
        data: DATA, main: `SELECT CASE WHEN listed_date >= '${START}'\n    THEN 'after'\n    ELSE substr(listed_date, 1, 7) END AS period,\n  SUM(100.0 * tax_usd / gallons < ${LOW}) AS low,\n  COUNT(*) AS orders\nFROM orders\nWHERE tax_line = 'Diesel'\nGROUP BY period\nORDER BY period;`, hl: [1, 4], result: res('period low orders', periods.map((p) => [p.k, low(p.r), p.r.length])) },
    ] },

    { short: 'Rule', tag: 'METHOD', views: [
      { name: 'Rule', tone: 'ok', title: 'What to do when a rule changes mid-series',
        body: ['Mark the boundary date in the data, compare like with like on each side of it, check the earlier period for the same pattern, and write down what you do not know. A tax holiday, a new product spec or a changed contract term all behave the same way in a time series.', 'This is the “definitions” and “timing” break from the Where Records Break lesson, shown on real records.'],
        callout: { k: 'key', t: 'Before you chart a trend, ask what changed on the calendar. The answer is often outside the data.' },
        page: () => sheet('Four checks kept a wrong conclusion out of the report', 'How each one applied to the Ohio tax holiday', grid(['Check', 'Here', 'What it showed'], [
          ['Mark the boundary', 'October 4, 2026', `${order.filter((o) => o.listed_date >= START).length} orders after it, all from one day`], ['Compare like with like', 'Diesel tax lines only', `${before.length} orders before, ${after.length} after`], ['Look for it earlier', `Orders under ${LOW} cents`, `${lowBefore} before the holiday, ${low(july.r)} of them in July`], ['State the unknown', 'How the tax line is built', 'The export does not say']]), SRC) },
    ] },
  ],
};
