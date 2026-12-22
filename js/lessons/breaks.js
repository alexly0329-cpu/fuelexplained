// Core. Failure modes of joined business records. All sample rows are INVENTED. The real public-record example of several of these is in the Work lessons.
// This lesson uses the SQL board (js/board.js): each step has three views, Break, Check and Fix.
// A view holds the source tables, the query and the rows it returns. tests/lessons.test.mjs runs every query and compares the rows.
const clean = (po) => po.trim().toUpperCase().replace(/^0+/, '');

const keyOrders = { name: 'orders', cols: ['po', 'gallons'], rows: [['PO585255', 7500], ['0012345', 8000], ['A-1001', 6200], ['A-1002', 5000]] };
const keyInvoices = { name: 'invoices', cols: ['invoice_no', 'po', 'amount'], rows: [['I-1', 'po585255', 18750], ['I-2', '12345', 20000], ['I-3', 'A-1001 ', 15500], ['I-4', 'A-1002', 12500]] };

const dupOrders = { name: 'orders', cols: ['po', 'total'], rows: [['A-1', 125], ['A-2', 90]] };
const dupInvoices = { name: 'invoices', cols: ['invoice_no', 'po', 'amount', 'file'], rows: [['I-9', 'A-1', 125, 'mon.csv'], ['I-9', 'A-1', 125, 'tue.csv'], ['I-10', 'A-2', 90, 'tue.csv']] };

const fanLines = { name: 'order_lines', cols: ['po', 'item', 'amount'], rows: [['A-1', 'fuel', 100], ['A-1', 'tax', 20], ['A-1', 'fee', 5]] };
const fanInvoices = { name: 'invoices', cols: ['invoice_no', 'po', 'amount'], rows: [['I-9', 'A-1', 75], ['I-10', 'A-1', 50]] };

const nullInvoices = { name: 'invoices', cols: ['invoice_no', 'po', 'amount'], rows: [['I-21', 'A-1', 100], ['I-22', 'A-2', null], ['I-23', 'A-3', 140], ['I-24', 'A-4', 0]] };

const defOrders = { name: 'orders', cols: ['po', 'quantity'], rows: [['A-1', 100], ['A-2', 50]] };
const defTickets = { name: 'load_tickets', cols: ['ticket', 'po', 'quantity'], rows: [['T-1', 'A-1', 4180], ['T-2', 'A-2', 2100]] };

const timeOrders = { name: 'orders', cols: ['po', 'order_date'], rows: [['A-1', '2025-12-10'], ['A-2', '2025-12-29'], ['A-3', '2025-12-30']] };
const timeInvoices = { name: 'invoices', cols: ['invoice_no', 'po', 'invoice_date'], rows: [['I-31', 'A-1', '2025-12-15'], ['I-32', 'A-2', '2026-01-06']] };

const centOrders = { name: 'orders', cols: ['po', 'amount'], rows: [['A-1', 1250.00], ['A-2', 980.40], ['A-3', 2100.00], ['A-4', 1500.00]] };
const centInvoices = { name: 'invoices', cols: ['invoice_no', 'po', 'amount'], rows: [['I-41', 'A-1', 1250.01], ['I-42', 'A-2', 980.38], ['I-43', 'A-3', 2100.00], ['I-44', 'A-4', 1562.50]] };

const on = (left, right, extra) => ({ left, right, key: 'po', ...extra });

export default {
  id: 'breaks', group: 'mktops', title: 'Where Records Break', icon: 'flag', time: 25, level: 'Intermediate',
  tagline: 'Seven ways joined orders and invoices go wrong, each with the query that breaks, a check and the fix.',
  stats: [],
  legend: [['var(--ta)', 'first table'], ['var(--tb)', 'second table'], ['var(--tc)', 'calculated'], ['var(--bad)', 'wrong or missing']],
  learn: [
    { t: 'How keys that look alike fail to join', at: 0 }, { t: 'How duplicates inflate totals', at: 1 },
    { t: 'What fan-out is on a one-to-many join', at: 2 }, { t: 'Why blank must not become zero', at: 3 },
    { t: 'How units and definitions differ silently', at: 4 }, { t: 'How timing and period cut-offs hide records', at: 5 },
    { t: 'Why a small rounding gap is not an error', at: 6 },
  ],
  steps: [
    { short: 'Keys', tag: 'PROBLEM', views: [
      { title: 'Keys that look the same but are not',
        body: ['Four orders were placed and all four were invoiced. The join should return four rows. It returns one.', 'A join compares keys character by character. `PO585255` and `po585255` differ in case. `0012345` and `12345` differ by two leading zeros. The invoice for A-1001 has a space after the number, drawn here as ␣. Only A-1002 is identical on both sides, so only A-1002 gets a line.'],
        callout: { k: 'warn', t: 'A join that silently returns fewer rows is worse than one that errors. This query ran without a warning and left out $54,250.' },
        tables: [keyOrders, keyInvoices], join: on('orders', 'invoices'),
        main: `SELECT o.po, i.invoice_no, i.amount\nFROM orders o\nJOIN invoices i\n  ON i.po = o.po;`, hl: [4],
        result: { cols: ['po', 'invoice_no', 'amount'], src: ['a', 'b', 'b'], rows: [['A-1002', 'I-4', 12500]] },
        report: { title: 'Invoiced to date', big: '$12,500', tone: 'bad', bars: [['Shown', 12500, '$12,500', 'bad'], ['True', 66750, '$66,750', 'ok']], note: '3 of 4 orders disappeared.' } },
      { title: 'List the keys that found no match',
        body: ['Count the rows first: 4 orders went in and 1 row came out. Then ask which orders were lost.', '`LEFT JOIN` keeps every order, matched or not. Where no invoice matched, the invoice columns are filled with `NULL`. The `WHERE i.po IS NULL` line keeps only those rows, so the result is the list of failures.', 'Read the list next to the invoice table and the three causes are easy to spot.'],
        callout: { k: 'know', t: 'Databases differ. SQL Server and MySQL often ignore case by default, and SQL Server ignores trailing spaces when it compares with `=`. PostgreSQL and SQLite treat both as differences. The same join can work in one tool and fail in another.' },
        tables: [keyOrders, keyInvoices], join: on('orders', 'invoices'),
        main: `SELECT o.po, i.invoice_no\nFROM orders o\nLEFT JOIN invoices i\n  ON i.po = o.po\nWHERE i.po IS NULL;`, hl: [3, 5],
        result: { cols: ['po', 'invoice_no'], src: ['a', 'b'], rows: [['PO585255', null], ['0012345', null], ['A-1001', null]], mark: { 0: 'bad', 1: 'bad', 2: 'bad' } },
        report: { title: 'Match rate', big: '1 of 4', tone: 'warn', bars: [['Matched', 1, '1', 'ok'], ['No match', 3, '3', 'bad']], note: 'Show this number beside every joined total.' } },
      { title: 'Clean both keys the same way, then join',
        body: ['Apply the same cleaning to both sides of the join. `TRIM` removes outside spaces, `UPPER` puts letters in one case and `LTRIM(…, \'0\')` removes leading zeros.', 'All four orders now find their invoice and the total is $66,750. The stored data has not changed. Only the comparison has.'],
        callout: { k: 'warn', t: 'Cleaning can also merge keys that were truly different. If `0012345` and `12345` are two real orders, removing zeros joins them by mistake. Check that the cleaned key is still unique in the orders table.' },
        tables: [keyOrders, keyInvoices], join: on('orders', 'invoices', { norm: clean }),
        main: `SELECT o.po, i.invoice_no, i.amount\nFROM orders o\nJOIN invoices i\n  ON LTRIM(UPPER(TRIM(i.po)), '0')\n   = LTRIM(UPPER(TRIM(o.po)), '0');`, hl: [4, 5],
        result: { cols: ['po', 'invoice_no', 'amount'], src: ['a', 'b', 'b'], rows: [['PO585255', 'I-1', 18750], ['0012345', 'I-2', 20000], ['A-1001', 'I-3', 15500], ['A-1002', 'I-4', 12500]] },
        report: { title: 'Invoiced to date', big: '$66,750', tone: 'ok', bars: [['Shown', 66750, '$66,750', 'ok'], ['True', 66750, '$66,750', 'ok']], note: '4 of 4 orders matched.' } },
    ] },

    { short: 'Duplicates', tag: 'PROBLEM', views: [
      { title: 'Duplicate rows multiply money',
        body: ['Invoice I-9 was exported on Monday and again on Tuesday. Both files were loaded, so the invoices table holds the same bill twice.', 'Order A-1 now has two lines running to it. `SUM` adds both rows: 125 + 125 = 250. The report says the customer was billed twice, although only one invoice was ever sent.'],
        tables: [dupOrders, dupInvoices], join: on('orders', 'invoices'), mark: { 'invoices:1': 'bad' },
        main: `SELECT o.po, o.total AS ordered,\n       SUM(i.amount) AS invoiced\nFROM orders o\nJOIN invoices i ON i.po = o.po\nGROUP BY o.po, o.total;`, hl: [2],
        result: { cols: ['po', 'ordered', 'invoiced'], src: ['a', 'a', 'c'], rows: [['A-1', 125, 250], ['A-2', 90, 90]], mark: { 0: 'bad' } },
        report: { title: 'Billed vs ordered', big: '$340', tone: 'bad', bars: [['Billed', 340, '$340', 'bad'], ['Ordered', 215, '$215', 'ok']], note: '$125 of this was never billed.' } },
      { title: 'Count the copies before you sum',
        body: ['Decide which columns should identify one row. Here that is the invoice number with the purchase order. Group by those columns and count.', 'A clean table gives a count of 1 for every group. `HAVING COUNT(*) > 1` hides the clean groups, so any row that comes back is a problem to look at. An empty result means there are no duplicates.'],
        callout: { k: 'know', t: '`WHERE` filters rows before grouping. `HAVING` filters groups after counting, which is why the count test goes there.' },
        tables: [dupInvoices], mark: { 'invoices:0': 'bad', 'invoices:1': 'bad' },
        main: `SELECT invoice_no, po,\n       COUNT(*) AS copies\nFROM invoices\nGROUP BY invoice_no, po\nHAVING COUNT(*) > 1;`, hl: [4, 5],
        result: { cols: ['invoice_no', 'po', 'copies'], src: ['a', 'a', 'c'], rows: [['I-9', 'A-1', 2]], mark: { 0: 'bad' } },
        report: { title: 'Duplicate check', big: '1 found', tone: 'warn', bars: [['Rows', 3, '3', 'bad'], ['Invoices', 2, '2', 'ok']], note: '3 rows describe 2 real invoices.' } },
      { title: 'Keep one row per invoice, then sum',
        body: ['Build a temporary table with one row per invoice, then join to that. `WITH` names the temporary table and `SELECT DISTINCT` drops repeated rows.', 'The `file` column is left out on purpose. It differs between the copies, so including it would make both rows look unique and keep them.', 'The case study later in this site uses the same rule: posted amounts are summed once per unique invoice and purchase-order pair.'],
        callout: { k: 'warn', t: '`DISTINCT` helps only when the copies agree. If Tuesday’s file had a corrected amount, both rows would survive. You would then need a rule such as “keep the latest file”.' },
        tables: [dupOrders, dupInvoices], temp: [{ name: 'unique_invoices', cols: ['invoice_no', 'po', 'amount'], rows: [['I-9', 'A-1', 125], ['I-10', 'A-2', 90]] }], mark: { 'invoices:1': 'drop' },
        join: on('orders', 'unique_invoices'),
        with: `WITH unique_invoices AS (\n  SELECT DISTINCT invoice_no, po, amount\n  FROM invoices\n)\n`, main: `SELECT o.po, o.total AS ordered,\n       SUM(u.amount) AS invoiced\nFROM orders o\nJOIN unique_invoices u ON u.po = o.po\nGROUP BY o.po, o.total;`, hl: [1, 2, 3, 4],
        result: { cols: ['po', 'ordered', 'invoiced'], src: ['a', 'a', 'c'], rows: [['A-1', 125, 125], ['A-2', 90, 90]] },
        report: { title: 'Billed vs ordered', big: '$215', tone: 'ok', bars: [['Billed', 215, '$215', 'ok'], ['Ordered', 215, '$215', 'ok']], note: 'Each invoice counts once.' } },
    ] },

    { short: 'Fan-out', tag: 'PROBLEM', views: [
      { title: 'One-to-many joins repeat rows',
        body: ['Nothing is duplicated this time. Order A-1 has three lines (fuel, tax, fee) that add up to $125. It was billed in two part invoices, $75 and $50, which also add up to $125.', 'Both tables share only the order number, so every line pairs with every invoice: 3 × 2 = 6 rows. Follow the lines on the board and count them.', 'Each order amount now appears twice and each invoice amount appears three times. Summing the result gives 250 and 375.'],
        tables: [fanLines, fanInvoices], join: on('order_lines', 'invoices'),
        main: `SELECT l.item, l.amount AS line_amount,\n       i.invoice_no, i.amount AS inv_amount\nFROM order_lines l\nJOIN invoices i ON i.po = l.po;`, hl: [4],
        result: { cols: ['item', 'line_amount', 'invoice_no', 'inv_amount'], src: ['a', 'a', 'b', 'b'], rows: [['fuel', 100, 'I-9', 75], ['fuel', 100, 'I-10', 50], ['tax', 20, 'I-9', 75], ['tax', 20, 'I-10', 50], ['fee', 5, 'I-9', 75], ['fee', 5, 'I-10', 50]] },
        report: { title: 'Order A-1', big: '$250', tone: 'bad', bars: [['Ordered', 250, '$250', 'bad'], ['Billed', 375, '$375', 'bad'], ['True', 125, '$125', 'ok']], note: 'Both totals are wrong, by different amounts.' } },
      { title: 'Ask each table: one row per what?',
        body: ['The answer is called the grain. In `order_lines` it is one row per item. In `invoices` it is one row per invoice. Neither has one row per order, and the order number is the join key.', 'This query counts rows per key in both tables. If one side shows 1, the join is safe for the other side’s totals. If both sides show more than 1, the counts multiply: 3 × 2 = 6.'],
        callout: { k: 'key', t: 'Know the grain of every table: one row per what? Join at a matching grain.' },
        tables: [fanLines, fanInvoices],
        main: `SELECT 'order_lines' AS source, po,\n       COUNT(*) AS rows_per_po\nFROM order_lines GROUP BY po\nUNION ALL\nSELECT 'invoices', po, COUNT(*)\nFROM invoices GROUP BY po;`, hl: [2, 5],
        result: { cols: ['source', 'po', 'rows_per_po'], src: ['c', 'c', 'c'], rows: [['order_lines', 'A-1', 3], ['invoices', 'A-1', 2]], mark: { 0: 'bad', 1: 'bad' } },
        report: { title: 'Rows after the join', big: '3 × 2 = 6', tone: 'warn', bars: [['Lines', 3, '3', 'ok'], ['Invoices', 2, '2', 'ok'], ['Joined', 6, '6', 'bad']], note: 'More rows out than in is the warning sign.' } },
      { title: 'Total each side first, then join',
        body: ['Bring both tables to one row per order before they meet. The first temporary table adds up the lines. The second adds up the invoices.', 'Now the join is one row to one row. There is a single line on the board, nothing repeats, and both totals are $125.'],
        callout: { k: 'warn', t: '`SUM(DISTINCT amount)` looks like a shortcut and gives wrong answers. Two lines that both cost $20 would be counted as one.' },
        tables: [fanLines, fanInvoices], temp: [{ name: 'line_totals', cols: ['po', 'ordered'], rows: [['A-1', 125]] }, { name: 'invoice_totals', cols: ['po', 'invoiced'], rows: [['A-1', 125]] }],
        join: on('line_totals', 'invoice_totals'),
        with: `WITH line_totals AS (\n  SELECT po, SUM(amount) AS ordered\n  FROM order_lines GROUP BY po\n), invoice_totals AS (\n  SELECT po, SUM(amount) AS invoiced\n  FROM invoices GROUP BY po\n)\n`, main: `SELECT l.po, l.ordered, i.invoiced\nFROM line_totals l\nJOIN invoice_totals i ON i.po = l.po;`, hl: [2, 3, 5, 6],
        result: { cols: ['po', 'ordered', 'invoiced'], src: ['a', 'a', 'b'], rows: [['A-1', 125, 125]] },
        report: { title: 'Order A-1', big: '$125', tone: 'ok', bars: [['Ordered', 125, '$125', 'ok'], ['Billed', 125, '$125', 'ok']], note: 'Fully billed, in two parts.' } },
    ] },

    { short: 'Nulls', tag: 'PROBLEM', views: [
      { title: 'Blank is not zero',
        body: ['Two invoices look empty, for different reasons. I-24 has an amount of 0: the charge was waived and that is known. I-22 has `NULL`: nobody has entered the amount yet.', '`COALESCE(amount, 0)` swaps every `NULL` for 0. The total still reads $240, which looks complete. The average is now 240 ÷ 4 = $60, pulled down by an invoice whose amount nobody knows.'],
        tables: [nullInvoices], mark: { 'invoices:1': 'bad' },
        main: `SELECT SUM(COALESCE(amount, 0)) AS total,\n       AVG(COALESCE(amount, 0)) AS average\nFROM invoices;`, hl: [1, 2],
        result: { cols: ['total', 'average'], src: ['c', 'c'], rows: [[240, 60]], mark: { 0: 'bad' } },
        report: { title: 'Average invoice', big: '$60', tone: 'bad', bars: [['Shown', 60, '$60', 'bad'], ['Known only', 80, '$80', 'ok']], note: 'Nothing here says an amount is missing.' } },
      { title: 'Count what is missing',
        body: ['`COUNT(*)` counts rows. `COUNT(amount)` counts only rows where the amount is filled in. The difference between them is the number of unknowns.', 'I-24 is counted as known, because 0 is a real value.'],
        callout: { k: 'warn', t: '`WHERE amount = NULL` never returns a row, because comparing anything with an unknown gives an unknown. Write `WHERE amount IS NULL`. For the same reason, a `NULL` key never matches in a join, even against another `NULL`.' },
        tables: [nullInvoices], mark: { 'invoices:1': 'bad' },
        main: `SELECT COUNT(*) AS all_rows,\n       COUNT(amount) AS known,\n       COUNT(*) - COUNT(amount) AS unknown_rows\nFROM invoices;`, hl: [3],
        result: { cols: ['all_rows', 'known', 'unknown_rows'], src: ['c', 'c', 'c'], rows: [[4, 3, 1]] },
        report: { title: 'Amounts filled in', big: '3 of 4', tone: 'warn', bars: [['Known', 3, '3', 'ok'], ['Unknown', 1, '1', 'bad']], note: 'Find out who can supply I-22.' } },
      { title: 'Keep the null and say so',
        body: ['`SUM` and `AVG` already skip nulls, so leave them alone. The average becomes 240 ÷ 3 = $80, based on the three known amounts.', 'Put the count of unknown rows in the same query, so the total cannot travel without its warning. Then decide with the business owner whether to leave the missing invoice out or estimate it.'],
        callout: { k: 'know', t: 'An estimate is fine when it is labelled. Keep it in its own column so a reader can tell an entered amount from a guessed one.' },
        tables: [nullInvoices], mark: { 'invoices:1': 'drop' },
        main: `SELECT SUM(amount) AS known_total,\n       AVG(amount) AS known_average,\n       COUNT(*) - COUNT(amount) AS unknown_rows\nFROM invoices;`, hl: [1, 2, 3],
        result: { cols: ['known_total', 'known_average', 'unknown_rows'], src: ['c', 'c', 'c'], rows: [[240, 80, 1]] },
        report: { title: 'Known invoices', big: '$240', tone: 'ok', bars: [['Average', 80, '$80', 'ok']], note: '1 of 4 invoices has no amount yet.' } },
    ] },

    { short: 'Definitions', tag: 'PROBLEM', views: [
      { title: 'Same column name, different meaning',
        body: ['Both tables have a column called `quantity`. In `orders` it is the amount ordered, in barrels. In `load_tickets` it is the amount delivered, in gallons.', 'SQL does not know about units. It subtracts 100 barrels from 4,180 gallons and returns 4,080, a number that means nothing. The keys match perfectly, so a row count will not catch this one.'],
        tables: [defOrders, defTickets], join: on('orders', 'load_tickets'),
        main: `SELECT o.po, o.quantity AS order_qty,\n       t.quantity AS ticket_qty,\n       t.quantity - o.quantity AS gap\nFROM orders o\nJOIN load_tickets t ON t.po = o.po;`, hl: [3],
        result: { cols: ['po', 'order_qty', 'ticket_qty', 'gap'], src: ['a', 'a', 'b', 'c'], rows: [['A-1', 100, 4180, 4080], ['A-2', 50, 2100, 2050]], mark: { 0: 'bad', 1: 'bad' } },
        report: { title: 'Over-delivered', big: '6,130', tone: 'bad', bars: [['A-1 gap', 4080, '4,080', 'bad'], ['A-2 gap', 2050, '2,050', 'bad']], note: 'Units: none given. That is the clue.' } },
      { title: 'Divide one by the other',
        body: ['When two columns should describe the same thing, look at their ratio. Near 1 means they agree. A steady ratio far from 1 usually points to a unit.', 'Here the ratios are 41.8 and 42.0. A US barrel is 42 gallons, so one side is in barrels and the other in gallons. The 41.8 also shows that A-1 was delivered slightly short.', 'Confirm it with whoever owns the table before you convert anything.'],
        callout: { k: 'know', t: 'The `* 1.0` forces decimal division. Many databases divide two whole numbers and drop the remainder, so 4180 / 100 would come back as 41.' },
        tables: [defOrders, defTickets], join: on('orders', 'load_tickets'),
        main: `SELECT o.po,\n       ROUND(t.quantity * 1.0 / o.quantity, 1)\n         AS ratio\nFROM orders o\nJOIN load_tickets t ON t.po = o.po;`, hl: [2],
        result: { cols: ['po', 'ratio'], src: ['a', 'c'], rows: [['A-1', 41.8], ['A-2', 42]] },
        report: { title: 'Typical ratio', big: 'about 42', tone: 'warn', bars: [['A-1', 41.8, '41.8', 'ok'], ['A-2', 42, '42.0', 'ok']], note: '1 barrel = 42 US gallons.' } },
      { title: 'Convert, then name the unit',
        body: ['Convert orders to gallons and put the meaning in the column name: `ordered_gal`, `delivered_gal`, `gap_gal`. A-1 was 20 gallons short and A-2 was exact.', 'The same trap sits in other fuel columns. A date may be the order, the loading or the invoice. An amount may include tax or leave it out. Write a one-line definition for every metric field and keep it with the report.'],
        callout: { k: 'key', t: 'A good column name answers “which quantity, in what unit?” without a second document.' },
        tables: [defOrders, defTickets], join: on('orders', 'load_tickets'),
        main: `SELECT o.po,\n       o.quantity * 42 AS ordered_gal,\n       t.quantity AS delivered_gal,\n       t.quantity - o.quantity * 42 AS gap_gal\nFROM orders o\nJOIN load_tickets t ON t.po = o.po;`, hl: [2, 4],
        result: { cols: ['po', 'ordered_gal', 'delivered_gal', 'gap_gal'], src: ['a', 'c', 'b', 'c'], rows: [['A-1', 4200, 4180, -20], ['A-2', 2100, 2100, 0]] },
        report: { title: 'Delivery gap', big: '−20 gal', tone: 'ok', bars: [['Ordered', 6300, '6,300 gal', 'ok'], ['Delivered', 6280, '6,280 gal', 'ok']], note: 'One order, 20 gallons short.' } },
    ] },

    { short: 'Timing', tag: 'PROBLEM', views: [
      { title: 'The record may live in another period',
        body: ['The report covers 2025, so the query only accepts invoices dated before 1 January 2026. Order A-2 was placed on 29 December and billed on 6 January.', 'Its invoice exists and sits in the table, but the date line in the query shuts it out. A-2 comes back with `NULL`, exactly like A-3, which has no invoice at all. The report cannot tell the two apart.'],
        tables: [timeOrders, timeInvoices], join: on('orders', 'invoices', { when: (r) => r[2] < '2026-01-01' }),
        main: `SELECT o.po, i.invoice_no\nFROM orders o\nLEFT JOIN invoices i\n  ON i.po = o.po\n AND i.invoice_date < '2026-01-01';`, hl: [5],
        result: { cols: ['po', 'invoice_no'], src: ['a', 'b'], rows: [['A-1', 'I-31'], ['A-2', null], ['A-3', null]], mark: { 1: 'bad', 2: 'bad' } },
        report: { title: 'Never billed, 2025', big: '2 orders', tone: 'bad', bars: [['Shown', 2, '2', 'bad'], ['True', 1, '1', 'ok']], note: 'One of these was billed 8 days later.' } },
      { title: 'Look just past the cut-off',
        body: ['Before calling an order missing, search the next period for it. This query looks for orders placed in 2025 whose invoice is dated 2026 or later.', 'It finds I-32 for A-2. An unmatched order in a year-limited extract is not proof that it was never billed.'],
        callout: { k: 'know', t: 'Check the other edge too. An invoice from early January may belong to an order from the year before, and it will look like a bill with no order.' },
        tables: [timeOrders, timeInvoices], join: on('orders', 'invoices', { when: (r) => r[2] >= '2026-01-01' }),
        main: `SELECT o.po, i.invoice_no, i.invoice_date\nFROM orders o\nJOIN invoices i ON i.po = o.po\nWHERE o.order_date < '2026-01-01'\n  AND i.invoice_date >= '2026-01-01';`, hl: [4, 5],
        result: { cols: ['po', 'invoice_no', 'invoice_date'], src: ['a', 'b', 'b'], rows: [['A-2', 'I-32', '2026-01-06']] },
        report: { title: 'Found next year', big: '1 order', tone: 'warn', bars: [['Next year', 1, '1', 'ok'], ['Still open', 1, '1', 'bad']], note: 'A-2 was billed 8 days after the order.' } },
      { title: 'Widen the window and label the result',
        body: ['Accept invoices from one extra quarter, then use `CASE` to say what happened to each order. The three orders now get three different answers.', 'Only A-3 has no invoice, and the label says “yet”, because one may still arrive.'],
        callout: { k: 'warn', t: 'Keep the date test in the `ON` clause. In a `WHERE` clause it would run after the join and remove every order with a `NULL` date, so A-3 would vanish from the report.' },
        tables: [timeOrders, timeInvoices], join: on('orders', 'invoices'),
        main: `SELECT o.po, i.invoice_no,\n  CASE\n    WHEN i.po IS NULL THEN 'no invoice yet'\n    WHEN i.invoice_date >= '2026-01-01'\n      THEN 'billed next year'\n    ELSE 'billed same year'\n  END AS status\nFROM orders o\nLEFT JOIN invoices i\n  ON i.po = o.po\n AND i.invoice_date < '2026-04-01';`, hl: [3, 4, 5, 11],
        result: { cols: ['po', 'invoice_no', 'status'], src: ['a', 'b', 'c'], rows: [['A-1', 'I-31', 'billed same year'], ['A-2', 'I-32', 'billed next year'], ['A-3', null, 'no invoice yet']] },
        report: { title: 'Orders placed in 2025', big: '1 to follow up', tone: 'ok', bars: [['Same year', 1, '1', 'ok'], ['Next year', 1, '1', 'ok'], ['No invoice', 1, '1', 'bad']], note: 'Someone should ask about A-3.' } },
    ] },

    { short: 'Rounding', tag: 'NUMBERS', views: [
      { title: 'A few cents is not an error',
        body: ['The query asks for every invoice whose amount differs from its order. Three of the four come back.', 'Two of them differ by 1 and 2 cents, the kind of gap that tax and line rounding leave behind. The third, A-4, is $62.50 over. All three get the same red flag, so the one that matters is buried among those that do not.'],
        tables: [centOrders, centInvoices], join: on('orders', 'invoices'), mark: { 'invoices:3': 'bad' }, dec: 2,
        main: `SELECT o.po,\n       o.amount AS ordered,\n       i.amount AS invoiced\nFROM orders o\nJOIN invoices i ON i.po = o.po\nWHERE i.amount <> o.amount;`, hl: [6],
        result: { cols: ['po', 'ordered', 'invoiced'], src: ['a', 'a', 'b'], rows: [['A-1', 1250.00, 1250.01], ['A-2', 980.40, 980.38], ['A-4', 1500.00, 1562.50]], mark: { 0: 'bad', 1: 'bad', 2: 'bad' } },
        report: { title: 'Invoice exceptions', big: '3', tone: 'bad', bars: [['Flagged', 3, '3', 'bad'], ['Worth a call', 1, '1', 'ok']], note: 'Two of the three are gaps of 1 and 2 cents.' } },
      { title: 'Sort the gaps by size',
        body: ['Subtract, then sort with the largest gap first. `ABS` removes the minus sign for sorting, so a large under-billing ranks as high as a large over-billing. The `gap` column keeps the sign.', 'The jump is obvious: 62.50, then 0.02. A sensible threshold sits somewhere in that empty space.'],
        callout: { k: 'know', t: 'Store money in a decimal type. Floating-point columns can turn 0.02 into 0.0199999, which creates false gaps. That is why the query rounds.' },
        tables: [centOrders, centInvoices], join: on('orders', 'invoices'), dec: 2,
        main: `SELECT o.po,\n       ROUND(i.amount - o.amount, 2) AS gap\nFROM orders o\nJOIN invoices i ON i.po = o.po\nORDER BY ABS(i.amount - o.amount) DESC;`, hl: [2, 5], ordered: true,
        result: { cols: ['po', 'gap'], src: ['a', 'c'], rows: [['A-4', 62.50], ['A-2', -0.02], ['A-1', 0.01], ['A-3', 0.00]], mark: { 0: 'bad' } },
        report: { title: 'Largest gap', big: '$62.50', tone: 'warn', bars: [['A-4', 62.5, '$62.50', 'bad'], ['A-2', 0.02, '$0.02', 'ok'], ['A-1', 0.01, '$0.01', 'ok']], note: 'The other gaps are too small to draw.' } },
      { title: 'Set a threshold and write it down',
        body: ['Flag gaps of $25 or more for review. Every order still appears, with smaller gaps labelled and shown without alarm. The Work lessons use the same $25 rule on real public data.', 'State the threshold in the report itself, so a reader knows what “small” means.', 'Watch the sum of the small gaps as well. Here it is −⁠$0.01. If it kept growing in one direction, the rounding rule itself would need a look.'],
        callout: { k: 'know', t: 'A threshold is a decision, not a fact. Write down who chose it and why.' },
        tables: [centOrders, centInvoices], join: on('orders', 'invoices'), dec: 2,
        main: `SELECT o.po,\n       ROUND(i.amount - o.amount, 2) AS gap,\n  CASE\n    WHEN ABS(i.amount - o.amount) >= 25\n      THEN 'review'\n    WHEN i.amount <> o.amount\n      THEN 'small gap'\n    ELSE 'match'\n  END AS status\nFROM orders o\nJOIN invoices i ON i.po = o.po;`, hl: [4, 5],
        result: { cols: ['po', 'gap', 'status'], src: ['a', 'c', 'c'], rows: [['A-1', 0.01, 'small gap'], ['A-2', -0.02, 'small gap'], ['A-3', 0.00, 'match'], ['A-4', 62.50, 'review']], mark: { 3: 'bad' } },
        report: { title: 'To review', big: '1 invoice', tone: 'ok', bars: [['Review', 1, '1', 'bad'], ['Small gap', 2, '2', 'ok'], ['Match', 1, '1', 'ok']], note: 'Rule: review gaps of $25 or more.' } },
    ] },
  ],
};
