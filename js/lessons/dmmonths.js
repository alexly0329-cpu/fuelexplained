import { DATA, MONTH_NAMES, SRC, days, inMonth, order, sum } from './dmorders.js';
import { LEGEND, bridge, columns, dots, grid, hbars, key, nice, num, panels, sheet, spans, tiles, timeline } from '../report.js';

// Work. The monthly view of the Columbus Diesel Order Monitor, drawn as report pages from the 348 real orders (dmorders.js).
// Months follow each order's listed date, which is not proof of delivery. tests/lessons.test.mjs runs every query below on the same 348 rows.
const M = MONTH_NAMES.map((l, i) => { const r = inMonth(i), open = r.filter((o) => !o.invoice_date); return { l, i, mm: String(i + 1).padStart(2, '0'), n: r.length, gal: sum(r, 'gallons'), open: open.length }; });
const aug = M[7], sep = M[8], G = sum(order, 'gallons'), open = order.filter((o) => !o.invoice_date);
const crossed = order.filter((o) => o.listed_date === '2026-08-31');                                   // listed on the last day of August
const later = order.filter((o) => o.invoice_date && o.invoice_date.slice(5, 7) !== o.listed_date.slice(5, 7)).length;
const perDay = [...new Set(order.map((o) => o.listed_date))].map((d) => { const r = order.filter((o) => o.listed_date === d); return { d, n: r.length, gal: sum(r, 'gallons') }; });
const inBatch = (d) => d >= '2026-08-31' && d <= '2026-09-04', batch = order.filter((o) => inBatch(o.listed_date));
const big = order.filter((o) => o.gallons >= 5000), small = order.filter((o) => o.gallons < 5000);
const moreOrders = Math.round((sep.n - aug.n) * (aug.gal / aug.n)), bigger = Math.round(sep.n * (sep.gal / sep.n - aug.gal / aug.n));
const both = order.filter((o) => ['08', '09'].includes(o.listed_date.slice(5, 7))), before = sum(both.filter((o) => o.listed_date <= '2026-09-04'), 'gallons'), after = sum(both, 'gallons') - before;
const pairs = M.flatMap((m) => { const c = {}; inMonth(m.i).forEach((o) => { const k = o.invoice_date?.slice(5, 7) ?? null; c[k] = (c[k] || 0) + 1; }); return Object.entries(c).map(([k, n]) => [m.mm, k === 'null' ? null : k, n]); });
const LAST = '2026-10-30', openDays = [...new Set(open.map((o) => o.listed_date))].map((d) => [d, open.filter((o) => o.listed_date === d).length, days(d, LAST)]);
const pct = (a, b) => +(100 * a / b).toFixed(1);
const res = (cols, rows) => ({ cols: cols.split(' '), rows });
const half = (w) => (w > 500 ? (w - 28) / 2 : w);
const ages = (w) => hbars({ w, lw: 118, label: 'Days since listing for the orders without an invoice', ref: { v: 8, t: w < 500 ? '8 days: the usual wait' : '8 days: nearly every matched order was billed by here' }, rows: openDays.map(([d, n, a]) => ({ l: `${nice(d)} (${n})`, v: a, t: `${a} days`, tone: a > 8 ? 'bad' : 'g', tip: `${n} order${n > 1 ? 's' : ''} listed ${nice(d)}, ${a} days before the last invoice in the file` })) });

export default {
  id: 'dmmonths', group: 'work', track: 'work', title: 'Reading the Monthly Series', icon: 'chart', time: 16, level: 'Intermediate',
  tagline: 'Ten months of real diesel orders as report pages: what each chart shows, how the September jump is built, and how one five-day batch changes the story.',
  stats: [], legend: LEGEND,
  learn: [
    { t: 'How a month is assigned to an order', at: 0 }, { t: 'How order counts vary by month and by day', at: 1 },
    { t: 'Why a few large orders drive the gallons', at: 2 }, { t: 'How to split a change, and test it against the cutoff', at: 3 },
    { t: 'Why follow-ups are not spread evenly', at: 4 }, { t: 'What a monthly chart cannot establish', at: 5 },
  ],
  steps: [
    { short: 'Cohorts', tag: 'METHOD', views: [
      { name: 'Two dates', tone: 'warn', title: 'Every order has more than one date',
        body: [`These ${crossed.length} real orders were listed on August 31 and invoiced on September 3 or 4. By listed date they are August orders. By invoice date they belong to September.`, 'The Monitor uses the listed date of the earliest main diesel line. That puts an order in a cohort month. It does not prove when the fuel was delivered.'],
        callout: { k: 'warn', t: 'Name the date behind every time chart. Order date, delivery date and invoice date tell three different stories.' },
        page: (w) => sheet('Nine orders listed in August were billed in September', 'Listed date to invoice date, orders listed August 31, 2026. Dollars are the whole invoice: fuel, taxes and other items.', key(['g', 'listed'], ['', 'invoiced'])
          + spans({ w, label: 'Listed and invoice dates', from: '2026-08-29', to: '2026-09-06', cut: { d: '2026-09-01', l: 'August', r: 'September' }, rows: crossed.map((o) => ({ l: o.po, a: o.listed_date, b: o.invoice_date, t: `$${num(o.invoice_usd)}`, tip: `${o.po}: ${num(o.gallons)} gal, listed ${nice(o.listed_date)}, invoiced ${nice(o.invoice_date)}` })) }), SRC),
        data: DATA, main: `SELECT po, listed_date, invoice_date, gallons\nFROM orders\nWHERE listed_date = '2026-08-31'\nORDER BY po;`, hl: [3],
        result: res('po listed_date invoice_date gallons', crossed.map((o) => [o.po, o.listed_date, o.invoice_date, o.gallons])) },
      { name: 'Month by month', tone: 'ok', title: 'Check how much the choice of date matters',
        body: [`Put the listed month down the side and the invoice month across the top. Gray cells on the diagonal were billed in the month they were listed. Blue cells were billed later: ${later} orders. Red cells have no invoice in the file.`, 'A grid like this answers “would the chart change if we used the other date?” before a reader asks. Here April, May and August would lose the most orders.'],
        page: () => sheet(`${later} of ${order.length} orders were billed in a later month`, 'Orders by listed month (rows) and invoice month (columns), 2026', key(['g', 'same month'], ['', 'later month'], ['bad', 'no invoice found'])
          + grid(['Listed', ...MONTH_NAMES, 'None'], M.map((m) => [m.l, ...[...M.map((x) => x.mm), null].map((k) => { const n = pairs.find((p) => p[0] === m.mm && p[1] === k)?.[2]; return n ? [n, k === null ? 'open' : k === m.mm ? 'same' : 'late', `${n} listed in ${m.l}, ${k === null ? 'no invoice found' : `billed in ${MONTH_NAMES[+k - 1]}`}`] : ['·', 'heat0']; })]), 'heat'), SRC),
        data: DATA, main: `SELECT substr(listed_date, 6, 2) AS listed,\n       substr(invoice_date, 6, 2) AS billed,\n       COUNT(*) AS orders\nFROM orders\nGROUP BY listed, billed;`, hl: [1, 2],
        result: res('listed billed orders', pairs) },
    ] },

    { short: 'Orders', tag: 'NUMBERS', views: [
      { name: 'By month', tone: 'ok', title: 'Order counts move between 25 and 55',
        body: [`Monthly counts run from ${aug.n} in February and August to ${sep.n} in September and add up to ${order.length}. The dashed line is the average month, ${(order.length / 10).toFixed(1)} orders.`, 'One bar is blue because one bar is the point. The rest are gray context. Colouring every month differently would make the reader hunt for a meaning that is not there.'],
        callout: { k: 'key', t: 'Write the finding in the chart’s title. “Orders by month” names a topic. “September had the most orders” tells the reader what to see.' },
        page: (w) => sheet('September had the most orders of any month', 'Distinct purchase orders by listed month, 2026', columns({ w, label: 'Orders by month', ref: { v: order.length / 10, t: `average ${(order.length / 10).toFixed(1)}` }, data: M.map((m) => ({ l: m.l, v: m.n, tone: m === sep ? '' : 'g', t: m === sep || m.n === aug.n ? m.n : '', tip: `${m.l}: ${m.n} orders` })) }), SRC),
        data: DATA, main: `SELECT substr(listed_date, 6, 2) AS month,\n       COUNT(*) AS orders\nFROM orders\nGROUP BY month\nORDER BY month;`, hl: [2, 4],
        result: res('month orders', M.map((m) => [m.mm, m.n])) },
      { name: 'By day', tone: 'warn', title: 'Look below the month before you explain it',
        body: [`The same ${order.length} orders by day look very different. They were listed on only ${perDay.length} days, in batches of up to ${Math.max(...perDay.map((d) => d.n))}. A month total mostly counts how many batches fell inside it.`, 'So a small shift in the date of one batch can move a monthly bar a long way. Remember this for the August to September step.'],
        page: (w) => sheet(`All ${order.length} orders were listed on just ${perDay.length} days`, 'Orders per listed date, January to October 2026', timeline({ w, label: 'Orders per day', from: '2026-01-01', to: '2026-10-31', data: perDay.map((p) => ({ d: p.d, v: p.n, t: p.n === 19 ? '19' : '', tip: `${nice(p.d)}: ${p.n} orders, ${num(p.gal)} gal` })) }), SRC),
        data: DATA, main: `SELECT listed_date, COUNT(*) AS orders\nFROM orders\nGROUP BY listed_date\nORDER BY listed_date;`, hl: [3],
        result: res('listed_date orders', perDay.map((p) => [p.d, p.n])) },
    ] },

    { short: 'Gallons', tag: 'NUMBERS', views: [
      { name: 'Two measures', tone: 'ok', title: 'More orders do not always mean more gallons',
        body: [`September leads on orders and June leads on gallons: ${num(M[5].gal)} against ${num(sep.gal)}. All ten months total ${num(G)} gallons.`, 'Orders and gallons have different units, so each gets its own chart with the months in the same place. Two scales on one chart would let the designer make the lines cross wherever they liked.'],
        page: (w) => sheet('June moved the most fuel with fewer orders than September', 'Orders and ordered diesel gallons by listed month, 2026', panels(['Orders', columns({ w: half(w), label: 'Orders by month', data: M.map((m) => ({ l: m.l, v: m.n, tone: [5, 8].includes(m.i) ? '' : 'g', t: [5, 8].includes(m.i) ? m.n : '' })) })],
          ['Ordered gallons', columns({ w: half(w), label: 'Gallons by month', data: M.map((m) => ({ l: m.l, v: m.gal, tone: [5, 8].includes(m.i) ? '' : 'g', t: [5, 8].includes(m.i) ? `${(m.gal / 1000).toFixed(1)}K` : '' })) })]), SRC),
        data: DATA, main: `SELECT substr(listed_date, 6, 2) AS month,\n       COUNT(*) AS orders,\n       SUM(gallons) AS gallons\nFROM orders\nGROUP BY month\nORDER BY month;`, hl: [2, 3],
        result: res('month orders gallons', M.map((m) => [m.mm, m.n, m.gal])) },
      { name: 'Every order', tone: 'warn', title: 'A few large orders carry a third of the volume',
        body: [`Each dot is one order. Most are small, and ${big.length} orders of 5,000 gallons or more stand apart at the top. Those ${pct(big.length, order.length)}% of orders hold ${pct(sum(big, 'gallons'), G)}% of the gallons.`, 'June had four of them, which is why it leads on volume. An average of 1,090 gallons per order describes almost none of these dots. Show the spread when the average hides it.'],
        page: (w) => sheet(`${big.length} large orders hold ${Math.round(100 * sum(big, 'gallons') / G)}% of the gallons`, 'Ordered gallons, one dot per order, by listed month', key(['', '5,000 gallons or more'], ['g', 'under 5,000'])
          + dots({ w, label: 'Order size by month', groups: M.map((m) => ({ l: m.l, pts: inMonth(m.i).map((o) => ({ v: o.gallons, tone: o.gallons >= 5000 ? '' : 'g', tip: `${o.po}: ${num(o.gallons)} gal, ${o.mode.toLowerCase()}, ${nice(o.listed_date)}` })) })) }), SRC),
        data: DATA, main: `SELECT\n  CASE WHEN gallons >= 5000\n    THEN 'large' ELSE 'other' END AS size,\n  COUNT(*) AS orders,\n  SUM(gallons) AS gallons\nFROM orders\nGROUP BY size;`, hl: [2, 3],
        result: res('size orders gallons', [['large', big.length, sum(big, 'gallons')], ['other', small.length, sum(small, 'gallons')]]) },
    ] },

    { short: 'Aug to Sep', tag: 'NUMBERS', views: [
      { name: 'The bridge', tone: 'ok', title: 'Split the change into count and size',
        body: [`Gallons rose by ${num(sep.gal - aug.gal)} from August to September. Two things could do that: more orders, or bigger ones.`, `Thirty more orders at August’s average of ${num(aug.gal / aug.n, 1)} gallons explain ${num(moreOrders)}. The slightly higher average, ${num(sep.gal / sep.n, 1)}, explains the other ${num(bigger)}. A bridge shows both and proves they add up.`],
        callout: { k: 'key', t: 'Count × average size. Splitting a change this way tells you which question to ask next.' },
        page: (w) => sheet('Nearly all of September’s increase came from more orders', 'Ordered gallons, August to September 2026', bridge({ w, label: 'Bridge from August to September gallons', steps: [{ l: `August|${aug.n} orders`, v: aug.gal, t: num(aug.gal), tone: 'g', total: true }, { l: 'More orders|30 extra', v: moreOrders, t: `+${num(moreOrders)}` }, { l: 'Bigger orders|+19 gal each', v: bigger, t: `+${num(bigger)}` }, { l: `September|${sep.n} orders`, v: sep.gal, t: num(sep.gal), tone: 'g', total: true }] }), SRC),
        data: DATA, with: `WITH m AS (\n  SELECT substr(listed_date, 6, 2) AS month,\n         COUNT(*) AS n, AVG(gallons) AS size\n  FROM orders GROUP BY month\n)\n`, main: `SELECT\n  ROUND((s.n - a.n) * a.size) AS more_orders,\n  ROUND(s.n * (s.size - a.size)) AS bigger\nFROM m a\nJOIN m s ON s.month = '09'\nWHERE a.month = '08';`, hl: [7, 8],
        result: res('more_orders bigger', [[moreOrders, bigger]]) },
      { name: 'The batch', tone: 'warn', title: 'Zoom in on the days around the month end',
        body: [`The bridge is correct, and it still hides something. ${batch.length} of the two months’ ${both.length} orders were listed in one stretch of five days, August 31 to September 4. The month line cuts it after the first day.`, 'So most of that batch counts as September. The daily chart shows it at once. The monthly bars cannot.'],
        page: (w) => sheet('One five-day batch sits across the month end', 'Ordered gallons per listed date, August and September 2026', key(['', 'August 31 to September 4'], ['g', 'other days'])
          + timeline({ w, label: 'Gallons per day', from: '2026-08-01', to: '2026-09-30', cuts: [{ d: '2026-09-01', t: 'month line', side: 'end' }], data: perDay.filter((p) => p.d >= '2026-08' && p.d < '2026-10').map((p) => ({ d: p.d, v: p.gal, tone: inBatch(p.d) ? '' : 'g', t: p.d === '2026-09-03' ? num(p.gal) : '', tip: `${nice(p.d)}: ${p.n} orders, ${num(p.gal)} gal` })) }), SRC),
        data: DATA, main: `SELECT COUNT(*) AS orders,\n       SUM(gallons) AS gallons\nFROM orders\nWHERE listed_date\n  BETWEEN '2026-08-31' AND '2026-09-04';`, hl: [4, 5],
        result: res('orders gallons', [[batch.length, sum(batch, 'gallons')]]) },
      { name: 'Move the line', tone: 'bad', title: 'Test the finding by moving the cutoff',
        body: [`Draw the line four days later, so the whole batch falls before it, and the story reverses: ${num(before)} gallons before and ${num(after)} after. The orders are the same. Only the line moved.`, 'So the honest sentence is: “September lists more gallons than August, and that depends on a batch at the month end.” It does not show rising demand.'],
        callout: { k: 'warn', t: 'If moving a cutoff by a few days flips your headline, report the batch and leave the trend out.' },
        page: (w) => sheet('Move the cutoff four days and the increase disappears', 'The same August and September gallons, split at two different dates', panels(['Split at the month end', columns({ w: half(w), h: 235, label: 'Calendar months', data: [{ l: 'Aug 1 to 31', v: aug.gal, t: num(aug.gal), tone: 'g' }, { l: 'Sep 1 to 30', v: sep.gal, t: num(sep.gal) }] })],
          ['Split after the batch', columns({ w: half(w), h: 235, label: 'Cutoff moved to September 4', data: [{ l: 'Aug 1 to Sep 4', v: before, t: num(before) }, { l: 'Sep 5 to 30', v: after, t: num(after), tone: 'g' }] })]), `${SRC} The second pair covers periods of different length.`),
        data: DATA, main: `SELECT\n  CASE WHEN listed_date <= '2026-09-04'\n    THEN 'before' ELSE 'after' END AS period,\n  COUNT(*) AS orders,\n  SUM(gallons) AS gallons\nFROM orders\nWHERE substr(listed_date, 6, 2) IN ('08', '09')\nGROUP BY period;`, hl: [2, 3],
        result: res('period orders gallons', [['before', both.filter((o) => o.listed_date <= '2026-09-04').length, before], ['after', both.filter((o) => o.listed_date > '2026-09-04').length, after]]) },
    ] },

    { short: 'Follow-ups', tag: 'DATA', views: [
      { name: 'By month', tone: 'bad', title: 'Follow-ups cluster in January',
        body: [`${open.length} orders have no invoice in the loaded file. January has ${M[0].open} of them, ${Math.round(pct(M[0].open, M[0].n))}% of its orders. Four months have none.`, 'The bars show the rate and the labels show the count behind it. Three open orders mean 10% in October because only 30 were placed. A rate without its count invites overreaction.'],
        page: (w) => sheet('Over a quarter of January’s orders have no matching invoice', 'Share of orders with no invoice in the loaded 2026 journal, by listed month', hbars({ w, lw: 60, rh: 26, max: 32, label: 'Follow-up rate by month', rows: M.map((m) => ({ l: m.l, v: pct(m.open, m.n), t: `${m.open} of ${m.n}`, tone: m.i ? 'g' : 'bad', tip: `${m.l}: ${m.open} of ${m.n} orders, ${pct(m.open, m.n)}%` })) }), SRC),
        data: DATA, main: `SELECT substr(listed_date, 6, 2) AS month,\n  COUNT(*) - COUNT(invoice_date) AS follow_ups,\n  COUNT(*) AS orders\nFROM orders\nGROUP BY month\nORDER BY month;`, hl: [2],
        result: res('month follow_ups orders', M.map((m) => [m.mm, m.open, m.n])) },
      { name: 'By age', tone: 'warn', title: 'Age tells you which ones to chase',
        body: ['The latest invoice in the file is dated October 30. Of the 332 matched orders, 328 were billed within 8 days of listing. So the two orders from October 26, only 4 days old, may simply be waiting.', 'The other 14 are well past that. All seven January ones share a single date, January 2, so their invoices may sit in another year’s file. Check there first.'],
        callout: { k: 'know', t: '“No invoice found” means none in the loaded file. It does not mean the order was never billed.' },
        page: (w) => sheet('14 of the 16 follow-ups are older than the usual wait', 'Days from listed date to the last invoice in the file (Oct 30, 2026); number of orders in brackets', key(['bad', 'past the usual wait'], ['g', 'may still be on its way']) + ages(w), SRC),
        data: DATA, main: `SELECT listed_date, COUNT(*) AS orders,\n  julianday('2026-10-30')\n    - julianday(listed_date) AS days_open\nFROM orders\nWHERE invoice_date IS NULL\nGROUP BY listed_date\nORDER BY listed_date;`, hl: [2, 3, 5],
        result: res('listed_date orders days_open', openDays) },
    ] },

    { short: 'Limits', tag: 'PROBLEM', views: [
      { name: 'What it cannot say', tone: 'bad', title: 'What a monthly chart cannot establish',
        body: ['Ten months of one supplier’s orders cannot say why volume changed or whether the city used more fuel. List the questions a reader will ask and mark which ones the data can answer.', 'A later refresh changes the picture too. On November 16 the same exports held 376 orders, and all 348 original orders still showed the same quantities and amounts. The site keeps the original dated snapshot.'],
        callout: { k: 'know', t: 'Snapshots need dates. A report that says “data as of” can be run again later and compared honestly.' },
        page: () => sheet('Two of these five questions can be answered from the order file', 'Questions a reader is likely to ask about the monthly charts', grid(['Question', 'Answer in this data?', 'What would settle it'], [
          ['How many gallons were ordered?', ['Yes, by listed date', 'yes'], 'Already here'], ['Which orders have no invoice?', ['Yes, in the loaded file', 'yes'], 'The next year’s file, for late invoices'],
          ['Why did the order count rise?', ['No', 'no'], 'Asking the people who place the orders'], ['Did the city use more fuel?', ['No', 'no'], 'Tank readings and the other suppliers'], ['When was the fuel delivered?', ['No', 'no'], 'Delivery tickets']]), SRC) },
      { name: 'The finished page', tone: 'ok', title: 'The page you would send',
        body: ['This is the whole lesson as one report page. The headline states the finding, four numbers give the size of it, and two charts show where to look. The date of the data sits at the bottom.', 'The warning about the batch is printed on the page. Notes kept in a separate email get lost, and then someone quotes the September jump without it.'],
        callout: { k: 'key', t: 'A reader should get the message from the headline alone, the size from the tiles, and the evidence from the charts.' },
        page: (w) => sheet('Diesel orders are nearly all billed; 14 older ones need a check', 'Columbus diesel orders, January to October 2026', tiles([['Orders', order.length, `on ${perDay.length} dates`], ['Ordered gallons', num(G), `${big.length} orders hold ${Math.round(100 * sum(big, 'gallons') / G)}%`], ['Invoice found', `${pct(order.length - open.length, order.length)}%`, `${order.length - open.length} of ${order.length} orders`, 'hot'], ['Past the usual wait', 14, '2 more are recent', 'bad']])
          + panels(['Ordered gallons by month', columns({ w: half(w), h: 190, label: 'Gallons by month', data: M.map((m) => ({ l: m.l, v: m.gal, tone: 'g', t: m.i === 5 ? `${(m.gal / 1000).toFixed(1)}K` : '' })) })], ['Days open, by listed date', ages(half(w)).replace(/8 days: nearly[^<]*/, '8 days: usual wait')]), `${SRC} August and September share one batch, so compare them with care.`),
        data: DATA, main: `SELECT COUNT(*) AS orders,\n  SUM(gallons) AS gallons,\n  COUNT(invoice_date) AS matched,\n  ROUND(100.0 * COUNT(invoice_date)\n    / COUNT(*), 1) AS match_pct\nFROM orders;`, hl: [3, 4, 5],
        result: res('orders gallons matched match_pct', [[order.length, G, order.length - open.length, pct(order.length - open.length, order.length)]]) },
    ] },
  ],
};
