import { LEGEND, art, columns, flow, grid, hbars, key, num, panels, pin, sheet, split, stacks, tiles } from '../report.js';

// Core. Production by segment is for Q3 2026. The crude receipts in the last step are INVENTED. tests/lessons.test.mjs runs every query.
const half = (w) => (w > 500 ? (w - 28) / 2 : w);
const NOTE_BOE = 'Before royalties. MBOE/d = thousand barrels of oil equivalent a day.';

// A dome of rock layers with oil and gas trapped at the top.
const dome = (dy, h) => `M0,${190 + dy}C90,${186 + dy} 130,${90 + dy} 220,${90 + dy}S350,${186 + dy} 440,${190 + dy}V${h}H0z`;
const trap = art(330, 'Cross-section of a dome-shaped trap with the six parts of a petroleum system numbered', `<rect class="sky" width="440" height="52"/><rect class="soil" y="46" width="440" height="284"/>
  <path class="lime" d="${dome(-28, 330)}"/><path class="shale" d="${dome(0, 330)}"/><clipPath id="dome"><path d="${dome(34, 330)}"/></clipPath><path class="sandr" d="${dome(34, 330)}"/>
  <g clip-path="url(#dome)"><rect class="water" y="176" width="440" height="100" opacity=".85"/><rect class="oil" y="148" width="440" height="28"/><rect class="gas" y="120" width="440" height="28"/></g>
  <path class="src" d="M0,272C120,268 160,236 220,236S330,268 440,272V304C330,302 280,274 220,274S120,302 0,304z"/><path class="soil" d="M0,304C120,302 160,274 220,274S330,302 440,304V330H0z"/>
  <path class="hot" d="M60,322V310M110,320V306M330,320V306M380,322V310"/><path class="go" d="M92,262C110,236 128,212 146,190M140,196l7,-7 1,10M352,262C332,236 314,212 296,190M302,196l-7,-7 -1,10"/>
  <path class="pipe" d="M220,46V160"/><path class="thin" d="M206,46L220,14L234,46M211,34H229"/>
  <text x="248" y="139" class="dk" text-anchor="start">gas</text><text x="248" y="167" class="on" text-anchor="start">oil</text><text x="220" y="206" class="dk" text-anchor="middle">water</text>
  ${pin(30, 286, 1)}${pin(80, 312, 2)}${pin(104, 226, 3)}${pin(176, 162, 4)}${pin(150, 112, 5)}${pin(290, 106, 6)}`);

// Depth on the left, how much oil and gas the rock gives off on the right.
const windowArt = art(330, 'Depth column showing the oil window between about 2 and 5 kilometres and the gas window below it', `<rect class="lime" x="60" y="14" width="370" height="90"/><rect class="sandr" x="60" y="104" width="370" height="126"/><rect class="shale" x="60" y="230" width="370" height="86"/>
  <path class="oil" d="M60,92C80,100 250,128 262,164S90,222 60,240z" opacity=".88"/><path class="gas" d="M60,176C90,190 100,206 180,226S320,262 330,284S330,304 326,316H60z" opacity=".9"/>
  <path class="hot" d="M60,104H430M60,230H430" style="stroke-width:1.5;stroke-dasharray:5 4"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<text x="50" y="${19 + k * 42.5}" class="ax" text-anchor="end">${k} km</text>`).join('')}
  <text x="422" y="98" class="dk" text-anchor="end">about 60 °C</text><text x="422" y="224" class="dk" text-anchor="end">about 160 °C</text><text x="108" y="166" class="on" text-anchor="start">oil forms</text><text x="108" y="284" class="dk" text-anchor="start">gas forms</text>
  ${pin(400, 50, 1)}${pin(400, 158, 2)}${pin(400, 278, 3)}`);

// Three rocks under a lens. Dark blue = pore space.
const lens = (k, inner) => `<svg class="viz art" viewBox="0 0 200 150" role="img" aria-label="${k} seen up close"><clipPath id="l-${k}"><rect width="200" height="150" rx="6"/></clipPath><g clip-path="url(#l-${k})">${inner}</g></svg>`;
const sandLens = lens('Sandstone', `<rect class="water" width="200" height="150"/>${[0, 1, 2, 3, 4].flatMap((r) => [0, 1, 2, 3, 4, 5].map((c) => `<circle class="sandr edge" cx="${c * 42 + (r % 2) * 21 - 4}" cy="${r * 37 + 4}" r="20"/>`)).join('')}<path class="go" d="M6,148C28,128 22,104 44,94S60,60 84,56S106,30 130,22"/>`);
const limeLens = lens('Limestone', `<rect class="lime" width="200" height="150"/><path class="water edge" d="M20,30q22,-18 40,0t18,22t-34,16t-32,-18zM120,84q26,-14 48,2t2,34t-46,2zM96,22q14,-8 22,2t-8,14t-18,-6z"/><path d="M0,120L60,86L96,96L140,60L200,38" fill="none" stroke="var(--water)" stroke-width="7"/><path class="go" d="M4,118L60,86L96,96L140,60L196,40"/>`);
const shaleLens = lens('Shale', `<rect class="shale" width="200" height="150"/>${Array.from({ length: 11 }, (_, r) => `<path class="thin" opacity=".35" d="M${r % 2 * 14 - 10},${r * 14 + 4}h60m6,0h70m6,0h80"/>`).join('')}${[[24, 24], [70, 51], [122, 17], [160, 80], [48, 94], [104, 108], [176, 124], [20, 136], [142, 45]].map(([x, y]) => `<ellipse class="water" cx="${x}" cy="${y}" rx="5" ry="2.4"/>`).join('')}`);

const SEG = [['Oil sands', 833], ['Conventional', 120], ['Offshore', 70]], TOTAL = 1023.5;
const COST = [['Large US firms, 2026', 59, ''], ['All US firms, 2026', 66, ''], ['Small US firms, 2026', 68, ''], ['Heavy oil, 2015', 50, 'g', 'under $50'], ['Shale oil, 2015', 65, 'g'], ['Oil sands, 2015', 70, 'g']];

const R = [['Light sweet', 60000, 40.0, 0.4], ['Medium sour', 30000, 31.0, 1.8], ['Heavy sour', 90000, 21.0, 3.5]], sg = (a) => 141.5 / (131.5 + a), sum = (f) => R.reduce((a, r) => a + f(r), 0), bbl = sum((r) => r[1]);
const simple = +((sum((r) => r[2])) / 3).toFixed(1), blend = +(141.5 / (sum((r) => r[1] * sg(r[2])) / bbl) - 131.5).toFixed(1), sul = +(sum((r) => r[1] * sg(r[2]) * r[3]) / sum((r) => r[1] * sg(r[2]))).toFixed(2);

export default {
  id: 'origins', group: 'well', title: 'Where Oil and Gas Come From', icon: 'mountain', time: 14, level: 'Beginner',
  tagline: 'The rock story behind every barrel: what has to line up underground, why depth decides oil or gas, and why GasExample Company’s barrels are heavy.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'The six parts of a petroleum system', at: 0 }, { t: 'Why depth decides oil or gas', at: 1 }, { t: 'Porosity against permeability', at: 2 }, { t: 'What makes a resource unconventional', at: 3 }, { t: 'Why most GasExample Company barrels are heavy', at: 4 }, { t: 'How to average crude quality correctly', at: 5 }],
  steps: [
    { short: 'Six parts', tag: 'CONCEPT', views: [
      { name: 'The trap', tone: 'ok', title: 'Six things have to line up underground',
        body: ['Oil and gas start as tiny marine organisms buried in mud. For a conventional field to exist, six things must happen in the right order, and a missing one means a dry hole.', 'Oil and gas are lighter than water, so they rise through the rock until something stops them. That is why a trap fills with gas on top, oil under it and water at the bottom.'],
        callout: { k: 'key', t: 'Shale is the shortcut: the source rock is also the reservoir, so only the source and the heat have to be right.' },
        page: () => sheet('A conventional field needs all six parts at once', 'Cross-section of a dome trap, not to scale', split(trap, [['Source rock', 'Mud rich in dead plankton and algae.'], ['Maturation', 'Heat and time turn that matter into oil or gas.'], ['Migration', 'Oil and gas rise through cracks and pores.'], ['Reservoir', 'Porous rock that can hold and release them.'], ['Cap rock', 'A tight layer above that seals them in.'], ['Trap', 'A shape, such as a dome or fault, that stops the climb.']]), '') },
      { name: 'Two recipes', tone: 'ok', title: 'Conventional and shale use different recipes',
        body: ['A conventional well drills into a trap where nature already gathered the oil. A shale well drills into the source rock itself, where the oil never left.', 'That difference explains the cost profile you will meet later: shale has a lower risk of finding nothing, and a much higher bill for getting anything to flow.'],
        page: () => sheet('Shale skips four of the six parts and pays for it in the completion', 'Which parts of the system each type of field depends on', grid(['Part', 'Conventional field', 'Shale field'], [['Source rock', ['needed', 'yes'], ['needed', 'yes']], ['Maturation', ['needed', 'yes'], ['needed', 'yes']], ['Migration', ['needed', 'yes'], 'the oil stayed put'], ['Reservoir', ['needed', 'yes'], 'the source rock is the reservoir'], ['Cap rock', ['needed', 'yes'], 'the shale seals itself'], ['Trap', ['needed', 'yes'], 'not needed'], ['How it flows', 'often on its own pressure', 'only after fracturing']]), '') },
    ] },
    { short: 'Oil window', tag: 'NUMBERS', views: [
      { name: 'Depth', tone: 'ok', title: 'Depth decides whether you get oil or gas',
        body: ['Rock gets hotter as it is buried. Between roughly 60 and 160 °C, which is about 2 to 5 km down, buried organic matter turns into oil. Geologists call that band the oil window.', 'Deeper and hotter, the long molecules break into short ones and the rock makes gas. Shallower, the matter is still immature.'],
        callout: { k: 'know', t: 'A refinery does the same thing on purpose. Cracking uses heat to break long molecules into short ones, in seconds instead of millions of years.' },
        page: () => sheet('Oil forms at about 2 to 5 km; deeper rock makes gas', 'Width of each shape shows how much is made at that depth. Shape is illustrative', split(windowArt, [['Too shallow', 'The rock is too cool. Little forms besides surface methane.'], ['Oil window', 'About 60 to 160 °C. Most of the world’s oil formed here.'], ['Gas window', 'Hotter still. Oil breaks down into natural gas.']]), '') },
    ] },
    { short: 'Rock', tag: 'CONCEPT', views: [
      { name: 'Up close', tone: 'ok', title: 'Rock must hold oil and let it move',
        body: ['Porosity is the share of the rock that is empty space, so it says how much oil the rock can hold. Permeability says how well those spaces connect, so it says how fast the oil can leave.', 'Shale can have pores and still trap everything in them, because the pores do not connect. Fracturing supplies the missing connections.'],
        callout: { k: 'key', t: 'Porosity is storage. Permeability is flow. A good reservoir needs both.' },
        page: () => sheet('Sandstone lets oil through; shale holds it in place', 'Light blue is pore space, the blue line is a path the oil can follow', `<div class="panels three">${[[sandLens, 'Sandstone', 'Rounded grains leave connected gaps. High porosity and high permeability.'], [limeLens, 'Limestone', 'Holes and cracks dissolved by water. Quality varies a lot from place to place.'], [shaleLens, 'Shale', 'Flat clay plates with tiny, isolated pores. Almost no flow until it is fractured.']].map(([a, h, t]) => `<section>${a}<h5>${h}</h5><p>${t}</p></section>`).join('')}</div>`, 'Drawings are simplified.') },
    ] },
    { short: 'Resources', tag: 'CONCEPT', views: [
      { name: 'Types', tone: 'ok', title: 'Unconventional means the rock or the oil needs help',
        body: ['Conventional oil flows into a well. Everything else needs extra work: breaking the rock, heating the oil or draining water first.', 'The label moves with technology. By 2015, cheaper horizontal drilling and fracturing had turned shale from an unconventional resource into an ordinary one.'],
        page: () => sheet('Each resource has its own obstacle and its own fix', 'Main hydrocarbon resources beyond conventional fields', grid(['Resource', 'What gets in the way', 'What makes it flow'], [['Shale oil and gas', 'pores do not connect', 'horizontal wells and fracturing'], ['Tight gas', 'sandstone with very low permeability', 'fracturing'], ['Coalbed methane', 'gas held on the coal by water pressure', 'pump the water off first'], ['Heavy oil', 'too thick to flow well', 'heat, dilution or pumps'], [['Oil sands', ''], ['bitumen, nearly solid when cold', 'part'], ['mining, or steam through paired wells', 'part']], ['Methane hydrates', 'gas locked in ice', 'no commercial method yet']]), '') },
      { name: 'What it costs', tone: 'warn', title: 'Break-even prices are estimates with a date',
        body: ['In 2015, break-even prices were about $65 a barrel for shale, $70 for oil sands and under $50 for heavy oil.', 'In early 2026 US producers were asked what WTI price they need to drill a new well profitably. The average answer was $66, and large firms needed about $9 less than small ones.'],
        callout: { k: 'warn', t: 'Never put a 2015 break-even next to a 2026 price without saying so. Costs, technology and exchange rates all moved in between.' },
        page: (w) => sheet('US firms said they need about $66 a barrel to drill in 2026', 'WTI price needed to profitably drill or produce, US dollars a barrel', key(['', 'US producers, first quarter 2026'], ['g', 'estimates, 2015']) + hbars({ w, lw: 180, label: 'Break-even prices', rows: COST.map(([l, v, tone, t]) => ({ l, v, t: t || `$${v}`, tone })) }), 'The two sets are not measured the same way.') },
    ] },
    { short: 'GasExample', tag: 'CASE', views: [
      { name: 'What it produces', tone: 'ok', title: 'Four of every five GasExample Company barrels are oil sands',
        body: ['GasExample Company reported record output of 1,023.5 thousand barrels of oil equivalent a day in the third quarter of 2026. Oil sands made up 833 of that.', 'Bitumen is heavy and sour, so it sells at a discount to light crude. A company that also owns refineries able to run heavy crude can earn part of that discount back, which is why the refining and marketing side exists next to the wells.'],
        callout: { k: 'know', t: '“Oil equivalent” converts natural gas into barrels at 6 thousand cubic feet to 1 barrel. It is an energy conversion and says nothing about value.' },
        page: (w) => sheet('Oil sands are 81% of what GasExample Company produces', 'Upstream production, third quarter 2026, MBOE/d', tiles([['Total production', num(TOTAL, 1), 'a company record'], ['Oil sands', '833', `${Math.round(83300 / TOTAL)}% of the total`, 'hot'], ['Christina Lake', '381', 'thousand bbl/d of bitumen'], ['Foster Creek', '248', 'thousand bbl/d of bitumen']]) + stacks({ w, label: 'Production by segment', rows: [{ parts: SEG.map(([n, v], i) => ({ v, t: num(v), n, tone: i ? 'g' : '' })) }] }), NOTE_BOE) },
      { name: 'Field to pump', tone: 'ok', title: 'The rock at one end sets the job at the other',
        body: ['Follow one barrel. Bitumen comes up in Alberta, is thinned so that it can travel, moves by pipeline, is refined, and leaves an Ohio terminal as gasoline or diesel.', 'A Marketing Operations Data Analyst works at the last two boxes. The earlier boxes explain why cost, supply and product mix change underneath the numbers.'],
        page: () => sheet('One barrel, from Alberta rock to an Ohio invoice', 'The chain in general terms; no company data', flow(['Upstream and midstream', [['Oil sands', 'steam loosens bitumen'], ['Blend', 'diluent thins it for the pipe'], ['Pipeline', 'weeks in transit']]], ['Downstream', [['Refinery', 'Lima, Toledo, Superior'], ['Terminal', 'tank, additive, truck rack'], ['Customer', 'order, load, invoice, payment']]]), '') },
    ] },
    { short: 'At your desk', tag: 'ROLE', views: [
      { name: 'Average a blend', tone: 'warn', title: 'A blend is never the average of its labels',
        body: [`Three invented crude receipts arrive. Averaging the three API numbers gives ${simple}. The tank holds half heavy crude, so the real blend is ${blend}.`, 'API gravity also cannot be averaged directly, because it is an inverted scale. Convert to specific gravity, weight by barrels, then convert back.'],
        callout: { k: 'key', t: 'The same trap waits in your sales data: average price, average margin and average lead time all need weights.' },
        page: (w) => sheet(`The simple average says ${simple}° API; the tank says ${blend}°`, 'Three invented crude receipts', panels(['Barrels received, thousands', hbars({ w: half(w), lw: 96, label: 'Barrels by grade', rows: R.map((r) => ({ l: r[0], v: r[1] / 1000, t: num(r[1] / 1000), tone: 'g' })) })], ['API gravity of the blend', columns({ w: half(w), h: 190, label: 'Simple and weighted API', fmt: (v) => v, data: [{ l: 'simple average', v: simple, t: `${simple}°`, tone: 'bad' }, { l: 'weighted by barrels', v: blend, t: `${blend}°` }] })]), 'Invented numbers. API = 141.5 ÷ specific gravity − 131.5.'),
        data: [{ name: 'receipts', cols: ['grade', 'bbl', 'api', 'sulfur'], rows: R }],
        with: 'WITH g AS (\n  SELECT bbl, api, sulfur,\n         141.5 / (131.5 + api) AS sg\n  FROM receipts\n)\n',
        main: 'SELECT ROUND(AVG(api), 1) AS simple_api,\n       ROUND(141.5 / (SUM(bbl * sg) / SUM(bbl))\n             - 131.5, 1) AS blend_api,\n       ROUND(SUM(bbl * sg * sulfur)\n             / SUM(bbl * sg), 2) AS blend_sulfur\nFROM g;', hl: [3, 7, 8], result: { cols: ['simple_api', 'blend_api', 'blend_sulfur'], rows: [[simple, blend, sul]] } },
    ] },
  ],
};
