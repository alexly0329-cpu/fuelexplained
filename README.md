FUEL / EXPLAINED

An interactive, plain-English study site on refined fuel and the data work behind it. It covers the analyst's tools, how refined fuel is made, moved and priced, how orders turn into invoices, the SQL and BI skills behind the reports, and a worked case study on public diesel purchasing records.

It is the sister site of GRID / EXPLAINED and uses the same template: isometric scenes, a step-by-step stepper, a Knowledge Check, a lesson menu, search (Cmd/Ctrl + K) and light and dark themes. The colour is light burgundy with white action buttons.

The site makes no inside claims. GasExample Company is a stand-in name: its figures, sites and deals come from a real oil company’s public reports up to the third quarter of 2026. Other companies are named as they appear in public sources.

## Menu (42 lessons)

1. **The role** (2): the data analyst role and its duties; The Analyst Toolbox (ETL, BI, automation)
2. **Rock to barrel** (7): where oil and gas come from, finding it, drilling, declines, well economics, reserves and company cycles, natural gas
3. **The barrel** (5): crude, quality, conversion, crack spread and market capture, the three US refineries
4. **Moving & pricing** (8): midstream, terminals and rack, price chain, price forces, how gas is bought and priced, RVOs and RINs, asphalt season, glossary
5. **Risk & hedging** (4): price risk and exposure, contracts and hedging, running a hedge program, currency risk
6. **Marketing operations data** (6): Order to Cash, Where Records Break, KPIs for Order Data, Why Did the Number Move?, Budget, Forecast and Actual, Market Signals in Sales Data
7. **Analyst desk** (4): Star Schema, Measures/Columns/Refresh, SQL Matching Drills, SQL Beyond Matching
8. **Work: Diesel Monitor** (6): the question, three files one chain, PO lines (taxes, blends, add-ons), matched/unmatched/flagged, monthly series, from Columbus diesel to a seller's desk

## SQL board lessons

The eight data lessons (group 07 and four of the six in group 06) use a SQL board in place of the isometric scene: Order to Cash, Where Records Break, KPIs for Order Data, Why Did the Number Move?, Star Schema, Measures/Columns/Refresh, SQL Matching Drills and SQL Beyond Matching. Each step has one to three views, 118 in total. A view shows the source tables, the join lines, the query result, a small report and the SQL. All rows are invented.

On a computer the lesson fits one screen. The board can be zoomed (scroll, pinch, the + and - buttons or keys) and moved (drag); double-click, Fit or F puts it back. Only the right column scrolls. On phones the page scrolls and the tables stack.

- `js/board.js` and `css/board.css` draw the board, and `js/zoom.js` handles zoom and pan. A lesson uses the board when its steps carry `views`.
- Links can point at a view: `#/breaks/3/2` is step 3, second view.
- `node tests/lessons.test.mjs` (Node 24 or later) runs every query in both kinds of lesson on SQLite and compares the rows with the ones on the page. It also checks the links between lessons and the lesson counts in this file and on the study path. Run it after editing a lesson. DAX and Python snippets are not run by the test.

## Report page lessons

The Work lessons and 21 Core lessons show finished report pages on the same zoomable board: the role, all of groups 02 and 05, the crack spread, prices, price forces, How Gas Is Bought and Priced, RVOs and RINs, Asphalt Season, the glossary, Budget, Forecast and Actual, and Market Signals. Each page has a title that states the finding, a chart, drawing, table or flow, and sometimes a short note. Pages built from a query also show the SQL. Pointing at a mark shows its details, and "Show the numbers" opens the result as a table.

The note says when a figure is invented and gives the date of older figures.

- `js/report.js` draws the charts, `js/lessons/dmorders.js` holds the 348 orders they use, and `js/lessons/dmpolines.js` holds the 976 order lines. A view uses a report page when it carries `page`.
- In the Work lessons the charts are computed from those rows when the page loads. The headlines and body text are written by hand, so review them if the snapshot changes.
- The loading tickets and prices in the Seller's Desk lesson are invented and labelled on the page.

## Two tracks

- **Core** (groups 01 to 07, 36 lessons): general concepts from the well to the invoice, such as crude in and products out, crack spreads, terminals, pricing, hedging, currency, order-to-cash and SQL/DAX drills. They stand on their own.
- **Work** (group 08, 6 lessons): case studies built on my own Columbus Diesel Order Monitor. Every one carries a WORK badge. The menu has an All / Core / Work switch, and it opens on Core.

The Work lessons describe an independent portfolio project. It is not affiliated with the City of Columbus, any fuel supplier or any employer. Its numbers are a dated snapshot (Nov 5, 2026). The invoice-lag figures, the tax-rounding check and the threshold test were computed for the lessons from that snapshot and are not published on the Monitor. The "From Columbus Diesel to a Seller's Desk" lesson contains proposals, not facts about any company.

Dollar amounts in the Core lessons are labelled as illustrative or invented when they are not real figures. The tax-per-gallon medians in the Work lesson on PO lines were computed for the lesson from the same snapshot.

## Run it locally

There is no build step, but the site uses ES modules, so it has to be served over http (opening index.html directly will not work).

```
cd fuelexplained
python3 -m http.server 8000
```

Then open http://localhost:8000

## Add a lesson

1. Copy an existing file in `js/lessons/` and change its `id`, title, scene (`build`) and `steps`.
2. Import it at the top of `js/main.js` and add it to a group list (`ROLE`, `WELL`, `BARREL`, `MOVING`, `RISK`, `MKTOPS`, `DESK` or `WORK`).
3. For a case study based on my own work, add `track: 'work'` so it gets the WORK badge and appears under the Work filter.

Step tags in use: CONCEPT, NUMBERS, PROBLEM, TRADE-OFF, METHOD, DATA, CASE, ROLE.

## Brand

Light burgundy and paper palette from the Grid brand system: ink `#2b1218`, topbar `#8b2f45`, dark theme `#2a0e16`, paper `#f7f1ef`, white action buttons `#ffffff`, plus the blue `#90acba` and gold `#c2a33c` accents. Fonts are DM Sans and IBM Plex Mono (loaded from Google Fonts in `index.html`).

## Put it on GitHub (done by you, in the browser)

1. On github.com, click New repository, name it (for example `fuelexplained`), keep it Public and click Create.
2. Click "uploading an existing file", unzip this folder on your computer and drag in the contents of `fuelexplained` (the `index.html` file and the `css` and `js` folders, not the zip itself).
3. Click Commit changes.
4. For a live link: Settings, then Pages, then Source "Deploy from a branch", branch `main`, folder `/ (root)`, Save. Netlify also works by dragging the folder in.
