import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceChickenRound,
  beginChickenStep,
  canTransitionChickenState,
  cashOutChickenRound,
  CHICKEN_IMPACT_SETTLE_SEC,
  CHICKEN_MOVE_DURATION_SEC,
  CHICKEN_ROAD_Y_NORM,
  createChickenRound,
  doesVehicleHitChicken,
  generateLaneHazardMap,
  restartChickenRound,
} from './chickenPhysics.ts';

test('Chicken Road vehicle FSM allows only valid transitions', () => {
  assert.equal(canTransitionChickenState('READY', 'MOVING'), true);
  assert.equal(canTransitionChickenState('READY', 'IMPACT'), false);
  assert.equal(canTransitionChickenState('MOVING', 'MOVING'), false);
  assert.equal(canTransitionChickenState('MOVING', 'SAFE'), true);
  assert.equal(canTransitionChickenState('MOVING', 'IMPACT'), true);
  assert.equal(canTransitionChickenState('SAFE', 'MOVING'), true);
  assert.equal(canTransitionChickenState('SAFE', 'GAME_OVER'), true);
  assert.equal(canTransitionChickenState('IMPACT', 'MOVING'), false);
  assert.equal(canTransitionChickenState('GAME_OVER', 'MOVING'), false);
  assert.equal(canTransitionChickenState('GAME_OVER', 'RESTARTING'), true);
  assert.equal(canTransitionChickenState('RESTARTING', 'READY'), true);
});

test('Chicken Road blocks rapid double-presses and updates multiplier only on safe arrival', () => {
  const round = createChickenRound('easy', 100, () => 0.99);
  assert.equal(round.state, 'READY');
  assert.equal(round.vehicles.length, round.hazardMap.length);

  const step1 = beginChickenStep(round);
  assert.equal(step1.started, true);
  assert.equal(step1.model.state, 'MOVING');
  assert.equal(step1.model.confirmedLane, -1);

  const dup = beginChickenStep(step1.model);
  assert.equal(dup.started, false);

  const mid = advanceChickenRound(step1.model, CHICKEN_MOVE_DURATION_SEC * 0.5);
  assert.equal(mid.model.state, 'MOVING');
  assert.equal(mid.model.confirmedLane, -1);
  assert.ok(mid.arc01 > 0.5);

  const end = advanceChickenRound(mid.model, CHICKEN_MOVE_DURATION_SEC * 0.6);
  assert.equal(end.model.state, 'SAFE');
  assert.equal(end.enteredSafeLane, 0);
  assert.equal(end.triggeredCollisionLane, null);
  assert.equal(end.model.confirmedLane, 0);
});

test('Chicken Road vehicle collision triggers once even on huge frame spikes', () => {
  const round = createChickenRound('hardcore', 100, () => 0.01);
  assert.equal(round.hazardMap[0], true);

  const step = beginChickenStep(round);
  const hit = advanceChickenRound(step.model, 2.5);
  assert.equal(hit.model.state, 'IMPACT');
  assert.equal(hit.triggeredCollisionLane, 0);
  assert.equal(hit.model.collisionProcessed, true);
  assert.equal(hit.model.confirmedLane, -1);
  assert.ok(hit.model.impactVehicleKind);

  const settling = advanceChickenRound(hit.model, 0.1);
  assert.equal(settling.triggeredCollisionLane, null);
  assert.equal(settling.model.state, 'IMPACT');
  assert.equal(beginChickenStep(settling.model).started, false);
  assert.equal(cashOutChickenRound(settling.model).cashedOut, false);

  const over = advanceChickenRound(settling.model, CHICKEN_IMPACT_SETTLE_SEC);
  assert.equal(over.model.state, 'GAME_OVER');
  assert.equal(over.finishedRound, true);
  assert.equal(over.model.outcome, 'collision');
  assert.equal(over.model.payout, 0);
});

test('Chicken Road hitbox checks lane alignment and exact vertical overlap', () => {
  const round = createChickenRound('easy', 100, () => 0.5);
  const car = { ...round.vehicles[0], laneIndex: 0, yNorm: CHICKEN_ROAD_Y_NORM, lengthNorm: 0.22 };
  assert.equal(doesVehicleHitChicken(car, 0), true);
  assert.equal(doesVehicleHitChicken(car, 1), false);
  assert.equal(doesVehicleHitChicken({ ...car, yNorm: 0.1 }, 0), false);
});

test('Chicken Road cashout pays IEEE-safe value and restart clears all state', () => {
  const round = createChickenRound('easy', 100, () => 0.99);
  const s1 = beginChickenStep(round);
  const safe = advanceChickenRound(s1.model, 0.5);
  const cashed = cashOutChickenRound(safe.model);
  assert.equal(cashed.cashedOut, true);
  assert.equal(cashed.model.payout, 115);
  assert.equal(cashOutChickenRound(cashed.model).cashedOut, false);

  const fresh = restartChickenRound('medium', 200, () => 0.99);
  assert.equal(fresh.state, 'READY');
  assert.equal(fresh.confirmedLane, -1);
  assert.equal(fresh.impactVehicleKind, null);
  assert.equal(generateLaneHazardMap('medium', 8, () => 0.05).every(Boolean), true);
});
