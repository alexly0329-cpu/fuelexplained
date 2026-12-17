import { list, table } from './cards.js';

// Core. Contract terms, contract types, exchanges vs OTC, clearing, margin, positions, mark-to-market and manipulation follow FERC's 2024 Energy Primer (ch. 5 and 6).
// Hedging vs speculation and basis risk follow the "Hedging, Risk, and Bad Behavior" session of the GDS Electricity Markets Bootcamp agenda, applied to diesel.
// The NYMEX ULSD contract size (42,000 gallons) is CME's. Every price in the hedge example is ILLUSTRATIVE.
const SIZE = 42000;
const MAR = { fut: 2.40, rack: 2.45 }, JUN = { fut: 2.70, rack: 2.81 }, SALE = 2.55;
const r2 = (v) => Math.round(v * 100) / 100;
const usd = (v) => `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`;
const sgn = (v) => `${v < 0 ? '-' : '+'}$${Math.abs(v).toFixed(2)}`;
const planned = (SALE - MAR.rack) * SIZE;            // 4,200
const physical = (SALE - JUN.rack) * SIZE;           // -10,920
const futGain = (JUN.fut - MAR.fut) * SIZE;          // 12,600
const net = physical + futGain;                      // 1,680
const basisMar = r2(MAR.rack - MAR.fut), basisJun = r2(JUN.rack - JUN.fut), basisChg = r2(basisJun - basisMar);

export default {
  id: 'hedging', group: 'moving', title: 'Contracts, Hedging and Risk', icon: 'scale', time: 14, level: 'Intermediate',
  tagline: 'What every fuel contract specifies, the four contract types, how a marketer hedges a fixed-price sale, the basis risk left over, and why trade data is a compliance matter.',
  stats: [
    { id: 'qty', label: 'One ULSD contract', icon: 'droplet' }, { id: 'gain', label: 'Futures gain (illustr.)', icon: 'chart' },
    { id: 'net', label: 'Net margin (illustr.)', icon: 'receipt' }, { id: 'basis', label: 'Basis change', icon: 'pin' },
  ],
  legend: [['#7c63d0', 'paper (financial)'], ['#c2793a', 'diesel (physical)'], ['#2a9d8f', 'customer contract']],
  learn: [
    { t: 'The five things every contract specifies', at: 0 }, { t: 'Forwards, swaps, futures and options', at: 1 },
    { t: 'Exchange, clearing and margin versus OTC', at: 2 }, { t: 'How a futures hedge protects a fixed-price sale', at: 3 },
    { t: 'What basis risk is and how to report it', at: 4 }, { t: 'Long, short, mark-to-market and rolling', at: 5 },
    { t: 'Which trading practices break the rules', at: 6 },
  ],
  build(s) {
    s.floor(10, 10, 'cream');
    s.box('mkt', 3.6, 3.6, 0, 2.0, 2.0, 1.2, 'white', { label: { t: 'marketer', icon: 'file' } });
    s.box('cust', 7.4, 6.6, 0, 1.8, 1.4, 0.9, 'green', { label: { t: 'fleet customer', icon: 'truck' } });
    s.box('rack', 7.6, 1.2, 0, 1.6, 1.6, 1.0, 'orange', { from: 3, label: { t: 'Ohio rack', icon: 'gauge' } });
    s.box('exch', 0.6, 1.0, 0, 1.8, 1.8, 1.4, 'violet', { from: 1, label: { t: 'exchange + clearing', icon: 'scale' } });
    s.box('otc', 0.8, 6.8, 0, 1.6, 1.4, 0.8, 'cream', { from: 2, label: { t: 'OTC counterparty', icon: 'link' } });
    s.flow('f-sale', [[5.6, 5.0, 0.05], [7.4, 7.0, 0.05]], 'invoice', { from: 0 });
    s.flow('f-fut', [[3.6, 3.8, 0.05], [2.4, 2.2, 0.05]], 'data', { from: 1 });
    s.flow('f-otc', [[3.8, 5.6, 0.05], [2.4, 7.2, 0.05]], 'data', { from: 2, until: 2 });
    s.flow('f-rack', [[7.6, 2.4, 0.05], [5.6, 4.0, 0.05]], 'diesel', { pipe: true, from: 3 });
    s.card('fields', 'WHAT A CONTRACT SPECIFIES (FERC)', table(['field', 'example'], [['product', 'ULSD'], ['location', 'Ohio terminal'], ['timeframe', 'trade / delivery / settle'], ['quantity', '42,000 gal'], ['price', 'fixed $2.55, or index + adder']], { cols: [12, 92], y0: 34, rowH: 20, W: 292 }), { w: 300, h: 150, from: 0, until: 0 });
    s.card('types', 'FOUR CONTRACT TYPES', table(['type', 'settles by', 'trades'], [['physical forward', 'delivery', 'OTC'], ['swap', 'cash', 'OTC/cleared'], ['futures', 'delivery/cash', 'exchange'], ['option', 'right only', 'both']], { cols: [12, 120, 214], y0: 34, rowH: 22, W: 292 }), { w: 300, h: 140, from: 1, until: 1 });
    s.card('venue', 'EXCHANGE vs OTC', table(['', 'exchange', 'OTC'], [['terms', 'standard', 'tailored'], ['counterparty', 'clearinghouse', 'known company'], ['collateral', 'margin', 'credit terms'], ['price', 'public', 'private']], { cols: [12, 110, 210], y0: 34, rowH: 22, W: 292 }), { w: 300, h: 140, from: 2, until: 2 });
    s.card('hedge', 'HEDGED SALE · ILLUSTRATIVE', table(['line', '$/gal', 'total'], [
      ['planned margin', sgn(SALE - MAR.rack), usd(planned)], ['physical in June', sgn(SALE - JUN.rack), usd(physical)],
      ['futures gain', sgn(JUN.fut - MAR.fut), usd(futGain)], ['net result', sgn(r2((SALE - JUN.rack) + (JUN.fut - MAR.fut))), usd(net)],
    ], { cols: [12, 140, 210], y0: 34, rowH: 22, hl: 3, W: 292 }), { w: 300, h: 140, from: 3, until: 3 });
    s.card('basis', 'BASIS = LOCAL - FUTURES · ILLUSTR.', table(['month', 'futures', 'Ohio rack', 'basis'], [
      ['March', `$${MAR.fut.toFixed(2)}`, `$${MAR.rack.toFixed(2)}`, sgn(basisMar)], ['June', `$${JUN.fut.toFixed(2)}`, `$${JUN.rack.toFixed(2)}`, sgn(basisJun)],
      ['change', sgn(r2(JUN.fut - MAR.fut)), sgn(r2(JUN.rack - MAR.rack)), sgn(basisChg)],
    ], { cols: [12, 90, 160, 236], y0: 34, rowH: 22, hl: 2, W: 292 }), { w: 300, h: 120, from: 4, until: 4 });
    s.card('pos', 'POSITION TERMS', list([['Long', 'gains when price rises'], ['Short', 'gains when price falls'], ['Mark-to-market', 'revalued daily at settlement'], ['Open interest', 'contracts not yet closed'], ['Roll', 'close this month, open next']], { gap: 28 }), { w: 300, h: 176, from: 5, until: 5 });
    s.card('rules', 'WHAT BREAKS THE RULES (FERC)', list([['Wash trades', 'offsetting, no real exchange'], ['False reporting', 'fake trades sent to an index'], ['Marking the close', 'trading to move a settlement'], ['Withholding', 'removing supply to lift price']], { gap: 32 }), { w: 300, h: 162, from: 6, until: 6 });
  },
  steps: [
    { short: 'Contract terms', tag: 'DATA', title: 'Every contract answers five questions', focus: ['mkt', 'cust', 'fields'], flows: ['f-sale'],
      body: ['FERC’s Energy Primer lists what every physical or financial contract specifies: the product, the location, the timeframe (trade date, delivery dates and settlement date), the quantity and the price.', 'A price is either fixed, known when the deal is signed, or floating, set later from an index. The “index plus adder” contract in the previous lesson is a floating price. Each item is a column in a trade record, and the three dates are the same trap as in the Star Schema lesson: say which one a report uses.'] },
    { short: 'Four types', tag: 'CONCEPT', title: 'Forwards, swaps, futures and options', focus: ['mkt', 'exch', 'types'], flows: ['f-fut'],
      body: ['A physical forward is a deal to deliver product at a future date for an agreed price. A financial forward, or swap, settles in cash on the price difference instead of delivering product. A futures contract is a standardized forward traded on an exchange such as NYMEX: every contract has the same quantity, quality, location and delivery month, so contracts are interchangeable and usually more liquid.', 'An option gives the right, but not the obligation, to buy (a call) or sell (a put) at a set strike price. The buyer pays a premium for that right. In FERC’s example, a fuel buyer uses a call to cap what it pays, and a producer uses a put to protect a floor.'] },
    { short: 'Exchange vs OTC', tag: 'CONCEPT', title: 'On an exchange or over the counter', focus: ['exch', 'otc', 'venue'], flows: ['f-fut', 'f-otc'],
      body: ['On an exchange, orders are matched anonymously and a clearinghouse steps into the middle, becoming the counterparty to both sides; NYMEX and ICE clear trades on their platforms. Traders post margin, collateral worth a share of the contract’s value, so they do not pay the full amount up front.', 'Over-the-counter (OTC) deals are negotiated directly between two companies, by phone, chat or a broker. Terms can be tailored, the parties know each other, and each carries the other’s credit risk. Many start from a standard contract and are then modified.'] },
    { short: 'The hedge', tag: 'NUMBERS', title: 'Hedging a fixed-price sale', focus: ['mkt', 'cust', 'exch', 'rack', 'hedge'], flows: ['f-sale', 'f-fut', 'f-rack'],
      body: [`Illustration: in March a marketer agrees to sell a fleet ${SIZE.toLocaleString('en-US')} gallons of diesel in June at a fixed $${SALE.toFixed(2)}, when the Ohio rack is $${MAR.rack.toFixed(2)}, planning a margin of ${usd(planned)}. If the rack rises, that margin disappears. To hedge, the marketer buys (goes long) one June ULSD futures contract at $${MAR.fut.toFixed(2)}.`, `By June the futures are $${JUN.fut.toFixed(2)} and the rack is $${JUN.rack.toFixed(2)}. Buying at the rack and selling at $${SALE.toFixed(2)} loses ${usd(-physical)}; the futures gain ${usd(futGain)}; the net is ${usd(net)}. A speculator could buy the same contract with no sale behind it. As FERC describes it, the difference is the purpose, not the instrument.`],
      callout: { k: 'know', t: 'All prices are invented. One NYMEX ULSD futures contract is 42,000 gallons (1,000 barrels), priced for delivery in New York Harbor.' },
      stats: { qty: '42,000 gal', gain: usd(futGain), net: usd(net) } },
    { short: 'Basis risk', tag: 'PROBLEM', title: 'Basis risk: the gap the hedge does not cover', focus: ['rack', 'exch', 'basis'], flows: ['f-rack', 'f-fut'],
      body: [`Basis is the local price minus the futures price. Here it was ${sgn(basisMar)} in March and ${sgn(basisJun)} in June: the Ohio rack rose ${Math.round((JUN.rack - MAR.rack) * 100)} cents while the New York Harbor futures rose ${Math.round((JUN.fut - MAR.fut) * 100)}. The hedge covered ${Math.round((JUN.fut - MAR.fut) * 100)} cents; the ${Math.round(basisChg * 100)}-cent widening cost ${usd(basisChg * SIZE)}, which is why the net was ${usd(net)} and not the planned ${usd(planned)}.`, 'Basis moves with local supply: a refinery outage, a pipeline limit or a cold snap in PADD 2 can move the rack without moving the futures. Report a hedge’s result as a futures part plus a basis part, so the cause is visible.'],
      callout: { k: 'key', t: 'A hedge swaps price risk for basis risk. The risk is smaller, but not zero.' }, stats: { basis: sgn(basisChg) } },
    { short: 'Positions', tag: 'CONCEPT', title: 'Positions, mark-to-market and rolling', focus: ['exch', 'pos'], flows: ['f-fut'],
      body: ['A long position gains when prices rise, a short position gains when they fall, and a flat position does neither. Mark-to-market revalues every open position at the day’s settlement price, so profit and loss move daily even when nothing trades. Open interest is the number of contracts still open; liquidity is whether you can trade size without moving the price.', 'Most traders roll or close futures before expiry instead of taking delivery: close the expiring month, open the next. In reports, keep realized results (closed trades) apart from unrealized ones (open positions marked to market), and date every mark.'] },
    { short: 'The rules', tag: 'ROLE', title: 'Accurate trade data is a compliance duty', focus: ['mkt', 'rules'], flows: [],
      body: ['FERC’s Energy Primer describes what regulators prosecute: wash trades, offsetting trades that change nothing but inflate volume; false reporting, sending fictitious trades to a price-index publisher to move an index; marking the close, trading near the close to push a settlement price, for example to lift mark-to-market values or avoid a margin call; and withholding supply. False reporting and wash trading have led to criminal prosecutions.', 'Price indexes are built partly from trades that companies report voluntarily, so trade data sent to a publisher must be complete and accurate, with no inconvenient trades filtered out. A trade that moves the price for a real purpose, such as a hedge, is not illegal by itself. FERC’s rule covers natural gas and power; futures fall under the CFTC and wholesale petroleum under the FTC.'],
      callout: { k: 'warn', t: 'Never “clean” trade or price data by dropping rows without a written rule. In this context a quiet filter can look like false reporting.' } },
  ],
};
