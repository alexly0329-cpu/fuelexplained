import { DATA, SRC, days, order, sum } from './dmorders.js';
import { LEGEND, columns, grid, hbars, key, nice, num, sheet, tiles } from '../report.js';

// Work. The review rules of the Columbus Diesel Order Monitor and what the 16 follow-up records look like.
// The tax-rounding check, the threshold test and the invoice-lag figures are computed for this lesson from the public snapshot.
const usd = (n) => `$${num(n, 2)}`, cents = (n) => +n.toFixed(2), res = (cols, rows) => ({ cols: cols.split(' '), rows }), pct = (a, b) => +(100 * a / b).toFixed(1);
const ok = order.filter((o) => o.invoice_date), open = order.filter((o) => !o.invoice_date), gap = (o) => cents(o.total_usd - o.invoice_usd);   // dollars the invoice is under the order
const exact = ok.filter((o) => !gap(o)).length, minor = ok.filter((o) => gap(o) && Math.abs(gap(o)) < 25).length, material = ok.length - exact - minor, biggest = Math.max(...ok.map(gap));
const tens = Array.from({ length: 10 }, (_, i) => [i * 10, ok.filter((o) => Math.floor(Math.round(100 * gap(o)) / 10) === i).length]);
const whole = ok.filter((o) => o.tax_usd === Math.round(o.tax_usd)).length, up = ok.filter((o) => { const d = cents(o.tax_usd - o.ledger_tax_usd); return d >= 0 && d < 1; }).length, rest = ok.filter((o) => Math.abs(o.total_usd - o.tax_usd - (o.invoice_usd - o.ledger_tax_usd)) < 0.005).length;
const jan = open.filter((o) => o.listed_date === '2026-01-02'), late = open.filter((o) => o.listed_date === '2026-10-26'), gal = sum(open, 'gallons');
const total = cents(sum(order, 'total_usd')), openUsd = cents(sum(open, 'total_usd')), invoiced = cents(sum(ok, 'invoice_usd')), pennies = cents(sum(ok, 'total_usd') - invoiced);
const lag = ok.map((o) => days(o.listed_date, o.invoice_date)), lags = [...new Set(lag)].sort((a, b) => a - b), by = (d) => lag.filter((x) => x <= d).length;
const LINES_AT = [0.25, 0.5, 0.75, 1, 25], flagged = LINES_AT.map((t) => [t, ok.filter((o) => Math.abs(gap(o)) >= t).length]);

export default {
  id: 'dmflags', group: 'work', track: 'work', title: 'Matched, Unmatched, Flagged', icon: 'flag', time: 14, level: 'Intermediate',
  tagline: 'The Monitor’s review rules, what its 16 follow-up records look like, the pattern behind the small gaps, and how fast invoices appear.',
  stats: [], legend: LEGEND,
  learn: [
    { t: 'The four difference classes and their counts', at: 0 }, { t: 'What “unmatched in the loaded exports” does and does not mean', at: 1 },
    { t: 'What the 16 follow-ups share and where to look next', at: 2 }, { t: 'How big the unmatched set is by volume and dollars', at: 3 },
    { t: 'What invoice lag looks like across matched orders', at: 4 }, { t: 'Why a threshold rule is stated and fixed', at: 5 },
  ],
  steps: [
    { short: 'Classes', tag: 'NUMBERS', views: [
      { name: 'Four classes', tone: 'ok', title: 'Every order falls into one of four classes',
        body: [`Of ${order.length} orders, ${exact} match their invoice exactly, ${minor} show a minor adjustment (a gap under $25), ${material} show a material variance of $25 or more, and ${open.length} have no invoice in the loaded file.`, 'The recorded difference is invoice dollars minus the full purchase-order total, including tax and other lines. A difference is not proof of a billing error, because amendments, tax adjustments, timing or partial fulfillment can all explain it.'],
        page: (w) => sheet(`No invoice is $25 off; ${open.length} orders have no invoice at all`, `${order.length} orders by how the invoice compares with the order`, hbars({ w, lw: 150, rh: 46, label: 'Orders by class', rows: [['Minor gap', minor, 'g', 'under $25 apart'], ['Exact match', exact, 'g', 'same to the cent'], ['Material gap', material, 'bad', '$25 or more apart'], ['No invoice found', open.length, 'bad', 'in the loaded 2026 journal']].map(([l, v, tone, t]) => ({ l, v, t: v, tone, tip: `${l}, ${t}: ${v} orders` })) }), SRC),
        data: DATA, main: `SELECT CASE\n    WHEN invoice_usd IS NULL THEN 'no invoice'\n    WHEN ABS(ROUND(invoice_usd - total_usd, 2))\n      >= 25 THEN 'material'\n    WHEN invoice_usd = total_usd THEN 'exact'\n    ELSE 'minor' END AS class,\n  COUNT(*) AS orders\nFROM orders\nGROUP BY class;`, hl: [2, 3, 5], result: res('class orders', [['no invoice', open.length], ['exact', exact], ['minor', minor]]) },
      { name: 'The pennies', tone: 'ok', title: 'The small gaps follow one pattern',
        body: [`The ${minor} minor gaps are all under a dollar, and the invoice is always the lower side. Random errors would fall on both sides.`, `Compare tax with tax. On all ${up} matched orders, the order’s tax line is a whole dollar amount, and rounding the ledger’s tax up to the next dollar gives exactly that figure. Every other line agrees to the cent.`, 'So these gaps look like one rounding habit on the order. The records do not state the reason, and this check is not published on the Monitor.'],
        callout: { k: 'key', t: 'A long list of small differences deserves one chart. The shape often shows a single cause to ask about.' },
        page: (w) => sheet('Every small gap fits a tax line rounded up to the next dollar', `Matched orders by how many cents the invoice is under the order`,
          tiles([['Tax is a whole dollar', `${whole} of ${ok.length}`, 'on the order'], ['Ledger tax rounds up to it', `${up} of ${ok.length}`, 'to the next dollar', 'hot'], ['Other lines agree', `${rest} of ${ok.length}`, 'to the cent'], ['Largest gap', usd(biggest), 'no invoice is higher']])
          + columns({ w, h: 190, label: 'Orders by size of gap', data: tens.map(([c, n]) => ({ l: w < 500 ? c : `${c}–${c + 9}¢`, v: n, t: n, tone: '', tip: `${c} to ${c + 9} cents under: ${n} orders` })) }), SRC),
        data: DATA, main: `SELECT COUNT(*) AS matched,\n  SUM(tax_usd = ROUND(tax_usd)) AS whole_usd,\n  SUM(ROUND(tax_usd - ledger_tax_usd, 2)\n    BETWEEN 0 AND 0.99) AS rounds_up,\n  SUM(ABS((total_usd - tax_usd) -\n    (invoice_usd - ledger_tax_usd))\n    < 0.005) AS rest_equal\nFROM orders\nWHERE invoice_date IS NOT NULL;`, hl: [2, 3, 4], result: res('matched whole_usd rounds_up rest_equal', [[ok.length, whole, up, rest]]) },
    ] },

    { short: 'Unmatched', tag: 'PROBLEM', views: [
      { name: 'Unmatched', tone: 'warn', title: '“Unmatched” is a statement about the file',
        body: ['An order with no linked invoice is unmatched in the loaded exports. It is not proven uninvoiced: an invoice may post in another fiscal year or after the export was refreshed.', 'That is why each such record carries the reason “invoice not found in loaded 2026 journal; check adjacent years and source records”, rather than a verdict.'],
        callout: { k: 'warn', t: 'Wording matters. “Not found in this file” and “never billed” are different claims, and only the first one is supported.' },
        page: () => sheet('Only the first of these four sentences is safe to write', `Ways to describe the ${open.length} orders with no linked invoice`, grid(['Sentence', 'Supported?', 'Why'], [
          ['No invoice was found in the 2026 journal', ['Yes', 'yes'], 'It describes the search that was run'], ['The orders were never invoiced', ['No', 'no'], 'An invoice may sit in another fiscal year'], ['The supplier forgot to bill', ['No', 'no'], 'The file does not record reasons'], ['The city owes this money', ['No', 'no'], 'Payment and delivery records are not loaded']]), 'Source: the Monitor’s review rules.') },
    ] },

    { short: 'The 16', tag: 'DATA', views: [
      { name: 'The 16', tone: 'bad', title: 'What the follow-ups have in common',
        body: [`${jan.length} of the ${open.length} follow-ups are listed on the same day, January 2, and they hold ${num(sum(jan, 'gallons'))} of the ${num(gal)} follow-up gallons. ${late.length === 2 ? 'Two' : late.length} more are listed on October 26, only days before the invoice journal’s October 30 update.`, 'These are patterns to check. A same-day cluster suggests a batch to look at together, and very recent orders may simply not be invoiced yet. The project leaves the explanation to the source records.'],
        callout: { k: 'key', t: 'A good flag says what to look at next. It does not say what happened.' },
        page: (w) => sheet(`One day, January 2, holds ${num(100 * sum(jan, 'gallons') / gal)}% of the follow-up gallons`, `Ordered gallons on each of the ${open.length} orders without an invoice`, key(['bad', 'listed January 2'], ['g', 'listed later'])
          + hbars({ w, lw: 150, rh: 21, label: 'Gallons by follow-up order', rows: open.map((o) => ({ l: w < 500 ? o.po : `${nice(o.listed_date)} · ${o.po}`, v: o.gallons, t: num(o.gallons), tone: o.listed_date === '2026-01-02' ? 'bad' : 'g', tip: `${o.po}, listed ${nice(o.listed_date)}: ${num(o.gallons)} gal, ${usd(o.total_usd)}` })) }), SRC),
        data: DATA, main: `SELECT listed_date, COUNT(*) AS orders,\n       SUM(gallons) AS gallons\nFROM orders\nWHERE invoice_date IS NULL\nGROUP BY listed_date\nORDER BY listed_date;`, hl: [4], result: res('listed_date orders gallons', [...new Set(open.map((o) => o.listed_date))].map((d) => { const r = open.filter((o) => o.listed_date === d); return [d, r.length, sum(r, 'gallons')]; })) },
    ] },

    { short: 'Size', tag: 'NUMBERS', views: [
      { name: 'Size', tone: 'ok', title: 'The unmatched set in gallons and dollars',
        body: [`The ${open.length} follow-ups total ${num(gal)} ordered gallons, ${pct(gal, sum(order, 'gallons'))}% of the ${num(sum(order, 'gallons'))}, and ${usd(openUsd)} of order value, ${pct(openUsd, total)}% of ${usd(total)}.`, `The table walks from what was ordered to what was invoiced. Take out the orders with no invoice, then the penny gaps, and the two totals agree. Every dollar of the difference is placed, although the reason for each missing invoice is still open.`],
        callout: { k: 'know', t: 'Sizing the exception set tells a reader whether the follow-up is a rounding issue or a material one.' },
        page: () => sheet(`${open.length} orders account for all but $${num(pennies)} of the gap to invoices`, 'From ordered dollars to invoiced dollars',
          tiles([['Follow-up orders', open.length, `${pct(open.length, order.length)}% of orders`, 'bad'], ['Follow-up gallons', num(gal), `${pct(gal, sum(order, 'gallons'))}% of gallons`], ['Follow-up dollars', `$${num(openUsd)}`, `${pct(openUsd, total)}% of order dollars`]])
          + grid(['Step', 'Orders', 'Dollars'], [['All purchase orders', order.length, usd(total)], ['Less: no invoice found', open.length, [`−${usd(openUsd)}`, 'open']], [`Less: penny gaps on matched orders`, minor, `−${usd(pennies)}`], ['Invoiced', ok.length, [usd(invoiced), 'late']]]), SRC),
        data: DATA, main: `SELECT ROUND(SUM(total_usd), 2) AS ordered,\n  ROUND(SUM(CASE WHEN invoice_date IS NULL\n    THEN total_usd END), 2) AS no_invoice,\n  ROUND(SUM(total_usd - invoice_usd), 2)\n    AS pennies,\n  ROUND(SUM(invoice_usd), 2) AS invoiced\nFROM orders;`, hl: [2, 3, 4], result: res('ordered no_invoice pennies invoiced', [[total, openUsd, pennies, invoiced]]) },
    ] },

    { short: 'Invoice lag', tag: 'NUMBERS', views: [
      { name: 'Invoice lag', tone: 'ok', title: 'How long invoices take to appear',
        body: [`Count the days from each order’s listed date to its invoice date and add them up. By day 4, ${num(100 * by(4) / ok.length)}% of the ${ok.length} invoices have appeared. By day 6 it is ${num(100 * by(6) / ok.length)}%. One took ${Math.max(...lag)} days.`, 'A running total answers the practical question directly: how long should I wait before chasing an order?', 'The listed date is not a delivery date, so read this as “days from the order line’s date”. It was computed for this lesson and is not published on the Monitor.'],
        page: (w) => sheet(`${num(100 * by(6) / ok.length)}% of invoices appear within six days`, 'Running share of matched orders invoiced, by days since the listed date', columns({ w, h: 270, label: 'Running share invoiced by day', fmt: (v) => `${v}%`, ref: { v: 90, t: '90%' }, data: [1, 2, 3, 4, 5, 6, 7, 8].map((d) => ({ l: w < 500 ? d : `Day ${d}`, v: 100 * by(d) / ok.length, t: `${num(100 * by(d) / ok.length)}%`, tone: d === 6 ? '' : 'g', tip: `Within ${d} day${d > 1 ? 's' : ''}: ${by(d)} of ${ok.length} invoices` })) }), `${SRC} ${ok.length - by(8)} invoices took longer than eight days.`),
        data: DATA, with: `WITH d AS (\n  SELECT julianday(invoice_date)\n       - julianday(listed_date) AS lag_days\n  FROM orders\n  WHERE invoice_date IS NOT NULL\n)\n`, main: `SELECT DISTINCT lag_days,\n  COUNT(*) OVER (ORDER BY lag_days) AS invoiced\nFROM d\nORDER BY lag_days;`, hl: [8], result: res('lag_days invoiced', lags.map((d) => [d, by(d)])) },
    ] },

    { short: 'The rule', tag: 'METHOD', views: [
      { name: 'The rule', tone: 'ok', title: 'A threshold rule is stated and fixed',
        body: ['The $25 rule is applied the same way in both directions, so an invoice $30 under an order is flagged as well as one $30 over. It is written into the method and the code, and smaller differences stay visible on each record.', `Testing other thresholds shows how much the choice matters. Here it hardly does. The largest gap is ${usd(biggest)}, so any rule from $1 to $25 flags the same matched orders: none.`, 'A rule that never fires is still useful. It documents what would, and it makes “nothing found” a checkable statement.'],
        page: (w) => sheet('Any threshold from $1 to $25 gives the same answer', 'Matched orders flagged at each possible threshold', hbars({ w, lw: 130, rh: 40, label: 'Orders flagged by threshold', rows: flagged.map(([t, n]) => ({ l: t === 25 ? '$25 (the rule)' : usd(t), v: n, t: n, tone: 'g', tip: `A ${usd(t)} threshold flags ${n} of ${ok.length} matched orders` })) }), SRC),
        data: DATA, with: `WITH t(threshold) AS (\n  VALUES (0.25), (0.5), (0.75), (1), (25)\n)\n`, main: `SELECT threshold, (\n  SELECT COUNT(*) FROM orders\n  WHERE ROUND(ABS(total_usd - invoice_usd), 2)\n    >= threshold) AS flagged\nFROM t\nORDER BY threshold;`, hl: [6, 7], result: res('threshold flagged', flagged) },
    ] },
  ],
};
