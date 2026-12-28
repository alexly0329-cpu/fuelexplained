import { LEGEND, art, columns, gantt, grid, hbars, key, lines, num, panels, sheet, split, stackcols, stacks, tiles } from '../report.js';

// Core. The cost staircase uses 2015 estimates.
// The $52 step, the demand levels, the order book and the desk example are INVENTED. tests/lessons.test.mjs runs every query.
const half = (w) => (w > 500 ? (w - 28) / 2 : w), c2 = (v) => `${v < 0 ? '−' : ''}$${num(Math.abs(v), 2)}`, r2 = (v) => +v.toFixed(2);
const REG = [['Middle East', 27, 22], ['Offshore shelf', 41, 18], ['Other regions', 52, 35], ['Shale', 65, 9], ['Oil sands', 70, 8]]; let run = 0;
const CUM = REG.map(([n, c, m]) => [n, c, m, (run += m)]), DEM = [['growth', 90], ['recession', 72], ['today', 82]], price = (d) => CUM.find((r) => r[3] >= d)[1];
const STEP = [[0, 27], ...CUM.slice(0, -1).map((r, i) => [r[3], CUM[i + 1][1]]), [92, 70]];
const stair = (w, cuts, h = 300) => lines({ w, h, x: [0, 100], xt: [0, 20, 40, 60, 80, 100].map((v) => [v, v]), y: [0, 80, [0, 20, 40, 60, 80]], fmt: (v) => `$${v}`, xl: 'million barrels a day', label: 'Cost of supply from cheapest to dearest', series: [{ pts: STEP, step: 1, area: 1 }], cuts, tags: [{ x: 11, y: 27, t: w > 500 ? 'Middle East $27' : '$27' }, { x: 31, y: 41, t: w > 500 ? 'Shelf $41' : '$41' }, { x: 57, y: 52, t: w > 500 ? 'Other regions $52' : '$52' }, ...(cuts.length > 1 ? [] : [{ x: 74, y: 65, t: w > 500 ? 'Shale $65' : '$65', side: 'end' }, { x: 99, y: 70, t: w > 500 ? 'Oil sands $70' : '$70', side: 'end' }])], tip: (x, i) => `${CUM[Math.min(i, 4)][0]}: about $${CUM[Math.min(i, 4)][1]} a barrel, ${CUM[Math.min(i, 4)][2]} million barrels a day` });
const PUMP = [['gasoline', 2025, 3.17, 48, 18, 18, 16], ['gasoline', 2026, 4.36, 52, 25, 11, 12], ['diesel', 2025, 3.75, 41, 24, 19, 16], ['diesel', 2026, 6.29, 36, 44, 10, 10]], CENT = PUMP.map(([f, y, p, c, r]) => [f, y, p, r2((p * c) / 100), r2((p * r) / 100)]);
const WTI = [[13, 22.36], [14, 20.15], [15, 19.96], [16, 19.82], [17, 18.31], [20, -36.98], [21, 8.91], [22, 13.64], [23, 15.06], [24, 15.99]], AVG = r2(WTI.reduce((a, r) => a + r[1], 0) / 10), AVGP = r2(WTI.filter((r) => r[1] > 0).reduce((a, r) => a + r[1], 0) / 9);
const PADD = [[1, 'East Coast', 928300], [2, 'Midwest', 4282670], [3, 'Gulf Coast', 9876563], [4, 'Rocky Mountain', 653089], [5, 'West Coast', 2419871]], US = 18160493;
const PX = [[1, 2.4], [2, 2.42], [3, 2.41], [4, 2.55], [5, 2.68], [8, 2.6], [9, 2.47], [10, 2.46], [11, 2.61], [12, 2.6]], EV = [[4, 5, 'storm warning'], [8, 9, 'storm turned away']], CHG = PX.slice(1).map(([d, p], i) => [d, r2(p - PX[i][1])]), WHY = (d) => EV.find(([a, b]) => d >= a && d <= b)?.[2] ?? null;

const paddMap = art(270, 'Schematic map of the five petroleum districts of the United States', `<g class="edge" style="stroke-width:2">
  <path d="M14,34H96V96L126,150V206H64L30,150z" style="fill:var(--c0)"/><path d="M100,34H196V150H130L100,94z" style="fill:var(--c0)"/>
  <path d="M200,34H318L330,84V150H292V166H200z" style="fill:var(--c1)"/><path d="M130,154H196V170H288V154H300V226H262L216,254L188,214H130z" style="fill:var(--sandr)"/>
  <path d="M334,82L408,30L426,50L392,120L384,166L372,186L392,246H374L346,196H304V154H334z" style="fill:var(--c0)"/></g>
  ${[[58, 112, 5], [148, 96, 4], [262, 100, 2], [212, 206, 3], [356, 138, 1]].map(([x, y, n]) => `<text x="${x}" y="${y}" class="${n === 2 ? 'on' : 'dk'}" text-anchor="middle" style="font-size:24px;font-weight:600">${n}</text>`).join('')}`);

export default {
  id: 'forces', group: 'market', title: 'Price Forces', icon: 'waves', time: 22, level: 'Intermediate',
  tagline: 'The last barrel needed, the calendar, storms and OPEC: what pushes fuel prices around, and how each force shows up in the data on your desk.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'Why the costliest barrel needed sets the price', at: 0 }, { t: 'What makes prices crash', at: 1 }, { t: 'What is inside a pump price', at: 2 }, { t: 'How the calendar shapes supply and demand', at: 3 }, { t: 'What storms, conflict, growth and OPEC do', at: 4 }, { t: 'What speculators add to a market', at: 5 }, { t: 'How PADDs organize fuel data', at: 6 }, { t: 'What to do with a negative price', at: 7 }, { t: 'How to tell an event from an error', at: 8 }],
  steps: [
    { short: 'The staircase', tag: 'CONCEPT', views: [
      { name: 'Marginal barrel', tone: 'ok', title: 'The costliest barrel the world still needs sets the price',
        body: ['Line up oil regions from cheapest to dearest. Demand is met from the left. The price has to cover the last step it reaches, or that oil stays in the ground.', 'Every producer receives that same price. A Middle East producer at $27 earns a wide margin, while a shale producer at $65 only breaks even.'],
        callout: { k: 'key', t: 'Price follows the cost of the last barrel, not the average cost.' },
        page: (w) => sheet('At 82 million barrels a day, shale sets the price at $65', 'Average cost of supply, $ a barrel', stair(w, [{ x: 82, t: 'demand 82', side: 'end' }]) + key(['', 'cost of supply']), 'Costs are 2015 estimates. The $52 step and the demand level are invented to complete the picture.') },
    ] },
    { short: 'Booms and busts', tag: 'NUMBERS', views: [
      { name: 'Demand moves', tone: 'warn', title: 'Demand moves sideways, and the price jumps to another step',
        body: ['People keep driving when fuel gets dearer, so demand hardly reacts to price in the short run. That is why its line is almost vertical. Economists call it inelastic.', 'A recession slides the line left and the price drops to a cheaper step. Growth slides it right. The query finds the first step tall enough to cover each demand level.'],
        page: (w) => sheet('A 12% fall in demand takes 20% off the price', 'The same staircase with three demand levels', stair(w, w > 500 ? [{ x: 72, t: 'recession 72', side: 'end' }, { x: 82, t: 'today 82', side: 'end' }, { x: 90, t: 'growth 90' }] : [{ x: 72, t: '72', side: 'end' }, { x: 82, t: '82', side: 'end' }, { x: 90, t: '90' }]) + tiles([['Recession', `$${price(72)}`, 'other regions'], ['Today', `$${price(82)}`, 'shale', 'hot'], ['Growth', `$${price(90)}`, 'oil sands']]), 'Invented demand levels.'),
        data: [{ name: 'supply', cols: ['region', 'cost', 'mbd'], rows: REG }, { name: 'demand', cols: ['name', 'mbd'], rows: DEM }],
        main: 'WITH s AS (\n  SELECT cost,\n    SUM(mbd) OVER (ORDER BY cost) AS cum\n  FROM supply)\nSELECT d.name, d.mbd,\n  MIN(s.cost) AS price\nFROM demand d\nJOIN s ON s.cum >= d.mbd\nGROUP BY d.name, d.mbd\nORDER BY d.mbd;', hl: [2, 5, 7], result: { cols: ['name', 'mbd', 'price'], rows: [...DEM].sort((a, b) => a[1] - b[1]).map(([n, d]) => [n, d, price(d)]) } },
      { name: 'Supply moves', tone: 'warn', title: 'Cheaper shale pushed oil sands off the last step',
        body: ['Between 2013 and 2015, horizontal drilling and fracking cut the cost of shale oil. About nine million barrels a day arrived at $65, where oil sands at $75 had been needed before.', 'Demand had not changed. The price fell because a cheaper step had been added in front of the old one.'],
        callout: { k: 'know', t: 'GasExample Company produces from oil sands. This chart shows a 2015 industry average, so look in the company’s own reports for its costs.' },
        page: (w) => sheet('New supply at $65 replaced the $75 barrel', 'Which step covers demand of 82 million barrels a day', panels(['Before shale', hbars({ w: half(w), lw: 112, rh: 36, label: 'Steps before shale', max: 80, rows: [['Middle East', 27, 'g'], ['Offshore shelf', 41, 'g'], ['Other regions', 52, 'g'], ['Oil sands', 75, '']].map(([l, v, tone]) => ({ l, v, t: `$${v}`, tone })) })], ['After shale', hbars({ w: half(w), lw: 112, rh: 36, label: 'Steps after shale', max: 80, rows: [['Middle East', 27, 'g'], ['Offshore shelf', 41, 'g'], ['Other regions', 52, 'g'], ['Shale', 65, ''], ['Oil sands', 75, 'g']].map(([l, v, tone]) => ({ l, v, t: `$${v}`, tone })) })]) + key(['', 'sets the price'], ['g', 'other steps']), '2015 estimates, $ a barrel. The $52 step is invented.') },
    ] },
    { short: 'The pump price', tag: 'NUMBERS', views: [
      { name: 'Inside a gallon', tone: 'ok', title: 'In a year, the refining part of diesel tripled',
        body: ['A pump price has four parts: crude, refining, distribution and marketing, and taxes. Percentages alone hide what happened, so multiply them by the price.', `In September 2026 refining took 44% of a $6.29 gallon of diesel, about ${c2(CENT[3][4])}. A year earlier it was ${c2(CENT[2][4])}.`],
        callout: { k: 'know', t: 'Taxes are mostly a fixed number of cents. Their share falls when prices rise, although nobody cut them.' },
        page: (w) => sheet('Refining explains most of the rise in diesel', 'US retail price by part, $ a gallon, September', stackcols({ w, h: 310, fmt: (v) => `$${v}`, label: 'Pump price by part', data: PUMP.map(([f, y, p, c, r, d, t]) => ({ l: w > 500 ? `${f} ${y}` : `${f.slice(0, 3)}. ’${y % 100}`, t: c2(p), parts: [['crude', c, 'g'], ['refining', r, ''], ['distribution', d, 'r2'], ['taxes', t, 'r3']].map(([n, s, tone]) => ({ n, v: r2((p * s) / 100), tone, d: 2 })) })) }) + key(['g', 'crude'], ['', 'refining'], ['r2', 'distribution and marketing'], ['r3', 'taxes']), 'The dollar amounts are the price times each share, so they carry the rounding of the shares.'),
        data: [{ name: 'pump', cols: ['fuel', 'yr', 'price', 'crude_pct', 'refining_pct'], rows: PUMP.map((r) => r.slice(0, 5)) }],
        main: 'SELECT fuel, yr, price,\n  ROUND(price * crude_pct / 100, 2)\n    AS crude,\n  ROUND(price * refining_pct / 100, 2)\n    AS refining\nFROM pump;', hl: [2, 4], result: { cols: ['fuel', 'yr', 'price', 'crude', 'refining'], rows: CENT } },
    ] },
    { short: 'The calendar', tag: 'CONCEPT', views: [
      { name: 'Seasons', tone: 'ok', title: 'Refineries prepare for each season before it starts',
        body: ['Driving peaks in summer and is lowest from January to March. Heating oil peaks in winter. Refineries shift their output toward gasoline in spring and toward heating oil and diesel in the fall.', 'Summer gasoline is also a different blend. It evaporates less in the heat, and it costs more to make.'],
        callout: { k: 'key', t: 'Compare a month with the same month last year. June against January mostly measures the season.' },
        page: (w) => sheet('Hurricane season overlaps the driving peak', 'The fuel year, April to March', gantt({ w, lw: 176, rh: 40, x: [3, 15], xt: ['Apr', 'Jun', 'Aug', 'Oct', 'Dec', 'Feb'].map((m, i) => [3 + i * 2, m]), label: 'Seasons that move fuel demand and supply', rows: [['Refiners favor gasoline', 3, 8, 'spring and summer', 'r2'], ['Driving season', 4.8, 8.2, 'peak demand', ''], ['Summer gasoline sold', 5, 8.5, 'Jun 1 to Sep 15', ''], ['Hurricane season', 5, 11, 'supply risk on the Gulf Coast', 'bad'], ['Refiners favor distillate', 8, 14, 'fall and winter', 'r2'], ['Heating season', 10, 15, 'heating oil and propane peak', 'g']].map(([l, a, b, t, tone]) => ({ l, a, b, t, tone })) }), 'Seasons are approximate.') },
    ] },
    { short: 'Shocks', tag: 'CONCEPT', views: [
      { name: 'Four triggers', tone: 'warn', title: 'Prices move on the threat, often before anything happens',
        body: ['A storm heading for the Gulf shuts platforms, pipelines and refineries days ahead. The price reacts to the forecast. If the storm turns away, much of the rise is given back.', 'War, growth surprises and OPEC announcements work the same way: traders price what they expect.'],
        page: () => sheet('Each trigger has its own direction and timing', 'What moves prices in days', grid(['Trigger', 'Price', 'When it moves', 'Example'], [['Hurricane', 'up', 'a week or more ahead; weeks to months after damage', '2005: Katrina and Rita'], ['Conflict', 'up', 'at once', '1991: Gulf War, a jump of almost $20'], ['Growth above forecast', 'up', 'on the data release', 'more freight, more diesel'], ['Growth below forecast', ['down', 'bad'], 'on the data release', 'after September 11, 2001'], ['OPEC cut', 'up', 'on the announcement', 'strongest when supply is tight'], ['OPEC increase', ['down', 'bad'], 'on the announcement', 'used to calm fast rises']]), '') },
      { name: 'OPEC', tone: 'ok', title: 'OPEC moves prices most when the market is already tight',
        body: ['OPEC members agree on production to support the price. Saudi Arabia is the largest producer and the swing producer: it can add or remove a lot of oil quickly.', 'When demand is weak this power fades. Members need revenue, some sell more than their quota, and the cuts lose their effect.'],
        page: (w) => sheet('OPEC pumped about a third of the world’s crude in 2025', 'Share of world crude production', stacks({ w, label: 'OPEC share of crude', lw: 0, rows: [{ parts: [{ v: 35, t: '35%', n: 'OPEC' }, { v: 11, t: '11%', n: 'other OPEC+', tone: 'r2' }, { v: 54, t: '54%', n: 'everyone else', tone: 'g' }] }] }) + grid(['Market', 'Spare supply elsewhere', 'Effect of an OPEC cut'], [['Tight', 'little', 'price rises fast'], ['Weak', 'plenty', 'others fill the gap; members exceed quotas']]), 'The United Arab Emirates is counted in OPEC.') },
    ] },
    { short: 'Speculators', tag: 'CONCEPT', views: [
      { name: 'Liquidity', tone: 'ok', title: 'Traders who never want the oil make it cheaper to hedge',
        body: ['Speculators buy and sell futures to profit from price changes, and close out before delivery. They take the other side when a refiner or an airline wants to hedge.', 'More buyers and sellers mean a smaller gap between the best bid and the best offer. A hedger pays that gap each time it trades.'],
        callout: { k: 'know', t: 'Spot, over-the-counter and futures prices influence one another. The nearest futures month is often quoted as “the” spot price.' },
        page: (w) => sheet('More traders, smaller gap, cheaper hedge', 'Best bid and offer for one futures contract, $ a barrel', gantt({ w, lw: 130, rh: 52, x: [79.5, 80.5], xt: (w > 500 ? [79.5, 79.75, 80, 80.25, 80.5] : [79.5, 80, 80.5]).map((v) => [v, `$${v.toFixed(2)}`]), label: 'Bid and offer gap', rows: [{ l: 'Few traders', a: 79.8, b: 80.2, t: 'gap $0.40, $400 a contract', tone: 'g' }, { l: 'Many traders', a: 79.99, b: 80.01, t: 'gap $0.02, $20 a contract', tone: '' }] }), 'Invented quotes. One crude contract is 1,000 barrels.') },
    ] },
    { short: 'PADDs', tag: 'DATA', views: [
      { name: 'Five districts', tone: 'ok', title: 'Ohio is in PADD 2, and that is the series to watch',
        body: ['US fuel data come in five regions that date from fuel rationing in World War II: Petroleum Administration for Defense Districts, or PADDs. Stocks, refinery runs and prices are reported for each.', 'The Gulf Coast holds more than half of US refining capacity. The Midwest holds almost a quarter, and Ohio about 14% of the Midwest.'],
        callout: { k: 'key', t: 'Keep a small state-to-PADD table and join to it. Then every report uses the same regions as the public data.' },
        page: (w) => sheet('The Gulf Coast refines more than the other four combined', 'Refining capacity on January 1, 2026, million barrels a day', split(paddMap, [['East Coast', 'Imports much of its fuel.'], ['Midwest', 'Ohio, Wisconsin, Illinois, Indiana, Michigan.'], ['Gulf Coast', 'Texas and Louisiana.'], ['Rocky Mountain', 'Small, and far from other suppliers.'], ['West Coast', 'Its own fuel rules, few pipelines in.']]) + hbars({ w, lw: 150, rh: 32, label: 'Refining capacity by PADD', rows: PADD.map(([n, l, v]) => ({ l: `${n} ${l}`, v: v / 1e6, t: `${num(v / 1e6, 1)} (${num((100 * v) / US)}%)`, tone: n === 2 ? '' : 'g', tip: `PADD ${n}: ${num(v)} barrels a day` })) }), 'Operable crude distillation capacity per calendar day. The map is a schematic, not to scale.'),
        data: [{ name: 'cap', cols: ['padd', 'name', 'bpd'], rows: PADD }],
        main: 'SELECT padd, name,\n  ROUND(100.0 * bpd\n    / SUM(bpd) OVER (), 1) AS pct\nFROM cap\nORDER BY bpd DESC;', hl: [2, 3], result: { cols: ['padd', 'name', 'pct'], rows: [...PADD].sort((a, b) => b[2] - a[2]).map(([n, l, v]) => [n, l, +((100 * v) / US).toFixed(1)]) } },
    ] },
    { short: 'Below zero', tag: 'PROBLEM', views: [
      { name: 'April 20, 2020', tone: 'bad', title: 'One real price below zero breaks careless code',
        body: ['In April 2020 lockdowns cut demand and storage at Cushing filled up. On April 20, sellers paid to have oil taken away: WTI closed at −$36.98.', `A filter such as \`price > 0\` deletes that day without a message. The ten-day average then reads ${c2(AVGP)}. With every day included it is ${c2(AVG)}.`],
        callout: { k: 'warn', t: 'An extreme value with a known cause is data. Flag it, note the cause, keep it, and avoid percent changes across it.' },
        page: (w) => sheet('Dropping one day adds $5.41 to the average', 'WTI at Cushing, April 13 to 24, 2020, $ a barrel', columns({ w, h: 300, fmt: (v) => `${v < 0 ? '−' : ''}$${Math.abs(v)}`, label: 'WTI in April 2020', data: WTI.map(([d, v]) => ({ l: w > 500 ? `Apr ${d}` : d, v, t: w > 500 || v < 0 ? c2(v) : '', tone: v < 0 ? 'bad' : 'g' })) }), 'Daily WTI spot price at Cushing, Oklahoma.'),
        data: [{ name: 'wti', cols: ['day', 'price'], rows: WTI }],
        main: 'SELECT\n  ROUND(AVG(price), 2) AS all_days,\n  ROUND(AVG(CASE WHEN price > 0\n    THEN price END), 2) AS filtered,\n  SUM(price <= 0) AS days_dropped\nFROM wti;', hl: [3, 4], result: { cols: ['all_days', 'filtered', 'days_dropped'], rows: [[AVG, AVGP, 1]] } },
    ] },
    { short: 'At your desk', tag: 'ROLE', views: [
      { name: 'Event or error', tone: 'warn', title: 'Four big moves have a cause on file; one does not',
        body: ['Keep an events table: a start day, an end day and what happened. Join it to the price series and each jump either finds an explanation or lands on your list.', 'The rise of 15 cents on day 11 matches nothing. It may be a local outage, a new posting or a typing error. Ask the pricing team before it reaches a report.'],
        callout: { k: 'key', t: '`LEFT JOIN` keeps the days with no event. An inner join would drop day 11, the only one you need to chase.' },
        page: (w) => sheet('Day 11 needs an explanation', 'Daily change in a rack price, $ a gallon', columns({ w, h: 290, fmt: (v) => `${v < 0 ? '−' : ''}$${Math.abs(v).toFixed(2)}`, label: 'Daily change in rack price', data: CHG.map(([d, v]) => ({ l: w > 500 ? `day ${d}` : d, v, t: Math.abs(v) >= 0.08 ? (w > 500 ? `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}` : `${Math.round(Math.abs(v) * 100)}¢`) : '', tone: Math.abs(v) < 0.08 ? 'g' : WHY(d) ? '' : 'bad', tip: `Day ${d}: ${v}${WHY(d) ? `, ${WHY(d)}` : ''}` })) }) + key(['', 'big move, cause on file'], ['bad', 'big move, no cause'], ['g', 'normal day']), 'Invented prices. The threshold is 8 cents a day.'),
        data: [{ name: 'px', cols: ['day', 'price'], rows: PX }, { name: 'events', cols: ['d1', 'd2', 'what'], rows: EV }],
        main: 'WITH c AS (\n  SELECT day, ROUND(price - LAG(price)\n    OVER (ORDER BY day), 2) AS chg\n  FROM px)\nSELECT c.day, c.chg, e.what\nFROM c\nLEFT JOIN events e\n  ON c.day BETWEEN e.d1 AND e.d2\nWHERE ABS(c.chg) >= 0.08\nORDER BY c.day;', hl: [7, 8, 9], result: { cols: ['day', 'chg', 'what'], rows: CHG.filter((r) => Math.abs(r[1]) >= 0.08).map(([d, v]) => [d, v, WHY(d)]) } },
    ] },
  ],
};
