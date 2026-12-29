import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_TOWER_HEIGHT,
  BASE_TOWER_WIDTH,
  getTowerSpeedForFloor,
  resolveTowerPlacement,
  stepFallingPiece,
  stepMovingTowerBlock,
  TOWER_GRAVITY,
} from './buildingPhysics.ts';

const support = {
  centerX: 0,
  width: BASE_TOWER_WIDTH,
  height: BASE_TOWER_HEIGHT,
  y: 0,
};

test('Building Stack perfect alignment snaps flush with full width and no cut piece', () => {
  const res = resolveTowerPlacement(
    {
      centerX: 3,
      width: BASE_TOWER_WIDTH,
      height: BASE_TOWER_HEIGHT,
      y: BASE_TOWER_HEIGHT,
      vx: 140,
      boundHalfSpan: 150,
    },
    support,
    1
  );
  assert.equal(res.outcome, 'perfect');
  assert.equal(res.placedBlock?.centerX, 0);
  assert.equal(res.placedBlock?.width, BASE_TOWER_WIDTH);
  assert.equal(res.overhangPiece, null);
  assert.equal(res.fallingFullBlock, null);
});

test('Building Stack slightly misaligned block trims overhang accurately', () => {
  const res = resolveTowerPlacement(
    {
      centerX: 28,
      width: BASE_TOWER_WIDTH,
      height: BASE_TOWER_HEIGHT,
      y: BASE_TOWER_HEIGHT,
      vx: 140,
      boundHalfSpan: 150,
    },
    support,
    1
  );
  assert.equal(res.outcome, 'trimmed');
  assert.equal(res.overlapWidth, 100);
  assert.equal(res.placedBlock?.width, 100);
  assert.equal(res.placedBlock?.centerX, 14);
  assert.equal(res.overhangPiece?.width, 28);
  assert.equal(res.overhangPiece?.centerX, 78);
});

test('Building Stack severe tiny sliver triggers unstable_fall with no placed block', () => {
  const res = resolveTowerPlacement(
    {
      centerX: 120,
      width: BASE_TOWER_WIDTH,
      height: BASE_TOWER_HEIGHT,
      y: BASE_TOWER_HEIGHT,
      vx: 140,
      boundHalfSpan: 150,
    },
    support,
    1
  );
  assert.equal(res.outcome, 'unstable_fall');
  assert.equal(res.placedBlock, null);
  assert.ok(res.fallingFullBlock);
});

test('Building Stack zero overlap triggers zero_overlap game over', () => {
  const res = resolveTowerPlacement(
    {
      centerX: -140,
      width: BASE_TOWER_WIDTH,
      height: BASE_TOWER_HEIGHT,
      y: BASE_TOWER_HEIGHT,
      vx: -140,
      boundHalfSpan: 150,
    },
    support,
    1
  );
  assert.equal(res.outcome, 'zero_overlap');
  assert.equal(res.overlapWidth, 0);
  assert.equal(res.placedBlock, null);
  assert.ok(res.fallingFullBlock);
});

test('Building Stack speed increases gradually with cap and falling gravity accelerates consistently', () => {
  const s0 = getTowerSpeedForFloor(0);
  const s5 = getTowerSpeedForFloor(5);
  const s40 = getTowerSpeedForFloor(40);
  assert.ok(s5 > s0);
  assert.equal(s40, 285);

  const bounced = stepMovingTowerBlock(
    {
      centerX: 145,
      width: 100,
      height: 48,
      y: 48,
      vx: 200,
      boundHalfSpan: 150,
    },
    0.1
  );
  assert.ok(bounced.centerX <= 150 && bounced.centerX >= -150);
  assert.ok(bounced.vx < 0);

  const fall = stepFallingPiece(
    {
      centerX: 60,
      y: 120,
      width: 28,
      height: 48,
      vx: 70,
      vy: 30,
      rot: 0,
      vRot: 2.5,
      floorNum: 1,
      kind: 'overhang',
    },
    0.04
  );
  assert.equal(fall.vy, 30 - TOWER_GRAVITY * 0.04);
  assert.ok(fall.rot > 0);
});
