import { LEGEND, art, grid, hbars, num, panels, pin, sheet, split, stacks, tiles } from '../report.js';

// Core. Production figures are for Q3 2026.
// The casing-point costs and the steam table are INVENTED. tests/lessons.test.mjs runs every query.
const half = (w) => (w > 500 ? (w - 28) / 2 : w);

const rig = art(340, 'Drilling rig with mud flowing down the drill pipe and back up around it', `<rect class="sky" width="440" height="120"/><rect class="soil" y="120" width="440" height="70"/><rect class="lime" y="190" width="440" height="60"/><rect class="shale" y="250" width="440" height="90"/>
  <path class="thin" d="M178,120L206,16H234L262,120M186,90H254M192,66H248M199,42H241M186,90L248,66M254,90L192,66M192,66L241,42" style="stroke-width:2"/><rect class="steel" x="210" y="36" width="20" height="16" rx="2"/><rect class="steel" x="204" y="106" width="32" height="26" rx="2"/>
  <rect x="198" y="120" width="44" height="200" fill="var(--soil)" class="edge"/><rect x="198" y="132" width="44" height="188" fill="#b98d58"/><rect class="steel" x="212" y="52" width="16" height="256"/><path class="steel edge" d="M206,306H234L228,326L220,316L212,326z"/>
  <path class="go" d="M220,64V296M214,288l6,9 6,-9"/><path class="hot" d="M204,310V140M199,149l5,-9 5,9M236,310V140M231,149l5,-9 5,9"/>
  <path class="pipe" d="M236,132H310"/><rect class="edge" x="310" y="122" width="74" height="24" rx="3" fill="#b98d58"/><path class="pipe" d="M347,122V60H228"/>
  ${pin(160, 60, 1)}${pin(182, 220, 2)}${pin(252, 322, 3)}${pin(262, 220, 4)}${pin(182, 128, 5)}${pin(400, 134, 6)}`);

const casing = art(350, 'Casing strings set inside each other like a telescope, each cemented in place', `<rect class="sky" width="440" height="24"/><rect class="soil" y="24" width="440" height="50"/><rect class="water" y="74" width="440" height="36"/><rect class="soil" y="110" width="440" height="60"/><rect class="shale" y="170" width="440" height="104"/><rect class="sandr" y="274" width="440" height="76"/>
  ${[[150, 140, 62, 8], [166, 108, 138, 8], [182, 76, 226, 7], [197, 46, 330, 6]].map(([x, w, d, c]) => `<rect class="cement" x="${x - c}" y="24" width="${w + 2 * c}" height="${d - 16}"/><rect x="${x}" y="24" width="${w}" height="${d - 24}" fill="var(--card)"/><path d="M${x},24V${d}M${x + w},24V${d}" stroke="var(--steel)" stroke-width="4"/>`).join('')}
  ${[288, 304, 320].map((y) => `<path class="hot" d="M190,${y}H164M250,${y}H276"/>`).join('')}<path class="oil" d="M120,284q30,-8 42,20q-12,28 -42,20zM320,284q-30,-8 -42,20q12,28 42,20z" opacity=".85"/><path class="go" d="M220,322V44M213,53l7,-9 7,9"/>
  <text x="430" y="97" class="dk" text-anchor="end">fresh water</text><text x="430" y="226" class="dk" text-anchor="end">shale</text><text x="430" y="342" class="dk" text-anchor="end">reservoir</text>
  ${pin(128, 50, 1)}${pin(144, 124, 2)}${pin(160, 208, 3)}${pin(178, 256, 4)}${pin(300, 304, 5)}`);

const frac = art(300, 'A well turns sideways and is fractured in stages along the shale layer', `<rect class="sky" width="440" height="50"/><rect class="soil" y="50" width="440" height="60"/><rect class="lime" y="110" width="440" height="60"/><rect class="shale" y="170" width="440" height="80"/><rect class="soil" y="250" width="440" height="50"/><path class="thin" d="M58,50L72,14L86,50"/>
  <rect class="steel" x="104" y="34" width="36" height="16" rx="2"/><rect class="steel" x="146" y="34" width="36" height="16" rx="2"/><circle cx="112" cy="51" r="4" fill="var(--ink)"/><circle cx="132" cy="51" r="4" fill="var(--ink)"/><circle cx="154" cy="51" r="4" fill="var(--ink)"/><circle cx="174" cy="51" r="4" fill="var(--ink)"/>
  <path class="pipe" d="M72,50V160Q72,210 122,210H416" style="stroke-width:7"/>${[150, 196, 242, 288, 334, 380].map((x) => `<path class="go" style="stroke-width:2" d="M${x},206l-6,-14 5,-8 -4,-10M${x},206l8,-12 -2,-12M${x},214l-6,12 4,8 -5,12M${x},214l8,14 -3,14"/>`).join('')}
  ${pin(48, 110, 1)}${pin(92, 176, 2)}${pin(265, 190, 3)}${pin(206, 34, 4)}`);

const sagd = art(320, 'SAGD well pair: steam rises from the upper well, melted bitumen drains to the lower well', `<rect class="sky" width="440" height="50"/><rect class="soil" y="50" width="440" height="50"/><rect class="shale" y="100" width="440" height="44"/><rect class="oil" y="144" width="440" height="130" opacity=".82"/><rect class="lime" y="274" width="440" height="46"/>
  <path class="steam edge" d="M150,246C120,200 130,160 200,156H320C366,160 372,214 356,246z"/><path class="pipe" d="M70,50V170Q70,232 130,232H396" style="stroke:var(--bad);stroke-width:6"/><path class="pipe" d="M44,50V190Q44,258 112,258H396" style="stroke-width:6"/>
  ${[180, 230, 280, 330].map((x) => `<path class="hot" style="stroke-width:2" d="M${x},224V182M${x - 5},190l5,-8 5,8"/>`).join('')}${[206, 256, 306, 346].map((x) => `<path class="thin" d="M${x},206V250M${x - 4},242l4,8 4,-8" style="stroke:var(--oil);stroke-width:2.5"/>`).join('')}
  <rect class="steel" x="56" y="26" width="52" height="24" rx="2"/><path class="steam" d="M66,26q-6,-10 2,-16M84,26q-6,-10 2,-16" style="fill:none;stroke:var(--steel);stroke-width:2"/><rect class="steel" x="20" y="34" width="30" height="16" rx="2"/>
  <text x="430" y="126" class="dk" text-anchor="end">cap rock</text><text x="430" y="190" class="on" text-anchor="end">bitumen</text>${pin(124, 38, 1)}${pin(170, 172, 2)}${pin(138, 205, 3)}${pin(410, 262, 4)}`);

const PADS = [['Pad A', 60000, 30000], ['Pad B', 44000, 20000], ['Pad C', 18000, 4000]], sor = PADS.map(([p, s, b]) => [p, +(s / b).toFixed(2)]);
const avg = +(PADS.reduce((a, [, s, b]) => a + s / b, 0) / 3).toFixed(2), true_ = +(PADS.reduce((a, r) => a + r[1], 0) / PADS.reduce((a, r) => a + r[2], 0)).toFixed(2);
const OUT = [['Christina Lake', 381], ['Foster Creek', 248], ['Lloydminster', 131], ['Sunrise, other', 73]];

export default {
  id: 'drilling', group: 'well', title: 'Drill, Case, Complete', icon: 'tower', time: 16, level: 'Intermediate',
  tagline: 'How a hole in the ground becomes a producing well: mud, steel, cement, fracturing, and the steam-driven pairs that produce GasExample Company’s oil sands.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'What drilling mud does', at: 0 }, { t: 'Why casing is set in layers', at: 1 }, { t: 'How to decide at the casing point', at: 2 }, { t: 'What horizontal drilling and fracturing add', at: 3 }, { t: 'How SAGD works', at: 4 }, { t: 'Ratio of sums against average of ratios', at: 5 }],
  steps: [
    { short: 'The rig', tag: 'CONCEPT', views: [
      { name: 'Mud', tone: 'ok', title: 'The mud matters as much as the bit',
        body: ['A rotating pipe turns a bit at the bottom of the hole. Heavy fluid called mud is pumped down the inside of the pipe and returns up the outside.', 'Mud does three jobs. It cools the bit, it carries the broken rock to the surface, and its weight holds back the pressure in the rock.'],
        callout: { k: 'warn', t: 'If mud pressure falls below rock pressure, oil and gas push into the hole. A blowout preventer is the set of valves that shuts the well when that happens.' },
        page: () => sheet('Mud goes down the pipe and comes back carrying rock', 'Blue is mud going down, red is mud coming back with cuttings', split(rig, [['Derrick', 'Lifts and holds the pipe.'], ['Drill string', 'Steel pipe that turns the bit. New lengths are added as it deepens.'], ['Bit', 'Crushes or shears the rock.'], ['Returning mud', 'Brings the cuttings up.'], ['Blowout preventer', 'Valves that can seal the well in an emergency.'], ['Mud pit', 'Screens out the rock, then the mud is pumped again.']]), '') },
    ] },
    { short: 'Casing', tag: 'CONCEPT', views: [
      { name: 'Telescope', tone: 'ok', title: 'A finished well is a telescope of steel and cement',
        body: ['Drillers stop at planned depths, lower steel casing into the hole and pump cement around it. The next section is drilled through the middle with a smaller bit, so each string is narrower than the last.', 'The surface casing matters most to the public, because it separates the well from fresh groundwater.'],
        page: () => sheet('Each layer of casing protects what the hole has already passed', 'Widths exaggerated. Real wells are miles deep and inches wide', split(casing, [['Conductor casing', 'Keeps loose soil out of the hole.'], ['Surface casing', 'Runs below the fresh water and is cemented to the top.'], ['Intermediate casing', 'Used where a zone is unstable or under pressure.'], ['Production casing', 'Reaches the reservoir and carries the well’s output.'], ['Perforations', 'Small charges punch holes so that oil can enter.']]), '') },
    ] },
    { short: 'Casing point', tag: 'TRADE-OFF', views: [
      { name: 'Sunk cost', tone: 'warn', title: 'At the casing point, forget what you already spent',
        body: ['When the hole reaches its target, the partners look at the logs and choose. They can pay to complete the well, or plug it.', 'In this invented case $6 million is already spent. Completing costs $3 million more and should bring in $5 million. The well as a whole loses $4 million, and completing is still right, because stopping loses $6 million.'],
        callout: { k: 'key', t: 'Compare only the money you can still change: spend 3 to earn 5.' },
        page: (w) => sheet('Completing a disappointing well still beats walking away', 'Invented well, $ million. The first $6 million is gone either way', panels(['Final result of each choice', hbars({ w: half(w), lw: 110, label: 'Result of each choice', rows: [{ l: 'Plug it now', v: -6, t: '−$6M', tone: 'bad' }, { l: 'Complete it', v: -4, t: '−$4M' }] })], ['What the decision depends on', grid(['', 'Plug', 'Complete'], [['Already spent', '6', '6'], ['Still to spend', '0', '3'], ['Still to earn', '0', '5'], ['Difference from today', '0', ['+2', 'yes']]])]), 'Invented numbers. Real decisions also weigh risk, tax and the time value of money.') },
    ] },
    { short: 'Fracturing', tag: 'CONCEPT', views: [
      { name: 'Turn and crack', tone: 'ok', title: 'Turn sideways, then open the rock',
        body: ['Drillers can steer. A well can go straight down, turn, and run a mile or more inside one thin layer, touching far more rock than a vertical hole.', 'In shale the well is then fractured in stages. Water under high pressure opens cracks and sand grains hold them open once the pressure is released.'],
        page: (w) => sheet('One horizontal well can replace up to 30 vertical ones', 'Horizontal well fractured in stages, not to scale', split(frac, [['Vertical section', 'Cased and cemented past the fresh water.'], ['Kick-off and bend', 'The bit is steered from vertical to horizontal.'], ['Fractured stages', 'Cracks spread into the shale around each stage.'], ['Pump trucks', 'Supply the pressure for a few days, then leave.']]), '') },
      { name: 'What is in the fluid', tone: 'ok', title: 'Nearly all of the fluid is water and sand',
        body: ['A typical mix is 90% water, 9.5% sand and 0.5% chemicals. The chemicals reduce friction, limit scale and stop bacteria.', 'The volumes are large, so water supply and the disposal of water that returns are major costs and a common subject of regulation.'],
        page: (w) => sheet('Fracturing fluid is 99.5% water and sand', 'Typical mix by share of the fluid', stacks({ w, bh: 70, label: 'Fracturing fluid mix', rows: [{ parts: [{ v: 90, t: '90%', n: 'water', tone: '' }, { v: 9.5, t: '9.5%', n: 'sand', tone: 'r2' }, { v: 0.5, t: '0.5%', n: 'chemicals', tone: 'bad' }] }] }) + tiles([['Water', '90%', 'carries the pressure', 'hot'], ['Sand', '9.5%', 'props the cracks open'], ['Chemicals', '0.5%', 'the thin red line on the right', 'bad'], ['Vertical wells replaced', 'up to 30', 'by one horizontal well']]), '') },
    ] },
    { short: 'SAGD', tag: 'CASE', views: [
      { name: 'Steam pair', tone: 'ok', title: 'GasExample Company melts its oil out with paired wells',
        body: ['Bitumen is too thick to flow, and GasExample Company’s deposits are too deep to mine. Steam-assisted gravity drainage uses two horizontal wells, one a few metres above the other.', 'Steam from the upper well heats the sand. The bitumen thins and drains by gravity into the lower well, which pumps it up. Foster Creek was one of the first commercial projects to use the method, in 2001.'],
        callout: { k: 'know', t: 'Making steam burns natural gas, so gas prices are a cost of producing oil sands. <a href="#/gasprice/2">How Gas Is Bought and Priced, step 2</a> shows how fast that cost can change.' },
        page: () => sheet('Steam goes in the top well, bitumen comes out of the bottom one', 'Cross-section of one well pair, not to scale', split(sagd, [['Steam plant', 'Boils treated water, usually with natural gas.'], ['Steam chamber', 'Grows upward and outward as the sand heats.'], ['Injector well', 'The upper well, in red.'], ['Producer well', 'Collects the bitumen and hot water that drain down.']]), '') },
      { name: 'Where it comes from', tone: 'ok', title: 'Two sites supply three quarters of it',
        body: ['Christina Lake and Foster Creek together produced 629 thousand barrels a day in the third quarter of 2026, three quarters of the oil sands total.', 'That concentration is a supply risk worth knowing. Christina Lake had a planned turnaround in the same quarter, and Foster Creek had an unplanned outage in late May.'],
        page: (w) => sheet('Christina Lake and Foster Creek carry the oil sands business', 'Oil sands production, third quarter 2026, thousand barrels a day', hbars({ w, lw: 130, rh: 40, label: 'Oil sands production by asset', rows: OUT.map(([l, v], i) => ({ l, v, t: `${v} (${Math.round(v / 8.33)}%)`, tone: i < 2 ? '' : 'g' })) }), '“Sunrise, other” is the rest of the reported 833 total.') },
    ] },
    { short: 'At your desk', tag: 'ROLE', views: [
      { name: 'Ratio trap', tone: 'warn', title: 'Never average a column of ratios',
        body: [`The steam-oil ratio is barrels of steam used per barrel of oil. Averaging these three pads gives ${avg}. Total steam over total oil gives ${true_}.`, 'The small, inefficient pad counts as much as the big one in the plain average. Any ratio behaves this way: dollars per gallon, match rate, margin percent.'],
        callout: { k: 'key', t: 'Sum the top, sum the bottom, then divide. In Power BI that means a measure with DIVIDE, never the average of a calculated column.' },
        page: (w) => sheet(`The plain average overstates steam use by ${Math.round(100 * (avg / true_ - 1))}%`, 'Steam-oil ratio of three invented pads', panels(['By pad', hbars({ w: half(w), lw: 66, label: 'Ratio by pad', rows: sor.map(([l, v]) => ({ l, v, t: num(v, 2), tone: 'g' })) })], ['Two ways to total it', hbars({ w: half(w), lw: 118, label: 'Two totals', max: 4.5, rows: [{ l: 'Average of ratios', v: avg, t: num(avg, 2), tone: 'bad' }, { l: 'Ratio of sums', v: true_, t: num(true_, 2) }] })]), 'Invented numbers. A lower ratio means less water, gas and cost for each barrel.'),
        data: [{ name: 'pads', cols: ['pad', 'steam', 'oil'], rows: PADS }], alt: { name: 'DAX', code: 'SOR = DIVIDE(\n  SUM(pads[steam]), SUM(pads[oil])\n)' },
        main: 'SELECT\n  ROUND(AVG(1.0 * steam / oil), 2)\n    AS avg_of_ratios,\n  ROUND(1.0 * SUM(steam) / SUM(oil), 2)\n    AS ratio_of_sums\nFROM pads;', hl: [4, 5], result: { cols: ['avg_of_ratios', 'ratio_of_sums'], rows: [[avg, true_]] } },
    ] },
  ],
};
