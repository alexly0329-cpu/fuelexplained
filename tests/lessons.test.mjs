// Runs every query in every SQL board lesson on SQLite and compares the rows with what the page shows.
// Run with: node tests/lessons.test.mjs   (Node 24 or later)
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { boardHTML, codeHTML, joinPairs, viewName, viewSql } from '../js/board.js';

const dir = new URL('../js/lessons/', import.meta.url), sorted = (rows) => rows.map((r) => JSON.stringify(r)).sort();
let n = 0; const bad = [];
function check(v, at) {
  const db = new DatabaseSync(':memory:');
  for (const t of v.tables) {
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
  assert.ok(v.title && v.body.length && v.report.big, 'text');
  assert.ok(!/undefined|NaN/.test(boardHTML(v) + codeHTML(v)), 'board markup');
  joinPairs(v);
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
console.log(`${n} queries match the rows shown on the page`);
