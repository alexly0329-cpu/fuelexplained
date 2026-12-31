// Runs every query in every SQL board lesson on SQLite and compares the rows with what the page shows.
// Also checks the links between lessons, the lesson counts written by hand and the gas terms in the glossary.
// Run with: node tests/lessons.test.mjs   (Node 24 or later)
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { boardHTML, codeHTML, joinPairs, viewName, viewSql } from '../js/board.js';

const dir = new URL('../js/lessons/', import.meta.url), sorted = (rows) => rows.map((r) => JSON.stringify(r)).sort();
let n = 0, queries = 0; const bad = [], lessons = {};
function check(v, at) {
  assert.ok(v.title && v.body.length && (v.page ? v.tone : v.report.big), 'text');
  for (const w of v.page ? [878, 330] : [878]) assert.ok(!/undefined|NaN|Infinity/.test(boardHTML(v, w) + codeHTML(v)), 'board markup');
  if (v.page && !v.main) return;   // a page without a query (a diagram) has no rows to check
  const db = new DatabaseSync(':memory:');
  for (const t of v.data || v.tables) {
    assert.ok(t.rows.every((r) => r.length === t.cols.length), `${t.name}: row width`);
    const type = (c) => (t.rows.some((r) => typeof r[c] === 'string') ? 'TEXT' : 'NUMERIC');
    db.exec(`CREATE TABLE ${t.name} (${t.cols.map((c, k) => `${c} ${type(k)}`).join(', ')})`);
    const ins = db.prepare(`INSERT INTO ${t.name} VALUES (${t.cols.map(() => '?').join(', ')})`);
    t.rows.forEach((r) => ins.run(...r));
  }
  const run = (sql) => { const q = db.prepare(sql); return { cols: q.columns().map((c) => c.name), rows: q.all().map((r) => Object.values(r).map((x) => (x === 0 ? 0 : x))) }; };   // SQLite can round to -0, which reads as 0
  const got = run(viewSql(v)), ordered = /ORDER BY[^()]*;$/.test(v.main);   // a final ORDER BY fixes the row order, so compare it too
  assert.deepEqual(got.cols, v.result.cols, 'columns');
  assert.deepEqual(ordered ? got.rows : sorted(got.rows), ordered ? v.result.rows : sorted(v.result.rows), 'rows');
  for (const t of v.temp || []) assert.deepEqual(sorted(run(`${v.with}SELECT ${t.cols.join(', ')} FROM ${t.name}`).rows), sorted(t.rows), `temporary table ${t.name}`);
  assert.ok((v.hl || []).every((l) => l <= viewSql(v).split('\n').length), 'highlighted line');
  assert.ok(viewSql(v).split('\n').every((l) => l.length <= 50), 'SQL line longer than 50 characters');
  if (v.tables) joinPairs(v);
  queries++;
}
for (const f of readdirSync(dir)) {
  const { default: lesson } = await import(new URL(f, dir));
  if (lesson?.id) lessons[lesson.id] = lesson;
  if (!lesson?.steps?.[0].views) continue;
  assert.ok(lesson.learn.every((x) => x.at < lesson.steps.length), `${lesson.id}: checklist`);
  lesson.steps.forEach((s) => s.views.forEach((v, i) => {
    const at = `${lesson.id} / ${s.short} / ${viewName(v, i)}`;
    try { check(v, at); n++; } catch (e) { bad.push(`${at}: ${e.message}`); }
  }));
}

const test = (name, fn) => { try { fn(); } catch (e) { bad.push(`${name}: ${e.message}`); } };
const text = (s) => (s.views || [s]).map((v) => [v.title, ...v.body, v.callout?.t, v.page?.(878)].join(' ')).join(' ');   // everything a step says
// A link is #/lesson, #/lesson/step or #/lesson/step/view, and the page it names must exist.
for (const l of Object.values(lessons)) for (const [href, id, s = 1, v = 1] of l.steps.map(text).join(' ').matchAll(/#\/([a-z0-9]+)(?:\/(\d+))?(?:\/(\d+))?/g)) {
  const step = lessons[id]?.steps[s - 1];
  if (!step || v > (step.views?.length || 1)) bad.push(`${l.id}: the link ${href} leads nowhere`);
}
// The menu in main.js holds the real list. The study path and the README repeat its counts by hand.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), readme = read('README.md');
const menu = [...read('js/main.js').matchAll(/^const [A-Z]+ = \[([a-z0-9, ]+)\];/gm)].map((m) => m[1].split(', ')), total = menu.flat().length;
test('menu', () => assert.deepEqual(menu.flat().sort(), Object.keys(lessons).sort(), 'every lesson file is in the menu once'));
test('study path', () => {
  const page = lessons.role.steps.map(text).find((t) => t.includes('Pick a route'));
  assert.match(page, new RegExp(`${total} lessons in eight groups.*complete the ${total}\\.`), `it should count ${total} lessons`);
  assert.equal([...page.matchAll(/<b>(\d+)<\/b><span>lessons/g)].reduce((a, m) => a + +m[1], menu[0].length), total, 'the tiles plus group 01');
});
test('README', () => {
  assert.ok(readme.includes(`## Menu (${total} lessons)`), `the menu heading should say ${total} lessons`);
  assert.deepEqual([...readme.matchAll(/^\d\. \*\*.+?\*\* \((\d+)\)/gm)].map((m) => +m[1]), menu.map((g) => g.length), 'lessons in each group');
  assert.ok(readme.includes(`(groups 01 to 07, ${total - menu[7].length} lessons)`), 'Core lessons');
  assert.ok(readme.includes(`and ${menu.slice(0, 7).flat().filter((id) => lessons[id].steps[0].views?.[0].page).length} Core lessons show finished report pages`), 'report page lessons');
});
// A gas term links to one step of the gas lesson, and that step must use the term.
test('glossary', () => {
  const terms = [...lessons.glossary.steps.map(text).join(' ').matchAll(/<b>([^<]+)<\/b><\/th><td[^>]*>[^<]*<\/td><td[^>]*><a href="#\/gasprice\/(\d)/g)];
  assert.equal(terms.length, 8, 'gas terms');
  for (const [, term, s] of terms) assert.ok(text(lessons.gasprice.steps[s - 1]).toLowerCase().includes(term.toLowerCase()), `"${term}" is not in step ${s} of the gas lesson`);
});
if (bad.length) { console.error(bad.join('\n\n')); process.exit(1); }
console.log(`${n} views checked; ${queries} queries match the rows shown on the page`);
