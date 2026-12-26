import { DATA, MONTH_NAMES, SRC, days, inMonth, order, sum } from './dmorders.js';
import { LEGEND, columns, grid, hbars, key, num, panels, sheet, squares, tiles } from '../report.js';

// Work. Ideas for extending the Columbus Diesel Order Monitor if it were pointed at a fuel seller's own order data. These are PROPOSALS by the project's author,
// not descriptions of any company's systems. KPI and report pages use the 348 real orders (dmorders.js); tickets and loads are INVENTED.
// tests/lessons.test.mjs runs every query below.
const res = (cols, rows) => ({ cols: cols.split(' '), rows }), pct = (a, b) => +(100 * a / b).toFixed(1), half = (w) => (w > 500 ? (w - 28) / 2 : w), cents = (n) => +n.toFixed(2);
const signed = (n, d = 0) => (n > 0 ? '+' : '') + num(n, d);
const FAKE = 'Invented numbers, to show how the check works.';

const TOL = 50, T = [['T1', 'North', 8000, 7998], ['T2', 'North', 7500, 7512], ['T3', 'North', 6000, 5991], ['T4', 'East', 8000, 7884], ['T5', 'East', 7500, 7421], ['T6', 'East', 4000, 3988], ['T7', 'West', 8000, 8021], ['T8', 'West', 6000, 6004]];
const tickets = { name: 'tickets', cols: ['ticket', 'terminal', 'ordered', 'loaded'], rows: T };
const terminals = ['East', 'North', 'West'].map((t) => { const r = T.filter((x) => x[1] === t); return [t, r.length, r.filter((x) => Math.abs(x[3] - x[2]) > TOL).length, r.reduce((a, x) => a + x[3] - x[2], 0)]; });

const RULE = 25, P = [['T1', 7998, 2.40, 0.06, 19680.00], ['T2', 7512, 2.04, 0.08, 15925.44], ['T3', 5991, 2.41, 0.06, 14790.00], ['T4', 7884, 2.42, 0.06, 19631.16], ['T5', 7421, 2.03, 0.08, 15658.31], ['T6', 3988, 2.39, 0.06, 9730.72], ['T7', 8021, 2.40, 0.06, 19740.00], ['T8', 6004, 2.02, 0.08, 12608.40]];
const loads = { name: 'loads', cols: ['ticket', 'loaded', 'idx', 'adder', 'billed'], rows: P };
const gaps = P.map(([t, g, i, a, b]) => [t, cents(b - g * (i + a)), g]), [, gal, idx, adder, billed] = P[0], expected = cents(gal * (idx + adder));

const matched = order.filter((o) => o.invoice_date), open = order.filter((o) => !o.invoice_date), lag = matched.map((o) => days(o.listed_date, o.invoice_date));
const median = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length / 2; return s.length % 2 ? s[h - 0.5] : (s[h - 1] + s[h]) / 2; };
const byLag = [...new Set(lag)].sort((a, b) => a - b).map((d) => [d, lag.filter((x) => x === d).length]);
const month = (rows) => MONTH_NAMES.map((l, i) => { const r = inMonth(i, rows); return { l, mm: String(i + 1).padStart(2, '0'), n: r.length, ok: r.filter((o) => o.invoice_date).length, gal: sum(r, 'gallons') }; });
const M = month(order), transport = order.filter((o) => o.mode === 'Transport');

// The same report page for any slice of the orders, the way one set of measures serves every slicer choice.
function powerPage(w, pick, rows, title) {
  const ok = rows.filter((o) => o.invoice_date), m = month(rows);
  return sheet(title, 'Columbus diesel orders, January to October 2026', `<div class="slicer">Delivery mode ${['All', 'Tank wagon', 'Transport'].map((s) => `<i class="${s === pick ? 'on' : ''}">${s}</i>`).join('')}</div>`
    + tiles([['Orders', rows.length, 'COUNT'], ['Ordered gallons', num(sum(rows, 'gallons')), 'SUM'], ['Match rate', `${pct(ok.length, rows.length)}%`, `${ok.length} of ${rows.length}`, 'hot'], ['Median lag', `${median(ok.map((o) => days(o.listed_date, o.invoice_date)))} days`, 'listed to invoiced']])
    + panels(['Ordered gallons by month', columns({ w: half(w), h: 170, label: 'Gallons by month', data: m.map((x) => ({ l: x.l, v: x.gal })) })], ['Orders by month', columns({ w: half(w), h: 170, label: 'Orders by month', data: m.map((x) => ({ l: x.l, v: x.n, tone: 'g' })) })]), SRC);
}
const totals = (rows) => res('orders gallons match_pct', [[rows.length, sum(rows, 'gallons'), pct(rows.filter((o) => o.invoice_date).length, rows.length)]]);
const DAX = { name: 'DAX', code: `Orders = COUNTROWS ( fact_order )\n\nMatch Rate =\nDIVIDE (\n  CALCULATE ( [Orders],\n    dim_status[status] = "matched" ),\n  [Orders]\n)` };

export default {
  id: 'dmnext', group: 'work', track: 'work', title: 'From Columbus Diesel to a Seller’s Desk', icon: 'sparkle', time: 18, level: 'Advanced',
  tagline: 'What the Monitor could not verify is exactly what a seller’s own data would add. A proposed next version, drawn as the report pages it would produce.',
  stats: [], legend: LEGEND,
  learn: [
    { t: 'How the buyer’s chain differs from the seller’s', at: 0 }, { t: 'Which Monitor limits a seller’s data would remove', at: 1 },
    { t: 'How ordered versus loaded volume would be checked', at: 2 }, { t: 'How a unit-price check against an index would work', at: 3 },
    { t: 'Which KPIs the Monitor already supports', at: 4 }, { t: 'How the Monitor would become a refreshed Power BI model', at: 5 },
    { t: 'How to explain the project in plain words', at: 6 },
  ],
  steps: [
    { short: 'Two sides', tag: 'ROLE', views: [
      { name: 'Two chains', tone: 'ok', title: 'The buyer’s chain and the seller’s chain',
        body: ['The Monitor follows a buyer’s records: a purchase order, an invoice and the ledger lines that record it. The delivery in between leaves no public record, so that box is dashed.', 'A seller’s marketing operations team sees the same sale from the other side: a customer order, a loading ticket, an invoice and cash. The matching logic carries over, and the seller has the middle piece.'],
        callout: { k: 'know', t: 'Everything on this page from here on is a proposal by the project’s author. It does not describe how any company works internally.' },
        page: () => sheet('A seller can see the step the public records miss', 'One fuel sale, seen from both sides', `<div class="flow">${[['Buyer: what the Monitor reads', [['Purchase order', 'gallons ordered'], ['Delivery', 'no public record', 'gap'], ['Invoice', 'dollars billed'], ['Ledger lines', 'dollars recorded']]], ['Seller: what its own systems would hold', [['Customer order', 'gallons ordered'], ['Loading ticket', 'gallons loaded'], ['Invoice', 'gallons, price, dollars'], ['Cash', 'dollars received']]]].map(([h, s]) => `<div><h5>${h}</h5><ol>${s.map(([b, t, c]) => `<li class="${c || ''}"><b>${b}</b><small>${t}</small></li>`).join('')}</ol></div>`).join('')}</div>`, 'Buyer side: Columbus City Auditor exports. Seller side: a general model, not any company’s systems.') },
    ] },

    { short: 'Limits', tag: 'CASE', views: [
      { name: 'Coverage', tone: 'warn', title: 'Each Monitor limit points to a data source',
        body: ['List the checks down the side and the data sets across the top. Public records answer the first two rows. They cannot answer the last three, and each gap names the record that would fill it.', 'Treating limits as a to-do list is a useful habit: every “cannot verify” is an extension waiting for data.'],
        page: () => sheet('Only missing records block the last three checks', 'What each data set can verify', grid(['Check', 'Public records', 'Seller’s own records', 'Record that answers it'], [
          ['Does every order have an invoice?', ['Yes', 'yes'], ['Yes', 'yes'], 'Order and invoice'], ['Does the ledger agree with the invoice?', ['Yes', 'yes'], ['Yes', 'yes'], 'Accounting lines'],
          ['Did the ordered gallons load?', ['No', 'no'], ['Yes', 'yes'], 'Loading tickets'], ['Was the unit price right?', ['No', 'no'], ['Yes', 'yes'], 'Contract terms and a rack index'], ['Does the invoice document agree?', ['No', 'no'], ['Yes', 'yes'], 'The invoices themselves']]), 'Public side: the Monitor’s own list of what it cannot verify. Seller side: a proposal.') },
    ] },

    { short: 'Volume', tag: 'METHOD', views: [
      { name: 'Each ticket', tone: 'warn', title: 'Extension A: ordered versus loaded volume',
        body: ['With loading tickets, ordered gallons can be compared with what went into the truck. Bars show the difference for each ticket. The shaded band is the tolerance, 50 gallons either way.', 'Most tickets sit inside the band, and nobody needs to look at them. Two fall outside. The reader sees which ones, how far out and in which direction.'],
        callout: { k: 'key', t: 'Chart the difference. Two bars of 8,000 and 7,884 look the same. A bar of −116 does not.' },
        page: (w) => sheet('Two of eight tickets loaded short by more than the tolerance', 'Loaded minus ordered gallons, by loading ticket', key(['bad', 'outside tolerance'], ['g', 'inside'])
          + hbars({ w, lw: 110, label: 'Loaded minus ordered gallons', band: [-TOL, TOL, `±${TOL} gal tolerance`], rows: T.map(([t, term, o, l]) => ({ l: `${t} ${term}`, v: l - o, t: signed(l - o), tone: Math.abs(l - o) > TOL ? 'bad' : 'g', tip: `${t}: ordered ${num(o)}, loaded ${num(l)}` })) }), FAKE),
        data: [tickets], main: `SELECT ticket, loaded - ordered AS diff,\n  CASE WHEN ABS(loaded - ordered) > 50\n    THEN 'review' ELSE 'ok' END AS status\nFROM tickets\nORDER BY ticket;`, hl: [2, 3],
        result: res('ticket diff status', T.map(([t, , o, l]) => [t, l - o, Math.abs(l - o) > TOL ? 'review' : 'ok'])) },
      { name: 'By terminal', tone: 'bad', title: 'Group the exceptions to find the pattern',
        body: ['Now group the same tickets by terminal. North and West come out near zero. East is 207 gallons short, and both flagged tickets are there.', 'One short ticket is an event. A terminal where every ticket runs short is a question for that terminal, perhaps about a meter. The chart says where to ask. It does not say what went wrong.'],
        page: (w) => sheet('Both flagged tickets come from the East terminal', 'Net gallons loaded minus ordered, by terminal', hbars({ w, lw: 90, rh: 44, label: 'Net difference by terminal', rows: terminals.map(([t, n, f, d]) => ({ l: t, v: d, t: signed(d), tone: f ? 'bad' : 'g', tip: `${t}: ${f} of ${n} tickets flagged` })) })
          + grid(['Terminal', 'Tickets', 'Outside tolerance', 'Net gallons'], terminals.map(([t, n, f, d]) => [t, n, [f, f ? 'no' : ''], signed(d)])), FAKE),
        data: [tickets], main: `SELECT terminal, COUNT(*) AS tickets,\n  SUM(CASE WHEN ABS(loaded - ordered) > 50\n      THEN 1 ELSE 0 END) AS flagged,\n  SUM(loaded - ordered) AS net_gal\nFROM tickets\nGROUP BY terminal\nORDER BY terminal;`, hl: [2, 3, 4],
        result: res('terminal tickets flagged net_gal', terminals) },
    ] },

    { short: 'Price', tag: 'NUMBERS', views: [
      { name: 'One load', tone: 'ok', title: 'Extension B: rebuild the invoice',
        body: [`If the contract says index plus an adder, the invoice can be rebuilt from the loading ticket. ${num(gal)} gallons at $${(idx + adder).toFixed(2)} is $${num(expected, 2)}. The customer was billed $${num(billed, 2)}, a gap of $${num(billed - expected, 2)}.`, 'Setting it out line by line lets a reader check any figure. The gap is under the $25 rule, so it stays visible without a flag.'],
        callout: { k: 'warn', t: 'The prices here are invented. The point is the structure of the check, not the numbers.' },
        page: () => sheet(`Load T1 was billed $${num(billed - expected, 2)} above the rebuilt price`, `${num(gal)} gallons loaded, priced at index plus adder`, tiles([['Expected', `$${num(expected, 2)}`, 'gallons × price', 'hot'], ['Billed', `$${num(billed, 2)}`, 'from the invoice'], ['Gap', `$${num(billed - expected, 2)}`, 'billed minus expected'], ['Rule', `$${RULE}`, 'no flag for this load']])
          + grid(['Line', 'Per gallon', 'Gallons', 'Amount'], [['Index on the load date', `$${idx.toFixed(2)}`, num(gal), `$${num(gal * idx, 2)}`], ['Contract adder', `$${adder.toFixed(2)}`, num(gal), `$${num(gal * adder, 2)}`], ['Expected invoice', `$${(idx + adder).toFixed(2)}`, num(gal), `$${num(expected, 2)}`]]), FAKE),
        data: [loads], main: `SELECT ticket,\n  ROUND(loaded * (idx + adder), 2) AS expected,\n  billed,\n  ROUND(billed - loaded * (idx + adder), 2)\n    AS gap\nFROM loads\nWHERE ticket = 'T1';`, hl: [2, 4],
        result: res('ticket expected billed gap', [['T1', expected, billed, cents(billed - expected)]]) },
      { name: 'Every load', tone: 'warn', title: 'Run it on every load and read the pattern',
        body: ['The same query on all eight loads gives one bar each. Most sit inside the $25 band. T4 is $78.84 over and T6 is $39.88 under, so the check has to look in both directions.', 'Divide each flagged gap by its gallons and both come to exactly one cent. That looks like a mistyped price. It is a flag to check, and it accuses nobody.'],
        callout: { k: 'key', t: 'After flagging a gap, divide it by the gallons. A round number per gallon points at the price. An uneven one points at the volume.' },
        page: (w) => sheet('Both flagged loads are off by exactly one cent a gallon', 'Billed minus expected dollars, by load', key(['bad', 'outside the rule'], ['g', 'inside'])
          + hbars({ w, lw: 60, label: 'Billed minus expected dollars', band: [-RULE, RULE, `±$${RULE} rule`], rows: gaps.map(([t, g, n]) => ({ l: t, v: g, t: g ? `${g > 0 ? '+' : '−'}$${num(Math.abs(g), 2)}` : '$0', tone: Math.abs(g) >= RULE ? 'bad' : 'g', tip: `${t}: ${signed(100 * g / n, 2)} cents a gallon on ${num(n)} gal` })) }), FAKE),
        data: [loads], with: `WITH c AS (\n  SELECT ticket, loaded, ROUND(billed\n    - loaded * (idx + adder), 2) AS gap\n  FROM loads\n)\n`, main: `SELECT ticket, gap,\n  ROUND(gap / loaded, 4) AS per_gallon\nFROM c\nWHERE ABS(gap) >= 25\nORDER BY ticket;`, hl: [7, 9],
        result: res('ticket gap per_gallon', gaps.filter((g) => Math.abs(g[1]) >= RULE).map(([t, g, n]) => [t, g, +(g / n).toFixed(4)])) },
    ] },

    { short: 'KPIs', tag: 'NUMBERS', views: [
      { name: 'Scorecard', tone: 'ok', title: 'The KPIs the Monitor already supports',
        body: [`These are real values from the public snapshot: ${pct(matched.length, order.length)}% of orders matched, ${open.length} to follow up, and ${num(sum(open, 'gallons'))} gallons with no invoice found.`, 'Each tile carries the count or the definition under the number, so nobody has to ask “percent of what?”. The chart below shows where the rate slipped. January and October are the low months, for different reasons: one is old, the other is recent.'],
        page: (w) => sheet('95.4% of orders have an invoice; January is the weak month', 'Columbus diesel orders, January to October 2026', tiles([['Match rate', `${pct(matched.length, order.length)}%`, `${matched.length} of ${order.length} orders`, 'hot'], ['Follow-ups', open.length, 'no invoice in the file', 'bad'], ['Gallons without invoice', num(sum(open, 'gallons')), `${pct(sum(open, 'gallons'), sum(order, 'gallons'))}% of gallons`], ['Median lag', `${median(lag)} days`, 'listed to invoiced']])
          + columns({ w, h: 185, label: 'Match rate by month', fmt: (v) => `${v}%`, data: M.map((m) => ({ l: m.l, v: pct(m.ok, m.n), t: m.ok < m.n && (w > 500 || m.l === 'Jan') ? `${Math.round(pct(m.ok, m.n))}%` : '', tone: m.l === 'Jan' ? '' : 'g', tip: `${m.l}: ${m.ok} of ${m.n} matched, ${pct(m.ok, m.n)}%` })) }), SRC),
        data: DATA, main: `SELECT substr(listed_date, 6, 2) AS month,\n  ROUND(100.0 * COUNT(invoice_date)\n    / COUNT(*), 1) AS match_pct\nFROM orders\nGROUP BY month\nORDER BY month;`, hl: [2, 3],
        result: res('month match_pct', M.map((m) => [m.mm, pct(m.ok, m.n)])) },
      { name: 'Invoice lag', tone: 'ok', title: 'Show the spread behind the median',
        body: [`The median lag is ${median(lag)} days. The full picture adds two things: nothing took under a day, and only four orders took longer than 8 days, one of them ${Math.max(...lag)}.`, 'That spread is what makes a follow-up rule possible. An order still open after 8 days is unusual here. A median alone could not tell you where to draw that line.'],
        page: (w) => sheet('328 of 332 invoices arrived within 8 days', 'Matched orders by days from listed date to invoice date', columns({ w, h: 270, label: 'Orders by invoice lag', data: [...[1, 2, 3, 4, 5, 6, 7, 8].map((d) => { const n = byLag.find((x) => x[0] === d)?.[1] || 0; return { l: w < 500 ? d : `${d} day${d > 1 ? 's' : ''}`, v: n, t: d === median(lag) ? 'median' : '', tone: d === median(lag) ? '' : 'g', tip: `${d} day${d > 1 ? 's' : ''}: ${n} orders` }; }), { l: w < 500 ? '9+' : 'over 8 days', v: lag.filter((d) => d > 8).length, t: lag.filter((d) => d > 8).length, tone: 'bad', tip: `Over 8 days: ${lag.filter((d) => d > 8).sort((a, b) => a - b).join(', ')} days` }] }), SRC),
        data: DATA, main: `SELECT julianday(invoice_date)\n    - julianday(listed_date) AS lag_days,\n  COUNT(*) AS orders\nFROM orders\nWHERE invoice_date IS NOT NULL\nGROUP BY lag_days\nORDER BY lag_days;`, hl: [1, 2],
        result: res('lag_days orders', byLag) },
    ] },

    { short: 'Power BI', tag: 'METHOD', views: [
      { name: 'The model', tone: 'ok', title: 'Extension C: a small star behind the report',
        body: ['The build script already regenerates the data from the public files. A Power BI version would load that output into one fact table, one row per order, with small tables for date, mode and status around it.', 'Each measure is defined once, so every visual uses the same definition of “matched”.'],
        page: () => sheet('One fact table, three dimensions, four measures', 'Proposed Power BI model for the Monitor', '<div class="model"><div class="dim"><b>dim_date</b><p>date\nmonth</p></div><div class="fact"><b>fact_order</b><p>po (one row per order)\nlisted_date\nmode_id\nstatus_id\ngallons\ntotal_usd\ninvoice_usd\nlag_days</p></div><div class="dim r"><b>dim_status</b><p>status_id\nmatched / follow-up</p></div><div class="dim"><b>dim_mode</b><p>mode_id\ntank wagon / transport</p></div><div><b>measures</b><p>Orders\nOrdered Gallons\nMatch Rate\nMedian Lag</p></div></div>', 'A proposal. 1 and ∗ mark the one side and the many side of each relationship.'),
        alt: DAX },
      { name: 'The report page', tone: 'ok', title: 'What the reader opens',
        body: ['The slicer sits above everything it controls. The four measures come first, then the months. Every number on the page comes from the same 348 orders.', 'A scheduled refresh and the “as of” line in the footer turn a one-off snapshot into a report that stays current and is honest about its age.'],
        page: (w) => powerPage(w, 'All', order, 'Diesel order monitor: 95.4% matched'),
        data: DATA, alt: DAX, main: `SELECT COUNT(*) AS orders,\n  SUM(gallons) AS gallons,\n  ROUND(100.0 * COUNT(invoice_date)\n    / COUNT(*), 1) AS match_pct\nFROM orders;`, hl: [1, 2, 3, 4], result: totals(order) },
      { name: 'One click', tone: 'ok', title: 'One slicer click, every number follows',
        body: [`Pick Transport and the page recalculates. ${transport.length} orders remain and hold ${num(sum(transport, 'gallons'))} gallons: ${pct(transport.length, order.length)}% of the orders and ${pct(sum(transport, 'gallons'), sum(order, 'gallons'))}% of the fuel. All of them have an invoice.`, 'No formula changed. In SQL the click is one `WHERE` line. That is the reason to write measures once and let the filters do the rest.'],
        page: (w) => powerPage(w, 'Transport', transport, 'Transport loads: few orders, a third of the fuel'),
        data: DATA, alt: DAX, main: `SELECT COUNT(*) AS orders,\n  SUM(gallons) AS gallons,\n  ROUND(100.0 * COUNT(invoice_date)\n    / COUNT(*), 1) AS match_pct\nFROM orders\nWHERE mode = 'Transport';`, hl: [6], result: totals(transport) },
    ] },

    { short: 'Plain words', tag: 'ROLE', views: [
      { name: 'Sixty seconds', tone: 'ok', title: 'Explaining the project in sixty seconds',
        body: [`“I took a city’s public diesel purchasing records and traced each order to its invoice by joining three exports on their published keys. ${matched.length} of ${order.length} orders have a posted invoice; ${open.length} are flagged for follow-up. A flag means check the record, and the project is clear about what it cannot prove.”`, 'The structure is what you did, how, what you found, and what you did not claim. It works for any analysis. One square per order gives people something to look at while you talk.'],
        callout: { k: 'key', t: 'Always finish with the limit. It is what makes the rest believable.' },
        page: (w) => sheet(`${matched.length} of ${order.length} orders trace to an invoice`, 'One square per order, in listed-date order', key(['', `invoice found (${matched.length})`], ['bad', `follow-up (${open.length})`])
          + squares({ w, label: 'Orders with and without an invoice', items: order.map((o) => ({ tone: o.invoice_date ? '' : 'bad', tip: `${o.po}, ${num(o.gallons)} gal: ${o.invoice_date ? `invoiced ${o.invoice_date}` : 'no invoice found'}` })) })
          + `<div class="flow talk"><ol>${[['What', 'trace each order to an invoice'], ['How', 'join three public files by key'], ['Result', `${matched.length} matched, ${open.length} to check`], ['Limit', 'no proof of delivery or price']].map(([b, t]) => `<li><b>${b}</b><small>${t}</small></li>`).join('')}</ol></div>`, SRC),
        data: DATA, main: `SELECT COUNT(invoice_date) AS matched,\n  COUNT(*) - COUNT(invoice_date) AS follow_up\nFROM orders;`, hl: [1, 2], result: res('matched follow_up', [[matched.length, open.length]]) },
      { name: 'Better titles', tone: 'ok', title: 'Turn topic titles into findings',
        body: ['Slide titles are the part people read. A topic title leaves the reader to work out the message. A finding states it, and the chart becomes the evidence.', 'Every finding here comes from a chart in these two lessons. Try covering the charts: the right-hand column still tells the story by itself.'],
        page: () => sheet('The titles alone should tell the story', 'The same four charts with two kinds of title', grid(['Chart', 'Topic title', 'Finding title'], [
          ['Orders by month', ['Monthly order volume', 'no'], ['September had the most orders, helped by one five-day batch', 'yes']], ['Order sizes', ['Order size distribution', 'no'], ['21 large orders hold 34% of the gallons', 'yes']],
          ['Invoice lag', ['Invoice timing analysis', 'no'], ['328 of 332 invoices arrived within 8 days', 'yes']], ['Follow-ups', ['Unmatched orders', 'no'], ['7 of the 16 follow-ups were listed on January 2', 'yes']]]), SRC) },
    ] },
  ],
};
