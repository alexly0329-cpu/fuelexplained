import { LEGEND, report, result, table } from '../board.js';

// Core. All ten orders below are INVENTED. tests/lessons.test.mjs runs every query below.
const COLS = ['id', 'product', 'gallons', 'price', 'load_day', 'invoice_day', 'invoiced'];
const O = [
  [1, 'ULSD', 8000, 2.46, 1, 3, 19680], [2, 'ULSD', 8000, 2.48, 1, 4, 19840], [3, 'REG', 7500, 2.10, 2, 3, 15750], [4, 'REG', 8000, 2.12, 2, null, null],
  [5, 'ULSD', 6000, 2.47, 3, 6, 14820], [6, 'REG', 8000, 2.11, 4, 5, 16880], [7, 'B20', 3500, 2.80, 4, null, null], [8, 'ULSD', 8000, 2.45, 5, 8, 19600],
  [9, 'REG', 7800, 2.13, 6, 7, 16620], [10, 'ULSD', 8000, 2.46, 6, 9, 19710],
];
const orders = (cols) => table('orders', cols, O.map((r) => cols.split(' ').map((c) => r[COLS.indexOf(c)])));
const open = { 'orders:3': 'bad', 'orders:6': 'bad' }, fmt = { price: 2, pct_orders: 1, pct_gallons: 1, match_pct: 1 };

export default {
  id: 'kpis', group: 'mktops', title: 'KPIs for Order Data', icon: 'gauge', time: 18, level: 'Intermediate',
  tagline: 'Measures a marketing operations analyst is likely to be asked for, each defined, computed on a ten-order sample and paired with its trap.',
  stats: [], legend: LEGEND,
  learn: [
    { t: 'What makes a KPI well defined', at: 0 }, { t: 'How to compute an order-to-invoice match rate', at: 1 },
    { t: 'How to measure invoice lag', at: 2 }, { t: 'Why volume-weighted price beats a simple average', at: 3 },
    { t: 'What unbilled volume tells you', at: 4 }, { t: 'How to count exceptions with a threshold', at: 5 },
  ],
  steps: [
    { short: 'Define', tag: 'METHOD', views: [
      { name: 'The sample', title: 'A KPI is a definition first',
        body: ['A well-defined KPI states its grain (one row per what), its numerator and denominator, the filter and the date field.', 'The rest of this lesson uses these ten invented orders, one row per order, so you can check the arithmetic by hand. Orders 4 and 7 have no invoice yet.'],
        tables: [orders('id product gallons price load_day invoice_day invoiced')], key: 'id', mark: open, fmt,
        main: `SELECT COUNT(*) AS orders,\n       SUM(gallons) AS gallons,\n       COUNT(invoiced) AS with_invoice\nFROM orders;`, hl: [1],
        result: result('c.orders c.gallons c.with_invoice', [[10, 72800, 8]]),
        report: report('Sample size', '10 orders', 'ok', [['Invoiced', 8, '8'], ['Open', 2, '2', 'bad']], '72,800 gallons in all.') },
      { name: 'Two answers', title: 'Same name, two definitions, two numbers',
        body: ['Someone asks for “the match rate”. Counting orders gives 80.0%. Counting gallons gives 84.2%, because the two open orders are smaller than average.', 'Both are right. “Match rate” means little until you say what is in the denominator.'],
        callout: { k: 'key', t: 'Put the unit in the name: `pct_orders` or `pct_gallons`, never just `match_rate`.' },
        tables: [orders('id gallons invoiced')], key: 'id', mark: open, fmt,
        main: `SELECT\n  ROUND(100.0 * COUNT(invoiced)\n    / COUNT(*), 1) AS pct_orders,\n  ROUND(100.0 * SUM(CASE\n      WHEN invoiced IS NOT NULL THEN gallons\n      ELSE 0 END)\n    / SUM(gallons), 1) AS pct_gallons\nFROM orders;`, hl: [2, 3, 4, 5, 6, 7],
        result: result('c.pct_orders c.pct_gallons', [[80, 84.2]]),
        report: report('Match rate', '80% or 84%?', 'warn', [['By orders', 80, '80.0%'], ['By gallons', 84.2, '84.2%']], 'Pick one and write it in the title.') },
    ] },

    { short: 'Match rate', tag: 'NUMBERS', views: [
      { name: 'Trap', title: 'Filtering out the misses gives 100%',
        body: ['A filter added for a tidy table, `WHERE invoiced IS NOT NULL`, runs before the counting. The two open orders are gone by the time the denominator is counted, so the rate can only ever be 100%.', 'If a match rate never moves, look for this filter.'],
        tables: [orders('id product invoiced')], key: 'id', mark: { 'orders:3': 'drop', 'orders:6': 'drop' }, fmt,
        main: `SELECT COUNT(*) AS orders,\n  ROUND(100.0 * COUNT(invoiced)\n    / COUNT(*), 1) AS match_pct\nFROM orders\nWHERE invoiced IS NOT NULL;`, hl: [5],
        result: result('c.orders c.match_pct', [[8, 100]], { 0: 'bad' }),
        report: report('Match rate', '100%', 'bad', [['Shown', 100, '100%', 'bad'], ['True', 80, '80%']], '8 orders counted. There are 10.') },
      { name: 'The rate', title: 'Order-to-invoice match rate',
        body: ['Without the filter, 8 of 10 orders have an invoice: 80%. `COUNT(invoiced)` skips blanks, so it counts only matched orders, while `COUNT(*)` counts them all.', 'The other two are follow-ups, because an invoice may post in a later period. Show the count beside the rate. Four out of five and 800 out of 1,000 are the same percent and deserve very different confidence.'],
        tables: [orders('id product invoiced')], key: 'id', mark: open, fmt,
        main: `SELECT COUNT(*) AS orders,\n  COUNT(invoiced) AS matched,\n  ROUND(100.0 * COUNT(invoiced)\n    / COUNT(*), 1) AS match_pct\nFROM orders;`, hl: [2, 3, 4],
        result: result('c.orders c.matched c.match_pct', [[10, 8, 80]]),
        report: report('Match rate, by orders', '80%', 'ok', [['Matched', 8, '8'], ['Open', 2, '2', 'bad']], '8 of 10 orders.') },
    ] },

    { short: 'Invoice lag', tag: 'NUMBERS', views: [
      { name: 'Per order', title: 'Days from loading to invoice',
        body: ['Subtract the load day from the invoice day for each order. Order 1 loaded on day 1 and was invoiced on day 3, a lag of 2.', 'Orders 4 and 7 have no invoice day, so their lag is `NULL`. It is unknown, and it is still growing.'],
        tables: [orders('id load_day invoice_day')], key: 'id', mark: open,
        main: `SELECT id,\n       invoice_day - load_day AS lag_days\nFROM orders\nORDER BY id;`, hl: [2],
        result: result('a.id c.lag_days', [[1, 2], [2, 3], [3, 1], [4, null], [5, 3], [6, 1], [7, null], [8, 3], [9, 1], [10, 3]], { 3: 'bad', 6: 'bad' }),
        report: report('Longest lag', '3 days', 'ok', [['3 days', 4, '4 orders'], ['2 days', 1, '1 order'], ['1 day', 3, '3 orders'], ['Unknown', 2, '2 orders', 'bad']], 'Two orders have no lag yet.') },
      { name: 'The average', title: 'Pair the average with the open count',
        body: ['`AVG` skips the blanks and gives 17 ÷ 8 = 2.125 days.', 'That number describes only the orders that did get an invoice. It can look healthy while many others are still waiting, so report the open count next to it.'],
        callout: { k: 'warn', t: 'A falling average lag with a rising open count is bad news: the slow orders have not been counted yet.' },
        tables: [orders('id load_day invoice_day')], key: 'id', mark: open,
        main: `SELECT\n  AVG(invoice_day - load_day) AS avg_lag,\n  COUNT(*) - COUNT(invoice_day) AS open_orders\nFROM orders;`, hl: [2, 3],
        result: result('c.avg_lag c.open_orders', [[2.125, 2]]),
        report: report('Average invoice lag', '2.1 days', 'ok', [['Measured', 8, '8 orders'], ['Open', 2, '2 orders', 'bad']], 'Average of 8 matched orders.') },
    ] },

    { short: 'Weighted price', tag: 'NUMBERS', views: [
      { name: 'Trap', title: 'A simple average treats every order the same',
        body: ['`AVG(price)` adds ten prices and divides by ten: $2.3580. The 3,500-gallon B20 order at $2.80 pulls as hard as an 8,000-gallon order.', 'Nobody bought gallons at that average.'],
        tables: [orders('id product gallons price')], key: 'id', mark: { 'orders:6': 'bad' }, fmt: { price: 2, simple_avg: 4 },
        main: `SELECT ROUND(AVG(price), 4) AS simple_avg\nFROM orders;`, hl: [1],
        result: result('c.simple_avg', [[2.358]], { 0: 'bad' }),
        report: report('Average price', '$2.358', 'bad', [['Simple', 2.358, '$2.358', 'bad'], ['Weighted', 2.33, '$2.330']], '2.8 cents a gallon too high.') },
      { name: 'Weighted', title: 'Average price must be weighted by gallons',
        body: ['Multiply each price by its gallons, add the dollars, and divide by total gallons: 169,624 ÷ 72,800 = $2.3300.', 'The gap grows when small orders have unusual prices. For the ULSD orders alone the two methods nearly agree ($2.4640 and $2.4637), because those orders are close in size and price. That is how the mistake goes unnoticed.'],
        callout: { k: 'key', t: 'Weighted price = total dollars divided by total gallons. Always say weighted or simple.' },
        tables: [orders('id product gallons price')], key: 'id', fmt: { price: 2, dollars: 0, weighted: 4 },
        main: `SELECT\n  ROUND(SUM(gallons * price), 2) AS dollars,\n  SUM(gallons) AS gallons,\n  ROUND(SUM(gallons * price)\n    / SUM(gallons), 4) AS weighted\nFROM orders;`, hl: [4, 5],
        result: result('c.dollars c.gallons c.weighted', [[169624, 72800, 2.33]]),
        report: report('Weighted price', '$2.330', 'ok', [['Simple', 2.358, '$2.358', 'bad'], ['Weighted', 2.33, '$2.330']], 'What a gallon cost on average.') },
    ] },

    { short: 'Unbilled', tag: 'NUMBERS', views: [
      { name: 'The list', title: 'Volume with no invoice',
        body: ['Orders 4 and 7 have no invoice: 8,000 and 3,500 gallons, 11,500 in all.', 'A rising unbilled balance is a revenue timing risk and an early sign of a broken join.'],
        tables: [orders('id product gallons invoiced')], key: 'id', mark: open,
        main: `SELECT id, product, gallons\nFROM orders\nWHERE invoiced IS NULL\nORDER BY gallons DESC;`, hl: [3],
        result: result('a.id a.product a.gallons', [[4, 'REG', 8000], [7, 'B20', 3500]]),
        report: report('Unbilled volume', '11,500 gal', 'warn', [['Order 4', 8000, '8,000', 'bad'], ['Order 7', 3500, '3,500', 'bad']], '16% of the gallons in the sample.') },
      { name: 'By product', title: 'See where the follow-up is concentrated',
        body: ['`SUM(CASE WHEN … THEN gallons ELSE 0 END)` adds only the gallons that pass the test, so billed and unbilled can sit side by side.', 'Every product keeps its row, even ULSD with nothing open. A `WHERE` filter would have dropped ULSD, and a reader could not tell “zero” from “not checked”.'],
        tables: [orders('id product gallons invoiced')], key: 'id', mark: open,
        main: `SELECT product,\n       SUM(gallons) AS gallons,\n       SUM(CASE WHEN invoiced IS NULL\n                THEN gallons ELSE 0 END)\n         AS unbilled\nFROM orders\nGROUP BY product\nORDER BY unbilled DESC;`, hl: [3, 4],
        result: result('a.product c.gallons c.unbilled', [['REG', 31300, 8000], ['B20', 3500, 3500], ['ULSD', 38000, 0]]),
        report: report('Unbilled by product', 'REG first', 'ok', [['REG', 8000, '8,000', 'bad'], ['B20', 3500, '3,500', 'bad'], ['ULSD', 0, '0']], 'All of the B20 volume is unbilled.') },
    ] },

    { short: 'Exceptions', tag: 'METHOD', views: [
      { name: 'The gaps', title: 'Compare invoice dollars with order dollars',
        body: ['Order dollars are gallons times price. Subtract them from the invoiced amount for each matched order.', 'Six orders agree exactly. Order 9 is $6 over and order 10 is $30 over.'],
        tables: [orders('id gallons price invoiced')], key: 'id', fmt: { price: 2 }, mark: { 'orders:3': 'miss', 'orders:6': 'miss' },
        main: `SELECT id,\n  ROUND(invoiced - gallons * price, 2) AS gap\nFROM orders\nWHERE invoiced IS NOT NULL\nORDER BY gap DESC, id;`, hl: [2],
        result: result('a.id c.gap', [[10, 30], [9, 6], [1, 0], [2, 0], [3, 0], [5, 0], [6, 0], [8, 0]]),
        report: report('Net gap', '$36', 'warn', [['Order 10', 30, '$30', 'bad'], ['Order 9', 6, '$6']], 'Both gaps run in the same direction.') },
      { name: 'Threshold', title: 'Count exceptions with a stated threshold',
        body: ['With a $25 rule, one order is flagged and one small gap is shown without a flag. The threshold is a choice, and it is stated so every reader sees the same rule.', 'Keep the small gaps visible. They are often rounding and tax, and they are also where a systematic problem first appears.'],
        callout: { k: 'know', t: 'Write each KPI on a one-page definition: name, grain, formula, filters, date field, owner and known traps.' },
        tables: [orders('id gallons price invoiced')], key: 'id', fmt: { price: 2 }, mark: { 'orders:3': 'miss', 'orders:6': 'miss' }, temp: [table('gaps', 'id gap', [[1, 0], [2, 0], [3, 0], [5, 0], [6, 0], [8, 0], [9, 6], [10, 30]])],
        with: `WITH gaps AS (\n  SELECT id,\n    ROUND(ABS(invoiced - gallons * price), 2)\n      AS gap\n  FROM orders WHERE invoiced IS NOT NULL\n)\n`, main: `SELECT\n  SUM(CASE WHEN gap >= 25 THEN 1 ELSE 0 END)\n    AS flagged,\n  SUM(CASE WHEN gap > 0 AND gap < 25\n      THEN 1 ELSE 0 END) AS small_gaps\nFROM gaps;`, hl: [8, 10],
        result: result('c.flagged c.small_gaps', [[1, 1]]),
        report: report('To review', '1 order', 'ok', [['Exact', 6, '6'], ['Small gap', 1, '1'], ['Review', 1, '1', 'bad']], 'Rule: review gaps of $25 or more.') },
    ] },
  ],
};
