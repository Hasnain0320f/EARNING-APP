export const TOWER_GRAVITY = 1320;
export const BASE_TOWER_WIDTH = 128;
export const BASE_TOWER_HEIGHT = 48;
export const MIN_SUPPORTED_WIDTH_PX = 8;
export const MIN_SUPPORT_RATIO = 0.12;
export const PERFECT_SNAP_PX = 5;

export interface TowerBlockRect {
  centerX: number; // world px relative to tower center (0)
  width: number; // exact horizontal width in world px
  height: number;
  y: number; // bottom Y in world px (0 = ground surface, increases upward)
}

export interface MovingTowerBlock {
  centerX: number;
  width: number;
  height: number;
  y: number;
  vx: number; // signed horizontal speed (world px/sec)
  boundHalfSpan: number; // max +/- excursion from 0
}

export interface FallingTowerPiece {
  centerX: number;
  y: number; // bottom Y in world px
  width: number;
  height: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  floorNum: number;
  kind: 'overhang' | 'miss' | 'collapse';
}

export type TowerPlacementOutcome = 'perfect' | 'trimmed' | 'unstable_fall' | 'zero_overlap';

export interface TowerPlacementResult {
  outcome: TowerPlacementOutcome;
  overlapWidth: number;
  offsetPx: number;
  placedBlock: TowerBlockRect | null;
  overhangPiece: FallingTowerPiece | null;
  fallingFullBlock: FallingTowerPiece | null;
}

/**
 * Controlled progressive horizontal speed with smooth ramp and hard cap.
 */
export function getTowerSpeedForFloor(floorIndex: number): number {
  const f = Math.max(0, floorIndex);
  return Math.min(285, 132 + f * 9.5);
}

/**
 * Advances moving block horizontally with sub-stepped boundary bounces
 * so even frame spikes cannot tunnel outside the playable span.
 */
export function stepMovingTowerBlock(
  block: MovingTowerBlock,
  dtSec: number,
  maxStep = 0.016
): MovingTowerBlock {
  let remaining = Math.max(0, Math.min(0.25, dtSec));
  let centerX = block.centerX;
  let vx = block.vx;
  const limit = Math.max(block.width * 0.5, block.boundHalfSpan);

  while (remaining > 0) {
    const step = Math.min(remaining, maxStep);
    centerX += vx * step;
    if (centerX >= limit) {
      centerX = limit - (centerX - limit);
      vx = -Math.abs(vx);
    } else if (centerX <= -limit) {
      centerX = -limit + (-limit - centerX);
      vx = Math.abs(vx);
    }
    remaining -= step;
  }

  return { ...block, centerX, vx };
}

/**
 * Resolves exact 2D horizontal overlap between the moving block and top support block.
 * - zero_overlap: no intersection -> full block falls off & game over.
 * - unstable_fall: tiny sliver (<8px or <12% of support width) -> tips & falls off & game over.
 * - perfect: offset within PERFECT_SNAP_PX -> snaps flush, keeps full width, no cut piece.
 * - trimmed: keeps exact overlap width centered at overlap midpoint, slices overhang into falling piece.
 */
export function resolveTowerPlacement(
  moving: MovingTowerBlock,
  support: TowerBlockRect,
  floorNum: number
): TowerPlacementResult {
  const moveLeft = moving.centerX - moving.width / 2;
  const moveRight = moving.centerX + moving.width / 2;
  const supLeft = support.centerX - support.width / 2;
  const supRight = support.centerX + support.width / 2;

  const overlapLeft = Math.max(moveLeft, supLeft);
  const overlapRight = Math.min(moveRight, supRight);
  const overlapWidth = Math.max(0, overlapRight - overlapLeft);
  const offsetPx = moving.centerX - support.centerX;
  const placedY = support.y + support.height;

  // Complete miss: zero overlap
  if (overlapWidth <= 0) {
    const dir = offsetPx >= 0 ? 1 : -1;
    return {
      outcome: 'zero_overlap',
      overlapWidth: 0,
      offsetPx,
      placedBlock: null,
      overhangPiece: null,
      fallingFullBlock: {
        centerX: moving.centerX,
        y: moving.y,
        width: moving.width,
        height: moving.height,
        vx: dir * 68,
        vy: -20,
        rot: 0,
        vRot: dir * 3.1,
        floorNum,
        kind: 'miss',
      },
    };
  }

  // Exact/near-exact alignment snap (no awkward 1px micro-shaves)
  if (Math.abs(offsetPx) <= PERFECT_SNAP_PX && Math.abs(moving.width - support.width) <= 2) {
    return {
      outcome: 'perfect',
      overlapWidth: support.width,
      offsetPx,
      placedBlock: {
        centerX: support.centerX,
        width: support.width,
        height: moving.height,
        y: placedY,
      },
      overhangPiece: null,
      fallingFullBlock: null,
    };
  }

  // Tiny unstable sliver cannot support a tower floor -> tips and falls off
  const minRequired = Math.max(MIN_SUPPORTED_WIDTH_PX, support.width * MIN_SUPPORT_RATIO);
  if (overlapWidth < minRequired) {
    const dir = offsetPx >= 0 ? 1 : -1;
    return {
      outcome: 'unstable_fall',
      overlapWidth,
      offsetPx,
      placedBlock: null,
      overhangPiece: null,
      fallingFullBlock: {
        centerX: moving.centerX,
        y: moving.y,
        width: moving.width,
        height: moving.height,
        vx: dir * 105,
        vy: 55,
        rot: 0,
        vRot: dir * 3.9,
        floorNum,
        kind: 'miss',
      },
    };
  }

  // Partial overlap: trim strictly to the overlapping span
  const placedCenterX = (overlapLeft + overlapRight) / 2;
  const placedBlock: TowerBlockRect = {
    centerX: placedCenterX,
    width: overlapWidth,
    height: moving.height,
    y: placedY,
  };

  let overhangPiece: FallingTowerPiece | null = null;
  if (moveRight > supRight + 0.5) {
    const cutW = moveRight - supRight;
    overhangPiece = {
      centerX: supRight + cutW / 2,
      y: placedY,
      width: cutW,
      height: moving.height,
      vx: 72,
      vy: 30,
      rot: 0,
      vRot: 2.9,
      floorNum,
      kind: 'overhang',
    };
  } else if (moveLeft < supLeft - 0.5) {
    const cutW = supLeft - moveLeft;
    overhangPiece = {
      centerX: moveLeft + cutW / 2,
      y: placedY,
      width: cutW,
      height: moving.height,
      vx: -72,
      vy: 30,
      rot: 0,
      vRot: -2.9,
      floorNum,
      kind: 'overhang',
    };
  }

  return {
    outcome: 'trimmed',
    overlapWidth,
    offsetPx,
    placedBlock,
    overhangPiece,
    fallingFullBlock: null,
  };
}

/**
 * Integrates falling overhang/missed/collapsed pieces with consistent downward gravity & spin.
 */
export function stepFallingPiece(piece: FallingTowerPiece, dtSec: number): FallingTowerPiece {
  const dt = Math.max(0, Math.min(0.05, dtSec));
  const vy = piece.vy - TOWER_GRAVITY * dt;
  return {
    ...piece,
    centerX: piece.centerX + piece.vx * dt,
    y: piece.y + vy * dt,
    vy,
    rot: piece.rot + piece.vRot * dt,
  };
}
