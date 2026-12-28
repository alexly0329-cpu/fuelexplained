import { LEGEND, art, flow, gantt, grid, hbars, key, lines, num, panels, pin, sheet, split, squares, stacks } from '../report.js';

// Core.
// The well economics and the order funnel are INVENTED. tests/lessons.test.mjs runs every query.
const half = (w) => (w > 500 ? (w - 28) / 2 : w);

const survey = art(320, 'Seismic survey: a truck sends sound down, layers reflect it to receivers, and a nearby well gives logs and cores', `<rect class="sky" width="440" height="70"/><rect class="soil" y="70" width="440" height="60"/><path class="lime" d="M0,130H440V176C330,170 280,140 220,140S110,170 0,176z"/><path class="shale" d="M0,176C110,170 160,140 220,140S330,170 440,176V226C330,220 280,188 220,188S110,220 0,226z"/><path class="sandr" d="M0,226C110,220 160,188 220,188S330,220 440,226V320H0z"/>
  <path class="thin" d="M336,26l22,-8 6,12 -22,8zM330,34l-18,8M366,18l18,-8"/><path class="wave" d="M340,40L300,66M348,42L330,68"/>
  <rect class="steel" x="52" y="50" width="44" height="16" rx="2"/><rect class="steel" x="96" y="55" width="16" height="11" rx="2"/><circle cx="62" cy="68" r="5" fill="var(--ink)"/><circle cx="86" cy="68" r="5" fill="var(--ink)"/><circle cx="104" cy="68" r="5" fill="var(--ink)"/>
  ${[176, 204, 232, 260].map((x) => `<path d="M${x},62h8l-4,10z" fill="var(--bad)"/>`).join('')}<path class="wave" d="M74,72L128,164L184,74M74,72L144,206L212,74M74,72L164,148L240,74"/>
  <path class="pipe" d="M392,70V262"/><path class="thin" d="M380,70L392,38L404,70"/><path d="M402,120l8,8 -10,8 14,8 -14,10 12,8 -10,8 16,10 -18,8 10,10 -6,10 12,8 -12,10 8,8" fill="none" stroke="var(--c1)" stroke-width="2"/>${[196, 214, 232, 250].map((y) => `<rect class="oil" x="366" y="${y}" width="15" height="12" rx="2"/>`).join('')}
  ${pin(300, 28, 1)}${pin(36, 52, 2)}${pin(426, 108, 3)}${pin(350, 224, 4)}`);

const rights = art(270, 'One piece of land with a surface owner and a different mineral owner below', `<rect class="sky" width="440" height="78"/><rect class="soil" y="78" width="440" height="52"/><rect class="shale" y="130" width="440" height="60"/><rect class="sandr" y="190" width="440" height="80"/><path class="oil" d="M120,214q100,-26 200,0t0,26t-200,0t0,-26z"/>
  <path class="paper edge" d="M70,78V50L92,34L114,50V78z"/><path class="thin" d="M0,130H440" style="stroke-dasharray:7 5;stroke-width:2"/><path class="thin" d="M250,78V62M262,78V58M274,78V62M286,78V58M298,78V62"/><path class="pipe" d="M200,78V216"/><path class="thin" d="M188,78L200,48L212,78"/>
  <text x="428" y="108" class="dk" text-anchor="end">surface estate</text><text x="428" y="160" class="dk" text-anchor="end">mineral estate</text>${pin(30, 104, 1)}${pin(30, 160, 2)}${pin(226, 60, 3)}`);

const DRY = 8, WIN = 22, ev = (p) => p * WIN - (1 - p) * DRY, ZERO = DRY / (DRY + WIN), PS = Array.from({ length: 11 }, (_, i) => i / 10);

const F = [['1 Quoted', 40, 312000], ['2 Ordered', 26, 208000], ['3 Loaded', 25, 199500], ['4 Invoiced', 21, 166000]];
const conv = F.map(([s, n], i) => [s, n, i ? +(100 * n / F[i - 1][1]).toFixed(1) : null, +(100 * n / F[0][1]).toFixed(1)]);

export default {
  id: 'finding', group: 'well', title: 'Finding It and Getting the Rights', icon: 'search', time: 14, level: 'Beginner',
  tagline: 'How a company narrows a whole basin to one drill site, who owns what is underground, and what a lease really promises.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'The words from frontier to field', at: 0 }, { t: 'How surveys narrow the search', at: 1 }, { t: 'How to weigh a risky well', at: 2 }, { t: 'Surface rights against mineral rights', at: 3 }, { t: 'What each lease term means', at: 4 }, { t: 'How to build a conversion funnel in SQL', at: 5 }],
  steps: [
    { short: 'Vocabulary', tag: 'CONCEPT', views: [
      { name: 'The ladder', tone: 'ok', title: 'Each word marks a drop in uncertainty',
        body: ['Exploration has its own ladder of names. A frontier is a region nobody has produced from. A prospect is a specific spot worth drilling, and the first well on it is a wildcat.', 'If the wildcat finds nothing worth producing it is a dry hole. If it works, development wells follow and the prospect becomes a field. A group of fields with the same geology is a play.'],
        page: () => sheet('From an unproven region to a producing field', 'The names a project carries as it becomes more certain', flow(['Before the first well', [['Frontier', 'no production in the region yet'], ['Prospect', 'a mapped spot worth testing'], ['Wildcat', 'the first well on the prospect']]], ['If the wildcat works', [['Development', 'more wells to outline and drain it'], ['Field', 'one producing accumulation'], ['Play', 'many fields with the same geology']]], ['If it does not', [['Dry hole', 'too little oil or gas to pay for finishing the well, so it is plugged', 'gap']]]), '') },
    ] },
    { short: 'Surveys', tag: 'METHOD', views: [
      { name: 'Four tools', tone: 'ok', title: 'Start wide and cheap, end narrow and costly',
        body: ['Satellites and gravity surveys cover whole basins for little money and show only broad shapes. Seismic surveys send sound into the ground and time the echoes, which draws the layers.', 'Only a well gives direct evidence. Instruments lowered into it record a log, and cores bring real rock to the surface. Where data is thin, geologists compare the area with a known field, called an analog.'],
        callout: { k: 'know', t: 'It is the order a good analyst works in too: profile the whole table first, then open the ten rows that look odd.' },
        page: () => sheet('Four ways to look underground before betting on a well', 'Not to scale', split(survey, [['Satellite and gravity', 'Whole basins. Finds broad shapes and dense or light rock.'], ['Seismic', 'Sound waves bounce off layers and return to receivers. Maps structure.'], ['Well logs', 'Instruments in a hole read rock, fluid and porosity by depth.'], ['Cores', 'Real rock samples. Slow and costly, and the most certain.']]), '') },
    ] },
    { short: 'The odds', tag: 'NUMBERS', views: [
      { name: 'Success rate', tone: 'ok', title: 'Better imaging turned a long shot into a fair bet',
        body: ['In 1973 about one exploration well in five found something worth producing. By 2012 it was 60 to 70%.', 'Three-dimensional seismic did much of that work. A higher hit rate lowers the cost of each barrel found, because fewer dry holes have to be paid for by the winners.'],
        page: (w) => sheet('Exploration success roughly tripled in four decades', 'Out of every ten exploration wells drilled, how many found commercial oil or gas', key(['', 'found oil or gas'], ['r1', 'upper end of the 2012 range'], ['g', 'dry hole']) + panels(...[['1973: about 2 in 10', 2, 2], ['2012: 6 to 7 in 10', 6, 7]].map(([h, lo, hi]) => [h, squares({ w: Math.min(half(w), 262), size: 48, label: h, items: Array.from({ length: 10 }, (_, i) => ({ tone: i < lo ? '' : i < hi ? 'r1' : 'g', tip: i < lo ? 'found oil or gas' : i < hi ? 'the range runs from 6 to 7' : 'dry hole' })) })])), '') },
      { name: 'Expected value', tone: 'ok', title: 'A well can be a good bet and still come up dry',
        body: [`Take an invented well: a dry hole loses $${DRY} million and a success earns $${WIN} million. Multiply each outcome by its chance and add them up. That is the expected value.`, `The bet breaks even at a ${Math.round(ZERO * 100)}% chance of success. Above that it is worth drilling many times over, even though any single well can fail.`],
        callout: { k: 'key', t: 'Judge the decision by what was known at the time. One bad result does not make it a bad decision.' },
        page: (w) => sheet(`This well is worth drilling above a ${Math.round(ZERO * 100)}% chance of success`, 'Expected value in $ million, by chance of success', lines({ w, h: 280, x: [0, 1], xt: [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => [v, `${v * 100}%`]), xl: 'chance of success', y: [-10, 25, [-10, 0, 10, 20]], fmt: (v) => (v < 0 ? '−' : '') + '$' + Math.abs(v), label: 'Expected value line', series: [{ pts: PS.map((p) => [p, ev(p)]) }], cuts: [{ x: ZERO, t: `break-even, ${Math.round(ZERO * 100)}%` }], tags: [{ x: 0.2, y: ev(0.2), t: '1973 odds: −$2.0M', dot: 1, tone: 'bad', dy: 26, dx: -8, side: w > 500 ? 'end' : 'middle' }, { x: 0.65, y: ev(0.65), t: '2012 odds: +$11.5M', dot: 1, dx: -70 }], tip: (p) => `${Math.round(p * 100)}% chance: expected value ${ev(p) < 0 ? '−' : ''}$${Math.abs(ev(p)).toFixed(1)}M` }), 'Invented dollar amounts. The success rates are for 1973 and 2012.') },
    ] },
    { short: 'Rights', tag: 'CONCEPT', views: [
      { name: 'Two estates', tone: 'ok', title: 'Owning the land may not include the oil',
        body: ['Land has two layers of ownership. The surface owner controls the ground you walk on. The mineral owner controls what is under it, and the two can be different people.', 'In the United States private people often own minerals and can lease them. In most other countries the state does.'],
        page: () => sheet('The farm and the oil under it can have different owners', 'One tract of land, split into two estates', split(rights, [['Surface estate', 'Farming, buildings and access. Paid for damage and use.'], ['Mineral estate', 'The right to explore and produce, or to lease that right.'], ['The operator', 'Leases the minerals, then agrees surface access.']]), '') },
      { name: 'Alberta', tone: 'ok', title: 'In Alberta most of the oil belongs to the Crown',
        body: ['The Alberta government says the Crown owns 81% of the province’s mineral rights. Companies such as GasExample Company lease them and pay royalties to the province.', 'The remaining 19% is freehold, held by private owners, companies, First Nations and the federal government.'],
        page: (w) => sheet('The province owns 81% of Alberta’s mineral rights', 'Share of mineral rights by owner', stacks({ w, bh: 54, label: 'Mineral ownership in Alberta', rows: [{ parts: [{ v: 81, t: '81%', n: 'Crown, managed by the province' }, { v: 19, t: '19%', n: w > 500 ? 'freehold and federal' : 'other', tone: 'g' }] }] }) + grid(['Question', 'United States, private land', 'Alberta, Crown land'], [['Who grants the lease', 'the mineral owner', 'the province, by public bidding'], ['Who is paid the royalty', 'the mineral owner', 'the province'], ['Royalty rate', 'often about 12 to 13%', 'set by law, moves with price']]), '') },
    ] },
    { short: 'The lease', tag: 'CONCEPT', views: [
      { name: 'Timeline', tone: 'ok', title: 'A lease is a clock with money attached',
        body: ['The company pays a bonus to sign. It then has a primary term, often a few years, to start drilling. Delay rentals keep the lease alive while nothing is drilled.', 'Once a well produces, the lease enters its secondary term and lasts as long as production pays. The mineral owner collects a royalty on every barrel.'],
        callout: { k: 'know', t: 'Fuel contracts use the same parts: a signing date, a term, a minimum to lift and an evergreen clause. Each one is a column you can check.' },
        page: (w) => sheet('No well by the end of the primary term, no lease', 'Example of a lease with a three-year primary term', gantt({ w, lw: 140, x: [0, 10], xt: [0, 2, 4, 6, 8, 10].map((v) => [v, w > 500 ? `year ${v}` : v]), label: 'Lease timeline', cuts: [{ x: 3, t: 'primary term ends' }], rows: [{ l: 'Bonus', a: 0, b: 0.12, t: 'paid once at signing' }, { l: 'Delay rentals', a: 0, b: 2.2, t: 'yearly', tone: 'g' }, { l: 'Primary term', a: 0, b: 3, t: 'time to drill', tone: 'g' }, { l: 'First well', a: 2.2, b: 2.7, t: 'drilled in time' }, { l: 'Secondary term', a: 2.7, b: 10, t: 'as long as it produces' }, { l: 'Royalty', a: 2.7, b: 10, t: 'a share of every barrel sold' }] }), 'Dates are invented.') },
      { name: 'Before drilling', tone: 'ok', title: 'Rights, spacing, permit, bond, then the rig',
        body: ['Regulators limit how close wells may sit, so that neighbors do not drain each other’s oil. If one tract is too small, several are pooled into a drilling unit and share the output.', 'The operator also needs a drilling permit and posts a bond, which pays for plugging the well if the company walks away.'],
        page: () => sheet('Four approvals stand between a lease and a rig', 'Typical order in the United States', flow(['Paperwork before the first foot is drilled', [['Lease', 'mineral rights, often won in public bidding'], ['Spacing unit', 'enough land for one well'], ['Permit', 'location, depth and casing plan'], ['Bond', 'money held to plug the well']]]), '') },
    ] },
    { short: 'At your desk', tag: 'ROLE', views: [
      { name: 'An order funnel', tone: 'warn', title: 'Prospects and orders lose volume at every stage',
        body: ['A basin narrows from prospects to producing wells. Fuel sales narrow from quotes to invoices. The report is the same: count each stage, then divide by the stage before it.', `In this invented month ${F[2][1]} orders were loaded and only ${F[3][1]} were invoiced. Those ${F[2][1] - F[3][1]} loads are fuel the customer already has and nobody has billed.`],
        callout: { k: 'key', t: 'Show both percentages. The step rate finds the broken stage; the overall rate tells the size of the loss.' },
        page: (w) => sheet(`${F[2][1] - F[3][1]} loads left the rack without an invoice`, 'One invented month of orders, by stage reached', panels(['Orders reaching each stage', hbars({ w: half(w), lw: 88, label: 'Funnel', rows: F.map(([l, v], i) => ({ l, v, t: String(v), tone: i === 3 ? 'bad' : i ? '' : 'g' })) })], ['Kept from the stage before', hbars({ w: half(w), lw: 88, label: 'Step conversion', max: 100, rows: conv.slice(1).map(([l, , s], i) => ({ l, v: s, t: `${num(s, 1)}%`, tone: i === 2 ? 'bad' : '' })) })]), 'Invented numbers. A quote that never became an order is a lost sale; a load without an invoice is unbilled revenue.'),
        data: [{ name: 'funnel', cols: ['stage', 'orders', 'gallons'], rows: F }],
        main: 'SELECT stage, orders,\n  ROUND(100.0 * orders / LAG(orders)\n    OVER (ORDER BY stage), 1) AS step_pct,\n  ROUND(100.0 * orders / FIRST_VALUE(orders)\n    OVER (ORDER BY stage), 1) AS overall_pct\nFROM funnel\nORDER BY stage;', hl: [2, 3, 4, 5], result: { cols: ['stage', 'orders', 'step_pct', 'overall_pct'], rows: conv } },
    ] },
  ],
};
