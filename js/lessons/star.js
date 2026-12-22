import { LEGEND, report, result, table } from '../board.js';

// Core. A star-schema walk-through for fuel order data. The rows are INVENTED. tests/lessons.test.mjs runs every query below.
const FACT = [[1, 'ULSD', 'C1', 8000], [2, 'ULSD', 'C1', 8000], [3, 'REG', 'C2', 7500], [4, 'REG', 'C2', 8000], [5, 'ULSD', 'C3', 6000], [6, 'B20', 'C3', 3500]];
const byProduct = table('fact_lifting', 'lifting_id product_id gallons', FACT.map((r) => [r[0], r[1], r[3]]));
const products = table('dim_product', 'product_id name family', [['ULSD', 'Diesel', 'diesel'], ['REG', 'Regular', 'gasoline'], ['B20', 'Biodiesel 20%', 'diesel']]);
const join = { left: 'dim_product', right: 'fact_lifting', key: 'product_id' };
const dated = table('fact_lifting', 'lifting_id order_date invoice_date gallons', [['L1', '2026-01-28', '2026-02-02', 8000], ['L2', '2026-01-30', '2026-02-03', 7500], ['L3', '2026-02-10', '2026-02-12', 6000]]);
const dates = table('dim_date', 'date month', [['2026-01-28', 'Jan'], ['2026-01-30', 'Jan'], ['2026-02-02', 'Feb'], ['2026-02-03', 'Feb'], ['2026-02-10', 'Feb'], ['2026-02-12', 'Feb']]);

export default {
  id: 'star', group: 'desk', title: 'Star Schema', icon: 'layers', time: 18, level: 'Intermediate',
  tagline: 'One fact table of events surrounded by small dimension tables: the shape that keeps fuel reporting fast, correct and easy to filter.',
  stats: [], legend: LEGEND,
  learn: [
    { t: 'What goes wrong with one big flat table', at: 0 }, { t: 'The difference between a fact and a dimension', at: 1 },
    { t: 'What grain means and why to state it first', at: 2 }, { t: 'How keys and one-to-many relationships work', at: 3 },
    { t: 'How a filter on a dimension flows to the fact', at: 4 }, { t: 'Why you need several date roles', at: 5 },
  ],
  steps: [
    { short: 'Flat table', tag: 'PROBLEM', views: [
      { name: 'One flat table', title: 'A single wide table gets messy',
        body: ['Many first reports are one wide sheet with the customer name typed on every row. Here someone typed “Acme Inc.” on row 2.', '`GROUP BY` compares names character by character, so Acme splits into two customers with 8,000 gallons each. With names repeated thousands of times, this happens a lot, and a rename means thousands of edits.'],
        tables: [table('flat_liftings', 'lifting_id customer city gallons', [[1, 'Acme', 'Columbus', 8000], [2, 'Acme Inc.', 'Columbus', 8000], [3, 'Corner', 'Dayton', 7500], [4, 'Corner', 'Dayton', 8000], [5, 'City', 'Columbus', 6000], [6, 'City', 'Columbus', 3500]])], key: 'lifting_id', mark: { 'flat_liftings:1': 'bad' },
        main: `SELECT customer, SUM(gallons) AS gallons\nFROM flat_liftings\nGROUP BY customer\nORDER BY gallons DESC, customer;`, hl: [3],
        result: result('a.customer c.gallons', [['Corner', 15500], ['City', 9500], ['Acme', 8000], ['Acme Inc.', 8000]], { 2: 'bad', 3: 'bad' }),
        report: report('Top customer', 'Corner', 'bad', [['Corner', 15500, '15,500'], ['Acme', 8000, '8,000', 'bad'], ['Acme Inc.', 8000, '8,000', 'bad']], 'Acme is really first, with 16,000.') },
      { name: 'Split in two', title: 'Store the name once',
        body: ['The star schema splits the sheet into a central table of events and small lookup tables around it. The event row keeps only a short id, `C1`.', 'The customer’s name and city now live in one row of `dim_customer`. A rename is one edit, and Acme cannot split.'],
        tables: [table('dim_customer', 'customer_id name city', [['C1', 'Acme', 'Columbus'], ['C2', 'Corner', 'Dayton'], ['C3', 'City', 'Columbus']]), table('fact_lifting', 'lifting_id customer_id gallons', FACT.map((r) => [r[0], r[2], r[3]]))], join: { left: 'dim_customer', right: 'fact_lifting', key: 'customer_id' },
        main: `SELECT c.name, SUM(f.gallons) AS gallons\nFROM fact_lifting f\nJOIN dim_customer c\n  ON c.customer_id = f.customer_id\nGROUP BY c.name\nORDER BY gallons DESC;`, hl: [3, 4],
        result: result('a.name c.gallons', [['Acme', 16000], ['Corner', 15500], ['City', 9500]]),
        report: report('Top customer', 'Acme', 'ok', [['Acme', 16000, '16,000'], ['Corner', 15500, '15,500'], ['City', 9500, '9,500']], 'One name, one row, one total.') },
    ] },

    { short: 'Fact & dims', tag: 'CONCEPT', views: [
      { name: 'The fact', title: 'Facts are events with numbers',
        body: ['A fact table records things that happened and the numbers about them: gallons loaded, dollars invoiced. You add these up.', 'Fact tables are tall and narrow. A real one gains rows every day, and most of its columns are ids or numbers.'],
        tables: [table('fact_lifting', 'lifting_id product_id gallons amount', [[1, 'ULSD', 8000, 19680], [2, 'ULSD', 8000, 19840], [3, 'REG', 7500, 15750], [4, 'REG', 8000, 16960], [5, 'ULSD', 6000, 14820], [6, 'B20', 3500, 9800]])], key: 'product_id',
        main: `SELECT COUNT(*) AS liftings,\n       SUM(gallons) AS gallons,\n       SUM(amount) AS amount\nFROM fact_lifting;`, hl: [2, 3],
        result: result('c.liftings c.gallons c.amount', [[6, 41000, 96850]]),
        report: report('All liftings', '41,000 gal', 'ok', [], '$96,850 across six liftings.') },
      { name: 'The dimension', title: 'Dimensions describe the event',
        body: ['A dimension table holds the who, what, where and when: customer, product, terminal and date. You group and filter by these. Dimension tables are short and wide.', 'The `family` column exists only in `dim_product`, yet you can total gallons by family, because the join lends every fact row its product’s description.'],
        tables: [products, byProduct], join,
        main: `SELECT p.family, SUM(f.gallons) AS gallons\nFROM fact_lifting f\nJOIN dim_product p\n  ON p.product_id = f.product_id\nGROUP BY p.family;`, hl: [5],
        result: result('a.family c.gallons', [['diesel', 25500], ['gasoline', 15500]]),
        report: report('Gallons by family', 'Diesel leads', 'ok', [['Diesel', 25500, '25,500'], ['Gasoline', 15500, '15,500']], 'Group by the dimension, sum the fact.') },
    ] },

    { short: 'Grain', tag: 'METHOD', views: [
      { name: 'Test it', title: 'State the grain first, then test it',
        body: ['Grain is what one row of the fact table means. Here it is one lifting. Every other design decision follows from it.', 'You can test the sentence with a query. If one row is one lifting, the number of rows equals the number of different lifting ids.'],
        callout: { k: 'key', t: 'Grain sentence: “One row per truck lifting at a terminal.” If you cannot write it, the model is not ready.' },
        tables: [byProduct], key: 'lifting_id',
        main: `SELECT COUNT(*) AS row_count,\n       COUNT(DISTINCT lifting_id) AS liftings\nFROM fact_lifting;`, hl: [1, 2],
        result: result('c.row_count c.liftings', [[6, 6]]),
        report: report('Grain test', 'Passes', 'ok', [['Rows', 6, '6'], ['Liftings', 6, '6']], 'One row is one lifting.') },
      { name: 'Mixed grain', title: 'A subtotal row doubles the total',
        body: ['Someone pasted a monthly total into the same table. That row is one month, while the others are one lifting each.', '`SUM` cannot tell them apart. It adds the liftings and then adds their total again: 23,500 becomes 47,000. Mixing grains in one table is the root of many wrong totals.'],
        tables: [table('fact_mixed', 'row_id row_type gallons', [['L1', 'lifting', 8000], ['L2', 'lifting', 8000], ['L3', 'lifting', 7500], ['MAR', 'month total', 23500]])], key: 'row_id', mark: { 'fact_mixed:3': 'bad' },
        main: `SELECT SUM(gallons) AS gallons\nFROM fact_mixed;`, hl: [1],
        result: result('c.gallons', [[47000]], { 0: 'bad' }),
        report: report('March gallons', '47,000', 'bad', [['Shown', 47000, '47,000', 'bad'], ['True', 23500, '23,500']], 'Keep totals out of the fact table.') },
    ] },

    { short: 'Keys', tag: 'DATA', views: [
      { name: 'One to many', title: 'Keys connect the tables',
        body: ['The fact table holds a key for each dimension, and each dimension has one row per key. One product, many liftings.', 'Count the lines on the board: every lifting has exactly one. The join returns six rows for six liftings, so nothing can be counted twice.'],
        tables: [products, byProduct], join,
        main: `SELECT COUNT(*) AS row_count,\n       SUM(f.gallons) AS gallons\nFROM fact_lifting f\nJOIN dim_product p\n  ON p.product_id = f.product_id;`, hl: [4, 5],
        result: result('c.row_count c.gallons', [[6, 41000]]),
        report: report('Rows after the join', '6 of 6', 'ok', [['Before', 6, '6'], ['After', 6, '6']], '41,000 gallons, same as the fact.') },
      { name: 'Broken key', title: 'A repeated key in the lookup breaks it',
        body: ['Now `dim_product` has two rows for REG, perhaps because someone added a new name and left the old one. Each REG lifting matches both.', 'Two extra rows appear and 15,500 gallons are counted twice. The star is safe only while the “one” side really has one row per key, so test that with `COUNT(DISTINCT product_id)` whenever a lookup is reloaded.'],
        tables: [table('dim_product', 'product_id name', [['ULSD', 'Diesel'], ['REG', 'Regular'], ['REG', 'Regular 87'], ['B20', 'Biodiesel 20%']]), byProduct], join, mark: { 'dim_product:2': 'bad' },
        main: `SELECT COUNT(*) AS row_count,\n       SUM(f.gallons) AS gallons\nFROM fact_lifting f\nJOIN dim_product p\n  ON p.product_id = f.product_id;`, hl: [1],
        result: result('c.row_count c.gallons', [[8, 56500]], { 0: 'bad' }),
        report: report('Total gallons', '56,500', 'bad', [['Shown', 56500, '56,500', 'bad'], ['True', 41000, '41,000']], '8 rows out of 6 liftings.') },
    ] },

    { short: 'Filtering', tag: 'CONCEPT', views: [
      { name: 'Pick diesel', title: 'Filters flow from dimension to fact',
        body: ['Choose “Diesel” in a product slicer. The filter lands on one row of `dim_product`, follows the key along the lines, and keeps only the matching fact rows.', 'Liftings 1, 2 and 5 remain, 22,000 gallons. In SQL the slicer is a `WHERE` on the dimension.'],
        tables: [products, byProduct], join: { ...join, when: (f) => f[1] === 'ULSD' },
        main: `SELECT SUM(f.gallons) AS gallons\nFROM fact_lifting f\nJOIN dim_product p\n  ON p.product_id = f.product_id\nWHERE p.name = 'Diesel';`, hl: [5],
        result: result('c.gallons', [[22000]]),
        report: report('Slicer: Diesel', '22,000 gal', 'ok', [['Kept', 22000, '22,000'], ['All', 41000, '41,000']], '3 of 6 liftings.') },
      { name: 'Pick a family', title: 'One filter can keep several products',
        body: ['Filter on `family = \'diesel\'` and two dimension rows pass, ULSD and B20. Their keys keep four fact rows: 25,500 gallons.', 'The fact table never had a family column. This is the idea behind filter context in Power BI, which the next lesson uses.'],
        tables: [products, byProduct], join: { ...join, when: (f) => f[1] !== 'REG' },
        main: `SELECT SUM(f.gallons) AS gallons\nFROM fact_lifting f\nJOIN dim_product p\n  ON p.product_id = f.product_id\nWHERE p.family = 'diesel';`, hl: [5],
        result: result('c.gallons', [[25500]]),
        report: report('Slicer: diesel family', '25,500 gal', 'ok', [['ULSD', 22000, '22,000'], ['B20', 3500, '3,500']], '4 of 6 liftings.') },
    ] },

    { short: 'Date roles', tag: 'CONCEPT', views: [
      { name: 'By order date', title: 'One date table, several roles',
        body: ['A fuel order has at least three dates: order, load and invoice. Keep one shared `dim_date` and join it through the date you want to report by.', 'Joined on the order date, January has 15,500 gallons and February has 6,000.'],
        tables: [dates, dated], join: { left: 'dim_date', right: 'fact_lifting', key: 'date', rkey: 'order_date' }, mark: { 'dim_date:2': 'none', 'dim_date:3': 'none', 'dim_date:5': 'none' },
        main: `SELECT d.month, SUM(f.gallons) AS gallons\nFROM fact_lifting f\nJOIN dim_date d ON d.date = f.order_date\nGROUP BY d.month;`, hl: [3],
        result: result('a.month c.gallons', [['Jan', 15500], ['Feb', 6000]]),
        report: report('Gallons by order month', 'Jan 15,500', 'ok', [['Jan', 15500, '15,500'], ['Feb', 6000, '6,000']], 'Title says: by order date.') },
      { name: 'By invoice date', title: 'Same liftings, a different month',
        body: ['Change one word in the join and all three liftings land in February: 21,500 gallons. January disappears from the chart.', 'In Power BI only one relationship between two tables can be active. The others stay inactive until a measure switches one on with `USERELATIONSHIP`.'],
        callout: { k: 'warn', t: 'A monthly chart by order date and one by invoice date can both be correct and still disagree. Label which one it is.' },
        tables: [dates, dated], join: { left: 'dim_date', right: 'fact_lifting', key: 'date', rkey: 'invoice_date' }, mark: { 'dim_date:0': 'none', 'dim_date:1': 'none', 'dim_date:4': 'none' },
        alt: { name: 'DAX', code: `Gallons by Invoice Date =\nCALCULATE (\n  SUM ( fact_lifting[gallons] ),\n  USERELATIONSHIP (\n    fact_lifting[invoice_date], dim_date[date]\n  )\n)` },
        main: `SELECT d.month, SUM(f.gallons) AS gallons\nFROM fact_lifting f\nJOIN dim_date d ON d.date = f.invoice_date\nGROUP BY d.month;`, hl: [3],
        result: result('a.month c.gallons', [['Feb', 21500]]),
        report: report('Gallons by invoice month', 'Feb 21,500', 'warn', [['Jan', 0, '0'], ['Feb', 21500, '21,500']], 'Title says: by invoice date.') },
    ] },
  ],
};
