import { LEGEND, art, columns, flow, gantt, hbars, key, lines, num, panels, pin, sheet, split, stacks } from '../report.js';

// Core.
// Bills, demand curves and invoices are INVENTED. tests/lessons.test.mjs runs every query.
const half = (w) => (w > 500 ? (w - 28) / 2 : w), c2 = (v) => `$${v.toFixed(2)}`;
const HH = [4.13, 4.19, 4.12, 3.42, 3.12, 3.02, 3.2, 2.91, 2.97, 3.19, 3.79, 4.26], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], TOP = [...HH].sort((a, b) => b - a);
const HEAT = [100, 92, 72, 44, 24, 15, 13, 13, 17, 34, 62, 90], PWR = [34, 32, 30, 30, 36, 48, 60, 60, 46, 36, 31, 33];
const USE = [14, 12, 9, 5, 2, 1, 1, 1, 1, 4, 8, 12], BILL = USE.map((u, i) => [i + 1, u, 15 + u * 9, +((15 + u * 9) / u).toFixed(2)]);
const INVG = [['A-1', 'Mcf', 3, 'USD', 1], ['A-2', 'GJ', 2.85, 'CAD', 1.4], ['A-3', 'MMBtu', 2.95, 'USD', 1], ['A-4', 'Mcf', 3.9, 'CAD', 1.4]], UN = { MMBtu: 1, Mcf: 1.037, GJ: 0.9478 }, NORM = INVG.map(([id, u, p, c, fx]) => [id, u, p, c, +(p / fx / UN[u]).toFixed(2)]);

const chain = art(300, 'Gas travels from the well through a processing plant, a compressor, underground storage and a city gate to homes', `<rect class="sky" width="440" height="170"/><rect class="soil" y="170" width="440" height="42"/><rect class="lime" y="212" width="440" height="88"/>
  <path class="gas" d="M196,262q38,-34 84,0q-40,20 -84,0z"/><path class="pipe" d="M26,196H400"/><path class="pipe" d="M238,196V248" style="stroke-width:3"/>
  <path class="thin" d="M18,170L34,118L50,170M24,150H44" style="stroke-width:2"/><path class="pipe" d="M34,170V196" style="stroke-width:3"/>
  <rect class="steel" x="84" y="112" width="18" height="58" rx="6"/><rect class="steel" x="108" y="92" width="16" height="78" rx="6"/><rect class="steel" x="130" y="136" width="34" height="34" rx="3"/><path class="pipe" d="M124,170V196" style="stroke-width:3"/>
  <rect class="edge" x="184" y="134" width="48" height="36" rx="3" style="fill:var(--card)"/><circle cx="208" cy="152" r="11" fill="none" stroke="var(--c1)" stroke-width="3"/><path class="go" d="M208,141v22M197,152h22" style="stroke-width:1.5"/>
  <path class="thin" d="M288,170V146h30v24M283,146h40" style="stroke-width:2.5"/><circle cx="303" cy="137" r="7" fill="none" stroke="var(--bad)" stroke-width="3"/><path class="pipe" d="M303,170V196" style="stroke-width:3"/>
  ${[352, 394].map((x) => `<path class="edge" d="M${x},170v-28l18,-16 18,16v28z" style="fill:var(--card)"/><rect x="${x + 13}" y="152" width="10" height="18" fill="var(--c1)"/>`).join('')}<path class="go" d="M44,226H176M168,219l9,7 -9,7"/>
  ${pin(34, 102, 1)}${pin(116, 76, 2)}${pin(208, 118, 3)}${pin(238, 284, 4)}${pin(303, 116, 5)}${pin(390, 110, 6)}`);
const ship = art(230, 'An LNG carrier with four round tanks between a liquefaction plant and an import terminal', `<rect class="sky" width="440" height="150"/><rect class="water" y="150" width="440" height="80"/><rect class="soil" y="140" width="78" height="90"/><rect class="soil" x="366" y="140" width="74" height="90"/>
  <rect class="steel" x="10" y="96" width="14" height="44" rx="4"/><rect class="steel" x="28" y="76" width="14" height="64" rx="4"/><rect class="steel" x="46" y="108" width="24" height="32" rx="3"/><rect class="steel" x="378" y="100" width="24" height="40" rx="3"/><rect class="steel" x="406" y="112" width="24" height="28" rx="3"/>
  ${[152, 190, 228, 266].map((x) => `<circle class="steam edge" cx="${x}" cy="130" r="18"/>`).join('')}<path class="edge" d="M118,134H326L310,172H138z" style="fill:var(--bad)"/><rect class="edge" x="292" y="98" width="26" height="36" rx="2" style="fill:var(--card)"/><path class="go" d="M120,200H320M312,193l9,7 -9,7"/>${pin(38, 58, 1)}${pin(209, 92, 2)}${pin(404, 82, 3)}`);

export default {
  id: 'natgas', group: 'well', title: 'Natural Gas', icon: 'flame', time: 18, level: 'Beginner',
  tagline: 'How raw gas becomes a clean fuel, how it reaches a burner, why its price has seasons, and how to compare prices quoted in different units and currencies.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'What a gas plant removes', at: 0 }, { t: 'The chain from well to city gate', at: 1 }, { t: 'Why gas is hard to move, and what LNG changes', at: 2 }, { t: 'Who burns gas in the United States', at: 3 }, { t: 'Why demand peaks twice a year', at: 4 }, { t: 'Why an average price can mislead', at: 5 }, { t: 'How to convert units before comparing', at: 6 }],
  steps: [
    { short: 'Clean it', tag: 'CONCEPT', views: [
      { name: 'Wet to dry', tone: 'ok', title: 'Raw gas is cleaned twice before it is sold',
        body: ['Gas leaves the well mixed with water, heavier hydrocarbons and impurities. Water and condensate drop out near the well. A processing plant then removes hydrogen sulfide and carbon dioxide, which corrode pipes.', 'Wet gas also carries natural gas liquids such as ethane and propane. They are worth more as separate products, so the plant takes them out and sells them.'],
        callout: { k: 'know', t: 'Refineries use a lot of natural gas for heat and for making hydrogen. When gas gets dearer, so does every gallon a refinery makes.' },
        page: (w) => sheet('Each step takes something out until only methane is left', 'From raw gas to pipeline gas', flow(['Processing', [['Raw gas', 'methane, liquids, water, impurities'], ['At the well', 'removes water and condensate'], ['At the plant', 'removes hydrogen sulfide and carbon dioxide'], ['Liquids recovery', 'separates ethane, propane, butane'], ['Dry gas', 'almost pure methane']]]) + `<h5>Carbon atoms in each molecule</h5>` + gantt({ w, lw: 150, rh: 28, x: [0, 19], xt: [0, 5, 10, 15].map((v) => [v, `${v}`]), label: 'Carbon atoms by product', rows: [['Methane', 1, 1, ''], ['Ethane', 2, 2, 'r2'], ['Propane, butane', 3, 4, 'r2'], ['Naphtha, gasoline', 4, 12, 'g'], ['Kerosene, jet', 12, 16, 'g'], ['Diesel', 15, 18, 'g']].map(([l, a, b, tone]) => ({ l, a: a - 0.5, b: b + 0.5, t: a === b ? `${a}` : `${a} to ${b}`, tone })) }), 'Real cuts overlap more than this.') },
    ] },
    { short: 'Move it', tag: 'CONCEPT', views: [
      { name: 'Well to burner', tone: 'ok', title: 'Gas travels under pressure and waits underground',
        body: ['Compressor stations keep the gas moving through large transmission pipelines. Power plants and factories connect to them directly. Everyone else is served by a utility, which takes over at the city gate.', 'Surplus gas goes underground in summer and comes back in winter. About 82% of US storage capacity is in old gas and oil fields, 10% in salt caverns and 8% in aquifers.'],
        page: (w) => sheet('The utility takes over at the city gate', 'From well to home', split(chain, [['Well', 'Raw gas is gathered in small pipes.'], ['Processing plant', 'Cleans the gas.'], ['Compressor station', 'Restores pressure along the line.'], ['Storage', 'Filled in summer, drawn down in winter.'], ['City gate', 'The utility meters the gas and adds a smell, so that leaks are noticed.'], ['Customer', 'A meter records what is used.']]) + '<h5>Where US gas is stored, share of capacity</h5>' + stacks({ w, bh: 24, label: 'Storage capacity by type', rows: [{ parts: [{ v: 82, t: '82%', n: 'depleted fields' }, { v: 10, t: '10%', n: 'salt', tone: 'r2' }, { v: 8, t: '8%', n: 'aquifer', tone: 'g' }] }] }), 'Storage shares at the end of 2024.') },
    ] },
    { short: 'LNG', tag: 'CONCEPT', views: [
      { name: 'Shrink it', tone: 'ok', title: 'Cooling makes gas about 600 times smaller',
        body: ['At normal pressure, gas takes roughly a thousand times more space than gasoline for the same energy. A pipeline solves that on land. For an ocean, gas is cooled to −260 °F until it becomes a liquid.', 'The United States now ships about 15 billion cubic feet a day this way, about a quarter of world LNG exports. That ties American gas prices to demand in Europe and Asia.'],
        callout: { k: 'know', t: 'Gas with no pipeline and no buyer is called stranded. When it comes up with oil, it may be flared, which means burned at the well for safety.' },
        page: (w) => sheet('US LNG exports grew by more than a quarter in one year', 'The LNG chain and US export volume', split(ship, [['Liquefy', 'Cool the gas to −260 °F.'], ['Ship', 'Carry it in insulated tanks.'], ['Regasify', 'Warm it and feed it into local pipelines.']], columns({ w: w > 500 ? 330 : w, h: 170, fmt: (v) => num(v), label: 'US LNG exports', data: [{ l: '2024', v: 11.9, t: '11.9', tone: 'g' }, { l: '2025', v: 15.1, t: '15.1' }] })), 'Exports in billion cubic feet a day. Cooling shrinks the gas about 600 times.') },
    ] },
    { short: 'Who uses it', tag: 'NUMBERS', views: [
      { name: 'Four sectors', tone: 'ok', title: 'Power plants burn more gas than homes and shops together',
        body: ['In 2025 electric power took 35.8 billion cubic feet a day and industry 23.6. Homes and commercial buildings together used 23.2.', 'Large users negotiate and hedge their price. Households cannot, and each one costs the utility a pipe, a meter and a bill, so they pay the most per unit.'],
        page: (w) => sheet('Electric power is the largest user of natural gas', 'US consumption in 2025, billion cubic feet a day', hbars({ w, lw: 130, rh: 40, label: 'Gas use by sector', rows: [['Electric power', 35.8, ''], ['Industry', 23.6, 'g'], ['Homes', 13.3, 'g'], ['Commercial', 9.9, 'g']].map(([l, v, tone]) => ({ l, v, t: num(v, 1), tone })) }), 'Exports and pipeline fuel are not shown.') },
    ] },
    { short: 'Two peaks', tag: 'NUMBERS', views: [
      { name: 'Heat and cooling', tone: 'ok', title: 'Homes peak in winter, power plants in summer',
        body: ['Heating pushes gas demand to its highest point in January. Air conditioning makes a second, lower peak in July and August, because gas plants supply much of the extra electricity.', 'Production stays almost level all year. Storage fills the gap between a flat supply and a demand curve with two peaks.'],
        page: (w) => { const tot = HEAT.map((v, i) => v + PWR[i]); return sheet('The summer peak comes from air conditioning', 'Shape of US gas demand through the year, index', key(['kl', 'total of both'], ['g kl', 'heating'], ['bad kl', 'power plants']) + lines({ w, h: 290, x: [1, 12], xt: MON.map((m, i) => [i + 1, w > 500 ? m : m[0]]), y: [0, 150, [0, 50, 100, 150]], label: 'Seasonal gas demand', series: [{ pts: tot.map((v, i) => [i + 1, v]), area: 1 }, { pts: HEAT.map((v, i) => [i + 1, v]), tone: 'g' }, { pts: PWR.map((v, i) => [i + 1, v]), tone: 'bad' }], tags: [{ x: 1, y: 134, t: 'winter peak', side: 'start', dx: 14 }, { x: 7.5, y: 73, t: 'summer peak', dy: -12 }], tip: (m) => `${MON[m - 1]}: heating ${HEAT[m - 1]}, power ${PWR[m - 1]}` }), 'Shape only. The index is invented.'); } },
      { name: 'Henry Hub', tone: 'ok', title: 'In 2025 gas was dearest in December and cheapest in August',
        body: ['Henry Hub in Louisiana is the benchmark for US gas. The 2025 average was $3.52 per million Btu, 56% above 2024.', 'RANK orders the months without sorting them out of the calendar. The winter months take the top places.'],
        page: (w) => sheet('November to March held the five highest prices of 2025', 'Henry Hub spot price, monthly average, $ per million Btu. The year average was $3.52', columns({ w, h: 280, fmt: (v) => `$${v}`, label: 'Henry Hub by month', data: HH.map((v, i) => ({ l: w > 500 ? MON[i] : MON[i][0], v, t: w > 500 ? c2(v) : '', tone: TOP.indexOf(v) < 5 ? '' : 'g', tip: `${MON[i]}: ${c2(v)}, rank ${TOP.indexOf(v) + 1}` })) }), 'Blue marks the five highest months.'),
        data: [{ name: 'hub', cols: ['mth', 'price'], rows: HH.map((v, i) => [i + 1, v]) }],
        main: 'SELECT mth, price,\n  RANK() OVER (ORDER BY price DESC)\n    AS price_rank\nFROM hub\nORDER BY mth;', hl: [2], result: { cols: ['mth', 'price', 'price_rank'], rows: HH.map((v, i) => [i + 1, v, TOP.indexOf(v) + 1]) } },
    ] },
    { short: 'A price puzzle', tag: 'PROBLEM', views: [
      { name: 'Fixed charges', tone: 'warn', title: 'Homes pay their highest price when they use the least',
        body: ['Official data show the residential price peaking in summer. Demand from power plants and storage is one reason. The bill itself is another.', 'This home pays $15 a month to be connected and $9 for each unit of gas. In July it uses one unit, so the average price is $24. In January the same rates give $10.07.'],
        callout: { k: 'key', t: 'Fuel data does this too. A freight minimum or a small-load fee makes low-volume customers look expensive per gallon. Split fixed and variable charges before you compare.' },
        page: (w) => sheet('The rate never changed; the average price more than doubled', 'One home, same tariff all year', panels(['Gas used, units a month', columns({ w: half(w), h: 230, label: 'Units used', data: BILL.map(([m, u]) => ({ l: MON[m - 1][0], v: u, tone: 'g', tip: `${MON[m - 1]}: ${u} units` })) })], ['Average price, $ a unit', columns({ w: half(w), h: 230, fmt: (v) => `$${num(v)}`, label: 'Average price per unit', data: BILL.map(([m, , , a]) => ({ l: MON[m - 1][0], v: a, tone: a > 20 ? 'bad' : '', tip: `${MON[m - 1]}: ${c2(a)} a unit` })) })]), 'Invented bill.'),
        data: [{ name: 'bill', cols: ['mth', 'units'], rows: BILL.map((r) => r.slice(0, 2)) }],
        main: 'SELECT mth, units,\n  15 + 9 * units AS bill,\n  ROUND((15 + 9.0 * units) / units, 2)\n    AS avg_price\nFROM bill\nORDER BY mth;', hl: [2, 3], result: { cols: ['mth', 'units', 'bill', 'avg_price'], rows: BILL } },
    ] },
    { short: 'At your desk', tag: 'ROLE', views: [
      { name: 'One unit, one currency', tone: 'warn', title: 'Four prices that cannot be compared until you convert them',
        body: ['Gas is sold by volume (Mcf) and by energy (MMBtu or gigajoule). A Canadian company sees both, in two currencies. Read as printed, invoice A-4 looks the most expensive.', `After conversion A-4 is ${c2(NORM[3][4])}, and A-3 costs more than any other. A small unit table holds the factors, so nobody types them into a formula.`],
        callout: { k: 'key', t: 'Do the same for fuel: gallons, barrels, liters and cubic meters, each with one row and one factor. A barrel is 42 US gallons.' },
        page: (w) => sheet('The highest printed price is not the highest price', 'Four gas invoices', panels(['As printed', hbars({ w: half(w), lw: 100, rh: 36, label: 'Printed prices', rows: NORM.map(([id, u, p, c]) => ({ l: `${id}, ${u}`, v: p, t: `${c === 'CAD' ? 'C' : 'US'}${c2(p)}`, tone: 'g' })) })], ['US$ per million Btu', hbars({ w: half(w), lw: 60, rh: 36, label: 'Converted prices', rows: NORM.map((r) => ({ l: r[0], v: r[4], t: c2(r[4]), tone: r[4] === Math.max(...NORM.map((x) => x[4])) ? '' : 'r2' })) })]), 'Invented invoices at C$1.40 per US$. One Mcf holds about 1.037 million Btu; one gigajoule is 0.9478 million Btu.'),
        data: [{ name: 'inv', cols: ['id', 'unit', 'price', 'cur', 'per_usd'], rows: INVG }, { name: 'units', cols: ['unit', 'mmbtu'], rows: Object.entries(UN) }],
        main: 'SELECT i.id, i.unit, i.price, i.cur,\n  ROUND(i.price / i.per_usd / u.mmbtu, 2)\n    AS usd_mmbtu\nFROM inv i\nJOIN units u ON u.unit = i.unit\nORDER BY i.id;', hl: [2, 5], result: { cols: ['id', 'unit', 'price', 'cur', 'usd_mmbtu'], rows: NORM } },
    ] },
  ],
};
