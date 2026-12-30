import { LEGEND, art, bridge, grid, hbars, key, lines, num, pin, sheet, split, stacks, tiles } from '../report.js';

// Core. 2026 volumes and percentages: EPA final rule ("Set 2", published April 1, 2026). RIN prices on June 4, 2026: EIA, Today in Energy, June 10, 2026.
// Refiner figures, the $1.50 RIN price and the loads are INVENTED. The Q3 margin figures are the ones used in crack.js. tests/lessons.test.mjs runs every query.
const STD = 0.155, FUEL = 100, OWED = FUEL * STD, ETH = 8, BIO = 1, HAVE = ETH * 1 + BIO * 1.5, SHORT = OWED - HAVE, PX = 1.5, JUNE = 2.37;
const c2 = (v) => `${v < 0 ? '−' : ''}$${num(Math.abs(v), 2)}`, r1 = (v) => +v.toFixed(1), r2 = (v) => +v.toFixed(2);
const WHO = [['Sells unblended', 0, 'bad'], ['Blends some', HAVE, ''], ['Blends extra', 18, 'g']].map(([n, have, tone]) => ({ n, need: r1(OWED - have), tone }));
const BENCH = r2(0.88 * 59.43 + 0.12 * 62.08), RINBBL = 14.4;
const LOAD = [['L1', 'E10', 8000, 0.1, 1, 'us'], ['L2', 'B20', 7500, 0.2, 1.5, 'us'], ['L3', 'B5', 8000, 0.05, 1.5, 'us'], ['L4', 'RBOB', 8000, 0, 1, 'customer'], ['L5', 'ULSD', 8000, 0, 1.5, 'nobody']];
const RINS = LOAD.map(([id, p, g, s, e]) => [id, p, g, Math.round(g * s * e)]);

// ---------- drawings ----------
// A RIN is always the same gold tag, in every picture.
const tag = (x, y, t = 'RIN') => `<g transform="translate(${x},${y})"><path class="edge" d="M0,11L11,0H46V22H11z" style="fill:#e2c25a"/><circle cx="11" cy="11" r="2.6" style="fill:#2b1218"/><text x="30" y="15.5" text-anchor="middle" style="fill:#2b1218;font-size:12px;font-weight:700">${t}</text></g>`;
const truck = (x, y, c) => `<g transform="translate(${x},${y})"><rect class="edge" x="0" y="4" width="62" height="26" rx="12" style="fill:${c}"/><path class="edge" d="M66,10h13l9,11v11H66z" style="fill:var(--card)"/><circle cx="14" cy="35" r="6"/><circle cx="29" cy="35" r="6"/><circle cx="76" cy="35" r="6"/></g>`;
const refinery = (x, y) => `<g transform="translate(${x},${y})"><rect class="steel" x="0" y="26" width="15" height="54" rx="6"/><rect class="steel" x="20" y="6" width="14" height="74" rx="6"/><rect class="steel" x="39" y="44" width="34" height="36" rx="3"/></g>`;
const lab = (x, y, t, a = 'middle', c = 'ax') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${t}</text>`;

const hundred = art(300, 'One hundred gallons drawn as dots. Fifteen and a half of them are blue: the renewable share that is owed', Array.from({ length: 100 }, (_, i) => {
  const x = 85 + (i % 10) * 30, y = 18 + Math.floor(i / 10) * 29, on = i < 15;
  return `<circle class="m ${on ? '' : 'g'}" cx="${x}" cy="${y}" r="11"/>${i === 15 ? `<path class="m" d="M${x},${y - 11}a11,11 0 0 0 0,22z"/>` : ''}`;
}).join(''));

const life = art(320, 'A renewable gallon is made with a RIN tag on it. The tag comes off when the fuel is blended. It is then handed to EPA or sold', `
  <rect class="soil" y="190" width="262" height="8"/>
  <path class="edge" d="M14,108q32,-28 64,0v82H14z" style="fill:var(--sandr)"/>${lab(46, 152, 'ethanol', 'middle', 'dk')}${tag(23, 58)}
  <path class="go" d="M90,152H128M120,145l9,7 -9,7"/>
  <rect class="steel" x="142" y="98" width="8" height="92"/><rect class="steel" x="142" y="94" width="104" height="8"/><path class="pipe" d="M190,102V136"/>${truck(154, 149, 'var(--c1)')}${tag(170, 50)}
  <path class="go" d="M232,58L306,46M297,41l10,5 -8,8M232,72L306,170M297,166l10,5 0,-11"/>
  <g transform="translate(328,14)"><path class="edge" d="M0,18L42,0L84,18z" style="fill:var(--card)"/><rect class="edge" x="4" y="18" width="76" height="8" style="fill:var(--card)"/>${[12, 29, 46, 63].map((x) => `<rect class="steel" x="${x}" y="26" width="8" height="28"/>`).join('')}<rect class="edge" x="0" y="54" width="84" height="7" style="fill:var(--card)"/></g>${lab(370, 96, 'handed in to EPA')}
  ${refinery(334, 116)}${lab(370, 216, 'or sold to a refiner')}
  ${pin(46, 220, 1)}${pin(193, 220, 2)}${pin(370, 240, 3)}
  ${lab(220, 292, 'The fuel gets burned. The tag gets counted.', 'middle', 'val')}`);

const lanes = art(300, 'Two refiners. The first blends ethanol and keeps the RIN. The second sells plain fuel and pays cash for a RIN', `
  <rect x="0" y="0" width="440" height="142" rx="8" style="fill:color-mix(in srgb,var(--c1) 9%,transparent)"/><rect x="0" y="156" width="440" height="142" rx="8" style="fill:color-mix(in srgb,var(--bad) 9%,transparent)"/>
  ${lab(14, 22, 'Blends it', 'start', 'val')}${refinery(20, 38)}<path class="go" d="M104,94H142M134,87l9,7 -9,7"/>
  <path class="edge" d="M150,60h56v58h-56z" style="fill:var(--sandr)"/>${lab(178, 86, 'add', 'middle', 'dk')}${lab(178, 102, 'ethanol', 'middle', 'dk')}<path class="go" d="M214,94H240M232,87l9,7 -9,7"/>${truck(248, 74, 'var(--c1)')}${tag(368, 82)}${lab(391, 124, 'keeps it')}
  ${lab(14, 178, 'Sells it plain', 'start', 'val')}${refinery(20, 194)}<path class="go" d="M104,250H142M134,243l9,7 -9,7"/>${truck(152, 230, 'var(--c0)')}
  <path class="hot" d="M258,242H350M341,235l9,7 -9,7"/><rect class="edge" x="276" y="206" width="52" height="26" rx="3" style="fill:var(--card)"/><text x="302" y="225" class="val" text-anchor="middle">cash</text>${tag(368, 231)}${lab(391, 273, 'buys it')}`);

// The four categories sit inside each other, so each row is cut from the one above it.
const nest = (w) => {
  const T = 26.81, H = 62, k = w / T, small = w < 500;
  const box = (x, v, row, cls, name, dark) => { const pw = v * k - 3, px = x * k; return `<g data-tip="${name}: ${v.toFixed(2)} billion RINs"><rect class="m ${cls}" x="${px.toFixed(1)}" y="${row * (H + 6)}" width="${pw.toFixed(1)}" height="${H}" rx="3"/>${pw > 70 ? `<text x="${(px + pw / 2).toFixed(1)}" y="${row * (H + 6) + 27}" class="in ${dark ? 'r1' : ''}" text-anchor="middle">${small ? name.replace('Biomass-based diesel', 'Bio diesels').replace('Mostly corn ethanol', 'Corn ethanol') : name}</text><text x="${(px + pw / 2).toFixed(1)}" y="${row * (H + 6) + 46}" class="in ${dark ? 'r1' : ''}" text-anchor="middle">${v.toFixed(2)}</text>` : ''}</g>`; };
  return `<svg class="viz" viewBox="0 0 ${w} 198" width="${w}" height="198" role="img" aria-label="Renewable fuel categories nested inside the 2026 total">${box(0, T, 0, 'g', 'Total renewable fuel', 1)}${box(0, 15.71, 1, 'r1', 'Mostly corn ethanol', 1)}${box(15.71, 11.1, 1, 'r3', 'Advanced')}${box(15.71, 9.07, 2, '', 'Biomass-based diesel')}${box(24.78, 1.36, 2, 'r2', 'Cellulosic')}${box(26.14, 0.67, 2, 'g', 'Other advanced')}</svg>`;
};

export default {
  id: 'rvos', group: 'moving', title: 'RVOs and RINs: Blend It or Buy It', icon: 'receipt', time: 14, level: 'Beginner',
  tagline: 'Every gallon of gasoline and diesel a refiner makes comes with a renewable fuel debt. This lesson shows who owes it, how it is paid and what it does to the margin.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'What an RVO is', at: 0 }, { t: 'What a RIN is and where it goes', at: 1 }, { t: 'Which fuels count toward the target', at: 2 }, { t: 'Why some refiners buy RINs', at: 3 }, { t: 'How to work out what a refiner still owes', at: 4 }, { t: 'Who gains when RIN prices rise', at: 5 }, { t: 'What RINs do to the refining margin', at: 6 }, { t: 'How to count the RINs on a load', at: 7 }],
  steps: [
    { short: 'The debt', tag: 'CONCEPT', views: [
      { name: 'The RVO', tone: 'ok', title: 'Make 100 gallons of fuel, owe 15.5 credits',
        body: ['US law requires some renewable fuel in the road fuel supply. Each year EPA turns the national target into a percentage. For 2026 it is 15.50%.', 'A company that refines or imports gasoline or diesel multiplies its gallons by that percentage. The answer is its renewable volume obligation, or RVO. The company is called an obligated party.'],
        callout: { k: 'key', t: 'RVO = what you owe. RIN = what you pay it with.' },
        page: () => sheet('The blue dots are what the refiner owes', '100 gallons of gasoline and diesel made in 2026', split(hundred, [['Your fuel', 'All 100 dots: petroleum gasoline and diesel you made or imported.'], ['Your debt', '15.5 blue dots: 100 × 15.50%.'], ['The unit', 'One credit is worth one gallon of ethanol.']]), 'Total renewable fuel standard for 2026, EPA final rule. Smaller standards for three kinds of fuel sit inside it.') },
    ] },
    { short: 'The credit', tag: 'CONCEPT', views: [
      { name: 'Life of a RIN', tone: 'ok', title: 'A RIN is a tag that comes off the fuel',
        body: ['RIN stands for renewable identification number. A producer makes a renewable gallon and a RIN is created with it, like a tag on a new shirt.', 'When the gallon is blended into road fuel, the tag comes off. From then on the RIN can be handed to EPA or sold by itself.'],
        callout: { k: 'know', t: 'A gallon of ethanol carries 1 RIN. A gallon of biodiesel carries 1.5, because it holds more energy.' },
        page: () => sheet('Follow the gold tag', 'One RIN from start to finish', split(life, [['Born', 'Made together with a gallon of renewable fuel.'], ['Comes off', 'The fuel is blended and the tag is now separate.'], ['Used once', 'Handed in to cover an RVO, or sold to someone who will.']]), 'Simplified. An obligated party can also take the tag off when it buys the renewable fuel.') },
    ] },
    { short: 'The target', tag: 'NUMBERS', views: [
      { name: '2026', tone: 'ok', title: 'The 2026 target is 26.81 billion RINs, in boxes inside boxes',
        body: ['Read the picture from the top. The full bar is everything. Below it, 11.10 billion must be “advanced” fuel with lower emissions. Most of that must be biodiesel or renewable diesel.', 'The rest, 15.71 billion, can be any renewable fuel. In practice it is mostly corn ethanol.'],
        callout: { k: 'warn', t: 'Some small refineries are excused, and the target was raised to make up for part of that. In October 2026 EPA proposed changing that part again, so check for a newer number before you quote this one.' },
        page: (w) => sheet('Each row is a slice of the row above', 'Renewable fuel required in 2026, billion RINs', nest(w) + grid(['Code on the RIN', 'Fuel', 'Counts toward'], [['D6', 'corn ethanol', 'total only'], ['D4', 'biodiesel, renewable diesel', 'diesel, advanced and total'], ['D3', 'fuel from waste and plant fiber', 'cellulosic, advanced and total'], ['D5', 'other advanced fuel', 'advanced and total']]), 'EPA final rule, April 2026, including the volume added for past exemptions. D7, cellulosic diesel, is left out.') },
    ] },
    { short: 'Blend or buy', tag: 'TRADE-OFF', views: [
      { name: 'Two refiners', tone: 'ok', title: 'Both refiners end up with a RIN. One paid cash for it',
        body: ['Ethanol is usually added at the terminal, as the truck loads. A refiner that owns that step gets the tag with the ethanol.', 'A refiner that sells plain fuel to someone else never touches the ethanol. The buyer blends it and keeps the tag, so the refiner has to buy one.'],
        callout: { k: 'key', t: '“Blend it or not” is really a question of who holds the RIN at the end.' },
        page: () => sheet('Blending earns the tag, and not blending means buying it', 'Two ways to cover the same debt', split(lanes, [['Blend it', 'You need ethanol and a terminal to add it at. Your risk is the price of ethanol.'], ['Buy the RIN', 'You need cash. Your risk is the price of RINs.'], ['In real life', 'Most refiners do some of each.']]), '') },
    ] },
    { short: 'The math', tag: 'NUMBERS', views: [
      { name: 'What is still owed', tone: 'warn', title: `This refiner is ${num(SHORT, 1)} million RINs short, a ${c2(SHORT * PX).replace('.00', '')} million bill`,
        body: [`It made ${FUEL} million gallons, so it owes ${OWED} million RINs. It blended ${ETH} million gallons of ethanol and ${BIO} million of biodiesel.`, `That gives ${ETH} + ${BIO * 1.5} = ${HAVE} million RINs. It must buy the other ${num(SHORT, 1)} million. At ${c2(PX)} each, that costs ${c2(SHORT * PX)} million.`],
        callout: { k: 'know', t: `Spread over all ${FUEL} million gallons, the bill is ${num(SHORT * PX, 0)} cents a gallon.` },
        page: (w) => sheet('The red part has to be bought', 'What one refiner owes and what it has, million RINs', stacks({ w, lw: 80, bh: 46, label: 'RINs owed and covered', rows: [{ l: 'Owes', parts: [{ v: OWED, t: `${OWED}`, n: `${FUEL} × 15.50%`, tone: 'g' }] }, { l: 'Has', parts: [{ v: ETH, t: `${ETH}`, n: 'from ethanol', tone: '' }, { v: 1.5, t: '1.5', n: 'biodiesel', tone: 'r3' }, { v: SHORT, t: `${num(SHORT, 1)} short`, n: 'buy these', tone: 'bad' }] }] }) + tiles([['Owes', `${OWED}M`, 'gallons × 15.50%'], ['Has', `${HAVE}M`, 'from blending'], ['Short', `${num(SHORT, 1)}M`, 'owes minus has', 'bad'], ['Bill', `$${num(SHORT * PX)}M`, `at ${c2(PX)} a RIN`, 'bad']]), 'Invented refiner and RIN price. It counts the total only; a real check repeats this for each kind of fuel.'),
        data: [{ name: 'refiner', cols: ['fuel_mgal', 'std', 'ethanol', 'biodiesel', 'rin_usd'], rows: [[FUEL, STD, ETH, BIO, PX]] }],
        main: 'WITH r AS (\n  SELECT rin_usd,\n    fuel_mgal * std AS owes,\n    ethanol * 1.0\n      + biodiesel * 1.5 AS has\n  FROM refiner)\nSELECT ROUND(owes, 1) AS owes, has,\n  ROUND(owes - has, 1) AS short,\n  ROUND((owes - has) * rin_usd, 1)\n    AS bill_musd\nFROM r;', hl: [3, 4, 5, 9], result: { cols: ['owes', 'has', 'short', 'bill_musd'], rows: [[OWED, HAVE, SHORT, r1(SHORT * PX)]] } },
    ] },
    { short: 'Price swings', tag: 'NUMBERS', views: [
      { name: 'Who gains', tone: 'warn', title: 'When RINs get expensive, one refiner pays and another gets paid',
        body: ['Three refiners make the same 100 million gallons and owe the same 15.5 million RINs. Only their blending differs.', `On June 4, 2026 an ethanol RIN traded at ${c2(JUNE)}. At that price the refiner that sells unblended pays $${num(WHO[0].need * JUNE, 1)} million. The one that blends more than it owes sells its spare RINs for $${num(-WHO[2].need * JUNE, 1)} million.`],
        callout: { k: 'key', t: 'The steeper the line, the more a refiner depends on the RIN price.' },
        page: (w) => sheet('Less blending makes a steeper line', 'Yearly RIN bill for three refiners, $ million', lines({ w, h: 310, x: [0, 2.5], xt: (w > 500 ? [0, 0.5, 1, 1.5, 2, 2.5] : [0, 1, 2]).map((v) => [v, c2(v)]), y: [-10, 40, [-10, 0, 10, 20, 30, 40]], fmt: (v) => `${v < 0 ? '−' : ''}$${Math.abs(v)}`, xl: 'price of one RIN', label: 'RIN bill by RIN price', series: WHO.map((r) => ({ pts: [0, 0.5, 1, 1.5, 2, 2.5].map((p) => [p, p * r.need]), tone: r.tone })), cuts: [{ x: JUNE, t: `June 4, 2026: ${c2(JUNE)}`, side: 'end' }], tags: [{ x: 1.25, y: 19.4, t: WHO[0].n, side: 'end', dx: -8 }, { x: 2.25, y: 13.5, t: WHO[1].n, side: 'end', dy: -10 }, { x: 1.25, y: -3.1, t: WHO[2].n, side: 'end', dy: 22 }], tip: (p) => WHO.map((r) => `${r.n}: ${r.need * p < 0 ? 'earns' : 'pays'} $${num(Math.abs(r.need * p), 1)}M`).join(' · ') }), `Invented refiners that owe 15.5 million RINs and hold 0, ${HAVE} and 18 million. The June 4 price is the ethanol (D6) RIN reported by EIA.`) },
    ] },
    { short: 'The margin', tag: 'CASE', views: [
      { name: 'Q3 2026', tone: 'ok', title: `RINs took ${c2(RINBBL)} out of a ${c2(BENCH)} margin`,
        body: ['The crack spread says what a barrel of fuel is worth above the crude. It does not include the renewable debt, so companies often show it with RINs taken off.', `In GasExample Company’s third-quarter benchmark, RINs came to ${c2(RINBBL)} a barrel. That is about ${Math.round((100 * RINBBL) / BENCH)}% of the spread.`],
        callout: { k: 'warn', t: 'Refiners get at least part of this back, because RIN costs also push up the price of fuel. How much they get back is disputed, so do not call the whole bar a loss.' },
        page: (w) => sheet('About a quarter of the spread goes to RINs', 'Benchmark refining margin, third quarter of 2026, US$ a barrel', bridge({ w, h: 300, label: 'Margin before and after RINs', steps: [{ l: 'Crack spread|before RINs', v: BENCH, t: c2(BENCH), total: 1, tone: 'g' }, { l: 'RINs|', v: -RINBBL, t: `−${c2(RINBBL)}`, tone: 'bad' }, { l: 'What is left|to run on', v: r2(BENCH - RINBBL), t: c2(BENCH - RINBBL), total: 1 }] }), 'Same benchmark as <a href="#/crack/6">The Crack Spread, step 6</a>: 88% Chicago 3-2-1 and 12% Group 3.') },
    ] },
    { short: 'At your desk', tag: 'ROLE', views: [
      { name: 'RINs by load', tone: 'ok', title: 'Five similar loads carry very different numbers of RINs',
        body: ['For each load, multiply three things: gallons, the renewable share and RINs per renewable gallon. B20 is 20% biodiesel, so 7,500 gallons carry 2,250 RINs.', 'The RBOB load shows zero because the customer adds the ethanol. The customer gets those RINs too.'],
        callout: { k: 'key', t: 'Keep a column for who blended the load. Without it, a report can count RINs the company never had.' },
        page: (w) => sheet('One B20 truck earns almost three times as many RINs as one E10 truck', 'RINs from five truckloads', hbars({ w, lw: 170, rh: 42, label: 'RINs by load', rows: RINS.map(([id, p, g, r]) => ({ l: w > 500 ? `${p}, ${num(g)} gal` : p, v: r, t: num(r), tone: r ? '' : 'g', tip: `${id}: ${num(g)} gallons of ${p} = ${num(r)} RINs` })) }) + grid(['Load', 'Renewable share', 'RINs per gallon', 'Who blended'], LOAD.map(([, p, , s, e, b]) => [p, s ? `${s * 100}%` : 'none', s ? `${e}` : '–', b])), 'Invented loads. E10 is 10% ethanol; B5 and B20 are 5% and 20% biodiesel; RBOB is gasoline before ethanol.'),
        data: [{ name: 'loads', cols: ['id', 'product', 'gallons', 'share', 'rins_per_gal', 'blended_by'], rows: LOAD }],
        main: "SELECT id, product, gallons,\n  CASE WHEN blended_by = 'us'\n    THEN CAST(ROUND(gallons * share\n      * rins_per_gal) AS INTEGER)\n    ELSE 0 END AS rins\nFROM loads\nORDER BY id;", hl: [2, 3, 4], result: { cols: ['id', 'product', 'gallons', 'rins'], rows: RINS } },
    ] },
  ],
};
