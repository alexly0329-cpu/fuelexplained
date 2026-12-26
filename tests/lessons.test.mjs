// Runs every query in every SQL board lesson on SQLite and compares the rows with what the page shows.
// Run with: node tests/lessons.test.mjs   (Node 24 or later)
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { boardHTML, codeHTML, joinPairs, viewName, viewSql } from '../js/board.js';

const dir = new URL('../js/lessons/', import.meta.url), sorted = (rows) => rows.map((r) => JSON.stringify(r)).sort();
let n = 0, queries = 0; const bad = [];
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
  const run = (sql) => { const q = db.prepare(sql); return { cols: q.columns().map((c) => c.name), rows: q.all().map((r) => Object.values(r)) }; };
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
  if (!lesson?.steps?.[0].views) continue;
  assert.ok(lesson.learn.every((x) => x.at < lesson.steps.length), `${lesson.id}: checklist`);
  lesson.steps.forEach((s) => s.views.forEach((v, i) => {
    const at = `${lesson.id} / ${s.short} / ${viewName(v, i)}`;
    try { check(v, at); n++; } catch (e) { bad.push(`${at}: ${e.message}`); }
  }));
}
if (bad.length) { console.error(bad.join('\n\n')); process.exit(1); }
console.log(`${n} views checked; ${queries} queries match the rows shown on the page`);
