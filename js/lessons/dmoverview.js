import { DATA, SRC, order, sum } from './dmorders.js';
import { LINES, line } from './dmpolines.js';
import { LEGEND, bridge, flow, grid, num, sheet, tiles } from '../report.js';

// Work. A case study of my own project, the Columbus Diesel Order Monitor, an independent portfolio build on public City Auditor records.
// It is not affiliated with the City of Columbus, any fuel supplier or any employer. Figures are from the Nov 5, 2026 snapshot.
const matched = order.filter((o) => o.invoice_date), open = order.length - matched.length, rate = (100 * matched.length / order.length).toFixed(1);
const cents = (n) => +n.toFixed(2), usd = (n) => `$${num(n, 2)}`, K = (n) => `$${num(n / 1000)}K`;
const PARTS = [['Diesel fuel', /^Diesel t[ar]a?n/], ['Biodiesel', /^Biodiesel t[ar]a?n/], ['Tax', /taxes$/], ['Winterizer', /winterizer$/]].map(([name, re]) => [name, cents(sum(line.filter((l) => re.test(l.product)), 'amount'))]);
const part = Object.fromEntries(PARTS), total = cents(sum(order, 'total_usd')), ONE = 'PO545874', one = line.filter((l) => l.po === ONE);

export default {
  id: 'dmoverview', group: 'work', track: 'work', title: 'The Diesel Monitor: The Question', icon: 'search', time: 10, level: 'Intermediate',
  tagline: 'One buyer, one supplier, every diesel order traced from purchase order to invoice. What the project asks, what data it uses and what it refuses to claim.',
  stats: [], legend: LEGEND,
  learn: [
    { t: 'The question the Monitor answers', at: 0 }, { t: 'Which public sources it uses', at: 1 },
    { t: 'How the scope is limited to one vendor and diesel lines', at: 2 }, { t: 'The headline numbers and how to read them', at: 3 },
    { t: 'What the project does not claim', at: 4 }, { t: 'Why this is a marketing-operations exercise in disguise', at: 5 },
  ],
  steps: [
    { short: 'Question', tag: 'CASE', views: [
      { name: 'The question', tone: 'ok', title: 'One buyer, one supplier, every order traced',
        body: ['The Columbus Diesel Order Monitor is an independent portfolio case study. It asks a plain question of public records: for one supplier’s diesel orders, which purchase orders have a posted invoice, and which need a follow-up?', 'It is explicitly not affiliated with the City of Columbus, any fuel supplier or any employer. A follow-up flag means “check the record”. It does not mean “billing error”.'],
        callout: { k: 'know', t: 'This is my own project. The lessons in the Work track use it as a worked example of the order-to-cash and data-matching ideas in the Core lessons.' },
        page: () => sheet(`${matched.length} of ${order.length} diesel orders have a posted invoice`, 'The one question asked of every order, and its two answers',
          flow(['An invoice is found', [['Diesel order', `${order.length} in 2026`], ['Invoice in the file?', 'yes'], ['Matched', `${matched.length} orders`]]], ['No invoice is found', [['Diesel order', 'same list'], ['Invoice in the file?', 'none in the loaded file', 'gap'], ['Follow up', `${open} orders to check`, 'gap']]]), SRC),
        data: DATA, main: `SELECT COUNT(*) AS orders,\n       COUNT(invoice_date) AS matched,\n       SUM(invoice_date IS NULL) AS follow_up\nFROM orders;`, hl: [2, 3], result: { cols: ['orders', 'matched', 'follow_up'], rows: [[order.length, matched.length, open]] } },
    ] },

    { short: 'Sources', tag: 'DATA', views: [
      { name: 'Sources', tone: 'ok', title: 'Three public exports and the documents that frame them',
        body: ['The numbers come from the City Auditor’s Data Hub: purchase-order lines, vendor invoice journals and accounting distributions for fiscal year 2026.', 'Three documents set the context: bid notice RFQ030275, which estimated about 600,000 gallons a year across three diesel products, Ordinance 1557-2025 (the award), and Ordinance 0324-2026 (the later funding authorization).'],
        callout: { k: 'warn', t: 'The public order lines do not name the agreement for each order, so the project never claims a given order was issued under it.' },
        page: () => sheet('Three files supply every number; three documents only explain them', 'What each source is used for', flow(['Numbers: City Auditor exports, fiscal year 2026', [['Purchase-order lines', 'what was ordered'], ['Invoice journals', 'what was billed'], ['Accounting lines', 'how it was recorded']]], ['Context: bid and council documents', [['Bid RFQ030275', 'about 600,000 gal a year, an estimate'], ['Ordinance 1557-2025', 'the award'], ['Ordinance 0324-2026', 'the later funding']]]), 'Source: Columbus City Auditor Data Hub and Columbus City Council records.') },
    ] },

    { short: 'Scope', tag: 'METHOD', views: [
      { name: 'Scope', tone: 'ok', title: 'Scope is a rule you can state in one line',
        body: ['The analysis selects fiscal-year 2026 purchase orders for vendor account 002166 that contain at least one main diesel tank-wagon or transport line.', `${ONE} shows what that does to one real order. It has four lines and all four count toward the order total. Only the diesel line counts as diesel gallons. Tax, winterizer and biodiesel stay visible.`, 'A scope this explicit means two people running the same code on the same files get the same list.'],
        callout: { k: 'key', t: 'Write the scope as a filter. If you cannot, the numbers cannot be reproduced.' },
        page: () => sheet('Four lines on the order, one line in the gallon count', `${ONE}, listed January 2, 2026`, grid(['Line', 'Quantity', 'Dollars', 'In the order total', 'In diesel gallons'], [...one.map((l) => [l.product, num(l.qty), usd(l.amount), ['Yes', 'yes'], /^Diesel t[ar]/.test(l.product) && !/taxes/.test(l.product) ? ['Yes', 'yes'] : ['No', 'no']]), ['Counted', '', '', usd(sum(one, 'amount')), `${num(one.find((l) => l.product === 'Diesel tank wagon').qty)} gal`]]), SRC),
        data: [LINES], main: `SELECT line, product, qty, amount,\n  CASE WHEN product IN\n    ('Diesel tank wagon', 'Diesel transport')\n    THEN qty ELSE 0 END AS diesel_gallons\nFROM po_lines\nWHERE po = '${ONE}'\nORDER BY line;`, hl: [2, 3, 4], result: { cols: ['line', 'product', 'qty', 'amount', 'diesel_gallons'], rows: one.map((l) => [l.line, l.product, l.qty, l.amount, l.product === 'Diesel tank wagon' ? l.qty : 0]) } },
    ] },

    { short: 'Numbers', tag: 'NUMBERS', views: [
      { name: 'Headline numbers', tone: 'ok', title: 'The headline numbers, and what the dollars contain',
        body: [`${order.length} supplier purchase orders, ${matched.length} with a posted invoice (${rate}%) and ${open} follow-ups. Ordered diesel gallons total ${num(sum(order, 'gallons'))}, inferred from quantities because the export has no unit field.`, `The orders add up to ${usd(total)}. The chart builds that figure from its parts. Diesel fuel is ${usd(part['Diesel fuel'])} of it, and the rest is biodiesel, tax and winterizer.`],
        callout: { k: 'warn', t: 'Gallons here are ordered, not delivered. The Monitor says so on the page and in its method.' },
        page: (w) => sheet(`Diesel fuel is ${num(100 * part['Diesel fuel'] / total)}% of the order dollars`, 'Columbus diesel orders, January to October 2026',
          tiles([['Orders', order.length, 'one supplier'], ['Invoice found', `${rate}%`, `${matched.length} orders`, 'hot'], ['Ordered gallons', num(sum(order, 'gallons')), 'diesel lines only'], ['Follow-ups', open, 'no invoice in the file', 'bad']])
          + bridge({ w, h: 230, label: 'Order dollars by part', steps: [...PARTS.map(([l, v], i) => ({ l, v, t: K(v), tone: i ? 'g' : '', tip: `${l}: ${usd(v)}` })), { l: 'Total', v: total, t: K(total), tone: 'g', total: true, tip: `Order total: ${usd(total)}` }] }), SRC),
        data: [LINES], main: `SELECT CASE\n    WHEN product LIKE '%taxes' THEN 'Tax'\n    WHEN product LIKE '%winterizer'\n      THEN 'Winterizer'\n    WHEN product LIKE 'Bio%' THEN 'Biodiesel'\n    ELSE 'Diesel fuel' END AS part,\n  ROUND(SUM(amount), 2) AS usd\nFROM po_lines\nGROUP BY part;`, hl: [7, 9], result: { cols: ['part', 'usd'], rows: PARTS } },
    ] },

    { short: 'Limits', tag: 'PROBLEM', views: [
      { name: 'Limits', tone: 'bad', title: 'What the project refuses to claim',
        body: ['The public exports do not include bills of lading, scanned invoices, confirmed delivered gallons or daily proprietary fuel index values. So the Monitor cannot certify a unit price, a shipment volume or billing accuracy. It identifies records for follow-up.', 'No matched order reaches the $25 review threshold. That describes the loaded records. It is not a clean bill of health.'],
        page: () => sheet('The files support two of these five claims', 'What a reader might conclude from the Monitor', grid(['Claim', 'Supported?', 'Record that would prove it'], [
          ['This many gallons were ordered', ['Yes', 'yes'], 'Purchase-order lines, already loaded'], ['This order has an invoice in the 2026 file', ['Yes', 'yes'], 'Invoice journal, already loaded'], ['The fuel was delivered', ['No', 'no'], 'Bills of lading'], ['The unit price was right', ['No', 'no'], 'Contract terms and a daily fuel index'], ['The invoice was accurate', ['No', 'no'], 'The scanned invoices']]), 'Source: the Monitor’s published method and its list of limits.') },
    ] },

    { short: 'Why it matters', tag: 'ROLE', views: [
      { name: 'Why it matters', tone: 'ok', title: 'The same chain, seen from the buyer’s side',
        body: ['A marketing operations analyst at a fuel seller handles the same chain from the other side: customer order, loading record, invoice, ledger. Each habit in the left column carries over.', 'The next lessons walk through the joins, the order lines, the flags, the monthly view and what would change with a seller’s own data.'],
        callout: { k: 'key', t: 'The skill on show is how the matching is built and checked.' },
        page: () => sheet('Five habits from the Monitor carry over to a seller’s desk', 'The same work on public records and on a seller’s own', grid(['Habit', 'In the Monitor', 'At a seller'], [
          ['Match records', 'Order to invoice on the PO number', 'Customer order to loading ticket to invoice'], ['State the scope', 'One vendor, diesel lines, fiscal 2026', 'Product, terminal, customer, period'], ['Set a threshold', '$25 in either direction', 'An agreed volume or price tolerance'], ['Flag exceptions', `${open} orders with no invoice found`, 'Loads not yet billed'], ['State the limits', 'No delivery or price records', 'Whatever the systems do not hold']]), 'Seller side: a general model, not any company’s systems.') },
    ] },
  ],
};
