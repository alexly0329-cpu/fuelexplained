import { LEGEND, report, result, table } from '../board.js';

// Core. Every table and result below is INVENTED. tests/lessons.test.mjs runs every query below.
const orders = table('orders', 'po gallons total', [['P1', 8000, 19680], ['P2', 7500, 15750], ['P3', 8000, 19840], ['P4', 6000, 14820], ['P5', 8000, 16880], ['P6', 3500, 9800]]);
const totals = table('orders', 'po total', orders.rows.map((r) => [r[0], r[2]]));
const INV = [['I1', 'P1', 19680, '2026-01-05'], ['I2', 'P2', 15742, '2026-01-06'], ['I3', 'P3', 19840, '2026-02-04'], ['I4', 'P4', 14000, '2026-02-10'], ['I4r', 'P4', 14820, '2026-02-12'], ['I5', 'P5', 16905, '2026-03-09']];
const invoices = table('invoices', 'invoice_no po amount posted', INV);
const lastRows = INV.filter((r) => r[0] !== 'I4').map((r) => [r[1], r[2]]);
const diffRows = [['P1', 0], ['P2', -8], ['P3', 0], ['P4', 0], ['P5', 25], ['P6', null]];
const matched = table('matched', 'po amount diff', diffRows.map(([p, d]) => [p, lastRows.find((r) => r[0] === p)?.[1] ?? null, d]));
const lastCte = `last_inv AS (\n  SELECT po, amount FROM (\n    SELECT po, amount, ROW_NUMBER() OVER (\n      PARTITION BY po ORDER BY posted DESC\n    ) AS rn FROM invoices) n\n  WHERE rn = 1\n)`;
const monthly = table('monthly', 'month gallons', [['2026-01', 15500], ['2026-02', 14000], ['2026-03', 11500]]);
const p4 = { 'invoices:3': 'bad', 'invoices:4': 'bad' };

export default {
  id: 'sqladv', group: 'desk', title: 'SQL Beyond Matching', icon: 'database', time: 22, level: 'Advanced',
  tagline: 'CASE for classes, HAVING for duplicates, ROW_NUMBER to keep the latest record, a CTE to build in layers, and running totals and month-over-month change with window functions.',
  stats: [], legend: LEGEND,
  learn: [
    { t: 'How to read the two sample tables', at: 0 }, { t: 'How to turn a difference into a class with CASE', at: 1 },
    { t: 'How to find duplicates with GROUP BY and HAVING', at: 2 }, { t: 'How to keep the latest row with ROW_NUMBER', at: 3 },
    { t: 'How to build a query in layers with a CTE', at: 4 }, { t: 'How to compute a running total and a change from last month', at: 5 },
  ],
  steps: [
    { short: 'Tables', tag: 'DATA', views: [
      { name: 'The tables', title: 'Two small tables to practise on',
        body: ['Six orders and six invoice rows, all invented, with three traps. P4 has two invoices, a first one and a correction. P6 has none. P5’s invoice is $25 above its order.', 'The query shows a fourth trap. After a `LEFT JOIN`, `COUNT(*)` counts P6’s empty row and says 1. `COUNT(i.po)` skips the `NULL` and says 0.', 'Small tables with deliberate traps are the best way to practise, because you know what the right answer is.'],
        tables: [orders, invoices], join: { left: 'orders', right: 'invoices', key: 'po' },
        main: `SELECT o.po, COUNT(*) AS count_star,\n       COUNT(i.po) AS invoices\nFROM orders o\nLEFT JOIN invoices i ON i.po = o.po\nGROUP BY o.po\nORDER BY o.po;`, hl: [1, 2],
        result: result('a.po c.count_star c.invoices', [['P1', 1, 1], ['P2', 1, 1], ['P3', 1, 1], ['P4', 2, 2], ['P5', 1, 1], ['P6', 1, 0]], { 5: 'bad' }),
        report: report('Invoices per order', '0, 1 or 2', 'ok', [['One', 4, '4 orders'], ['Two', 1, 'P4', 'bad'], ['None', 1, 'P6', 'bad']], 'Two orders need a decision.') },
    ] },

    { short: 'CASE', tag: 'METHOD', views: [
      { name: 'Trap', title: 'A NULL falls into ELSE',
        body: ['The orders are already joined to their latest invoice, and `diff` is invoice minus order. `CASE` checks each branch in turn.', 'P6 has no invoice, so its `diff` is `NULL`. A `NULL` fails `= 0` and fails `< 25`, so it drops to `ELSE` and is labelled “material”, as if it had a large gap.'],
        tables: [matched], mark: { 'matched:5': 'bad' },
        main: `SELECT po,\n  CASE\n    WHEN diff = 0 THEN 'exact'\n    WHEN ABS(diff) < 25 THEN 'minor'\n    ELSE 'material'\n  END AS gap_class\nFROM matched\nORDER BY po;`, hl: [5],
        result: result('a.po c.gap_class', [['P1', 'exact'], ['P2', 'minor'], ['P3', 'exact'], ['P4', 'exact'], ['P5', 'material'], ['P6', 'material']], { 5: 'bad' }),
        report: report('Material gaps', '2', 'bad', [['Shown', 2, '2', 'bad'], ['True', 1, '1']], 'P6 has no gap. It has no invoice.') },
      { name: 'Fix', title: 'Test for NULL first',
        body: ['Put the `NULL` test at the top. P6 is caught there and labelled “no invoice”, and only P5 is material.'],
        callout: { k: 'warn', t: 'In `CASE` the first true branch wins, so order the branches from most specific to least.' },
        tables: [matched],
        main: `SELECT po,\n  CASE\n    WHEN amount IS NULL THEN 'no invoice'\n    WHEN diff = 0 THEN 'exact'\n    WHEN ABS(diff) < 25 THEN 'minor'\n    ELSE 'material'\n  END AS gap_class\nFROM matched\nORDER BY po;`, hl: [3],
        result: result('a.po c.gap_class', [['P1', 'exact'], ['P2', 'minor'], ['P3', 'exact'], ['P4', 'exact'], ['P5', 'material'], ['P6', 'no invoice']]),
        report: report('Material gaps', '1', 'ok', [['Exact', 3, '3'], ['Minor', 1, '1'], ['Material', 1, '1', 'bad'], ['No invoice', 1, '1', 'bad']], 'Every order has one class.') },
    ] },

    { short: 'HAVING', tag: 'METHOD', views: [
      { name: 'Group', title: 'Count the invoices per order',
        body: ['`GROUP BY po` makes one group per order and `COUNT(*)` counts its rows. P4 has 2.', 'On six rows you can spot it by eye. On sixty thousand you need the query to pick it out.'],
        tables: [invoices], mark: p4,
        main: `SELECT po, COUNT(*) AS n\nFROM invoices\nGROUP BY po\nORDER BY po;`, hl: [3],
        result: result('a.po c.n', [['P1', 1], ['P2', 1], ['P3', 1], ['P4', 2], ['P5', 1]], { 3: 'bad' }),
        report: report('Groups', '5 orders', 'warn', [['P4', 2, '2', 'bad'], ['Others', 1, '1 each']], 'P6 is absent: it has no rows to group.') },
      { name: 'Keep repeats', title: 'HAVING keeps the groups you want',
        body: ['`HAVING COUNT(*) > 1` runs after the grouping and keeps only P4. It needs a decision about which invoice counts.', '`WHERE` filters rows before they are grouped, so it cannot use `COUNT(*)`: the count does not exist yet. Mixing the two up is a classic interview slip.'],
        tables: [invoices], mark: p4,
        main: `SELECT po, COUNT(*) AS n\nFROM invoices\nGROUP BY po\nHAVING COUNT(*) > 1;`, hl: [4],
        result: result('a.po c.n', [['P4', 2]], { 0: 'bad' }),
        report: report('Orders with repeats', '1', 'ok', [['Clean', 4, '4'], ['Repeated', 1, '1', 'bad']], 'P4: I4 and I4r.') },
    ] },

    { short: 'Latest', tag: 'METHOD', views: [
      { name: 'Number them', title: 'Number each order’s invoices, newest first',
        body: ['`PARTITION BY po` restarts the numbering for each order. `ORDER BY posted DESC` gives number 1 to the newest invoice.', 'Every row is kept and gains a number. For P4, the correction I4r gets 1 and the original I4 gets 2.'],
        tables: [invoices], mark: p4,
        main: `SELECT po, invoice_no,\n  ROW_NUMBER() OVER (\n    PARTITION BY po\n    ORDER BY posted DESC) AS rn\nFROM invoices;`, hl: [3, 4],
        result: result('a.po a.invoice_no c.rn', [['P1', 'I1', 1], ['P2', 'I2', 1], ['P3', 'I3', 1], ['P4', 'I4r', 1], ['P4', 'I4', 2], ['P5', 'I5', 1]], { 4: 'bad' }),
        report: report('Newest for P4', 'I4r', 'warn', [['I4r', 14820, '$14,820'], ['I4', 14000, '$14,000', 'bad']], '12 February beats 10 February.') },
      { name: 'Keep number 1', title: 'ROW_NUMBER keeps one row per order',
        body: ['Keep only `rn = 1` and each order has one invoice. P4 keeps I4r at $14,820. Adding both would have given $28,820.', 'Whether to use the latest or the sum is a business rule. A correction replaces the first invoice; a second part-invoice adds to it. State the rule, then write the query.'],
        tables: [invoices], mark: { 'invoices:3': 'drop' }, temp: [table('numbered', 'po invoice_no amount rn', [['P1', 'I1', 19680, 1], ['P2', 'I2', 15742, 1], ['P3', 'I3', 19840, 1], ['P4', 'I4r', 14820, 1], ['P4', 'I4', 14000, 2], ['P5', 'I5', 16905, 1]])],
        with: `WITH numbered AS (\n  SELECT po, invoice_no, amount,\n    ROW_NUMBER() OVER (\n      PARTITION BY po\n      ORDER BY posted DESC) AS rn\n  FROM invoices\n)\n`, main: `SELECT po, invoice_no, amount\nFROM numbered\nWHERE rn = 1;`, hl: [10],
        result: result('b.po b.invoice_no b.amount', [['P1', 'I1', 19680], ['P2', 'I2', 15742], ['P3', 'I3', 19840], ['P4', 'I4r', 14820], ['P5', 'I5', 16905]]),
        report: report('P4 invoiced', '$14,820', 'ok', [['Latest', 14820, '$14,820'], ['Sum', 28820, '$28,820', 'bad']], 'Rule: a correction replaces.') },
    ] },

    { short: 'CTE', tag: 'METHOD', views: [
      { name: 'Layer 1', title: 'Name the first step',
        body: ['A common table expression gives an intermediate result a name. The first layer is the latest invoice per order, the query from the previous step, now called `last_inv`.', 'Select from it alone and check it before building on it: five rows, one per order that has an invoice.'],
        tables: [invoices], mark: { 'invoices:3': 'drop' }, temp: [table('last_inv', 'po amount', lastRows)],
        with: `WITH ${lastCte}\n`, main: `SELECT po, amount\nFROM last_inv;`, hl: [1],
        result: result('b.po b.amount', lastRows),
        report: report('Layer 1', '5 rows', 'ok', [], 'Checked before moving on.') },
      { name: 'Layer 2', title: 'Join on top of it',
        body: ['The second layer, `joined`, treats `last_inv` as if it were a table. It joins the orders to it and works out the difference.', '`LEFT JOIN` keeps P6, with a `NULL` difference.'],
        tables: [totals, invoices], mark: { 'invoices:3': 'drop' }, temp: [table('last_inv', 'po amount', lastRows)], join: { left: 'orders', right: 'last_inv', key: 'po' },
        with: `WITH ${lastCte}, joined AS (\n  SELECT o.po, l.amount,\n         l.amount - o.total AS diff\n  FROM orders o\n  LEFT JOIN last_inv l ON l.po = o.po\n)\n`, main: `SELECT po, diff FROM joined;`, hl: [8, 9, 10, 11, 12],
        result: result('a.po c.diff', diffRows),
        report: report('Layer 2', '6 rows', 'ok', [['P5', 25, '+25', 'bad'], ['P2', -8, '−8']], 'One row per order, P6 included.') },
      { name: 'Layer 3', title: 'Count the classes',
        body: ['The last layer labels each row and counts the labels: 3 exact, 1 minor, 1 material and 1 with no invoice. They add up to 6, the number of orders.', 'The query reads from top to bottom, and each layer can be run and checked alone. This is how long order-to-invoice queries stay readable, and it is the easiest habit to show in a screen share.'],
        tables: [totals, invoices], mark: { 'invoices:3': 'drop' }, temp: [table('joined', 'po amount diff', matched.rows)],
        with: `WITH ${lastCte}, joined AS (\n  SELECT o.po, l.amount,\n         l.amount - o.total AS diff\n  FROM orders o\n  LEFT JOIN last_inv l ON l.po = o.po\n)\n`, main: `SELECT gap_class, COUNT(*) AS orders\nFROM (\n  SELECT CASE\n    WHEN amount IS NULL THEN 'no invoice'\n    WHEN diff = 0 THEN 'exact'\n    WHEN ABS(diff) < 25 THEN 'minor'\n    ELSE 'material' END AS gap_class\n  FROM joined) c\nGROUP BY gap_class\nORDER BY orders DESC, gap_class;`, hl: [14, 22],
        result: result('c.gap_class c.orders', [['exact', 3], ['material', 1], ['minor', 1], ['no invoice', 1]]),
        report: report('Order-to-invoice match', '3 of 6 exact', 'ok', [['Exact', 3, '3'], ['Minor', 1, '1'], ['Material', 1, '1', 'bad'], ['No invoice', 1, '1', 'bad']], '3 + 1 + 1 + 1 = 6 orders.') },
    ] },

    { short: 'Windows', tag: 'NUMBERS', views: [
      { name: 'Trap', title: 'Month names sort alphabetically',
        body: ['A running total adds each month to the ones before it, so the order matters. Here the months are stored as text: Jan, Feb, Mar.', 'Text sorts alphabetically, which puts Feb before Jan. February’s running total misses January, and January’s includes February.'],
        tables: [table('monthly', 'month gallons', [['Jan', 15500], ['Feb', 14000], ['Mar', 11500]])], key: 'month', mark: { 'monthly:0': 'bad', 'monthly:1': 'bad' },
        main: `SELECT month, gallons,\n  SUM(gallons) OVER (\n    ORDER BY month) AS running\nFROM monthly\nORDER BY month;`, hl: [3],
        result: result('a.month a.gallons c.running', [['Feb', 14000, 14000], ['Jan', 15500, 29500], ['Mar', 11500, 41000]], { 0: 'bad', 1: 'bad' }),
        report: report('Total through Feb', '14,000', 'bad', [['Shown', 14000, '14,000', 'bad'], ['True', 29500, '29,500']], 'The final total is right, which hides it.') },
      { name: 'Running total', title: 'A window adds across rows and keeps them',
        body: ['Store months as `2026-01` and text order matches calendar order. The running total is 15,500, then 29,500, then 41,000.', '`GROUP BY` would collapse the months into one row. A window function, marked by `OVER`, keeps every row and adds a column beside it, which is what a trend chart needs.'],
        tables: [monthly], key: 'month',
        main: `SELECT month, gallons,\n  SUM(gallons) OVER (\n    ORDER BY month) AS running\nFROM monthly\nORDER BY month;`, hl: [2, 3],
        result: result('a.month a.gallons c.running', [['2026-01', 15500, 15500], ['2026-02', 14000, 29500], ['2026-03', 11500, 41000]]),
        report: report('Year to date', '41,000 gal', 'ok', [['Jan', 15500, '15,500'], ['Feb', 29500, '29,500'], ['Mar', 41000, '41,000']], 'Each bar includes the ones above it.') },
      { name: 'Change', title: 'LAG looks at the row before',
        body: ['`LAG(gallons)` fetches the previous month’s value, so subtracting gives the change: −1,500 in February and −2,500 in March. January has no earlier row, so its change is `NULL`.', 'Check window results by hand on a tiny table, as here, before running them on the real one.'],
        callout: { k: 'know', t: 'LAG takes the previous row, whatever month that is. If a month is missing from the table, the change quietly spans two months.' },
        tables: [monthly], key: 'month',
        main: `SELECT month, gallons,\n  gallons - LAG(gallons) OVER (\n    ORDER BY month) AS change\nFROM monthly\nORDER BY month;`, hl: [2, 3],
        result: result('a.month a.gallons c.change', [['2026-01', 15500, null], ['2026-02', 14000, -1500], ['2026-03', 11500, -2500]]),
        report: report('March vs February', '−2,500 gal', 'ok', [['Feb', -1500, '−1,500', 'bad'], ['Mar', -2500, '−2,500', 'bad']], 'Two months of decline.') },
    ] },
  ],
};
