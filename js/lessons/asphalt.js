import { LEGEND, art, bridge, columns, key, lines, num, panels, pin, sheet, split } from '../report.js';

// Core. Demand (product supplied), refinery output and stocks: EIA monthly series MAPUPUS2, MAPRPUS2 and MAPSTUS1, read December 2026.
// Paving limits: Ohio DOT specification 401.06, 2013 edition. Price adjustment: Ohio DOT proposal note 534, April 2018. The winter-fill deal and the paving job are INVENTED.
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const U24 = [233, 230, 258, 296, 405, 477, 465, 511, 446, 472, 352, 239], U25 = [228, 234, 253, 328, 395, 475, 490, 493, 497, 439, 344, 224], P25 = [291, 299, 277, 316, 354, 352, 355, 341, 369, 312, 354, 328];
const STK = [['Oct', 19999], ['Nov', 20962], ['Dec', 24474], ['Jan', 28305], ['Feb', 31153], ['Mar', 32814], ['Apr', 33262], ['May', 33230], ['Jun', 31019], ['Jul', 27935], ['Aug', 24537], ['Sep', 21902], ['Oct', 18827]];
const pct = (a, b) => +((100 * (a - b)) / b).toFixed(1), sign = (v, d = 0) => `${v < 0 ? '−' : '+'}${num(Math.abs(v), d)}%`;
const MOM = U25.map((v, i) => pct(v, i ? U25[i - 1] : U24[11])), YOY = U25.map((v, i) => pct(v, U24[i])), half = (w) => (w > 500 ? (w - 28) / 2 : w);
const BUY = 430, HOLD = 45, SELL = 540, GAIN = SELL - BUY - HOLD;
const BI = 500, PI = 600, BIND = 6, TONS = 1000, adj = (ch) => { const r = 1 + ch / 100, c = (BI * BIND) / 100; return Math.round(r > 1.1 ? (r - 1.1) * c * TONS : r < 0.9 ? (r - 0.9) * c * TONS : 0); };

// ---------- drawings ----------
const lab = (x, y, t, a = 'middle', c = 'ax') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${t}</text>`;
const LAYER = [['gasoline', '#e8a33a', 'dk'], ['jet', '#5f9ccb', 'dk'], ['diesel', '#c2793a', 'dk'], ['the bottom', 'var(--oil)', 'on']];
const barrel = (x, name, parts) => { let y = 40; return `${lab(x + 55, 26, name, 'middle', 'val')}${parts.map((h, i) => { const s = `<rect class="edge" x="${x}" y="${y}" width="110" height="${h}" style="fill:${LAYER[i][1]}"/><text x="${x + 55}" y="${y + h / 2 + 4.5}" class="${LAYER[i][2]}" text-anchor="middle"${i < 3 ? ' style="fill:#2b1218"' : ''}>${LAYER[i][0]}</text>`; y += h; return s; }).join('')}`; };
const bottoms = art(290, 'Two barrels side by side. The heavy barrel has a much thicker black layer at the bottom. An arrow leads from it to a road', `
  ${barrel(8, 'Light crude', [92, 34, 52, 22])}${barrel(146, 'Heavy crude', [48, 26, 46, 80])}
  <path class="go" d="M264,200H300M292,193l9,7 -9,7"/>
  <path class="edge" d="M352,60H392L434,240H310z" style="fill:var(--oil)"/>${[78, 112, 152, 200].map((y, i) => `<rect x="${370 - i}" y="${y}" width="${4 + i * 2}" height="${16 + i * 5}" style="fill:#f4dc8c"/>`).join('')}
  ${pin(63, 264, 1)}${pin(201, 264, 2)}${pin(372, 264, 3)}`);

const T0 = 30, TH = 200, ty = (f) => T0 + TH * (1 - (f - 20) / 60);   // 20 to 80 °F on the thermometer
const thermo = art(270, 'A thermometer with two lines: ordinary surface asphalt needs 40 degrees and polymer asphalt needs 50 degrees', `
  <rect x="150" y="${T0}" width="276" height="${ty(50) - T0}" style="fill:color-mix(in srgb,var(--ok) 22%,transparent)"/><rect x="150" y="${ty(50)}" width="276" height="${ty(40) - ty(50)}" style="fill:color-mix(in srgb,#e2c25a 40%,transparent)"/><rect x="150" y="${ty(40)}" width="276" height="${T0 + TH - ty(40)}" style="fill:color-mix(in srgb,var(--c1) 20%,transparent)"/>
  <rect class="edge" x="78" y="${T0 - 10}" width="26" height="${TH + 14}" rx="13" style="fill:var(--card)"/><circle class="edge" cx="91" cy="${T0 + TH + 12}" r="22" style="fill:var(--bad)"/><rect x="85" y="${ty(50)}" width="14" height="${T0 + TH - ty(50) + 6}" style="fill:var(--bad)"/>
  ${[30, 40, 50, 60, 70].map((f) => `<path class="thin" d="M106,${ty(f)}h8"/>${lab(144, ty(f) + 4, `${f}°F`, 'end')}`).join('')}
  ${pin(172, ty(65), 1)}${pin(172, ty(45), 2)}${pin(172, ty(30), 3)}${lab(300, ty(65) + 5, 'pave anything', 'middle', 'val')}${lab(300, ty(45) + 5, 'ordinary surface mix only', 'middle', 'val')}${lab(300, ty(30) + 5, 'no surface paving', 'middle', 'val')}`);

const tank = (x, y, t) => `<rect class="edge" x="${x}" y="${y}" width="62" height="48" rx="4" style="fill:#53616a"/><text x="${x + 31}" y="${y + 29}" class="on" text-anchor="middle" style="font-size:12px">${t}</text>`;
const chain = art(300, 'Wholesale moves barges and trains between companies. Retail moves trucks from the terminal to paving crews and public roads', `
  <rect width="440" height="140" rx="8" style="fill:color-mix(in srgb,var(--c0) 22%,transparent)"/><rect y="156" width="440" height="144" rx="8" style="fill:color-mix(in srgb,var(--c1) 12%,transparent)"/>
  ${lab(14, 23, 'Wholesale: company to company', 'start', 'val')}${tank(18, 58, 'refinery')}
  <path class="go" d="M88,84H122M114,77l9,7 -9,7M318,84H352M344,77l9,7 -9,7"/>
  <path class="edge" d="M134,82H306L290,108H150z" style="fill:var(--oil)"/><rect class="edge" x="160" y="62" width="30" height="20" style="fill:var(--card)"/><path class="wave" d="M128,114q12,-8 24,0t24,0t24,0t24,0t24,0t24,0t24,0t18,0"/>${lab(238, 100, 'barge or train', 'middle', 'on')}${tank(362, 58, 'terminal')}
  <path class="go" d="M393,112V150H49V194M42,186l7,9 7,-9"/>
  ${lab(426, 179, 'Retail: truck by truck', 'end', 'val')}
  <g transform="translate(18,206)"><rect class="edge" y="2" width="58" height="24" rx="11" style="fill:var(--oil)"/><path class="edge" d="M62,8h12l8,10v10H62z" style="fill:var(--card)"/><circle cx="13" cy="31" r="6"/><circle cx="27" cy="31" r="6"/><circle cx="71" cy="31" r="6"/></g>
  <path class="go" d="M112,222H146M138,215l9,7 -9,7M262,222H296M288,215l9,7 -9,7"/>
  <g transform="translate(158,200)"><rect class="edge" x="22" y="6" width="52" height="24" rx="3" style="fill:#e2c25a"/><circle class="steel edge" cx="16" cy="34" r="13"/><circle class="steel edge" cx="78" cy="34" r="13"/></g>
  <path class="edge" d="M330,198H396L428,250H302z" style="fill:var(--oil)"/><path d="M363,204v10M363,220v12M363,238v10" style="stroke:#f4dc8c;stroke-width:4"/>
  ${lab(59, 276, 'rack truck')}${lab(205, 276, 'paving contractor')}${lab(365, 276, 'public road')}`);

export default {
  id: 'asphalt', group: 'moving', title: 'Asphalt Season', icon: 'sun', time: 14, level: 'Beginner',
  tagline: 'Refineries make asphalt all year and roads are paved in summer. That gap explains the storage, the prices and the shape of every asphalt report.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'What asphalt is and which crude makes more of it', at: 0 }, { t: 'When demand peaks', at: 1 }, { t: 'Why crews stop in the cold', at: 1 }, { t: 'How storage bridges the seasons', at: 2 }, { t: 'What winter fill earns', at: 3 }, { t: 'Wholesale against retail', at: 4 }, { t: 'How road contracts share price risk', at: 5 }, { t: 'How to report a seasonal product', at: 6 }],
  steps: [
    { short: 'The bottom', tag: 'CONCEPT', views: [
      { name: 'Two barrels', tone: 'ok', title: 'Asphalt is what stays at the bottom of the barrel',
        body: ['Heat crude oil and the light parts boil off as gasoline, jet fuel and diesel. The heaviest part never boils. It is thick, black and sticky, and it holds the stones in a road together.', 'Heavy crude has more of this layer. A refinery that runs heavy Canadian crude has more bottom to deal with.'],
        callout: { k: 'know', t: 'A refinery has a choice. It can sell the bottom as asphalt, or heat it again in a coker to get more fuel. The better price wins.' },
        page: () => sheet('The heavier the crude, the thicker the bottom', 'Two barrels of crude, cut into products', split(bottoms, [['Light crude', 'Mostly fuel, with a thin bottom.'], ['Heavy crude', 'Less fuel and a thick bottom.'], ['The road', 'Asphalt is the glue. About 95% of a road’s weight is stone and sand.']]), 'Not to scale. Real cuts depend on the crude and the refinery.') },
    ] },
    { short: 'The season', tag: 'DATA', views: [
      { name: 'The hump', tone: 'ok', title: 'July uses twice as much asphalt as January',
        body: [`In 2025 the US used ${U25[0]} thousand barrels a day in January and ${U25[6]} thousand in July. By December it was back to ${U25[11]}.`, 'The shape repeats every year. Crews start in spring, work hard until October and stop when it gets cold.'],
        page: (w) => sheet('Demand climbs from April and drops after October', 'US asphalt and road oil supplied in 2025, thousand barrels a day', key(['', 'paving season'], ['g', 'cold months']) + columns({ w, h: 300, label: 'Asphalt demand by month', data: M.map((l, i) => ({ l: w > 500 ? l : l[0], v: U25[i], t: w > 500 ? `${U25[i]}` : '', tone: i > 2 && i < 10 ? '' : 'g', tip: `${l} 2025: ${U25[i]} thousand barrels a day` })) }), 'EIA, product supplied.') },
      { name: 'Why it stops', tone: 'ok', title: 'Cold asphalt goes stiff before it can be rolled flat',
        body: ['Asphalt arrives hot and has to be pressed while it is soft. On a cold day it stiffens too fast and the road comes out weak.', 'So road agencies write temperature limits into the rules. Ohio’s specification also stops some surface work after November 1, whatever the weather.'],
        page: () => sheet('Below 40°F, the top layer of a road has to wait', 'Lowest air temperature for surface paving, Ohio', split(thermo, [['50°F and up', 'All surface mixes, including polymer ones made for heavy traffic.'], ['40 to 50°F', 'Ordinary surface mix only.'], ['Below 40°F', 'No surface layers.']]), 'Ohio DOT specification 401.06, 2013 edition. Road temperature limits also apply. Check the current edition for a real job.') },
    ] },
    { short: 'The tanks', tag: 'DATA', views: [
      { name: 'Make and use', tone: 'ok', title: 'Refineries run level while demand goes up and down',
        body: ['Refineries run all year, so asphalt keeps coming out. In 2025 output stayed between 277 and 369 thousand barrels a day.', 'Demand moved between 224 and 497. In winter there is too much asphalt, and in summer there is too little.'],
        callout: { k: 'key', t: 'Where the gray line is on top, tanks fill. Where the blue line is on top, tanks drain.' },
        page: (w) => sheet('Too much in winter, too little in summer', 'US asphalt in 2025, thousand barrels a day', key(['kl', 'used'], ['kl g', 'made by refineries']) + lines({ w, h: 310, x: [0, 11], xt: M.map((m, i) => [i, m]).filter((_, i) => w > 500 || i % 2 === 0), y: [0, 600, [0, 200, 400, 600]], label: 'Asphalt used and made', series: [{ pts: U25.map((v, i) => [i, v]), area: 1 }, { pts: P25.map((v, i) => [i, v]), tone: 'g' }], tags: [{ x: 1, y: 299, t: 'tanks fill', dy: -14 }, { x: 7, y: 497, t: 'tanks drain', dy: -14 }], tip: (i) => `${M[i]}: used ${U25[i]}, made ${P25[i]}` }), 'EIA. Imports and exports fill the rest of the gap.') },
      { name: 'Fill and drain', tone: 'ok', title: 'The tanks breathe in all winter and out all summer',
        body: ['Stocks grew from 20.0 million barrels in October 2024 to 33.3 million in April 2025. By the next October they were down to 18.8 million.', 'Buying asphalt in the cold months to store it for spring has a name: winter fill.'],
        callout: { k: 'know', t: 'Asphalt is solid at room temperature. Storage tanks are heated, so keeping it costs money every day.' },
        page: (w) => sheet('Seven months of filling, then the paving season empties them', 'US asphalt in storage at month end, million barrels', key(['', 'filling'], ['g', 'draining']) + columns({ w, h: 300, fmt: (v) => `${v}`, label: 'Asphalt stocks by month', data: STK.map(([l, v], i) => ({ l: w > 500 ? l : l[0], v: +(v / 1000).toFixed(1), t: w > 500 || i === 0 || i === 6 || i === 12 ? num(v / 1000, 1) : '', tone: i < 7 ? '' : 'g', tip: `${l} ${i < 3 ? 2024 : 2025}: ${num(v / 1000, 1)} million barrels` })) }), 'EIA, October 2024 to October 2025.') },
    ] },
    { short: 'Winter fill', tag: 'NUMBERS', views: [
      { name: 'One ton', tone: 'ok', title: `Buy in January, sell in June, keep $${GAIN} a ton`,
        body: [`A terminal buys a ton for $${BUY} in January, when few people want it. Heating the tank and borrowing the money cost $${HOLD}. In June the ton sells for $${SELL}.`, `That leaves $${GAIN}. If the summer price reached only $${BUY + HOLD}, the terminal would earn nothing for the wait.`],
        callout: { k: 'warn', t: 'The profit is a bet on summer. A drop in crude or a wet spring can wipe it out.' },
        page: (w) => sheet('The summer price has to pay for the wait', 'One ton of asphalt, bought in January and sold in June', bridge({ w, h: 300, label: 'Winter fill result for one ton', steps: [{ l: 'Sell|in June', v: SELL, t: `$${SELL}`, total: 1, tone: 'g' }, { l: 'Buy|in January', v: -BUY, t: `−$${BUY}`, tone: 'bad' }, { l: 'Heat, money|5 months', v: -HOLD, t: `−$${HOLD}`, tone: 'bad' }, { l: 'Gain|per ton', v: GAIN, t: `$${GAIN}`, total: 1 }] }), 'Invented prices and costs.') },
    ] },
    { short: 'Who buys', tag: 'CONCEPT', views: [
      { name: 'Two markets', tone: 'ok', title: 'Wholesale sells to companies. Retail ends on a public road',
        body: ['Wholesale is bulk: a barge or a train moves asphalt from a refinery to another company’s terminal. Much of it is winter fill.', 'Retail is one truck at a time from the terminal rack. A paving contractor picks it up, and the final customer is usually a city, a county or a state.'],
        callout: { k: 'know', t: 'Retail here does not mean a gas station. It means truckloads, usually at a higher price per ton than bulk.' },
        page: () => sheet('The same asphalt is sold twice', 'From refinery to road', split(chain, [['Wholesale', 'Barge or train loads between companies. Busy in winter. Lower price per ton.'], ['Retail', 'One truck at a time. Busy from spring to fall. The price rises with paving demand.'], ['Who pays in the end', 'Usually a city, a county or a state.']]), 'General pattern. Some refiners sell straight to contractors.') },
    ] },
    { short: 'Shared risk', tag: 'NUMBERS', views: [
      { name: 'The 10% rule', tone: 'warn', title: 'A small price move is the contractor’s problem. A big one is shared',
        body: ['A contractor bids in winter and paves in summer. If asphalt jumps in between, the job can lose money. Many states adjust the payment using a published asphalt price.', `Ohio’s note ignores the first 10%. Say the price goes from $${BI} to $${PI} a ton, up 20%. The state covers the 10% above the line: $${num(adj(20))} on a ${num(TONS)}-ton job.`],
        callout: { k: 'key', t: 'It works both ways. If the price falls more than 10%, the contractor pays money back.' },
        page: (w) => sheet('Nothing happens inside the gray band', 'Payment adjustment on one paving job, by change in the asphalt price', lines({ w, h: 310, x: [-30, 30], xt: (w > 500 ? [-30, -20, -10, 0, 10, 20, 30] : [-30, -10, 10, 30]).map((v) => [v, `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%`]), y: [-8000, 8000, [-8000, -4000, 0, 4000, 8000]], fmt: (v) => (v ? `${v < 0 ? '−' : ''}$${num(Math.abs(v) / 1000)}K` : '$0'), xl: 'asphalt price when paving, against the price at bid', label: 'Payment adjustment by price change', zones: [{ a: -10, b: 10, t: 'no change' }], series: [{ pts: [-30, -20, -10, 0, 10, 20, 30].map((v) => [v, adj(v)]) }], tags: [{ x: 20, y: adj(20), t: `+$${num(adj(20))}`, dot: 1, side: 'end', dx: -10 }, { x: 25, y: 0, t: 'state pays', dy: 20 }, { x: -22, y: 0, t: 'contractor pays back', dy: -12 }], tip: (v) => `Price ${v > 0 ? '+' : ''}${v}%: adjustment ${adj(v) < 0 ? '−' : ''}$${num(Math.abs(adj(v)))}` }), `Invented job: ${num(TONS)} tons of mix with ${BIND}% asphalt. Rule from Ohio DOT proposal note 534, April 2018; amounts of $400 or less are not paid.`),
        data: [{ name: 'job', cols: ['bid_idx', 'pave_idx', 'binder_pct', 'tons'], rows: [[BI, PI, BIND, TONS]] }],
        main: 'SELECT\n  ROUND(100.0 * pave_idx / bid_idx\n    - 100, 1) AS change_pct,\n  ROUND(CASE\n    WHEN 1.0 * pave_idx / bid_idx > 1.1\n    THEN (1.0 * pave_idx / bid_idx - 1.1)\n    WHEN 1.0 * pave_idx / bid_idx < 0.9\n    THEN (1.0 * pave_idx / bid_idx - 0.9)\n    ELSE 0 END * bid_idx\n    * binder_pct / 100 * tons) AS pay_usd\nFROM job;', hl: [5, 6, 7, 8], result: { cols: ['change_pct', 'pay_usd'], rows: [[pct(PI, BI), adj(20)]] } },
    ] },
    { short: 'At your desk', tag: 'ROLE', views: [
      { name: 'The right month', tone: 'ok', title: `November fell ${Math.abs(MOM[10]).toFixed(0)}% and nothing went wrong`,
        body: [`Against October, November 2025 looks like a collapse: ${sign(MOM[10])}. Against November 2024 it is ${sign(YOY[10])}. Winter came, as it does every year.`, 'For a seasonal product, compare with the same month last year first. Then look for a cause.'],
        callout: { k: 'warn', t: 'Check the unit too. Asphalt is often sold in tons and reported in barrels. One short ton is about 5.5 barrels.' },
        page: (w) => { const c = (d) => columns({ w: half(w), h: 260, span: [-40, 45], fmt: (v) => `${num(v)}%`, label: 'Change in asphalt demand', data: d.map((v, i) => ({ l: M[i][0], v, t: i === 10 ? sign(v) : '', tone: i === 10 ? 'bad' : 'g', tip: `${M[i]} 2025: ${sign(v, 1)}` })) }); return sheet('One chart shows the weather, the other shows the business', 'Change in US asphalt demand by month, 2025', panels(['Against the month before', c(MOM)], ['Against the same month last year', c(YOY)]), 'Calculated from EIA monthly data. November is in red in both charts.'); },
        data: [{ name: 'demand', cols: ['yr', 'mo', 'kbd'], rows: [...U24.map((v, i) => [2024, i + 1, v]), ...U25.map((v, i) => [2025, i + 1, v])] }],
        main: 'WITH d AS (\n  SELECT yr, mo, kbd,\n    LAG(kbd) OVER (ORDER BY yr, mo)\n      AS last_month,\n    LAG(kbd, 12) OVER (ORDER BY yr, mo)\n      AS last_year\n  FROM demand)\nSELECT mo, kbd,\n  ROUND(100.0 * (kbd - last_month)\n    / last_month, 1) AS vs_month,\n  ROUND(100.0 * (kbd - last_year)\n    / last_year, 1) AS vs_year\nFROM d\nWHERE yr = 2025\nORDER BY mo;', hl: [3, 5], result: { cols: ['mo', 'kbd', 'vs_month', 'vs_year'], rows: U25.map((v, i) => [i + 1, v, MOM[i], YOY[i]]) } },
    ] },
  ],
};
