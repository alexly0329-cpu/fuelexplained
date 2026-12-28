import { LEGEND, bridge, columns, flow, grid, hbars, key, lines, num, panels, sheet, tiles } from '../report.js';

// Core.
// The well's cash flow, the reservoir and the contract are INVENTED. tests/lessons.test.mjs runs every query.
const half = (w) => (w > 500 ? (w - 28) / 2 : w), usd = (v) => `${v < 0 ? '−' : ''}$${Math.abs(v)}`;

const CF = [-9, 4.6, 2.7, 1.8, 1.3, 1, 0.8, 0.6, 0.5, 0.4, 0.3, 0.2, -0.6]; let run = 0;
const cash = CF.map((v, y) => [y, v, (run = +(run + v).toFixed(2))]), PAY = cash.find((r) => r[2] > 0)[0], LAST = cash.at(-1)[2];
let acc = 0; const pv = CF.map((v, y) => { const f = +(1 / 1.1 ** y).toFixed(4); acc += v * f; return [y, v, f, +acc.toFixed(2)]; }), NPV = pv.at(-1)[3], PV0 = pv.find((r) => r[3] > 0)[0];

const ACRES = 640, FT = 50, POR = 0.2, SW = 0.25, BO = 1.25, RF = 0.3, mm = (x) => +(x / 1e6).toFixed(1);
const rock = 7758 * ACRES * FT, pore = rock * POR, res = pore * (1 - SW), ooip = res / BO, rec = ooip * RF;

const gross = (p) => (p <= 55 ? 1 : p >= 120 ? 9 : 1 + 8 * (p - 55) / 65), net = (p) => (p <= 55 ? 25 : p >= 120 ? 40 : 25 + 15 * (p - 55) / 65), PX = Array.from({ length: 23 }, (_, i) => 40 + i * 5);

const LIFT = [610, 580, 700, 690, 760, 820, 880, 860, 790], COMMIT = 9600; let lifted = 0;
const pace = LIFT.map((g, i) => { lifted += g; return [i + 1, g, lifted, 800 * (i + 1), lifted - 800 * (i + 1)]; }), GAP = pace.at(-1)[4], NEED = Math.round((COMMIT - lifted) / 3), MON = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

export default {
  id: 'wellmoney', group: 'well', title: 'Well Economics', icon: 'scale', time: 18, level: 'Intermediate',
  tagline: 'Who gets each dollar a well earns, when the money comes back, how much oil is down there, and the same running-total math on a fuel contract.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'The three spending phases', at: 0 }, { t: 'Working interest, royalty and severance tax', at: 1 }, { t: 'Payout and net present value', at: 2 }, { t: 'How to estimate oil in place', at: 3 }, { t: 'How Alberta’s oil sands royalty moves with price', at: 4 }, { t: 'How to track a volume commitment with a running total', at: 5 }],
  steps: [
    { short: 'Phases', tag: 'CONCEPT', views: [
      { name: 'Spend, then earn', tone: 'ok', title: 'Money goes out in two rounds before any comes in',
        body: ['Exploration pays for surveys, the lease and the first hole. Development pays for finishing that well, drilling more and laying pipe. Only then does operation begin, with revenue coming in and running costs going out.', 'Accountants separate the first two as capital spending and the third as operating cost.'],
        callout: { k: 'know', t: 'Contracts often change at payout, the day a well has earned back its cost. A partner’s share before payout can differ from the share after it, so a report needs both percentages and the date.' },
        page: () => sheet('Two rounds of spending come before the first sale', 'The three cost phases of a well', flow(['Before revenue: capital spending', [['Exploration', 'surveys, lease bonus, first hole'], ['Development', 'complete the well, drill more, connect pipe']]], ['With revenue: operating cost', [['Before payout', 'sales repay the investment'], ['After payout', 'sales become profit; shares may change'], ['Abandonment', 'plug the well and restore the site', 'gap']]]), '') },
    ] },
    { short: 'Who is paid', tag: 'NUMBERS', views: [
      { name: 'Net revenue', tone: 'ok', title: 'The operator pays every cost and keeps part of the sales',
        body: ['Take $100 of oil. The mineral owner receives a royalty, $12.50 here. A geologist or earlier leaseholder may hold an overriding royalty, $10 here. The operator is left with $77.50, called the net revenue interest.', 'The state then takes a severance tax. The rate runs from 0 to 15% with an average near 7%, which is about $5.40 of the operator’s share.'],
        callout: { k: 'key', t: 'Royalty owners share the sales and none of the costs. The working-interest owner pays 100% of the costs.' },
        page: (w) => sheet('Of $100 in oil sales, the operator keeps about $72 before costs', 'How one hundred dollars of production is divided', bridge({ w, h: 280, label: 'From gross sales to the operator share', steps: [{ l: 'Oil|sold', v: 100, t: '$100', total: 1, tone: 'g' }, { l: 'Royalty|12.5%', v: -12.5, t: '−$12.50', tone: 'bad' }, { l: 'Override|10%', v: -10, t: '−$10', tone: 'bad' }, { l: 'Net|interest', v: 77.5, t: '$77.50', total: 1, tone: 'r2' }, { l: 'State tax|7%', v: -5.4, t: '−$5.40', tone: 'bad' }, { l: 'Before|costs', v: 72.1, t: '$72.10', total: 1 }] }), 'Rates vary by lease and state.') },
    ] },
    { short: 'Cash flow', tag: 'NUMBERS', views: [
      { name: 'Payout', tone: 'ok', title: 'A running total shows when the well pays back',
        body: [`This invented well costs $9 million before it sells a barrel. The first three years bring in $9.1 million, so it reaches payout in year ${PAY}.`, `After that every bar adds profit, until the last one, which pays to plug the well. It ends $${LAST.toFixed(1)} million ahead.`],
        callout: { k: 'key', t: 'In SQL a running total is SUM(...) OVER (ORDER BY ...). It is the most useful window function you will write.' },
        page: (w) => sheet(`The well pays back its $9 million in year ${PAY}`, 'Invented well, $ million', panels(['Cash in or out each year', columns({ w: half(w), h: 250, fmt: usd, label: 'Yearly cash flow', data: CF.map((v, y) => ({ l: w > 500 || y % 2 === 0 ? `${y}` : '', v, tone: v < 0 ? 'bad' : '', tip: `Year ${y}: ${usd(v)}M` })) })], ['Running total', lines({ w: half(w), h: 250, x: [0, 12], xt: [0, 2, 4, 6, 8, 10, 12].map((y) => [y, `${y}`]), y: [-10, 7.5, [-10, -5, 0, 5]], fmt: usd, label: 'Cumulative cash flow', series: [{ pts: cash.map((r) => [r[0], r[2]]), area: 1 }], tags: [{ x: PAY, y: cash[PAY][2], t: `payout, year ${PAY}`, dot: 1, side: 'start', dx: 8, dy: 20 }], tip: (y) => `End of year ${y}: ${usd(cash[y][2])}M` })]), 'Invented numbers: one large cost, a fast early return, a long tail.'),
        data: [{ name: 'well', cols: ['yr', 'cash'], rows: CF.map((v, y) => [y, v]) }],
        main: 'SELECT yr, cash,\n  ROUND(SUM(cash) OVER (ORDER BY yr), 2)\n    AS running\nFROM well\nORDER BY yr;', hl: [2], result: { cols: ['yr', 'cash', 'running'], rows: cash } },
      { name: 'Time value', tone: 'ok', title: 'A dollar in year ten is worth less than one today',
        body: [`Money earned later could have earned interest in the meantime, so it is discounted. At 10% a year the same well is worth $${NPV.toFixed(1)} million today, down from $${LAST.toFixed(1)} million, and its payout moves to year ${PV0}.`, 'This is net present value. It lets you compare a fast shale well with a slow oil sands project on one scale.'],
        page: (w) => sheet(`Discounting cuts the profit from $${LAST.toFixed(1)}M to $${NPV.toFixed(1)}M`, 'Running total of the same well, $ million', key(['g kl', 'plain running total'], ['kl', 'discounted at 10% a year']) + lines({ w, h: 290, x: [0, 12], xt: cash.map((r) => [r[0], `${r[0]}`]), xl: 'year', y: [-10, 7.5, [-10, -5, 0, 5]], fmt: usd, label: 'Plain and discounted running totals', series: [{ pts: pv.map((r) => [r[0], r[3]]) }, { pts: cash.map((r) => [r[0], r[2]]), tone: 'g' }], tags: [{ x: 12, y: LAST, t: usd(LAST) + 'M', side: 'end' }, { x: 12, y: NPV, t: usd(NPV) + 'M', side: 'end', dy: 20 }], tip: (y) => `Year ${y}: plain ${usd(cash[y][2])}M, discounted ${usd(pv[y][3])}M` }), 'Invented numbers. The discount factor is 1 ÷ 1.10 to the power of the year.'),
        data: [{ name: 'well', cols: ['yr', 'cash', 'factor'], rows: pv.map((r) => r.slice(0, 3)) }],
        main: 'SELECT yr, cash, factor,\n  ROUND(SUM(cash * factor)\n    OVER (ORDER BY yr), 2) AS running_pv\nFROM well\nORDER BY yr;', hl: [2, 3], result: { cols: ['yr', 'cash', 'factor', 'running_pv'], rows: pv } },
    ] },
    { short: 'Oil in place', tag: 'METHOD', views: [
      { name: 'Volumetrics', tone: 'ok', title: 'Five numbers turn rock into barrels',
        body: ['Start with the volume of the rock: area times net pay, which is the thickness that holds usable oil. Only the pores can hold fluid, part of that fluid is water, and oil shrinks when it reaches the surface and its gas escapes.', `One square mile of this invented 50-foot reservoir is ${mm(rock)} million barrels of rock. It holds ${mm(ooip)} million barrels of oil, and at a 30% recovery ${mm(rec)} million can be sold.`],
        callout: { k: 'warn', t: 'Every factor is an estimate, and the errors multiply. If porosity is 18% instead of 20%, the answer falls by a tenth.' },
        page: (w) => sheet(`Of ${mm(rock)} million barrels of rock, about ${mm(rec)} million barrels of oil reach a tank`, 'Oil in place by the volumetric method, million barrels', hbars({ w, lw: 178, rh: 38, label: 'From rock volume to recoverable oil', rows: [['Rock volume', rock, 'area × thickness × 7,758', 'g'], ['Pore space', pore, '× 20% porosity', 'g'], ['Oil in the pores', res, '× 75%, the rest is water', 'g'], ['Oil at the surface', ooip, '÷ 1.25 for shrinkage', 'r2'], ['Recoverable', rec, '× 30% recovery', '']].map(([l, v, tip, tone]) => ({ l, v: mm(v), t: num(mm(v), 1), tone, tip: `${l}: ${tip}` })) }) + grid(['Input', 'Area', 'Thickness', 'Porosity', 'Water', 'Shrinkage', 'Recovery'], [['Value', '640 acres', '50 ft', '20%', '25%', '1.25', ['30%', '']]]), 'The factor 7,758 converts acre-feet to barrels. The reservoir is invented.'),
        data: [{ name: 'reservoir', cols: ['acres', 'feet', 'por', 'water', 'fvf', 'rf'], rows: [[ACRES, FT, POR, SW, BO, RF]] }],
        main: 'SELECT\n  ROUND(7758.0 * acres * feet * por\n    * (1 - water) / fvf / 1e6, 1)\n    AS in_place_mm,\n  ROUND(7758.0 * acres * feet * por\n    * (1 - water) / fvf * rf / 1e6, 1)\n    AS recoverable_mm\nFROM reservoir;', hl: [2, 3], result: { cols: ['in_place_mm', 'recoverable_mm'], rows: [[mm(ooip), mm(rec)]] } },
    ] },
    { short: 'Alberta royalty', tag: 'CASE', views: [
      { name: 'Price-linked rate', tone: 'ok', title: 'In the oil sands, the royalty rate rises with the oil price',
        body: ['Before a project reaches payout, Alberta takes 1 to 9% of gross revenue. After payout it takes that amount or 25 to 40% of net revenue, whichever is larger.', 'Both rates start at a WTI price of C$55 a barrel and stop rising at C$120. A price spike therefore helps the producer less than it first appears.'],
        callout: { k: 'know', t: 'Fuel contracts work the same way when a discount depends on volume tiers. Store the tiers in a table and join on the range, so that a new tier is a new row and the query stays the same.' },
        page: (w) => sheet('Alberta’s share grows between C$55 and C$120 oil', 'Royalty rate by WTI price in Canadian dollars', key(['kl', 'after payout, share of net revenue'], ['g kl', 'before payout, share of gross revenue']) + lines({ w, h: 290, x: [40, 150], xt: [40, 55, 80, 100, 120, 150].map((v) => [v, `C$${v}`]), y: [0, 45, [0, 10, 20, 30, 40]], fmt: (v) => `${v}%`, label: 'Royalty rate by price', cuts: [{ x: 55, t: w > 500 ? 'rates start rising' : 'start' }, { x: 120, t: w > 500 ? 'top rates' : 'top' }], series: [{ pts: PX.map((p) => [p, net(p)]) }, { pts: PX.map((p) => [p, gross(p)]), tone: 'g' }], tags: [{ x: 148, y: 40, t: '40% of net', side: 'end' }, { x: 148, y: 9, t: '9% of gross', side: 'end' }], tip: (p) => `C$${p}: ${num(net(p), 1)}% of net after payout, ${num(gross(p), 1)}% of gross before` }), 'Rates rise in a straight line between the two prices.') },
    ] },
    { short: 'At your desk', tag: 'ROLE', views: [
      { name: 'Contract pace', tone: 'warn', title: 'A volume commitment is a payout chart in gallons',
        body: [`An invented customer promised to lift ${num(COMMIT)} thousand gallons this year, 800 a month. The running total through September is ${num(lifted)}, which is ${num(-GAP)} behind pace.`, `They now need about ${num(NEED)} a month. Their best month so far was ${Math.max(...LIFT)}, so this is worth a call in October.`],
        callout: { k: 'key', t: 'Report what is needed per remaining month. “Behind by 510” gives the account manager a fact; “needs 970 a month” gives them a conversation.' },
        page: (w) => sheet(`This contract is ${num(-GAP)} thousand gallons behind with three months left`, 'Gallons lifted this year against the commitment, thousands', tiles([['Lifted so far', num(lifted), 'through September'], ['On-pace total', num(pace.at(-1)[3]), '800 a month', ''], ['Behind by', num(-GAP), `${num(100 * -GAP / pace.at(-1)[3], 1)}% of pace`, 'bad'], ['Needed per month', num(NEED), 'October to December', 'hot']]) + key(['kl', 'running total lifted'], ['g kl', 'pace of the commitment']) + lines({ w, h: 220, x: [1, 12], xt: MON.map((m, i) => [i + 1, m]), y: [0, 10000, [0, 2500, 5000, 7500, 10000]], label: 'Lifted against commitment', series: [{ pts: pace.map((r) => [r[0], r[2]]), area: 1 }, { pts: [[1, 800], [12, COMMIT]], tone: 'g' }], tags: [{ x: 12, y: COMMIT, t: `${num(COMMIT)} committed`, side: 'end' }], tip: (m) => `Month ${m}: ${num(pace[m - 1][2])} lifted, ${num(-pace[m - 1][4])} behind` }), 'Invented numbers.'),
        data: [{ name: 'liftings', cols: ['mth', 'gal'], rows: LIFT.map((g, i) => [i + 1, g]) }],
        main: 'SELECT mth, gal,\n  SUM(gal) OVER (ORDER BY mth) AS lifted,\n  800 * mth AS pace,\n  SUM(gal) OVER (ORDER BY mth)\n    - 800 * mth AS gap\nFROM liftings\nORDER BY mth;', hl: [2, 4, 5], result: { cols: ['mth', 'gal', 'lifted', 'pace', 'gap'], rows: pace } },
    ] },
  ],
};
