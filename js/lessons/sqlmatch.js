import { LEGEND, report, result, table } from '../board.js';

// Core. SQL drills on a small INVENTED order, invoice and accounting set. tests/lessons.test.mjs runs every query below.
// The real public-record version of these queries is in the Work lessons.
const line = table('po_line', 'po_id kind amount', [['PO1', 'fuel', 19680], ['PO1', 'tax', 400], ['PO2', 'fuel', 19840], ['PO2', 'tax', 400], ['PO3', 'fuel', 15750], ['PO3', 'tax', 300], ['PO4', 'fuel', 16960], ['PO4', 'tax', 320], ['PO5', 'fuel', 14820], ['PO5', 'tax', 200]]);
const inv = table('invoice', 'invoice_id po_id amount', [['I1', 'PO1', 20080], ['I2', 'PO2', 20240], ['I3', 'PO3', 16050], ['I3', 'PO3', 16050], ['I5', 'PO5', 15045]]);   // I3 appears twice: a duplicate export row
const acct = table('acct_dist', 'invoice_id amount', [['I1', 19680], ['I1', 400], ['I2', 19840], ['I2', 400], ['I3', 15750], ['I3', 300], ['I5', 14820], ['I5', 225]]);
const invShort = table('invoice', 'invoice_id po_id', inv.rows.map((r) => r.slice(0, 2)));
const po = table('po', 'po_id', [['PO1'], ['PO2'], ['PO3'], ['PO4'], ['PO5']]);
const uniq = inv.rows.filter((_, i) => i !== 3);
const poAmt = [['PO1', 20080], ['PO2', 20240], ['PO3', 16050], ['PO4', 17280], ['PO5', 15020]], invAmt = [['PO1', 20080], ['PO2', 20240], ['PO3', 16050], ['PO5', 15045]];
const totals = [table('order_totals', 'po_id po_amt', poAmt), table('invoice_totals', 'po_id inv_amt', invAmt)];
const on = (left, right) => ({ left, right, key: 'po_id' }), repeat = { 'invoice:2': 'bad', 'invoice:3': 'bad' };

export default {
  id: 'sqlmatch', group: 'desk', title: 'SQL Matching Drills', icon: 'database', time: 24, level: 'Intermediate',
  tagline: 'Find unmatched orders, de-duplicate invoices, compare totals against a threshold and reconcile to the ledger, one small query at a time.',
  stats: [], legend: LEGEND,
  learn: [
    { t: 'How to read the three tables and their grain', at: 0 }, { t: 'How a LEFT JOIN finds orders with no invoice', at: 1 },
    { t: 'How to de-duplicate before summing', at: 2 }, { t: 'How to aggregate each side before joining', at: 3 },
    { t: 'How to compare totals with a threshold', at: 4 }, { t: 'How to reconcile an invoice to its ledger lines', at: 5 },
    { t: 'How to load the data into SQLite from Python', at: 6 },
  ],
  steps: [
    { short: 'The tables', tag: 'DATA', views: [
      { name: 'Grain', title: 'Three tables, three grains',
        body: ['`po_line` has one row per order line. `invoice` should have one row per posted invoice, and an export may repeat one. `acct_dist` has one row per ledger line.', 'The query counts rows and distinct ids. 10 lines belong to 5 orders. The invoice table has 5 rows and only 4 invoices, so something repeats.', 'Before any query, say the grain of each table out loud. Most wrong totals come from mixing them.'],
        tables: [line, inv, acct], key: 'po_id',
        main: `SELECT 'po_line' AS source, COUNT(*) AS row_count,\n       COUNT(DISTINCT po_id) AS ids FROM po_line\nUNION ALL\nSELECT 'invoice', COUNT(*),\n       COUNT(DISTINCT invoice_id) FROM invoice\nUNION ALL\nSELECT 'acct_dist', COUNT(*),\n       COUNT(DISTINCT invoice_id) FROM acct_dist;`, hl: [2, 5, 8],
        result: result('c.source c.row_count c.ids', [['po_line', 10, 5], ['invoice', 5, 4], ['acct_dist', 8, 4]], { 1: 'bad' }),
        report: report('Rows per id', 'Not 1 to 1', 'warn', [['Lines per order', 2, '2'], ['Rows per invoice', 1.25, '1.25', 'bad'], ['Ledger per invoice', 2, '2']], 'Invoice should be exactly 1.') },
    ] },

    { short: 'Unmatched', tag: 'METHOD', views: [
      { name: 'Keep all', title: 'LEFT JOIN keeps every order',
        body: ['Start from the distinct orders, one row each, and `LEFT JOIN` the invoices. PO4 has no line on the board. It still comes out, with `NULL` on the invoice side.', 'PO3 comes out twice, because I3 is in the invoice table twice.'],
        tables: [invShort, line], key: 'po_id', temp: [po], join: on('invoice', 'po'),
        with: `WITH po AS (\n  SELECT DISTINCT po_id FROM po_line\n)\n`, main: `SELECT p.po_id, i.invoice_id\nFROM po p\nLEFT JOIN invoice i ON i.po_id = p.po_id;`, hl: [6],
        result: result('b.po_id a.invoice_id', [['PO1', 'I1'], ['PO2', 'I2'], ['PO3', 'I3'], ['PO3', 'I3'], ['PO4', null], ['PO5', 'I5']], { 4: 'bad' }),
        report: report('Orders kept', '5 of 5', 'ok', [['With invoice', 4, '4'], ['Without', 1, '1', 'bad']], 'PO4 is waiting.') },
      { name: 'Only missing', title: 'Then keep the missing side',
        body: ['Add `WHERE i.po_id IS NULL` and only the orders with no partner remain: PO4.', 'Test a column from the right-hand table that is never blank when a match exists. The join key is the safe choice.'],
        tables: [invShort, line], key: 'po_id', temp: [po], join: on('invoice', 'po'),
        with: `WITH po AS (\n  SELECT DISTINCT po_id FROM po_line\n)\n`, main: `SELECT p.po_id\nFROM po p\nLEFT JOIN invoice i ON i.po_id = p.po_id\nWHERE i.po_id IS NULL;`, hl: [7],
        result: result('b.po_id', [['PO4']], { 0: 'bad' }),
        report: report('Unmatched orders', '1', 'warn', [['Matched', 4, '4'], ['Unmatched', 1, '1', 'bad']], 'PO4, $17,280.') },
      { name: 'NOT EXISTS', title: 'The same answer, easier to read',
        body: ['`NOT EXISTS` asks the question in plain order: give me orders for which no invoice exists. It returns PO4 as well.', 'It also never repeats an order, however many invoices there are.'],
        callout: { k: 'warn', t: 'Avoid `NOT IN` here. If the invoice table has a single `NULL` in `po_id`, `NOT IN` returns no rows at all.' },
        tables: [line, invShort], key: 'po_id', join: on('po_line', 'invoice'),
        main: `SELECT DISTINCT p.po_id\nFROM po_line p\nWHERE NOT EXISTS (\n  SELECT 1 FROM invoice i\n  WHERE i.po_id = p.po_id\n);`, hl: [3, 4, 5],
        result: result('a.po_id', [['PO4']], { 0: 'bad' }),
        report: report('Unmatched orders', '1', 'ok', [['Matched', 4, '4'], ['Unmatched', 1, '1', 'bad']], 'Both queries agree on PO4.') },
    ] },

    { short: 'Dedupe', tag: 'METHOD', views: [
      { name: 'Trap', title: 'A plain sum counts I3 twice',
        body: ['Invoice I3 appears on two rows. `SUM(amount)` adds both and returns $87,465.', 'Nothing looks wrong in the result. One number came back and it is $16,050 too high.'],
        tables: [inv], key: 'po_id', mark: repeat,
        main: `SELECT SUM(amount) AS invoiced\nFROM invoice;`, hl: [1],
        result: result('c.invoiced', [[87465]], { 0: 'bad' }),
        report: report('Total invoiced', '$87,465', 'bad', [['Shown', 87465, '$87,465', 'bad'], ['True', 71415, '$71,415']], 'Off by exactly one invoice.') },
      { name: 'Check', title: 'Compare rows with distinct ids',
        body: ['`COUNT(*)` is 5 and `COUNT(DISTINCT invoice_id)` is 4. When they differ, at least one id repeats.', 'Run this before trusting any invoice total.'],
        tables: [inv], key: 'invoice_id', mark: repeat,
        main: `SELECT COUNT(*) AS row_count,\n       COUNT(DISTINCT invoice_id) AS invoices\nFROM invoice;`, hl: [2],
        result: result('c.row_count c.invoices', [[5, 4]], { 0: 'bad' }),
        report: report('Extra rows', '1', 'warn', [['Rows', 5, '5', 'bad'], ['Invoices', 4, '4']], 'These two should be equal.') },
      { name: 'Fix', title: 'Remove duplicates before summing',
        body: ['`SELECT DISTINCT` on invoice id, order id and amount keeps one copy of I3. The total is $71,415.', 'If two rows share an id and differ in amount, both survive `DISTINCT`. Do not silently pick one. Flag it.'],
        tables: [inv], key: 'invoice_id', mark: { 'invoice:3': 'drop' }, temp: [table('unique_invoice', 'invoice_id po_id amount', uniq)],
        with: `WITH unique_invoice AS (\n  SELECT DISTINCT invoice_id, po_id, amount\n  FROM invoice\n)\n`, main: `SELECT COUNT(*) AS invoices,\n       SUM(amount) AS invoiced\nFROM unique_invoice;`, hl: [2],
        result: result('c.invoices c.invoiced', [[4, 71415]]),
        report: report('Total invoiced', '$71,415', 'ok', [['Naive', 87465, '$87,465', 'bad'], ['Unique', 71415, '$71,415']], '4 invoices, each counted once.') },
    ] },

    { short: 'Aggregate first', tag: 'METHOD', views: [
      { name: 'Trap', title: 'Joining line by line repeats amounts',
        body: ['Each order has two lines, so its invoice amount appears twice after the join. PO3 is worse: two lines times two invoice rows is four rows.', 'Every invoice total in the result is at least double what was billed. PO3 shows $64,200 for a $16,050 invoice.'],
        tables: [line, inv], join: on('po_line', 'invoice'), mark: repeat,
        main: `SELECT p.po_id, SUM(p.amount) AS po_amt,\n       SUM(i.amount) AS inv_amt\nFROM po_line p\nJOIN invoice i ON i.po_id = p.po_id\nGROUP BY p.po_id\nORDER BY p.po_id;`, hl: [4],
        result: result('a.po_id a.po_amt b.inv_amt', [['PO1', 20080, 40160], ['PO2', 20240, 40480], ['PO3', 32100, 64200], ['PO5', 15020, 30090]], { 0: 'bad', 1: 'bad', 2: 'bad', 3: 'bad' }),
        report: report('PO3 invoiced', '$64,200', 'bad', [['Shown', 64200, '$64,200', 'bad'], ['True', 16050, '$16,050']], '4 rows where there should be 1.') },
      { name: 'Fix', title: 'Roll each side up to the join key, then join',
        body: ['Give each side its own common table expression, grouped by order id. Each then has one row per order, and the join cannot repeat anything.', '`LEFT JOIN` keeps PO4 with a `NULL`, so the missing invoice is still visible. This is the grain rule from the star schema lesson.'],
        tables: [line, inv], mark: { 'invoice:3': 'drop' }, temp: [table('p', 'po_id po_amt', poAmt), table('i', 'po_id inv_amt', invAmt)], join: on('p', 'i'),
        with: `WITH p AS (\n  SELECT po_id, SUM(amount) AS po_amt\n  FROM po_line GROUP BY po_id\n), i AS (\n  SELECT po_id, SUM(amount) AS inv_amt\n  FROM (SELECT DISTINCT invoice_id, po_id,\n               amount FROM invoice) u\n  GROUP BY po_id\n)\n`, main: `SELECT p.po_id, p.po_amt, i.inv_amt\nFROM p\nLEFT JOIN i ON i.po_id = p.po_id\nORDER BY p.po_id;`, hl: [3, 8],
        result: result('a.po_id a.po_amt b.inv_amt', [['PO1', 20080, 20080], ['PO2', 20240, 20240], ['PO3', 16050, 16050], ['PO4', 17280, null], ['PO5', 15020, 15045]]),
        report: report('PO3 invoiced', '$16,050', 'ok', [['Ordered', 16050, '$16,050'], ['Invoiced', 16050, '$16,050']], 'One row per order on both sides.') },
    ] },

    { short: 'Threshold', tag: 'NUMBERS', views: [
      { name: 'The gap', title: 'Subtract the order total from the invoice total',
        body: ['Start from the two clean summaries. Three orders agree to the dollar and PO5 was invoiced $25 more than ordered.', 'The inner join leaves PO4 out, since there is no invoice to compare. It belongs on the unmatched list.'],
        tables: totals, join: on('order_totals', 'invoice_totals'),
        main: `SELECT p.po_id, i.inv_amt - p.po_amt AS diff\nFROM order_totals p\nJOIN invoice_totals i ON i.po_id = p.po_id\nORDER BY p.po_id;`, hl: [1],
        result: result('a.po_id c.diff', [['PO1', 0], ['PO2', 0], ['PO3', 0], ['PO5', 25]], { 3: 'bad' }),
        report: report('Orders with a gap', '1 of 4', 'warn', [['Exact', 3, '3'], ['Gap', 1, '1', 'bad']], 'PO5, +$25.') },
      { name: 'Trap', title: 'Greater than, or at least?',
        body: ['The rule says “flag gaps of $25 or more”. The query says `> 25`. PO5 is off by exactly $25, so it slips through and the list comes back empty.', 'An empty exception list looks like good news. Always test a threshold with a row that sits right on it.'],
        tables: totals, join: on('order_totals', 'invoice_totals'), mark: { 'invoice_totals:3': 'bad' },
        main: `SELECT p.po_id, i.inv_amt - p.po_amt AS diff\nFROM order_totals p\nJOIN invoice_totals i ON i.po_id = p.po_id\nWHERE ABS(i.inv_amt - p.po_amt) > 25;`, hl: [4],
        result: result('a.po_id c.diff', []),
        report: report('Flagged', '0', 'bad', [['Shown', 0, '0', 'bad'], ['True', 1, '1']], 'PO5 was missed by one character.') },
      { name: 'Fix', title: 'Flag only differences that matter',
        body: ['`>= 25` matches the rule as written, and PO5 is flagged. `ABS` makes the rule catch under-billing as well as over-billing.', 'The threshold sits in the query as a visible number, so it can be changed in one place.'],
        tables: totals, join: on('order_totals', 'invoice_totals'),
        main: `SELECT p.po_id, i.inv_amt - p.po_amt AS diff\nFROM order_totals p\nJOIN invoice_totals i ON i.po_id = p.po_id\nWHERE ABS(i.inv_amt - p.po_amt) >= 25;`, hl: [4],
        result: result('a.po_id c.diff', [['PO5', 25]], { 0: 'bad' }),
        report: report('Flagged', '1', 'ok', [['Flagged', 1, '1', 'bad'], ['Clean', 3, '3']], 'Rule: gaps of $25 or more.') },
    ] },

    { short: 'Ledger', tag: 'METHOD', views: [
      { name: 'Reconcile', title: 'Reconcile the invoice to its ledger lines',
        body: ['An invoice’s ledger lines should add back up to the invoice amount. Group the accounting table by invoice, sum it and compare. A gap would mean a missing or extra ledger line.', 'Every gap here is 0, including I5.'],
        callout: { k: 'know', t: 'Order total, invoice total and ledger total can each be compared with the other two. The pair that disagrees tells you where to look.' },
        tables: [table('unique_invoice', 'invoice_id po_id amount', uniq), acct], join: { left: 'unique_invoice', right: 'acct_dist', key: 'invoice_id' },
        main: `SELECT i.invoice_id,\n       SUM(a.amount) AS ledger,\n       i.amount - SUM(a.amount) AS gap\nFROM unique_invoice i\nJOIN acct_dist a\n  ON a.invoice_id = i.invoice_id\nGROUP BY i.invoice_id, i.amount\nORDER BY i.invoice_id;`, hl: [3],
        result: result('a.invoice_id b.ledger c.gap', [['I1', 20080, 0], ['I2', 20240, 0], ['I3', 16050, 0], ['I5', 15045, 0]]),
        report: report('Ledger gaps', '0 of 4', 'ok', [['Invoices', 71415, '$71,415'], ['Ledger', 71415, '$71,415']], 'The books match the invoices.') },
      { name: 'Trace it', title: 'Trace the $25 to one line',
        body: ['The ledger agrees with invoice I5, so PO5’s gap lies between the order and the invoice. Compare the lines: which ledger amounts have no equal on the order?', 'One does. The ledger has $225 where the order has $200 of tax. The fuel line, $14,820, is the same on both. Now there is a specific question to ask about tax.'],
        tables: [table('po_line', 'po_id kind amount', line.rows.slice(8)), table('acct_dist', 'invoice_id amount', acct.rows.slice(6))], key: 'po_id', mark: { 'po_line:1': 'bad', 'acct_dist:1': 'bad' },
        main: `SELECT a.invoice_id, a.amount\nFROM acct_dist a\nWHERE a.invoice_id = 'I5'\n  AND a.amount NOT IN (\n    SELECT amount FROM po_line\n    WHERE po_id = 'PO5');`, hl: [4, 5, 6],
        result: result('b.invoice_id b.amount', [['I5', 225]], { 0: 'bad' }),
        report: report('Where the $25 is', 'Tax line', 'ok', [['Order tax', 200, '$200'], ['Billed tax', 225, '$225', 'bad']], 'Fuel agrees at $14,820.') },
    ] },

    { short: 'Load it', tag: 'METHOD', views: [
      { name: 'Load', title: 'Use SQLite from Python for quick matching',
        body: ['An in-memory SQLite database lets you run these queries on CSV data without any server. Create the table, insert the rows and query.', 'The first query after any load is a row count. Ten rows went in, so ten should come out.'],
        tables: [line], key: 'po_id',
        alt: { name: 'Python', code: `import sqlite3\n\ndb = sqlite3.connect(":memory:")\ndb.execute("""CREATE TABLE po_line\n  (po_id TEXT, kind TEXT, amount REAL)""")\ndb.executemany(\n  "INSERT INTO po_line VALUES (?, ?, ?)", rows)` },
        main: `SELECT COUNT(*) AS row_count\nFROM po_line;`, hl: [1],
        result: result('c.row_count', [[10]]),
        report: report('Rows loaded', '10 of 10', 'ok', [['In file', 10, '10'], ['In table', 10, '10']], 'Count before you query.') },
      { name: 'Rerun', title: 'Keep the rule at the top of the script',
        body: ['Keep the SQL in the script and the thresholds in constants at the top. The `?` is filled in from the constant when the query runs, so next month’s report is the same script with fresh exports.', 'The `?` also protects you: values are passed as data and never pasted into the SQL text.'],
        callout: { k: 'key', t: 'Drill the pattern until it is automatic: distinct, left join, aggregate before joining, compare with a threshold, reconcile to the ledger.' },
        tables: totals, join: on('order_totals', 'invoice_totals'),
        alt: { name: 'Python', code: `THRESHOLD = 25   # dollars, agreed with billing\n\nflagged = db.execute("""\n  SELECT p.po_id, i.inv_amt - p.po_amt\n  FROM order_totals p\n  JOIN invoice_totals i ON i.po_id = p.po_id\n  WHERE ABS(i.inv_amt - p.po_amt) >= ?\n""", (THRESHOLD,)).fetchall()` },
        main: `SELECT p.po_id, i.inv_amt - p.po_amt AS diff\nFROM order_totals p\nJOIN invoice_totals i ON i.po_id = p.po_id\nWHERE ABS(i.inv_amt - p.po_amt) >= 25;`, hl: [4],
        result: result('a.po_id c.diff', [['PO5', 25]]),
        report: report('Flagged this month', '1', 'ok', [], 'Change the rule in one place.') },
    ] },
  ],
};
