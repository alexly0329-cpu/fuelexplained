import { LEGEND, grid, key, lines, num, sheet, squares, stackcols, stacks, tiles } from '../report.js';

// Core.
// Decline curves use the standard Arps formula with ILLUSTRATIVE settings; the customer volumes are INVENTED. tests/lessons.test.mjs runs every query.
const YR = Array.from({ length: 11 }, (_, i) => i);
const shale = (t) => 1000 / (1 + 1.1 * 2.1 * t) ** (1 / 1.1), conv = (t) => 400 * Math.exp(-0.09 * t), fine = Array.from({ length: 41 }, (_, i) => i / 4);
const drop = Math.round(100 * (1 - shale(1) / shale(0)));

// A field: each year new wells start at 100 and decline; drilling stops after year 6.
const ADD = [3, 5, 6, 5, 4, 3, 0, 0, 0, 0, 0, 0], rate = (age) => 100 * Math.exp(-0.28 * age);
const field = ADD.map((_, y) => ADD.map((n, v) => (v <= y ? n * rate(y - v) : 0))), old = field.map((r, y) => r.reduce((a, x, v) => a + (v < y ? x : 0), 0));

const COST = 90, rev = (t) => 420 * Math.exp(-0.17 * t), END = Math.log(420 / COST) / 0.17;

const V = { 2023: [900, 0], 2024: [765, 150], 2025: [672, 250], 2026: [585, 345] }, years = Object.keys(V), rows = years.flatMap((y) => [[+y, 'existing', V[y][0]], [+y, 'new', V[y][1]]]);
const total = years.map((y) => [+y, V[y][0], V[y][1], V[y][0] + V[y][1]]), kept = Math.round(100 * V[2026][0] / V[2023][0]);

export default {
  id: 'declines', group: 'well', title: 'Decline, Water and Recovery', icon: 'chart', time: 14, level: 'Intermediate',
  tagline: 'Every well starts dying on day one. The curve it follows explains why companies keep drilling, and it is the same curve a customer base follows.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'How a decline curve is shaped', at: 0 }, { t: 'Why a field rises, holds and falls', at: 1 }, { t: 'What water cut means', at: 2 }, { t: 'How much oil is ever recovered', at: 3 }, { t: 'When a well is shut in for good', at: 4 }, { t: 'How new customers can hide a decline', at: 5 }],
  steps: [
    { short: 'One well', tag: 'CONCEPT', views: [
      { name: 'Decline curve', tone: 'ok', title: 'A well is at its best on its first day',
        body: ['Pressure pushes oil out, and producing the oil uses up the pressure. So output falls from the start, quickly at first and then slowly.', `The two example wells here show the usual contrast. The shale well opens much higher and loses ${drop}% of its rate in a year. The conventional well opens lower and fades gently.`],
        callout: { k: 'key', t: 'A company that stops drilling shale sees its output drop within months. That is why shale supply reacts to price faster than an oil sands project built to run for decades.' },
        page: (w) => sheet(`A shale well can lose ${drop}% of its output in the first year`, 'Barrels a day by year on production, two example wells', key(['kl', 'shale well'], ['g kl', 'conventional well']) + lines({ w, h: 300, x: [0, 10], xt: YR.filter((y) => w > 500 || y % 2 === 0).map((y) => [y, `${y}`]), xl: 'years on production', y: [0, 1000, [0, 250, 500, 750, 1000]], label: 'Two decline curves', series: [{ pts: fine.map((t) => [t, shale(t)]), area: 1 }, { pts: fine.map((t) => [t, conv(t)]), tone: 'g' }], tags: [{ x: 1, y: shale(1), t: `${num(shale(1))} after one year`, dot: 1, side: 'start', dx: 10 }], tip: (t) => `Year ${num(t, 2)}: shale ${num(shale(t))}, conventional ${num(conv(t))} bbl/d` }), 'Illustrative curves from the standard Arps decline formula, not measured wells.') },
    ] },
    { short: 'A field', tag: 'CONCEPT', views: [
      { name: 'Rise and fall', tone: 'ok', title: 'A field is a stack of declining wells',
        body: ['A field grows while new wells add more than the old ones lose. It holds a plateau while the two balance. When drilling stops, only decline is left.', 'Colour splits each year into wells started that year and wells that were already there. The gray part always wants to shrink.'],
        page: (w) => sheet('The field peaks when new wells stop covering the decline', 'Output of an example field by year, thousand barrels a day', key(['', 'wells started this year'], ['g', 'older wells, all declining']) + stackcols({ w, h: 280, label: 'Field output by year', data: ADD.map((n, y) => ({ l: `${y + 1}`, parts: [{ v: Math.round(old[y]), n: 'older wells', tone: 'g' }, { v: Math.round(100 * n), n: 'new wells' }] })) }), 'Illustrative field: 26 wells over six years, each losing about a quarter of its rate a year.') },
    ] },
    { short: 'Water', tag: 'NUMBERS', views: [
      { name: 'Water cut', tone: 'warn', title: 'Old fields mostly produce water',
        body: ['Water sits below the oil and rises as the oil leaves. Water cut is the share of the liquid that is water, and it climbs with age.', 'An extreme case is the Jay field in Florida, which in its last year brought up 100 to 200 barrels of water for each barrel of oil. All of it had to be lifted, separated and pumped back underground.'],
        page: (w) => sheet('In its last year this field pumped 100 barrels of water for one of oil', 'Each square is one barrel lifted. Low end of the reported range', key(['bad', 'one barrel of oil'], ['r1', 'one barrel of water']) + squares({ w, size: w > 500 ? 32 : 22, label: '100 water squares and one oil square', items: [{ tone: 'bad', tip: '1 barrel of oil' }, ...Array.from({ length: 100 }, () => ({ tone: 'r1', tip: 'one of 100 barrels of water' }))] }) + tiles([['Water cut', '99.0%', '100 ÷ 101', 'bad'], ['At the high end', '99.5%', '200 ÷ 201', 'bad'], ['Oil sold', '1 bbl', 'pays for everything'], ['Liquid lifted', '101 bbl', 'power, treating, disposal']]), '') },
    ] },
    { short: 'Recovery', tag: 'NUMBERS', views: [
      { name: 'Three stages', tone: 'ok', title: 'About half of the oil stays in the ground',
        body: ['Natural pressure recovers only 5 to 15% of the oil in place. That is primary recovery.', 'Secondary recovery pushes with water or gas. Tertiary, or enhanced, recovery changes the oil or the rock with steam, carbon dioxide or alternating water and gas. Together they add another 30 to 45%.'],
        page: (w) => sheet('Natural pressure gets out about a tenth of the oil', 'Share of the oil originally in place, at the middle of each range', stacks({ w, bh: 54, label: 'Recovery by stage', rows: [{ parts: [{ v: 10, t: '5–15%', n: 'primary', tip: 'Primary recovery: 5 to 15%' }, { v: 37.5, t: '30–45%', n: 'secondary and tertiary', tone: 'r2' }, { v: 52.5, t: 'about half', n: 'left behind', tone: 'g' }] }] }) + grid(['Method', 'What is injected', 'How it helps'], [['Waterflood', 'water', 'pushes oil toward the producing wells'], ['Gas injection', 'natural gas', 'keeps the pressure up'], ['Steam', 'steam', 'thins heavy oil and bitumen'], ['Carbon dioxide', 'CO₂', 'mixes with the oil and swells it'], ['Water-alternating-gas', 'water, then CO₂, in turns', 'sweeps rock that either one alone would miss']]), '') },
    ] },
    { short: 'The end', tag: 'TRADE-OFF', views: [
      { name: 'Economic limit', tone: 'ok', title: 'A well stops when it costs more than it earns',
        body: ['Operating cost stays roughly flat while revenue falls with output. Where the two lines cross is the economic limit.', 'A higher oil price lifts the revenue line and moves the crossing to the right, so the same well produces for longer. After it closes, the operator still has to plug it and restore the site.'],
        page: (w) => sheet(`This well reaches its economic limit in year ${Math.floor(END) + 1}`, 'Yearly revenue and operating cost of an example well, $ thousand', key(['kl', 'revenue'], ['bad kl', 'operating cost']) + lines({ w, h: 280, x: [0, 14], xt: [0, 2, 4, 6, 8, 10, 12, 14].map((y) => [y, `${y}`]), xl: 'year', y: [0, 450, [0, 100, 200, 300, 400]], fmt: (v) => `$${v}`, label: 'Revenue against cost', zones: [{ a: END, b: 14, t: 'losing money' }], series: [{ pts: Array.from({ length: 29 }, (_, i) => [i / 2, rev(i / 2)]) }, { pts: Array.from({ length: 29 }, (_, i) => [i / 2, COST]), tone: 'bad' }], tags: [{ x: END, y: COST, t: 'economic limit', dot: 1, side: 'end', dx: -8, dy: 22 }], tip: (t) => `Year ${t}: revenue $${num(rev(t))}K, cost $${COST}K` }), 'Invented numbers.') },
    ] },
    { short: 'At your desk', tag: 'ROLE', views: [
      { name: 'Customer decline', tone: 'bad', title: 'New customers can hide a leaking base',
        body: [`Total volume in this invented book rose from 900 to 930. It looks healthy. Split it by when each customer joined and the 2023 customers now buy only ${kept}% of what they did.`, 'It is the field chart again. New wells were covering the decline of the old ones, and the total did not show it.'],
        callout: { k: 'key', t: 'Before you report growth, split the total into existing and new. A flat total with a shrinking base needs a different conversation from a flat base.' },
        page: (w) => sheet(`Volume is up 3%, and the original customers are down ${100 - kept}%`, 'Rack volume by customer group, million gallons', key(['bad', 'customers from 2023'], ['r1', 'customers won since']) + stackcols({ w, h: 280, label: 'Volume by customer group', data: total.map(([y, a, b, t]) => ({ l: `${y}`, t: num(t), parts: [{ v: a, n: 'customers from 2023', tone: 'bad' }, { v: b, n: 'customers won since', tone: 'r1' }] })) }), 'Invented numbers.'),
        data: [{ name: 'volume', cols: ['yr', 'grp', 'gal'], rows }],
        main: "SELECT yr,\n  SUM(CASE WHEN grp = 'existing'\n      THEN gal ELSE 0 END) AS existing,\n  SUM(CASE WHEN grp = 'new'\n      THEN gal ELSE 0 END) AS new_cust,\n  SUM(gal) AS total\nFROM volume\nGROUP BY yr\nORDER BY yr;", hl: [2, 3, 4, 5], result: { cols: ['yr', 'existing', 'new_cust', 'total'], rows: total } },
    ] },
  ],
};
