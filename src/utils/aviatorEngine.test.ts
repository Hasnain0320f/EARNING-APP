import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attemptAviatorCashOut,
  calculateAviatorPayout,
  createAviatorRound,
  DEFAULT_AVIATOR_CONFIG,
  getElapsedSecForMultiplier,
  getMultiplierAtElapsedSec,
  resolveAviatorTick,
  sampleVariableCrashPoint,
} from './aviatorEngine.ts';

test('Aviator multiplier curve and inverse stay strictly synchronized', () => {
  for (const target of [1.0, 1.05, 1.4, 2.5, 4.8, 9.2]) {
    const t = getElapsedSecForMultiplier(target, DEFAULT_AVIATOR_CONFIG);
    const m = getMultiplierAtElapsedSec(t, DEFAULT_AVIATOR_CONFIG);
    assert.ok(Math.abs(m - target) <= 0.01, `expected ${target}, got ${m}`);
  }
});

test('Aviator supports instant ~1.00x endings as well as long flights', () => {
  const instant = sampleVariableCrashPoint(0.0, DEFAULT_AVIATOR_CONFIG);
  const early = sampleVariableCrashPoint(0.13, DEFAULT_AVIATOR_CONFIG);
  const medium = sampleVariableCrashPoint(0.6, DEFAULT_AVIATOR_CONFIG);
  const long = sampleVariableCrashPoint(0.9, DEFAULT_AVIATOR_CONFIG);
  const high = sampleVariableCrashPoint(0.99, DEFAULT_AVIATOR_CONFIG);

  assert.equal(instant, 1.0);
  assert.ok(early <= 1.09);
  assert.ok(medium >= 1.66 && medium <= 3.0);
  assert.ok(long >= 3.01 && long <= 6.5);
  assert.ok(high >= 6.51 && high <= DEFAULT_AVIATOR_CONFIG.maxMultiplier);
});

test('Aviator round ends before late cashout and never falsely pays after deadline', () => {
  const round = createAviatorRound(100, 1000, { fixedCrashPoint: 1.0 });
  assert.equal(round.crashDurationSec, 0);

  // Tapping cashout immediately on an exact 1.00x ended round must fail cleanly
  const late = attemptAviatorCashOut(round, 1000);
  assert.equal(late.cashedOut, false);
  assert.equal(late.expiredOnTap, true);
  assert.equal(late.round.phase, 'CRASHED');
  assert.equal(late.round.payout, 0);
  assert.equal(late.round.settled, true);
});

test('Aviator frame-rate-independent tick prioritizes crash deadline over auto-cashout', () => {
  const round = createAviatorRound(100, 0, { fixedCrashPoint: 2.0 });
  const pastCrashMs = Math.ceil(round.crashDurationSec * 1000) + 500;

  // Even with auto-cashout set at 1.50x, a slow tab waking up after crash must end CRASHED
  const ticked = resolveAviatorTick(round, pastCrashMs, true, 1.5);
  assert.equal(ticked.justEnded, true);
  assert.equal(ticked.justCashed, false);
  assert.equal(ticked.round.phase, 'CRASHED');
  assert.equal(ticked.round.currentMultiplier, 2.0);
  assert.equal(ticked.round.payout, 0);
});

test('Aviator manual cashout before crash settles exactly once with IEEE-safe payout', () => {
  const round = createAviatorRound(100, 1000, { fixedCrashPoint: 3.5 });
  const t15 = getElapsedSecForMultiplier(1.5, DEFAULT_AVIATOR_CONFIG);
  const cash = attemptAviatorCashOut(round, 1000 + Math.round(t15 * 1000));
  assert.equal(cash.cashedOut, true);
  assert.equal(cash.round.phase, 'CASHED');
  assert.equal(cash.round.payout, calculateAviatorPayout(100, cash.round.currentMultiplier));

  // Second cashout tap is rejected
  const dup = attemptAviatorCashOut(cash.round, 1000 + Math.round(t15 * 1000) + 100);
  assert.equal(dup.cashedOut, false);
});
