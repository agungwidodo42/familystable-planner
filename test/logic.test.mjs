import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neededTokens, heldValueIdr, gap, progress, scenarios, verdict } from '../logic.mjs';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} !~= ${b}`);

test('neededTokens without buffer', () => {
  close(neededTokens({ monthlyNeedIdr: 3_000_000, priceIdr: 16_700, bufferPct: 0 }), 3_000_000 / 16_700);
});

test('neededTokens with 7% buffer (default plan)', () => {
  close(neededTokens({ monthlyNeedIdr: 3_000_000, priceIdr: 16_700, bufferPct: 7 }), (3_000_000 * 1.07) / 16_700);
});

test('neededTokens guards invalid input', () => {
  assert.equal(neededTokens({ monthlyNeedIdr: 0, priceIdr: 16_700 }), 0);
  assert.equal(neededTokens({ monthlyNeedIdr: 3_000_000, priceIdr: 0 }), 0);
  assert.equal(neededTokens({ monthlyNeedIdr: 'x', priceIdr: 16_700 }), 0);
  assert.equal(neededTokens(), 0);
});

test('heldValueIdr', () => {
  close(heldValueIdr({ held: 100, priceIdr: 16_700 }), 1_670_000);
  assert.equal(heldValueIdr({ held: -5, priceIdr: 16_700 }), 0);
});

test('gap: still to save', () => {
  const g = gap({ held: 100, needed: 192.2, priceIdr: 16_700 });
  close(g.tokens, 92.2);
  close(g.idr, 92.2 * 16_700);
  assert.equal(g.isSurplus, false);
  assert.equal(g.isCovered, false);
});

test('gap: surplus when over-covered', () => {
  const g = gap({ held: 250, needed: 200, priceIdr: 16_700 });
  close(g.tokens, -50);
  assert.equal(g.isSurplus, true);
  assert.equal(g.isCovered, true);
});

test('progress caps bar at 100 but keeps true pct', () => {
  const p = progress({ held: 124, needed: 200 });
  close(p.pct, 62);
  close(p.barPct, 62);
  const over = progress({ held: 300, needed: 200 });
  close(over.pct, 150);
  assert.equal(over.barPct, 100);
  assert.deepEqual(progress({ held: 10, needed: 0 }), { pct: 0, barPct: 0 });
});

test('scenarios: lower price needs more tokens', () => {
  const [down, now, up] = scenarios({ monthlyNeedIdr: 3_000_000, priceIdr: 16_700, bufferPct: 7 });
  assert.ok(down.needed > now.needed, 'price -10% should need more tokens');
  assert.ok(up.needed < now.needed, 'price +10% should need fewer tokens');
  close(now.needed, neededTokens({ monthlyNeedIdr: 3_000_000, priceIdr: 16_700, bufferPct: 7 }));
  close(down.priceIdr, 16_700 * 0.9);
  close(up.priceIdr, 16_700 * 1.1);
});

test('verdict plain language', () => {
  assert.match(verdict({ held: 124, needed: 200 }), /62% covered/);
  assert.match(verdict({ held: 200, needed: 200 }), /fully covered/);
  assert.match(verdict({ held: 0, needed: 200 }), /haven't set anything aside/);
  assert.match(verdict({ held: 0, needed: 0 }), /Enter your monthly need/);
});

// --- Added features: breakdown, savings pace, comparison, sparkline, SPL parse ---
import { breakdownTotal, daysUntil, savingsPlan, compareTokens, sparklinePoints, parseTokenBalance } from '../logic.mjs';

test('breakdownTotal sums parts and ignores junk', () => {
  assert.equal(breakdownTotal({ medicine: 800_000, groceries: 1_500_000, utilities: 700_000, other: 0 }), 3_000_000);
  assert.equal(breakdownTotal([100, 'x', -50, null]), 100);
  assert.equal(breakdownTotal(), 0);
});

test('daysUntil counts whole days and past dates', () => {
  const today = new Date('2026-12-12T10:00:00Z');
  assert.equal(daysUntil('2026-12-19', today), 7);
  assert.equal(daysUntil('2026-12-12', today), 0);
  assert.equal(daysUntil('2026-12-10', today), -2);
  assert.equal(daysUntil('', today), null);
  assert.equal(daysUntil('not-a-date', today), null);
});

test('savingsPlan weekly pace closes the gap by the due date', () => {
  const today = new Date('2026-12-12T10:00:00Z');
  const plan = savingsPlan({ gapIdr: 2_100_000, gapTokens: 126, dueDate: '2027-01-02', today }); // 21 days = 3 weeks
  assert.equal(plan.status, 'on-track');
  assert.equal(plan.daysLeft, 21);
  assert.equal(plan.weeksLeft, 3);
  close(plan.perWeekIdr, 700_000);
  close(plan.perDayIdr, 100_000);
  close(plan.perWeekTokens, 42);
});

test('savingsPlan covered / due-today / overdue states', () => {
  const today = new Date('2026-12-12T10:00:00Z');
  assert.equal(savingsPlan({ gapIdr: 0, gapTokens: 0, dueDate: '2027-01-01', today }).status, 'covered');
  assert.equal(savingsPlan({ gapIdr: -5, gapTokens: -1, dueDate: '2027-01-01', today }).status, 'covered');
  const dueToday = savingsPlan({ gapIdr: 500_000, gapTokens: 30, dueDate: '2026-12-12', today });
  assert.equal(dueToday.status, 'due-today');
  close(dueToday.perWeekIdr, 500_000);
  assert.equal(savingsPlan({ gapIdr: 500_000, gapTokens: 30, dueDate: '2026-12-01', today }).status, 'overdue');
  assert.equal(savingsPlan({ gapIdr: 500_000, gapTokens: 30, dueDate: '', today }).status, 'no-date');
});

test('compareTokens: same need, both tokens, honest downside', () => {
  const [usdc, sol] = compareTokens({
    monthlyNeedIdr: 3_000_000, bufferPct: 7, heldValueIdrAmount: 1_670_000,
    prices: { 'usd-coin': 16_700, solana: 2_100_000 },
  });
  close(usdc.needed, (3_000_000 * 1.07) / 16_700);
  close(sol.needed, (3_000_000 * 1.07) / 2_100_000);
  close(usdc.stillToSave, usdc.needed - 100); // Rp1.67M = 100 USDC
  assert.ok(usdc.extraIfDown10 > 0 && sol.extraIfDown10 > 0);
  assert.equal(usdc.covered, false);
  const rich = compareTokens({ monthlyNeedIdr: 1_000_000, bufferPct: 0, heldValueIdrAmount: 5_000_000, prices: { 'usd-coin': 16_700, solana: 2_100_000 } });
  assert.ok(rich.every((c) => c.covered && c.stillToSave === 0));
});

test('sparklinePoints scales series and reports change', () => {
  const spark = sparklinePoints([100, 110, 105, 120], { width: 100, height: 50, pad: 0 });
  assert.equal(spark.count, 4);
  close(spark.changePct, 20);
  assert.equal(spark.min, 100);
  assert.equal(spark.max, 120);
  assert.equal(spark.points.split(' ').length, 4);
  assert.equal(sparklinePoints([100]), null);
  assert.equal(sparklinePoints([]), null);
  assert.equal(sparklinePoints(['x', null]), null);
});

test('parseTokenBalance sums SPL uiAmounts, tolerates junk', () => {
  const result = { value: [
    { account: { data: { parsed: { info: { tokenAmount: { uiAmount: 12.5 } } } } } },
    { account: { data: { parsed: { info: { tokenAmount: { uiAmount: 2.5 } } } } } },
    { account: { data: { parsed: { info: {} } } } },
  ] };
  close(parseTokenBalance(result), 15);
  assert.equal(parseTokenBalance(null), 0);
  assert.equal(parseTokenBalance({ value: 'nope' }), 0);
});
