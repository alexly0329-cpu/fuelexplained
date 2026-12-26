import { order } from './dmorders.js';
import { LINES, line } from './dmpolines.js';
import { PO } from './dmdata.js';
import { columns, flow, grid, num, sheet, tiles } from '../report.js';

// Work. The join logic of the Columbus Diesel Order Monitor, using its own worked example PO585255. Keys come from the City Auditor's published entity diagram.
// The joins use the SQL board (js/board.js) with the real rows of that order; the other steps are report pages (js/report.js).
const usd = (n) => `$${num(n, 2)}`, cents = (n) => +n.toFixed(2), res = (cols, rows) => ({ cols: cols.split(' '), rows });
const linesOf = (...pos) => ({ name: 'po_lines', cols: LINES.cols, rows: LINES.rows.filter((r) => pos.includes(r[0])) });
const poLines = linesOf(PO.id), two = { name: 'po_lines', cols: ['po', 'product', 'amount'], rows: poLines.rows.map((r) => [r[0], r[2], r[4]]) };
const invoices = { name: 'invoices', cols: ['invoice_no', 'po', 'amount'], rows: [[PO.invoice, PO.id, PO.invTotal]] };
const headers = { name: 'invoices', cols: ['invoice_no', 'header', 'amount'], rows: [[PO.invoice, PO.header, PO.invTotal]] };
const ledger = { name: 'ledger', cols: ['header', 'amount'], rows: PO.acct.map((a) => [PO.header, a]) };
const diff = cents(PO.invTotal - PO.total), SQLSRC = 'Source: Columbus City Auditor public exports, as of Nov 5, 2026.';
const perOrder = order.map((o) => line.filter((l) => l.po === o.po).length), sizes = [2, 3, 4].map((n) => [n, perOrder.filter((x) => x === n).length]);
const picks = ['PO545874', 'PO564494', PO.id], isDiesel = (p) => p === 'Diesel tank wagon' || p === 'Diesel transport';

export default {
  id: 'dmjoin', group: 'work', track: 'work', title: 'Three Files, One Chain', icon: 'link', time: 14, level: 'Intermediate',
  tagline: 'How the Monitor joins purchase-order lines, invoice journals and accounting lines, traced end to end on its own check record PO585255.',
  stats: [],
  legend: [['var(--ta)', 'first table'], ['var(--tb)', 'second table'], ['var(--tc)', 'calculated'], ['var(--bad)', 'wrong or missing']],
  learn: [
    { t: 'The three files and what a row is in each', at: 0 }, { t: 'Which keys link which records', at: 1 },
    { t: 'How PO lines are classified as diesel, tax or other', at: 2 }, { t: 'How invoices attach by PurchId and are counted once', at: 3 },
    { t: 'How accounting lines attach by SourceDocumentHeader', at: 4 }, { t: 'The SQL pattern behind the selection', at: 5 },
    { t: 'Why the build checks itself against a known record', at: 6 },
  ],
  steps: [
    { short: 'Three files', tag: 'DATA', views: [
      { name: 'Three files', tone: 'warn', title: 'Three exports, three grains',
        body: ['The build reads three City Auditor exports for fiscal year 2026: purchase-order lines (one row per line), vendor invoice journals (one row per posted invoice entry) and accounting distributions (one row per ledger line).', `A row means something different in each file. The order file needs ${line.length} rows for ${order.length} orders, because every order carries two to four lines. Joined row to row, the same order would be counted several times.`],
        page: (w) => sheet(`${order.length} orders take ${line.length} rows, so a row is not an order`, 'Rows kept for the selected orders in each file, and lines per order',
          tiles([['Purchase orders', order.length, 'what we want to count', 'hot'], ['Order lines', line.length, 'one row per product or tax'], ['Invoices', order.filter((o) => o.invoice_date).length, 'one per matched order'], ['Ledger lines', 926, 'two to four per invoice']])
          + columns({ w, h: 200, label: 'Orders by number of lines', data: sizes.map(([n, c]) => ({ l: `${n} lines`, v: c, t: c, tone: 'g', tip: `${c} orders have ${n} lines` })) }), SQLSRC),
        data: [LINES], with: `WITH n AS (\n  SELECT po, COUNT(*) AS lines\n  FROM po_lines\n  GROUP BY po\n)\n`, main: `SELECT lines, COUNT(*) AS orders\nFROM n\nGROUP BY lines\nORDER BY lines;`, hl: [2, 6], result: res('lines orders', sizes) },
    ] },

    { short: 'Keys', tag: 'DATA', views: [
      { name: 'Keys', tone: 'ok', title: 'The Auditor publishes which keys link which records',
        body: ['The Auditor’s entity diagram lists four relationships. The Monitor’s method note applies two of the keys, shown at the top with the real values for one order.', 'Order lines and invoice journals match on PurchId. Invoice journals connect to accounting distributions through SourceDocumentHeader.'],
        callout: { k: 'know', t: 'Using the publisher’s own entity diagram, instead of guessing keys from column names, is what makes a join defensible.' },
        page: () => sheet('Two published keys connect all three files', `${PO.id} followed from order to ledger`,
          flow(['The chain the Monitor uses', [['Order lines', `PurchId ${PO.id}`], ['Invoice journal', `PurchId ${PO.id}<br>Header ${PO.header}`], ['Ledger lines', `Header ${PO.header}`]]])
          + `<div style="height:14px"></div>${grid(['Published relationship', 'Key', 'Used here'], [['Purchase order to order line', 'PurchId', ['Yes', 'yes']], ['Vendor invoice to accounting line', 'SourceDocumentHeader', ['Yes', 'yes']], ['Order line to accounting line', 'SourceDocumentLine', 'Not needed'], ['Vendor invoice to payment', 'LedgerVoucher', 'Payments not loaded']])}`, 'Source: City Auditor Data Hub entity diagram and the Monitor’s method note.') },
    ] },

    { short: 'PO lines', tag: 'METHOD', views: [
      { name: 'PO lines', title: `${PO.id}: classify each line`,
        body: [`The order has two lines. Line 20 is a diesel tank-wagon line for ${PO.gallons} units at ${usd(PO.fuel)}. Line 10 is a tax line of ${usd(PO.tax)}. Together they total ${usd(PO.total)}.`, 'The build labels each line as diesel fuel (tank wagon or transport), tax, or other. Only diesel lines feed the gallon count. All lines feed the order total.'],
        callout: { k: 'warn', t: 'Adding the quantity column gives 902. That mixes 503 units of fuel with 399 dollars of tax.' },
        tables: [poLines], dec: 2,
        main: `SELECT product,\n  CASE WHEN product LIKE '%taxes' THEN 'tax'\n    WHEN product LIKE 'Diesel t%'\n      THEN 'diesel' ELSE 'other' END AS kind,\n  amount\nFROM po_lines;`, hl: [2, 3, 4],
        result: { cols: ['product', 'kind', 'amount'], src: ['a', 'c', 'a'], rows: [['Diesel taxes', 'tax', PO.tax], ['Diesel tank wagon', 'diesel', PO.fuel]] },
        report: { title: 'Order total', big: usd(PO.total), tone: 'ok', bars: [['Diesel', PO.fuel, usd(PO.fuel), 'ok'], ['Tax', PO.tax, usd(PO.tax), 'warn']], note: `${PO.gallons} diesel units, from the diesel line only.` } },
    ] },

    { short: 'Invoices', tag: 'METHOD', views: [
      { name: 'The trap', title: 'Join the lines directly and the invoice doubles',
        body: ['There is one invoice, and the order has two lines. Joined on the PO number, the invoice meets both lines and appears twice.', `Summing the result gives ${usd(2 * PO.invTotal)}, twice what was billed. Nothing in the query fails, so the only warning is a total that looks too large.`],
        tables: [two, invoices], join: { left: 'po_lines', right: 'invoices', key: 'po' }, dec: 2,
        main: `SELECT l.product, i.invoice_no,\n       i.amount AS invoiced\nFROM po_lines l\nJOIN invoices i ON i.po = l.po;`, hl: [4],
        result: { cols: ['product', 'invoice_no', 'invoiced'], src: ['a', 'b', 'b'], rows: two.rows.map((r) => [r[1], PO.invoice, PO.invTotal]), mark: { 0: 'bad', 1: 'bad' } },
        report: { title: 'Invoiced', big: usd(2 * PO.invTotal), tone: 'bad', bars: [['Shown', 2 * PO.invTotal, usd(2 * PO.invTotal), 'bad'], ['True', PO.invTotal, usd(PO.invTotal), 'ok']], note: 'One invoice counted twice.' } },
      { name: 'The fix', title: 'Total the order first, then attach the invoice once',
        body: [`Reduce the lines to one row per order before the join. Now one order meets one invoice. Invoice ${PO.invoice}, dated ${PO.invDate}, carries ${usd(PO.invTotal)}. That is $0.18 below the order total and well under the $25 review threshold.`, 'The build also counts each invoice-and-order pair once, so an invoice repeated by the export cannot multiply the total. If two rows share an invoice id but disagree on amount, the total is left unknown.'],
        callout: { k: 'key', t: 'Unknown stays unknown. A blank source value is null, never zero.' },
        tables: [two, invoices], join: { left: 'totals', right: 'invoices', key: 'po' }, dec: 2, fmt: { ordered: 2 },
        temp: [{ name: 'totals', cols: ['po', 'ordered'], rows: [[PO.id, PO.total]] }], with: `WITH totals AS (\n  SELECT po, ROUND(SUM(amount), 2) AS ordered\n  FROM po_lines\n  GROUP BY po\n)\n`,
        main: `SELECT t.po, t.ordered, i.amount AS invoiced,\n  ROUND(i.amount - t.ordered, 2) AS gap\nFROM totals t\nJOIN invoices i ON i.po = t.po;`, hl: [2, 4, 9],
        result: { cols: ['po', 'ordered', 'invoiced', 'gap'], src: ['c', 'c', 'b', 'c'], rows: [[PO.id, PO.total, PO.invTotal, diff]] },
        report: { title: 'Gap', big: `−$${num(-diff, 2)}`, tone: 'ok', bars: [['Ordered', PO.total, usd(PO.total), 'ok'], ['Invoiced', PO.invTotal, usd(PO.invTotal), 'ok']], note: 'Under the $25 threshold.' } },
    ] },

    { short: 'Ledger', tag: 'METHOD', views: [
      { name: 'By header', title: 'Attach ledger lines through the invoice header',
        body: [`The invoice’s header key leads to two accounting lines, ${usd(PO.acct[1])} and ${usd(PO.acct[0])}. They add up to ${usd(PO.invTotal)}, exactly the invoice.`, 'Here one invoice meeting two ledger lines is wanted, because the ledger amounts are what gets summed. The invoice amount is only read once.'],
        tables: [headers, ledger], join: { left: 'invoices', right: 'ledger', key: 'header' }, key: 'header', dec: 2,
        main: `SELECT i.invoice_no, i.amount AS invoiced,\n  ROUND(SUM(g.amount), 2) AS ledger\nFROM invoices i\nJOIN ledger g ON g.header = i.header\nGROUP BY i.invoice_no, i.amount;`, hl: [2, 4],
        result: { cols: ['invoice_no', 'invoiced', 'ledger'], src: ['a', 'a', 'c'], rows: [[PO.invoice, PO.invTotal, PO.invTotal]] },
        report: { title: 'Invoice minus ledger', big: '$0.00', tone: 'ok', bars: [['Invoice', PO.invTotal, usd(PO.invTotal), 'ok'], ['Ledger', PO.invTotal, usd(PO.invTotal), 'ok']], note: 'The ledger agrees on all 332 matched orders.' } },
      { name: 'The 18 cents', tone: 'ok', title: 'The 18 cents sit in the tax line',
        body: [`Line the order up with the ledger. The fuel amounts agree to the cent. The tax does not: ${usd(PO.tax)} on the order and ${usd(PO.acct[0])} in the ledger.`, 'The order’s tax is a round number, and rounding the ledger figure up to the next dollar gives it. The records do not say why, so the project records the gap and assigns no cause. Matched, Unmatched, Flagged checks whether other orders show the same pattern.'],
        page: () => sheet('Fuel agrees to the cent; the whole gap is in the tax', `${PO.id}, order lines against ledger lines`, grid(['Line', 'On the order', 'In the ledger', 'Gap'], [['Diesel fuel', usd(PO.fuel), usd(PO.acct[1]), ['$0.00', 'yes']], ['Tax', usd(PO.tax), usd(PO.acct[0]), ['$0.18', 'no']], ['Total', usd(PO.total), usd(PO.invTotal), '$0.18']]), SQLSRC) },
    ] },

    { short: 'The SQL', tag: 'METHOD', views: [
      { name: 'The SQL', title: 'Selection runs as a small SQLite query',
        body: ['The build loads purchase-order lines into an in-memory SQLite table, then selects the distinct orders whose description matches a main diesel line. Everything else is assembled in Python from those ids. This table holds three real orders with shortened product names, and every row is from the one vendor.', 'PO564494 shows why `DISTINCT` is there. It has a transport line and a tank-wagon line, the only order with two diesel lines. Without `DISTINCT` it would be listed twice.'],
        callout: { k: 'know', t: 'The real query also filters on vendor 002166 and matches the full descriptions, such as “Fuel| Diesel| Tank Wagon”.' },
        tables: [linesOf(...picks)], mark: Object.fromEntries(linesOf(...picks).rows.flatMap((r, i) => (isDiesel(r[2]) ? [] : [[`po_lines:${i}`, 'miss']]))), dec: 2,
        main: `SELECT DISTINCT po\nFROM po_lines\nWHERE product LIKE 'Diesel tank wagon%'\n   OR product LIKE 'Diesel transport%';`, hl: [1],
        result: { cols: ['po'], src: ['a'], rows: picks.map((p) => [p]) },
        report: { title: 'Orders selected', big: '3', tone: 'ok', bars: [['With DISTINCT', 3, '3', 'ok'], ['Without', 4, '4', 'bad']], note: 'Four diesel lines, three orders.' } },
    ] },

    { short: 'Self-check', tag: 'METHOD', views: [
      { name: 'Self-check', tone: 'ok', title: 'The build tests itself on one known record',
        body: [`After building, the script checks ${PO.id} against hard-coded values. If any differ, it stops instead of publishing.`, 'A single hand-verified record catches silent changes in the public data or in the code.'],
        callout: { k: 'know', t: 'This “golden record” habit is cheap and one of the best things an analyst can add to a pipeline.' },
        page: () => sheet('Four known values must match before anything is published', `The golden record test on ${PO.id}`, grid(['Value', 'Expected', 'Built', 'Result'], [['Ordered units', PO.gallons, PO.gallons, ['Match', 'yes']], ['Diesel line', usd(PO.fuel), usd(PO.fuel), ['Match', 'yes']], ['Tax line', usd(PO.tax), usd(PO.tax), ['Match', 'yes']], ['Invoice', usd(PO.invTotal), usd(PO.invTotal), ['Match', 'yes']]]), 'Source: the Monitor’s build script and its verification note.'),
        data: [{ name: 'orders', cols: ['po', 'gallons', 'fuel_usd', 'tax_usd', 'invoice_usd'], rows: order.map((o) => [o.po, o.gallons, o.fuel_usd, o.tax_usd, o.invoice_usd]) }],
        main: `SELECT gallons = ${PO.gallons} AS units_ok,\n       fuel_usd = ${PO.fuel} AS fuel_ok,\n       tax_usd = ${PO.tax} AS tax_ok,\n       invoice_usd = ${PO.invTotal} AS invoice_ok\nFROM orders\nWHERE po = '${PO.id}';`, hl: [1, 2, 3, 4], result: res('units_ok fuel_ok tax_ok invoice_ok', [[1, 1, 1, 1]]) },
    ] },
  ],
};
