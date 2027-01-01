import { LEGEND, flow, grid, hbars, num, sheet, tiles } from '../report.js';

// Core. No interview material, no names.
const a = (id, t) => `<a href="#/${id}/">${t}</a>`;

export default {
  id: 'role', group: 'role', title: 'The Role: Marketing Operations Data Analyst', icon: 'target', time: 12, level: 'Beginner',
  tagline: 'What a marketing operations data analyst at a refiner and marketer does, which data and tools the job touches, and which lessons here prepare you for each duty.',
  stats: [], legend: LEGEND,
  learn: [{ t: 'The job in one sentence', at: 0 }, { t: 'How the whole company feeds the sales data', at: 1 }, { t: 'Which records an analyst works with', at: 2 }, { t: 'Which questions the reports answer', at: 3 }, { t: 'Which tools the role uses', at: 4 }, { t: 'A study path through this site', at: 5 }, { t: 'What this site does not claim', at: 6 }],
  steps: [
    { short: 'The job', tag: 'ROLE', views: [
      { name: 'Duties', tone: 'ok', title: 'Build the reports, explain the numbers, improve the process',
        body: ['This analyst builds reports, dashboards and KPIs for the refined products marketing team, and works with the Marketing Support group on its processes and tools.', 'It is a data job inside a commercial team. Others set prices and trade. The analyst makes orders, volumes, prices and invoices reliable enough for them to act on.'],
        callout: { k: 'know', t: 'Duties change from one team to the next. Ask which reports come first.' },
        page: () => sheet('Six duties and the lessons that prepare you for them', 'The job in plain words', grid(['Duty', 'What it looks like', 'Start here'], [['Reporting', 'sales, volume and margin reports for refined products', a('kpis', 'KPIs')], ['Contract and deal performance', 'what each contract earned, and why', a('signals', 'Market Signals')], ['Trends and anomalies', 'including models that use AI', a('signals', 'Market Signals')], ['Portfolio optimization', 'where a limited gallon earns the most', a('signals', 'Market Signals')], ['Process and tools', 'fewer manual steps, fewer errors', a('tools', 'The Toolbox')], ['Marketing Support', 'orders, contracts, prices and invoices that agree', a('o2c', 'Order to Cash')]]), '') },
    ] },
    { short: 'The company', tag: 'CONCEPT', views: [
      { name: 'Well to customer', tone: 'ok', title: 'The sale in your report starts in an oil sands reservoir',
        body: ['GasExample Company produces heavy oil in Alberta, moves it to refineries in Canada, Ohio and Wisconsin, and sells the fuel by pipeline, rail and truck to customers across the United States.', 'Two currencies, several price indexes and one long chain sit behind each invoice. That is why this site covers wells, hedging and exchange rates as well as SQL.'],
        page: (w) => sheet('US refineries run nearly three quarters of the crude', 'GasExample Company, third quarter 2026', flow(['The chain', [['Produce', a('origins', 'oil, gas and wells')], ['Move', a('midstream', 'pipelines and storage')], ['Refine', a('refineries', 'Lima, Toledo, Superior')], ['Sell', a('prices', 'rack, contract, spot')], ['Get paid', a('o2c', 'order to cash')]]]) + hbars({ w, lw: 150, rh: 38, label: 'Refinery throughput', rows: [{ l: 'US refining', v: 317, t: '317' }, { l: 'Canadian refining', v: 121, t: '121', tone: 'g' }] }) + tiles([['Upstream production', '1,024', 'thousand BOE a day'], ['Upstream margin', 'C$4.5B', 'operating, third quarter'], ['Downstream margin', 'C$1.8B', 'operating, third quarter', 'hot']]), 'Bars show crude processed, thousand barrels a day.') },
    ] },
    { short: 'The data', tag: 'DATA', views: [
      { name: 'Four records', tone: 'ok', title: 'Four records describe one sale, and they live in different systems',
        body: ['An order says what the customer wants. A loading ticket says what left the terminal. A price says what the contract charges. An invoice says what was billed.', 'Joining the four is the daily work. Most reporting problems are two of them disagreeing.'],
        page: () => sheet('Each record answers one question and breaks in its own way', 'The four records behind a sale', grid(['Record', 'Answers', 'Typical problem', 'Lesson'], [['Order', 'who, what, how much', 'changed after it was sent', a('o2c', 'Order to Cash')], ['Loading ticket', 'what left, and when', 'late, or entered twice', a('breaks', 'Where Records Break')], ['Price', 'index, date, adder', 'wrong day or wrong hour', a('prices', 'Prices')], ['Invoice', 'what was billed', 'missing, short or duplicated', a('sqlmatch', 'SQL Matching')]]), 'General description. It does not describe any company’s systems.') },
    ] },
    { short: 'The questions', tag: 'CONCEPT', views: [
      { name: 'What reports answer', tone: 'ok', title: 'Most requests are one of six questions',
        body: ['The wording changes and the question repeats. Recognize it and you know which measure to use and which mistake to avoid.', 'Answer with the number first, then the reason, then what you still need to check.'],
        page: () => sheet('Six questions, six measures', 'What a commercial team asks', grid(['Question', 'Measure', 'Trap', 'Lesson'], [['How much did we sell?', 'gallons per day', 'months have different lengths', a('signals', 'Market Signals')], ['At what price?', 'average weighted by volume', 'a simple average of prices', a('kpis', 'KPIs')], ['Did we make money?', 'margin against the index', 'one-day pricing lag', a('crack', 'Crack Spread')], ['Is it billed?', 'match rate and invoice lag', 'open orders left out', a('kpis', 'KPIs')], ['What changed?', 'volume, price and currency effects', 'one cause for three effects', a('rootcause', 'Why Did It Move?')], ['What is still at risk?', 'net exposure', 'adding hedges and sales with the wrong sign', a('pricerisk', 'Price Risk')]]), 'Written for this site.') },
    ] },
    { short: 'The tools', tag: 'CONCEPT', views: [
      { name: 'By kind of work', tone: 'ok', title: 'Four kinds of tool do four kinds of work',
        body: ['Nobody is expected to know every product. Know what each kind is for, and one product in each kind well.', 'SQL is the shared language underneath. Most of the others can run a query you have already written and tested.'],
        page: () => sheet('SQL first, then one tool in each row', 'Tools for this role, by kind of work', grid(['Work', 'Tools', 'Use it to'], [['Get and prepare', 'SQL, Oracle, R, Alteryx', 'join, clean and shape data'], ['Explore and show', 'Power BI, Tableau, Spotfire', 'build dashboards people can filter'], ['Fixed reports', 'SSRS, Web Intelligence (BusinessObjects)', 'send the same layout every day'], ['Test the records', 'ACL', 'check whole tables for duplicates, gaps and odd values'], ['Automate', 'UiPath, VBScript, PowerShell', 'remove repeated manual steps']]) + `<p class="sub">See ${a('tools', 'The Analyst Toolbox')} for what each one does.</p>`, '') },
    ] },
    { short: 'Study path', tag: 'METHOD', views: [
      { name: 'Three routes', tone: 'ok', title: 'One hour, one weekend or the whole site',
        body: ['Short of time? Take the first row. It covers the sale, the measures, the matching and the market view.', 'The full route follows a barrel from the rock to the invoice, then the data work on top of it.'],
        page: () => sheet('42 lessons in eight groups', 'Pick a route', grid(['Route', 'Lessons'], [['One hour', [a('o2c', 'Order to Cash'), a('kpis', 'KPIs'), a('sqlmatch', 'SQL Matching'), a('signals', 'Market Signals')].join(', ')], ['One weekend', `the first row, then ${[a('prices', 'Prices'), a('crack', 'Crack Spread'), a('forces', 'Price Forces'), a('hedging', 'Hedging'), a('currency', 'Currency'), a('star', 'Star Schema'), a('dmoverview', 'Diesel Monitor')].join(', ')}`], ['Everything', 'groups 02 to 08 in order']]) + tiles([['Rock to barrel', num(7), 'lessons'], ['Barrel, moving, pricing', num(13), 'lessons'], ['Risk and hedging', num(4), 'lessons'], ['Data, desk and work', num(16), 'lessons', 'hot']]), 'The two lessons in group 01 complete the 42.') },
    ] },
    { short: 'Limits', tag: 'PROBLEM', views: [
      { name: 'What this is not', tone: 'warn', title: 'Company figures are dated; examples are invented and say so',
        body: ['This is an independent study site. Nothing here describes how any company’s internal systems, data or teams work.', 'Many pages have a note at the bottom. If it says “invented”, use the method and forget the number.'],
        callout: { k: 'key', t: 'Do the same at work: put the date of the data on every page you send.' },
        page: () => sheet('How to read the note under a page', 'Three kinds of number on this site', grid(['The page says', 'What it means', 'Can you use the number?'], [['A recent year or quarter', 'a real figure for that period', 'yes, after you check the current one'], ['2015', 'an older estimate', ['only as history', 'warn']], ['Invented or example', 'made up to show a method', ['no', 'bad']]]), 'No inside information, no names, no interview material.') },
    ] },
  ],
};
