import { LEGEND, art, bridge, columns, grid, hbars, key, lines, num, panels, pin, sheet, split, tiles } from '../report.js';

// Core. Worked prices (WTI $80, gasoline $2.50, diesel $2.80) and the daily prices are INVENTED. tests/lessons.test.mjs runs every query.
const GAL = 42, WTI = 80, GAS = 2.5, DSL = 2.8, G = GAS * GAL, D = DSL * GAL, half = (w) => (w > 500 ? (w - 28) / 2 : w), c2 = (v) => `${v < 0 ? '−' : ''}$${num(Math.abs(v), 2)}`, r2 = (v) => +v.toFixed(2);
const crack = (c, g, d, w = WTI, a = G, b = D) => (g * a + d * b - c * w) / c, ONE = crack(3, 2, 1);
const RATIO = [['1-1 gasoline', 1, 1, 0], ['1-1 diesel', 1, 0, 1], ['3-2-1', 3, 2, 1], ['5-3-2', 5, 3, 2], ['2-1-1', 2, 1, 1]].map(([n, c, g, d]) => [n, c, g, d, r2(crack(c, g, d))]);
const MOVE = [['Gasoline +10%', crack(3, 2, 1, WTI, G * 1.1) - ONE], ['Diesel +10%', crack(3, 2, 1, WTI, G, D * 1.1) - ONE], ['Crude +10%', crack(3, 2, 1, WTI * 1.1) - ONE], ['All three +10%', crack(3, 2, 1, WTI * 1.1, G * 1.1, D * 1.1) - ONE]];
const CAP = [['Q2', 29.83, 46.54, 41.45, 13.78, 0.723], ['Q3', 55.52, 59.43, 62.08, 14.4, 0.715]].map(([q, m, c, g, r, f]) => { const x = (0.88 * c + 0.12 * g - r) / f; return [q, m, c, g, r, f, r2(x), Math.round((100 * m) / x)]; });
const DAY = [['05-04', 80, 2.5, 2.8], ['05-05', 81.5, 2.52, 2.81], ['05-06', 83, 2.53, 2.83], ['05-07', 82, 2.56, 2.88], ['05-08', 80.5, 2.6, 2.93], ['05-11', 79, 2.62, 2.92]];
const LONG = DAY.flatMap(([d, w, g, u]) => [[d, 'WTI', w], [d, 'RBOB', g], [d, 'ULSD', u]]), SER = DAY.map(([d, w, g, u]) => [d, r2((2 * 42 * g + 42 * u - 3 * w) / 3)]);

const drum = (x, y, c, t, on) => `<rect class="edge" x="${x}" y="${y}" width="54" height="58" rx="6" style="fill:${c}"/><path class="edge" d="M${x},${y + 19}h54M${x},${y + 39}h54" style="stroke-width:1;fill:none"/><text x="${x + 27}" y="${y + 33.5}" class="${on ? 'on' : 'dk'}" text-anchor="middle" style="font-size:11.5px">${t}</text>`;
const plant = art(270, 'Three barrels of crude go into a refinery; two of gasoline and one of diesel come out', `<rect class="sky" width="440" height="230"/><rect class="soil" y="230" width="440" height="40"/>
  ${[24, 92, 160].map((y) => drum(22, y, 'var(--oil)', 'crude', 1)).join('')}${drum(364, 24, 'var(--sandr)', 'gasoline')}${drum(364, 92, 'var(--sandr)', 'gasoline')}${drum(364, 160, 'var(--c1)', 'diesel', 1)}
  <rect class="steel" x="160" y="90" width="26" height="140" rx="9"/><rect class="steel" x="194" y="56" width="24" height="174" rx="9"/><rect class="steel" x="226" y="124" width="52" height="106" rx="3"/><path class="edge" d="M246,124V46h11v78z" style="fill:var(--card)"/><path d="M251,44q-11,-13 0,-27q11,14 0,27z" fill="var(--bad)"/>
  <path class="go" d="M88,121H146M138,114l9,7 -9,7M290,121H350M342,114l9,7 -9,7"/>${pin(118, 98, 1)}${pin(206, 38, 2)}${pin(318, 98, 3)}`);

export default {
  id: 'crack', group: 'barrel', title: 'The Crack Spread', icon: 'chart', time: 18, level: 'Intermediate',
  tagline: 'One number for refining margin: what two barrels of gasoline and one of diesel are worth, minus the three barrels of crude it took to make them. Then how a real company measures itself against it.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'Why refiners watch a spread', at: 0 }, { t: 'Which ratio to use', at: 1 }, { t: 'Why prices are multiplied by 42', at: 2 }, { t: 'How to calculate a 3-2-1 spread', at: 3 }, { t: 'What widens and squeezes it', at: 4 }, { t: 'How GasExample Company reports market capture', at: 5 }, { t: 'What the spread leaves out', at: 6 }, { t: 'How to build a daily spread in SQL', at: 7 }],
  steps: [
    { short: 'Why a spread', tag: 'CONCEPT', views: [
      { name: 'In and out', tone: 'ok', title: 'A refiner earns the gap between crude and fuel',
        body: ['A refiner buys crude and sells products, so the price of crude alone says little about profit. The gap between the two is the crack spread, named after “cracking” crude into lighter fuels.', 'It is a theoretical refining margin, and it is gross: the refinery’s own running costs still have to come out of it.'],
        callout: { k: 'know', t: 'US refiners make roughly two barrels of gasoline for each barrel of diesel and heating oil. That is where the popular 3-2-1 ratio comes from.' },
        page: () => sheet('Three barrels in, two of gasoline and one of diesel out', 'The 3-2-1 model of a refinery', split(plant, [['Crude cost', 'Three barrels at the crude price.'], ['The refinery', 'Its energy, labor and repairs are outside the spread.'], ['Product value', 'Two barrels of gasoline and one of diesel.']]), '') },
    ] },
    { short: 'Pick a ratio', tag: 'CONCEPT', views: [
      { name: 'Five recipes', tone: 'warn', title: 'The same prices give five different spreads',
        body: ['A 1-1 spread compares one product with crude. The 3-2-1 mixes gasoline and diesel. The 5-3-2 and 2-1-1 give diesel more weight, which suits a refinery that makes more of it.', `At the same prices the answers run from ${c2(RATIO[0][4])} to ${c2(RATIO[1][4])}. A chart that says only “crack spread” has not told you which one it shows.`],
        page: (w) => sheet('Diesel-heavy recipes score higher at these prices', 'Spread per barrel of crude: WTI $80, gasoline $2.50, diesel $2.80', hbars({ w, lw: 140, rh: 38, label: 'Spread by ratio', rows: RATIO.map(([n, , , , v]) => ({ l: n, v, t: c2(v), tone: n === '3-2-1' ? '' : 'g' })) }) + key(['', 'most quoted'], ['g', 'other ratios']), 'Invented prices.'),
        data: [{ name: 'ratio', cols: ['name', 'crude', 'gas', 'diesel'], rows: RATIO.map((r) => r.slice(0, 4)) }],
        main: 'SELECT name, crude, gas, diesel,\n  ROUND((gas * 2.50 * 42\n    + diesel * 2.80 * 42\n    - crude * 80.0) / crude, 2) AS spread\nFROM ratio;', hl: [2, 3, 4], result: { cols: ['name', 'crude', 'gas', 'diesel', 'spread'], rows: RATIO } },
    ] },
    { short: 'Times 42', tag: 'METHOD', views: [
      { name: 'Two units', tone: 'bad', title: 'Forget the 42 and the refinery appears to lose $77 a barrel',
        body: ['Gasoline and diesel futures are quoted in dollars per gallon. Crude is quoted per barrel, and a barrel holds 42 gallons. Multiply the product prices by 42 first.', `Gasoline at ${c2(GAS)} a gallon is worth ${c2(G)} a barrel. Diesel at ${c2(DSL)} is worth ${c2(D)}.`],
        callout: { k: 'key', t: 'Keep the unit in the column name: `usd_per_gal`, `usd_per_bbl`. The mistake is then visible in the query.' },
        page: (w) => sheet('The conversion decides whether the answer makes sense', 'The same prices with and without the conversion', panels(['With × 42, $ a barrel', columns({ w: half(w), h: 240, fmt: (v) => `$${num(v)}`, label: 'Prices per barrel', data: [{ l: 'Crude', v: WTI, t: '$80', tone: 'g' }, { l: 'Gasoline', v: G, t: '$105' }, { l: 'Diesel', v: r2(D), t: '$117.60', tone: 'r3' }] })], ['Spread per barrel', columns({ w: half(w), h: 240, fmt: (v) => `${v < 0 ? '−' : ''}$${Math.abs(v)}`, label: 'Spread with and without conversion', data: [{ l: 'with × 42', v: r2(ONE), t: c2(ONE) }, { l: 'without', v: r2((2 * GAS + DSL - 3 * WTI) / 3), t: c2((2 * GAS + DSL - 3 * WTI) / 3), tone: 'bad' }] })]), 'Invented prices.') },
    ] },
    { short: 'The math', tag: 'NUMBERS', views: [
      { name: 'Worked example', tone: 'ok', title: 'Add the products, subtract the crude, divide by three',
        body: [`Two barrels of gasoline bring ${c2(2 * G)} and one of diesel ${c2(D)}. Three barrels of crude cost ${c2(3 * WTI)}. That leaves ${c2(3 * ONE)} for the bundle, or ${c2(ONE)} per barrel of crude.`, 'Some people stop at the bundle and others divide by three. Both are right, and one is three times the other.'],
        callout: { k: 'warn', t: 'Before you compare two spreads, check that both are per barrel.' },
        page: (w) => sheet(`Three barrels earn ${c2(3 * ONE)}, or ${c2(ONE)} each`, '3-2-1 spread, step by step', bridge({ w, h: 290, label: 'From product value to spread', steps: [{ l: 'Gasoline|2 barrels', v: 2 * G, t: c2(2 * G), tone: 'r2' }, { l: 'Diesel|1 barrel', v: D, t: `+${c2(D)}`, tone: 'r3' }, { l: 'Crude|3 barrels', v: -3 * WTI, t: `−${c2(3 * WTI)}`, tone: 'bad' }, { l: 'Bundle|÷ 3 = $29.20', v: 3 * ONE, t: c2(3 * ONE), total: 1 }] }), 'Invented prices.'),
        data: [{ name: 'px', cols: ['wti', 'rbob', 'ulsd'], rows: [[WTI, GAS, DSL]] }],
        main: 'SELECT\n  ROUND(2 * rbob * 42 + ulsd * 42\n    - 3 * wti, 2) AS bundle,\n  ROUND((2 * rbob * 42 + ulsd * 42\n    - 3 * wti) / 3, 2) AS per_bbl\nFROM px;', hl: [4, 5], result: { cols: ['bundle', 'per_bbl'], rows: [[r2(3 * ONE), r2(ONE)]] } },
    ] },
    { short: 'What moves it', tag: 'NUMBERS', views: [
      { name: 'Ten percent each', tone: 'ok', title: 'Crude up 10% costs more than gasoline up 10% earns',
        body: ['Move one price and hold the others. Crude has the largest effect because three barrels go in. Gasoline comes next because two come out.', 'If all three rise by 10%, the spread rises by 10% too. The refiner gains a little, and needs more cash to buy the same crude.'],
        callout: { k: 'know', t: 'Shortages of one product, refinery outages and hurricanes move product prices without moving crude. Those are the days when spreads jump.' },
        page: (w) => sheet('A crude rise hurts the spread more than a gasoline rise helps it', `Change in the ${c2(ONE)} spread when one price rises 10%`, hbars({ w, lw: 140, rh: 40, label: 'Sensitivity of the spread', rows: MOVE.map(([l, v]) => ({ l, v: r2(v), t: `${v > 0 ? '+' : '−'}$${Math.abs(v).toFixed(2)}`, tone: v < 0 ? 'bad' : l[0] === 'A' ? 'g' : '' })) }), 'Calculated from the invented prices in this lesson.') },
    ] },
    { short: 'Market capture', tag: 'CASE', views: [
      { name: 'GasExample Q3 2026', tone: 'ok', title: 'GasExample Company kept 88% of the benchmark margin, up from 67%',
        body: ['Market capture divides the margin a refinery earned by the benchmark spread in its region. GasExample Company weights the Chicago 3-2-1 at 88% and Group 3 at 12%, takes off the cost of RINs, and converts to Canadian dollars.', `Rebuilding the third-quarter benchmark from its inputs gives C${c2(CAP[1][6])} a barrel. The adjusted margin was C$55.52, so capture comes to ${CAP[1][7]}%.`],
        callout: { k: 'warn', t: 'RINs are credits that prove renewable fuel was blended (<a href="#/rvos/7" style="color:inherit">see RVOs and RINs</a>). Small-refinery exemptions lifted this quarter’s result. Capture would have been about 7% lower without them.' },
        page: (w) => sheet('Better capture and a wider benchmark both lifted the margin', 'Adjusted refining margin against the benchmark, C$ a barrel', columns({ w, h: 260, fmt: (v) => `$${num(v)}`, label: 'Margin and benchmark by quarter', data: CAP.flatMap((r) => [[`${r[0]} benchmark`, r[6], 'g'], [`${r[0]} earned`, r[1], '']]).map(([l, v, tone]) => ({ l: w > 500 ? l : l.replace('benchmark', 'bench.'), v, t: c2(v), tone })) }) + tiles([['Capture Q2', `${CAP[0][7]}%`, '29.83 ÷ 44.47'], ['Capture Q3', `${CAP[1][7]}%`, `55.52 ÷ ${CAP[1][6]}`, 'hot'], ['Chicago 3-2-1', '46.54 to 59.43', 'US$ a barrel'], ['US$ per C$', '0.723 to 0.715', 'average rate']]), 'The benchmark is recalculated here from its inputs; rounding can move it by a few cents.'),
        data: [{ name: 'q', cols: ['qtr', 'margin', 'chicago', 'group3', 'rins', 'usd_cad'], rows: CAP.map((r) => r.slice(0, 6)) }],
        main: 'WITH b AS (\n  SELECT qtr, margin,\n    (0.88 * chicago + 0.12 * group3\n      - rins) / usd_cad AS bench\n  FROM q)\nSELECT qtr, margin,\n  ROUND(bench, 2) AS benchmark,\n  CAST(ROUND(100 * margin / bench)\n    AS INTEGER) AS capture_pct\nFROM b;', hl: [3, 4, 8], result: { cols: ['qtr', 'margin', 'benchmark', 'capture_pct'], rows: CAP.map((r) => [r[0], r[1], r[6], r[7]]) } },
    ] },
    { short: 'Limits', tag: 'PROBLEM', views: [
      { name: 'What it leaves out', tone: 'warn', title: 'The spread is a yardstick, and no refinery matches it',
        body: ['A real barrel gives more than gasoline and diesel. In 2023 the average US barrel also produced jet fuel, petroleum coke and gas, and the total came to about 45 gallons from 42.', 'Heavy Canadian crude costs less than WTI, so a refinery built for it can earn more than the benchmark. Coke and other low-value products pull the other way.'],
        callout: { k: 'know', t: 'The extra three gallons are called processing gain. The products are less dense than the crude, so they take up more space.' },
        page: (w) => sheet('Gasoline and diesel are about 32 of the 45 gallons', 'Products from one 42-gallon barrel in US refineries, 2023', hbars({ w, lw: 150, rh: 32, label: 'Gallons by product', rows: [['Gasoline', 19.57, ''], ['Diesel, heating oil', 12.47, ''], ['Jet fuel', 4.41, 'g'], ['Petroleum coke', 2.06, 'g'], ['Still gas', 1.68, 'g'], ['Everything else', 4.8, 'g']].map(([l, v, tone]) => ({ l, v, t: num(v, l[0] === 'E' ? 1 : 2), tone })) }) + grid(['The 3-2-1 assumes', 'A real refinery'], [['WTI crude', 'its own mix, often heavier and cheaper'], ['Two products', 'a dozen, some worth less than crude'], ['Futures prices', 'local rack and contract prices'], ['No running costs', 'energy, people, repairs, RINs']]), '“Everything else” is the remainder of about 45 gallons.') },
    ] },
    { short: 'At your desk', tag: 'ROLE', views: [
      { name: 'Daily spread', tone: 'ok', title: 'Pivot a price table, then do the arithmetic once',
        body: ['Price feeds usually arrive long: one row per date and symbol. `MAX(CASE ...)` turns three rows into three columns on one line, and the formula follows.', `Over these six days crude fell by $1 and the spread rose by ${c2(SER.at(-1)[1] - SER[0][1])}. Most of the gain came from products.`],
        callout: { k: 'key', t: 'If one symbol is missing for a day, its MAX is NULL and the spread is NULL. That is what you want: a gap in the chart beats a wrong number.' },
        page: (w) => sheet('The spread dipped while crude rose, then climbed on product prices', '3-2-1 spread by day, $ a barrel', lines({ w, h: 280, x: [0, 5], xt: SER.map((r, i) => [i, r[0]]), y: [25, 40, [25, 30, 35, 40]], fmt: (v) => `$${v}`, label: 'Daily 3-2-1 spread', series: [{ pts: SER.map((r, i) => [i, r[1]]) }], tags: [{ x: 5, y: SER.at(-1)[1], t: c2(SER.at(-1)[1]), side: 'end' }, { x: 2, y: SER[2][1], t: `low ${c2(SER[2][1])}`, dot: 1, tone: 'g', dy: 22 }], tip: (i) => `${DAY[i][0]}: crude $${DAY[i][1]}, gasoline ${c2(DAY[i][2])}, diesel ${c2(DAY[i][3])}, spread ${c2(SER[i][1])}` }), 'Invented prices. The axis starts at $25.'),
        data: [{ name: 'px', cols: ['day', 'symbol', 'price'], rows: LONG }],
        main: "WITH d AS (SELECT day,\n    MAX(CASE symbol WHEN 'WTI'\n      THEN price END) AS wti,\n    MAX(CASE symbol WHEN 'RBOB'\n      THEN price END) AS rbob,\n    MAX(CASE symbol WHEN 'ULSD'\n      THEN price END) AS ulsd\n  FROM px GROUP BY day)\nSELECT day, ROUND((2 * rbob * 42\n  + ulsd * 42 - 3 * wti) / 3, 2) AS crack\nFROM d\nORDER BY day;", hl: [2, 4, 6, 9, 10], result: { cols: ['day', 'crack'], rows: SER } },
    ] },
  ],
};
