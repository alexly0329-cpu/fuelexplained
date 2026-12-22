import { LEGEND, report, result, table } from '../board.js';

// Core. A general order-to-cash walk-through for fuel marketing. Records and numbers are INVENTED teaching examples;
// the real public-record version of this chain is in the Work lessons. tests/lessons.test.mjs runs every query below.
const orders = table('orders', 'order_id customer product gallons', [['A-1001', 'Acme Fleet', 'ULSD', 8000], ['A-1002', 'Corner Mart', 'REG', 7500], ['A-1003', 'City Buses', 'ULSD', 6000], ['A-1004', 'Acme Fleet', 'ULSD', 8000]]);
const ordersShort = table('orders', 'order_id gallons', orders.rows.map((r) => [r[0], r[3]]));
const bols = table('bols', 'bol order_id loaded_gal', [['B-1', 'A-1001', 7998], ['B-2', 'A-1002', 7512], ['B-3', 'A-1004', 8003]]);
const invoiceIds = table('invoices', 'invoice_no order_id', [['I-1', 'A-1001'], ['I-2', 'A-1002']]);
const invoices = table('invoices', 'invoice_no amount', [['I-1', 20074.98], ['I-2', 16301.04]]);
const loads = table('loads', 'order_id product load_date adder', [['A-1001', 'ULSD', '2026-03-02', 0.06], ['A-1002', 'REG', '2026-03-03', 0.08]]);
const prices = table('index_prices', 'product price_date price', [['ULSD', '2026-03-01', 2.38], ['ULSD', '2026-03-02', 2.40], ['REG', '2026-03-02', 2.05], ['REG', '2026-03-03', 2.04]]);
const cents = { price: 2, adder: 2, amount: 2, paid: 2, fuel: 2, fees: 2, total: 2, open_balance: 2, ledger_total: 2, gap: 2, agreed: 2, billed: 2, agreed_price: 2, billed_price: 2 };
const byOrder = (left, right) => ({ left, right, key: 'order_id' });

export default {
  id: 'o2c', group: 'mktops', title: 'Order to Cash', icon: 'receipt', time: 20, level: 'Beginner',
  tagline: 'Follow fuel orders from request to payment, and see which record each step leaves behind.',
  stats: [], legend: LEGEND,
  learn: [
    { t: 'The six steps from order to cash', at: 0 }, { t: 'What an order record holds', at: 1 },
    { t: 'Why loaded volume can differ from ordered volume', at: 2 }, { t: 'How price is attached to a lifting', at: 3 },
    { t: 'What an invoice adds', at: 4 }, { t: 'What payment and the ledger record', at: 5 },
    { t: 'What a three-way match checks', at: 6 },
  ],
  steps: [
    { short: 'The chain', tag: 'CONCEPT', views: [
      { name: 'The records', title: 'Six steps, six kinds of record',
        body: ['Order to cash is the path from a customer’s request to money in the bank: order, loading, pricing, invoice, payment and the accounting entry that records it.', 'Three of those records are on the board. The `bols` table holds bills of lading, the paper a terminal writes when a truck loads. Each step is usually stored in a different system, so an analyst spends much of the day joining them back together.', '`LEFT JOIN` keeps all four orders. A `NULL` shows where an order has not reached the next step.'],
        tables: [ordersShort, bols, invoiceIds], join: byOrder('orders', 'bols'),
        main: `SELECT o.order_id, b.bol, i.invoice_no\nFROM orders o\nLEFT JOIN bols b ON b.order_id = o.order_id\nLEFT JOIN invoices i\n  ON i.order_id = o.order_id;`, hl: [3, 4],
        result: result('a.order_id b.bol c.invoice_no', [['A-1001', 'B-1', 'I-1'], ['A-1002', 'B-2', 'I-2'], ['A-1003', null, null], ['A-1004', 'B-3', null]]),
        report: report('Orders in the chain', '4 orders', 'warn', [['Ordered', 4, '4'], ['Loaded', 3, '3'], ['Invoiced', 2, '2']], 'Each step has fewer records than the one before.') },
      { name: 'Where is it?', title: 'Turn the blanks into a status',
        body: ['A blank in the join tells you how far the order got. `CASE` reads the blanks from left to right and writes a status a person can act on.', 'A-1003 has no bill of lading, so it is waiting to load. A-1004 has loaded and nobody has billed it, which is the one to chase.'],
        tables: [ordersShort, bols, invoiceIds], join: byOrder('orders', 'bols'),
        main: `SELECT o.order_id,\n  CASE\n    WHEN b.bol IS NULL THEN 'not loaded'\n    WHEN i.invoice_no IS NULL\n      THEN 'loaded, not billed'\n    ELSE 'billed'\n  END AS status\nFROM orders o\nLEFT JOIN bols b ON b.order_id = o.order_id\nLEFT JOIN invoices i\n  ON i.order_id = o.order_id;`, hl: [3, 4, 5],
        result: result('a.order_id c.status', [['A-1001', 'billed'], ['A-1002', 'billed'], ['A-1003', 'not loaded'], ['A-1004', 'loaded, not billed']], { 3: 'bad' }),
        report: report('To chase', '1 order', 'ok', [['Billed', 2, '2'], ['Not loaded', 1, '1'], ['Not billed', 1, '1', 'bad']], 'A-1004: 8,003 gallons left the rack.') },
    ] },

    { short: 'Order', tag: 'DATA', views: [
      { name: 'The record', title: 'The order says what was agreed',
        body: ['An order record holds the customer, product, quantity, delivery point, requested date and the pricing rule. This one is cut down to four columns; real orders have many more and often several lines.', '`WHERE` picks one row by its order id. Because the id is unique, you get one row or none.'],
        tables: [orders], key: 'order_id',
        main: `SELECT order_id, customer, product, gallons\nFROM orders\nWHERE order_id = 'A-1001';`, hl: [3],
        result: result('a.order_id a.customer a.product a.gallons', [['A-1001', 'Acme Fleet', 'ULSD', 8000]]),
        report: report('Order A-1001', '8,000 gal', 'ok', [], 'ULSD for Acme Fleet.') },
      { name: 'Wrong key', title: 'Customer name is a poor key',
        body: ['Suppose the bills of lading carried only the customer name. Acme Fleet has two orders and two loads, so each order pairs with each load and the join returns 4 rows for Acme.', 'The result says 32,002 gallons were loaded for Acme. Only 16,001 were.'],
        callout: { k: 'key', t: 'The order id is the key that everything downstream should carry.' },
        tables: [table('orders', 'order_id customer', orders.rows.map((r) => [r[0], r[1]])), table('bols', 'bol customer loaded_gal', [['B-1', 'Acme Fleet', 7998], ['B-2', 'Corner Mart', 7512], ['B-3', 'Acme Fleet', 8003]])],
        join: { left: 'orders', right: 'bols', key: 'customer' },
        main: `SELECT o.order_id, b.bol, b.loaded_gal\nFROM orders o\nJOIN bols b ON b.customer = o.customer;`, hl: [3],
        result: result('a.order_id b.bol b.loaded_gal', [['A-1001', 'B-1', 7998], ['A-1001', 'B-3', 8003], ['A-1002', 'B-2', 7512], ['A-1004', 'B-1', 7998], ['A-1004', 'B-3', 8003]], { 1: 'bad', 3: 'bad' }),
        report: report('Acme gallons loaded', '32,002', 'bad', [['Shown', 32002, '32,002', 'bad'], ['True', 16001, '16,001']], 'Two rows pair an order with the wrong load.') },
    ] },

    { short: 'Loading', tag: 'DATA', views: [
      { name: 'Compare', title: 'The terminal records what actually loaded',
        body: ['A truck rarely loads exactly the ordered volume. Order A-1001 asked for 8,000 gallons and the bill of lading shows 7,998.', 'Join on the order id and subtract. A minus sign means less was loaded than ordered.'],
        callout: { k: 'warn', t: 'Ordered and loaded volumes are different facts. Keep them in separate columns, never in one called “quantity”.' },
        tables: [ordersShort, bols], join: byOrder('orders', 'bols'),
        main: `SELECT o.order_id, o.gallons AS ordered,\n       b.loaded_gal AS loaded,\n       b.loaded_gal - o.gallons AS diff\nFROM orders o\nJOIN bols b ON b.order_id = o.order_id;`, hl: [3],
        result: result('a.order_id a.ordered b.loaded c.diff', [['A-1001', 8000, 7998, -2], ['A-1002', 7500, 7512, 12], ['A-1004', 8000, 8003, 3]]),
        report: report('Largest difference', '12 gal', 'ok', [['A-1002', 12, '+12'], ['A-1004', 3, '+3'], ['A-1001', -2, '−2', 'bad']], 'Small differences like these are normal.') },
      { name: 'Which to bill', title: 'Pick one volume and name it',
        body: ['Totals differ depending on which column you add. Which one to invoice depends on the contract, so a report must say whether a volume is ordered or loaded.', 'The inner join leaves out A-1003, which has not loaded. Without that, its 6,000 ordered gallons would sit in one total and not the other.'],
        tables: [ordersShort, bols], join: byOrder('orders', 'bols'),
        main: `SELECT SUM(o.gallons) AS ordered_gal,\n       SUM(b.loaded_gal) AS loaded_gal\nFROM orders o\nJOIN bols b ON b.order_id = o.order_id;`, hl: [1, 2],
        result: result('a.ordered_gal b.loaded_gal', [[23500, 23513]]),
        report: report('Loaded orders only', '23,513 gal', 'ok', [['Ordered', 23500, '23,500'], ['Loaded', 23513, '23,513']], 'Label: loaded gallons, three orders.') },
    ] },

    { short: 'Price', tag: 'NUMBERS', views: [
      { name: 'Trap', title: 'A price needs a product and a date',
        body: ['The pricing rule here is an index price plus an adder. The index table holds one price per product per day.', 'Joining on product alone matches each load to every day in the table. Two loads become four rows, and two of them carry a price from the wrong day.'],
        tables: [loads, prices], join: { left: 'loads', right: 'index_prices', key: 'product' }, fmt: cents,
        main: `SELECT l.order_id, p.price_date,\n       ROUND(p.price + l.adder, 2) AS price\nFROM loads l\nJOIN index_prices p\n  ON p.product = l.product;`, hl: [5],
        result: result('a.order_id b.price_date c.price', [['A-1001', '2026-03-01', 2.44], ['A-1001', '2026-03-02', 2.46], ['A-1002', '2026-03-02', 2.13], ['A-1002', '2026-03-03', 2.12]], { 0: 'bad', 2: 'bad' }),
        report: report('Rows returned', '4 for 2 loads', 'bad', [['Loads', 2, '2'], ['Rows', 4, '4', 'bad']], 'Which price is the right one?') },
      { name: 'Right date', title: 'Match the load date as well',
        body: ['Add the date to the join and each load finds one price: 2.40 + 0.06 = $2.46 for A-1001, and 2.04 + 0.08 = $2.12 for A-1002.', 'If the benchmark is posted at a different time from the lifting, the contract says which day counts. Get that rule in writing before you code it.'],
        callout: { k: 'know', t: 'Weekends and holidays often have no posted price. An exact date match then finds nothing, and the rule is usually to use the last posted day.' },
        tables: [loads, prices], join: { left: 'loads', right: 'index_prices', key: 'product', when: (p, l) => p[1] === l[2] }, fmt: cents,
        main: `SELECT l.order_id, p.price_date,\n       ROUND(p.price + l.adder, 2) AS price\nFROM loads l\nJOIN index_prices p\n  ON p.product = l.product\n AND p.price_date = l.load_date;`, hl: [6],
        result: result('a.order_id b.price_date c.price', [['A-1001', '2026-03-02', 2.46], ['A-1002', '2026-03-03', 2.12]]),
        report: report('Price per gallon', '$2.46', 'ok', [['A-1001', 2.46, '$2.46'], ['A-1002', 2.12, '$2.12']], 'Index on the load date, plus the adder.') },
    ] },

    { short: 'Invoice', tag: 'NUMBERS', views: [
      { name: 'The math', title: 'Volume times price gives dollars',
        body: ['Loaded gallons times price is the fuel charge: 7,998 × $2.46 = $19,675.08. An invented fee of 5 cents a gallon adds $399.90, for a total of $20,074.98.', 'Each result is rounded to cents, because an invoice cannot carry a fraction of a cent.'],
        tables: [table('priced_loads', 'order_id loaded_gal price', [['A-1001', 7998, 2.46], ['A-1002', 7512, 2.12]])], key: 'order_id', fmt: cents,
        main: `SELECT order_id,\n  ROUND(loaded_gal * price, 2) AS fuel,\n  ROUND(loaded_gal * 0.05, 2) AS fees,\n  ROUND(ROUND(loaded_gal * price, 2)\n    + ROUND(loaded_gal * 0.05, 2), 2) AS total\nFROM priced_loads;`, hl: [2, 3],
        result: result('a.order_id c.fuel c.fees c.total', [['A-1001', 19675.08, 399.90, 20074.98], ['A-1002', 15925.44, 375.60, 16301.04]]),
        report: report('Invoice for A-1001', '$20,074.98', 'ok', [['Fuel', 19675.08, '$19,675.08'], ['Fees', 399.9, '$399.90']], 'Rounded line by line, then added.') },
      { name: 'Lines', title: 'One invoice, several lines',
        body: ['Real invoices store fuel, taxes and fees as separate lines, and one invoice can cover several loads. To get the invoice total, group the lines by invoice number.', 'That one-to-many shape is the main reason joins go wrong. The next lesson, Where Records Break, shows how.'],
        tables: [table('invoice_lines', 'invoice_no line amount', [['I-1', 'fuel', 19675.08], ['I-1', 'fees', 399.90], ['I-2', 'fuel', 15925.44], ['I-2', 'fees', 375.60]])], key: 'invoice_no', fmt: cents,
        main: `SELECT invoice_no, COUNT(*) AS line_count,\n       ROUND(SUM(amount), 2) AS total\nFROM invoice_lines\nGROUP BY invoice_no;`, hl: [4],
        result: result('a.invoice_no c.line_count c.total', [['I-1', 2, 20074.98], ['I-2', 2, 16301.04]]),
        report: report('Billed', '$36,376.02', 'ok', [['I-1', 20074.98, '$20,074.98'], ['I-2', 16301.04, '$16,301.04']], '4 lines, 2 invoices.') },
    ] },

    { short: 'Cash', tag: 'DATA', views: [
      { name: 'Open balance', title: 'Match the payment to the invoice',
        body: ['When the customer pays, the payment is matched to the invoice. I-1 is paid in full. I-2 has received $10,000 of $16,301.04, so $6,301.04 is still open.', '`COALESCE(…, 0)` is safe here: an invoice with no payment row really has received nothing. The next lesson shows a case where turning a blank into zero is wrong.'],
        tables: [invoices, table('payments', 'invoice_no paid', [['I-1', 20074.98], ['I-2', 10000]])], join: { left: 'invoices', right: 'payments', key: 'invoice_no' }, fmt: cents,
        main: `SELECT i.invoice_no,\n  ROUND(i.amount\n    - COALESCE(SUM(p.paid), 0), 2)\n    AS open_balance\nFROM invoices i\nLEFT JOIN payments p\n  ON p.invoice_no = i.invoice_no\nGROUP BY i.invoice_no, i.amount;`, hl: [2, 3],
        result: result('a.invoice_no c.open_balance', [['I-1', 0], ['I-2', 6301.04]], { 1: 'bad' }),
        report: report('Still owed', '$6,301.04', 'warn', [['Billed', 36376.02, '$36,376.02'], ['Paid', 30074.98, '$30,074.98']], 'All of it on invoice I-2.') },
      { name: 'Ledger', title: 'The ledger should add back up',
        body: ['The accounting system records each invoice against accounts and cost centers, often as several distribution lines. These are the last place a record can be checked against the order.', 'Add the ledger lines per invoice and subtract them from the invoice amount. Every gap should be 0.00.'],
        tables: [invoices, table('ledger', 'invoice_no account amount', [['I-1', 'fuel sales', 19675.08], ['I-1', 'fees', 399.90], ['I-2', 'fuel sales', 15925.44], ['I-2', 'fees', 375.60]])], join: { left: 'invoices', right: 'ledger', key: 'invoice_no' }, fmt: cents,
        main: `SELECT i.invoice_no,\n  ROUND(SUM(g.amount), 2) AS ledger_total,\n  ROUND(i.amount - SUM(g.amount), 2) AS gap\nFROM invoices i\nJOIN ledger g\n  ON g.invoice_no = i.invoice_no\nGROUP BY i.invoice_no, i.amount;`, hl: [3],
        result: result('a.invoice_no b.ledger_total c.gap', [['I-1', 20074.98, 0], ['I-2', 16301.04, 0]]),
        report: report('Ledger gap', '$0.00', 'ok', [['Invoices', 36376.02, '$36,376.02'], ['Ledger', 36376.02, '$36,376.02']], 'The books agree with the invoices.') },
    ] },

    { short: 'Match', tag: 'METHOD', views: [
      { name: 'Line them up', title: 'Order, delivery and invoice side by side',
        body: ['A three-way match compares three records of the same event: what was agreed, what was loaded and what was billed.', 'Put them in one row per order and read across. A-1002 was agreed at $2.12 and billed at $2.21, two digits swapped. A-1004 loaded 8,003 gallons and was billed for 8,030.'],
        tables: [table('orders', 'order_id price', [['A-1001', 2.46], ['A-1002', 2.12], ['A-1004', 2.46]]), table('bols', 'order_id loaded_gal', [['A-1001', 7998], ['A-1002', 7512], ['A-1004', 8003]]), table('invoices', 'order_id billed_gal price', [['A-1001', 7998, 2.46], ['A-1002', 7512, 2.21], ['A-1004', 8030, 2.46]])],
        join: byOrder('orders', 'bols'), mark: { 'invoices:1': 'bad', 'invoices:2': 'bad' }, fmt: cents,
        main: `SELECT o.order_id, b.loaded_gal, i.billed_gal,\n       o.price AS agreed, i.price AS billed\nFROM orders o\nJOIN bols b ON b.order_id = o.order_id\nJOIN invoices i ON i.order_id = o.order_id;`, hl: [1, 2],
        result: result('a.order_id b.loaded_gal c.billed_gal a.agreed c.billed', [['A-1001', 7998, 7998, 2.46, 2.46], ['A-1002', 7512, 7512, 2.12, 2.21], ['A-1004', 8003, 8030, 2.46, 2.46]], { 1: 'bad', 2: 'bad' }),
        report: report('Price slip on A-1002', '$676.08', 'bad', [['Agreed', 15925.44, '$15,925.44'], ['Billed', 16601.52, '$16,601.52', 'bad']], '9 cents × 7,512 gallons over-billed.') },
      { name: 'Write the rule', title: 'State the tolerance in the query',
        body: ['Quantities, prices and parties should agree within agreed tolerances. This rule allows 25 gallons of difference and no difference in price.', 'Real data rarely matches perfectly. The work is deciding which differences are normal, which need a person to look, and writing that rule down.'],
        callout: { k: 'key', t: 'Perfect data is not the goal. The goal is exceptions that people can see and explain.' },
        tables: [table('orders', 'order_id price', [['A-1001', 2.46], ['A-1002', 2.12], ['A-1004', 2.46]]), table('bols', 'order_id loaded_gal', [['A-1001', 7998], ['A-1002', 7512], ['A-1004', 8003]]), table('invoices', 'order_id billed_gal price', [['A-1001', 7998, 2.46], ['A-1002', 7512, 2.21], ['A-1004', 8030, 2.46]])],
        join: byOrder('orders', 'bols'), fmt: cents,
        main: `SELECT o.order_id,\n  CASE\n    WHEN ABS(i.billed_gal - b.loaded_gal) > 25\n      THEN 'check gallons'\n    WHEN i.price <> o.price\n      THEN 'check price'\n    ELSE 'ok'\n  END AS result\nFROM orders o\nJOIN bols b ON b.order_id = o.order_id\nJOIN invoices i ON i.order_id = o.order_id;`, hl: [3, 5],
        result: result('a.order_id c.result', [['A-1001', 'ok'], ['A-1002', 'check price'], ['A-1004', 'check gallons']], { 1: 'bad', 2: 'bad' }),
        report: report('Three-way match', '1 of 3 clean', 'ok', [['Clean', 1, '1'], ['To check', 2, '2', 'bad']], 'Rule: 25 gallons, exact price.') },
    ] },
  ],
};
