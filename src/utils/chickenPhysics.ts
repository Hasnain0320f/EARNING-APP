import {
  CHICKEN_LANE_MULTIPLIERS,
  getChickenCrashChance,
  getChickenLaneMultiplier,
  type ChickenDifficulty,
} from './rewardsLogic';

export type ChickenGameState =
  | 'READY'
  | 'MOVING'
  | 'SAFE'
  | 'IMPACT'
  | 'GAME_OVER'
  | 'RESTARTING';

export type VehicleKind = 'sedan' | 'taxi' | 'truck' | 'van' | 'sport';

export interface TrafficVehicle {
  laneIndex: number;
  kind: VehicleKind;
  bodyColor: string;
  accentColor: string;
  direction: 1 | -1; // 1 = driving down road, -1 = driving up road
  speedNorm: number; // normalized road heights per second
  yNorm: number; // center Y in normalized road coords (0 = top curb, 1 = bottom)
  lengthNorm: number; // vehicle length as fraction of road height
  widthRatio: number; // vehicle width as fraction of lane width
  activeHazard: boolean; // true while executing the synchronized collision pass
}

export const CHICKEN_MOVE_DURATION_SEC = 0.34;
export const CHICKEN_IMPACT_SETTLE_SEC = 0.68;
export const CHICKEN_ROAD_Y_NORM = 0.68; // vertical lane row where stepping tiles & chicken travel
export const CHICKEN_HITBOX_HALF_Y = 0.055; // normalized road half-height of chicken collision box

const ALLOWED_TRANSITIONS: Record<ChickenGameState, readonly ChickenGameState[]> = {
  READY: ['MOVING', 'RESTARTING'],
  MOVING: ['SAFE', 'IMPACT', 'RESTARTING'],
  SAFE: ['MOVING', 'GAME_OVER', 'RESTARTING'],
  IMPACT: ['GAME_OVER', 'RESTARTING'],
  GAME_OVER: ['RESTARTING'],
  RESTARTING: ['READY'],
};

const VEHICLE_PRESETS: Array<{
  kind: VehicleKind;
  bodyColor: string;
  accentColor: string;
  lengthNorm: number;
  widthRatio: number;
  baseSpeed: number;
}> = [
  { kind: 'sedan', bodyColor: '#2563eb', accentColor: '#93c5fd', lengthNorm: 0.22, widthRatio: 0.56, baseSpeed: 0.46 },
  { kind: 'taxi', bodyColor: '#facc15', accentColor: '#1f2937', lengthNorm: 0.23, widthRatio: 0.56, baseSpeed: 0.5 },
  { kind: 'van', bodyColor: '#f8fafc', accentColor: '#475569', lengthNorm: 0.28, widthRatio: 0.6, baseSpeed: 0.4 },
  { kind: 'truck', bodyColor: '#dc2626', accentColor: '#e2e8f0', lengthNorm: 0.33, widthRatio: 0.64, baseSpeed: 0.36 },
  { kind: 'sport', bodyColor: '#10b981', accentColor: '#fef08a', lengthNorm: 0.21, widthRatio: 0.55, baseSpeed: 0.62 },
];

export function canTransitionChickenState(
  from: ChickenGameState,
  to: ChickenGameState
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/**
 * Generates an explicit per-lane vehicle collision schedule ONCE per round.
 * true = oncoming vehicle collides on arrival, false = lane is clear to cross.
 */
export function generateLaneHazardMap(
  difficulty: ChickenDifficulty,
  laneCount?: number,
  rng: () => number = Math.random
): boolean[] {
  const count = laneCount ?? CHICKEN_LANE_MULTIPLIERS[difficulty].length;
  const base = getChickenCrashChance(difficulty);
  const map: boolean[] = [];
  for (let i = 0; i < count; i++) {
    const chance = Math.min(0.84, base + i * 0.02);
    map.push(rng() < chance);
  }
  return map;
}

export function createTrafficVehicles(
  laneCount: number,
  rng: () => number = Math.random
): TrafficVehicle[] {
  const list: TrafficVehicle[] = [];
  for (let i = 0; i < laneCount; i++) {
    const presetIdx = Math.floor(rng() * VEHICLE_PRESETS.length) % VEHICLE_PRESETS.length;
    const preset = VEHICLE_PRESETS[presetIdx];
    const direction: 1 | -1 = i % 2 === 0 ? 1 : -1;
    // Start vehicles neatly offscreen at top/bottom ends so READY lane is clear visually
    const startOffset = 0.22 + rng() * 0.55;
    const yNorm = direction === 1 ? -startOffset : 1 + startOffset;
    list.push({
      laneIndex: i,
      kind: preset.kind,
      bodyColor: preset.bodyColor,
      accentColor: preset.accentColor,
      direction,
      speedNorm: preset.baseSpeed * (0.9 + rng() * 0.22),
      yNorm,
      lengthNorm: preset.lengthNorm,
      widthRatio: preset.widthRatio,
      activeHazard: false,
    });
  }
  return list;
}

export function easeInOutCubic(t: number): number {
  const p = Math.max(0, Math.min(1, t));
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}

export interface ChickenMoveState {
  fromLane: number;
  toLane: number;
  elapsedSec: number;
  durationSec: number;
}

export interface ChickenMoveSample {
  lanePos: number;
  arc01: number;
  progress: number;
  arrived: boolean;
}

export function sampleChickenMove(move: ChickenMoveState): ChickenMoveSample {
  const progress = Math.max(0, Math.min(1, move.elapsedSec / Math.max(0.05, move.durationSec)));
  const eased = easeInOutCubic(progress);
  const lanePos = move.fromLane + (move.toLane - move.fromLane) * eased;
  const arc01 = progress >= 1 ? 0 : 4 * progress * (1 - progress);
  return {
    lanePos,
    arc01,
    progress,
    arrived: progress >= 1,
  };
}

/**
 * Checks vertical bounding-box overlap between a vehicle traveling in lane `laneIndex`
 * and the chicken standing/landing at CHICKEN_ROAD_Y_NORM in that same lane.
 */
export function doesVehicleHitChicken(
  vehicle: TrafficVehicle,
  chickenLane: number,
  chickenYNorm = CHICKEN_ROAD_Y_NORM
): boolean {
  if (vehicle.laneIndex !== chickenLane) return false;
  const vHalfLen = vehicle.lengthNorm * 0.5;
  const vTop = vehicle.yNorm - vHalfLen;
  const vBottom = vehicle.yNorm + vHalfLen;
  const cTop = chickenYNorm - CHICKEN_HITBOX_HALF_Y;
  const cBottom = chickenYNorm + CHICKEN_HITBOX_HALF_Y;
  return vBottom >= cTop && vTop <= cBottom;
}

export interface ChickenRoundModel {
  state: ChickenGameState;
  difficulty: ChickenDifficulty;
  bet: number;
  confirmedLane: number; // -1 = START sidewalk, 0..N-1 = safely crossed lanes
  targetLane: number;
  hazardMap: boolean[];
  vehicles: TrafficVehicle[];
  move: ChickenMoveState | null;
  impactElapsedSec: number;
  impactVehicleKind: VehicleKind | null;
  collisionProcessed: boolean;
  roundSettled: boolean;
  outcome: 'none' | 'cashed' | 'collision' | 'cleared';
  payout: number;
  lastEvent: string;
}

export function createChickenRound(
  difficulty: ChickenDifficulty,
  bet: number,
  rng: () => number = Math.random
): ChickenRoundModel {
  const hazardMap = generateLaneHazardMap(difficulty, undefined, rng);
  const vehicles = createTrafficVehicles(hazardMap.length, rng);
  return {
    state: 'READY',
    difficulty,
    bet,
    confirmedLane: -1,
    targetLane: -1,
    hazardMap,
    vehicles,
    move: null,
    impactElapsedSec: 0,
    impactVehicleKind: null,
    collisionProcessed: false,
    roundSettled: false,
    outcome: 'none',
    payout: 0,
    lastEvent: 'READY',
  };
}

export function beginChickenStep(model: ChickenRoundModel): {
  model: ChickenRoundModel;
  started: boolean;
} {
  if (!canTransitionChickenState(model.state, 'MOVING')) {
    return { model, started: false };
  }
  const nextLane = model.confirmedLane + 1;
  if (nextLane >= model.hazardMap.length) {
    return { model, started: false };
  }

  // Synchronize the oncoming vehicle strictly for the target lane
  const isHazardTarget = Boolean(model.hazardMap[nextLane]);
  const updatedVehicles = model.vehicles.map((v) => {
    if (v.laneIndex !== nextLane) return v;
    if (!isHazardTarget) {
      // Safe lane: keep vehicle safely out of the chicken crossing corridor
      const safeParkedY = v.direction === 1 ? -0.35 : 1.35;
      return { ...v, yNorm: safeParkedY, activeHazard: false };
    }
    // Hazard lane: launch vehicle from the approaching edge timed to arrive EXACTLY at tile landing
    const approachDist = v.lengthNorm * 0.5 + 0.34;
    const startY =
      v.direction === 1 ? CHICKEN_ROAD_Y_NORM - approachDist : CHICKEN_ROAD_Y_NORM + approachDist;
    return {
      ...v,
      yNorm: startY,
      activeHazard: true,
    };
  });

  return {
    started: true,
    model: {
      ...model,
      state: 'MOVING',
      targetLane: nextLane,
      vehicles: updatedVehicles,
      move: {
        fromLane: model.confirmedLane,
        toLane: nextLane,
        elapsedSec: 0,
        durationSec: CHICKEN_MOVE_DURATION_SEC,
      },
      collisionProcessed: false,
      impactVehicleKind: null,
      lastEvent: `MOVING->L${nextLane}`,
    },
  };
}

export interface ChickenTickResult {
  model: ChickenRoundModel;
  enteredSafeLane: number | null;
  triggeredCollisionLane: number | null;
  finishedRound: boolean;
  lanePos: number;
  arc01: number;
}

function advanceAmbientTraffic(
  vehicles: TrafficVehicle[],
  dtSec: number,
  confirmedLane: number,
  activeTargetLane: number,
  isHazardMoving: boolean,
  isImpactState: boolean,
  impactLane: number
): TrafficVehicle[] {
  const safeDt = Math.min(0.05, Math.max(0, dtSec));
  return vehicles.map((v) => {
    // Keep vehicle locked to synchronized movement during target approach or impact settle
    if (isHazardMoving && v.laneIndex === activeTargetLane) {
      return v;
    }
    if (isImpactState && v.laneIndex === impactLane) {
      return v;
    }
    // Cleared lanes behind chicken & lane currently occupied by chicken stay clear
    if (v.laneIndex <= confirmedLane) {
      const parked = v.direction === 1 ? -0.45 : 1.45;
      return { ...v, yNorm: parked, activeHazard: false };
    }
    // Safe lane being crossed: prevent ambient traffic from visually touching chicken
    if (v.laneIndex === activeTargetLane && !isHazardMoving) {
      const parked = v.direction === 1 ? -0.42 : 1.42;
      return { ...v, yNorm: parked, activeHazard: false };
    }

    // Cruise smoothly on upcoming lanes (>= confirmedLane + 1)
    let nextY = v.yNorm + v.direction * v.speedNorm * safeDt;
    const margin = v.lengthNorm + 0.35;
    if (v.direction === 1 && nextY > 1 + margin) {
      nextY = -margin;
    } else if (v.direction === -1 && nextY < -margin) {
      nextY = 1 + margin;
    }
    return { ...v, yNorm: nextY, activeHazard: false };
  });
}

export function advanceChickenRound(
  model: ChickenRoundModel,
  dtSec: number
): ChickenTickResult {
  const safeDt = Math.max(0, dtSec);

  if (model.state === 'MOVING' && model.move) {
    const nextElapsed = model.move.elapsedSec + safeDt;
    const sample = sampleChickenMove({ ...model.move, elapsedSec: nextElapsed });
    const dest = model.move.toLane;
    const isHazard = Boolean(model.hazardMap[dest]);

    // Update synchronized hazard vehicle position to match exact move progress
    const syncedVehicles = advanceAmbientTraffic(
      model.vehicles,
      safeDt,
      model.confirmedLane,
      dest,
      isHazard,
      false,
      -1
    ).map((v) => {
      if (!isHazard || v.laneIndex !== dest) return v;
      const approachDist = v.lengthNorm * 0.5 + 0.34;
      const startY =
        v.direction === 1 ? CHICKEN_ROAD_Y_NORM - approachDist : CHICKEN_ROAD_Y_NORM + approachDist;
      // Arrive at exact center overlap with chicken at progress === 1
      const yNorm = startY + (CHICKEN_ROAD_Y_NORM - startY) * Math.min(1, sample.progress);
      return { ...v, yNorm, activeHazard: true };
    });

    if (!sample.arrived) {
      return {
        model: {
          ...model,
          vehicles: syncedVehicles,
          move: { ...model.move, elapsedSec: nextElapsed },
        },
        enteredSafeLane: null,
        triggeredCollisionLane: null,
        finishedRound: false,
        lanePos: sample.lanePos,
        arc01: sample.arc01,
      };
    }

    if (model.collisionProcessed) {
      return {
        model: { ...model, vehicles: syncedVehicles, move: null },
        enteredSafeLane: null,
        triggeredCollisionLane: null,
        finishedRound: false,
        lanePos: dest,
        arc01: 0,
      };
    }

    // Verify genuine vehicle-chicken bounding box collision on arrival (lag-safe even for huge dt!)
    const laneVehicle = syncedVehicles.find((v) => v.laneIndex === dest);
    const collided = isHazard && Boolean(laneVehicle && doesVehicleHitChicken(laneVehicle, dest));

    if (collided) {
      return {
        model: {
          ...model,
          state: 'IMPACT',
          vehicles: syncedVehicles,
          move: null,
          targetLane: dest,
          impactElapsedSec: 0,
          impactVehicleKind: laneVehicle?.kind ?? 'sedan',
          collisionProcessed: true,
          outcome: 'collision',
          payout: 0,
          lastEvent: `IMPACT@L${dest}`,
        },
        enteredSafeLane: null,
        triggeredCollisionLane: dest,
        finishedRound: false,
        lanePos: dest,
        arc01: 0,
      };
    }

    // Safe lane reached cleanly without collision
    const reachedEnd = dest >= model.hazardMap.length - 1;
    if (reachedEnd) {
      const topMult = getChickenLaneMultiplier(dest, model.difficulty);
      const payout = Math.floor(model.bet * topMult + 1e-9);
      return {
        model: {
          ...model,
          state: 'GAME_OVER',
          confirmedLane: dest,
          targetLane: dest,
          vehicles: syncedVehicles,
          move: null,
          collisionProcessed: true,
          roundSettled: true,
          outcome: 'cleared',
          payout,
          lastEvent: `CLEARED@L${dest}`,
        },
        enteredSafeLane: dest,
        triggeredCollisionLane: null,
        finishedRound: true,
        lanePos: dest,
        arc01: 0,
      };
    }

    return {
      model: {
        ...model,
        state: 'SAFE',
        confirmedLane: dest,
        targetLane: dest,
        vehicles: syncedVehicles,
        move: null,
        collisionProcessed: true,
        lastEvent: `SAFE@L${dest}`,
      },
      enteredSafeLane: dest,
      triggeredCollisionLane: null,
      finishedRound: false,
      lanePos: dest,
      arc01: 0,
    };
  }

  if (model.state === 'IMPACT') {
    const nextImpactTime = model.impactElapsedSec + safeDt;
    const settlingVehicles = model.vehicles.map((v) => {
      if (v.laneIndex !== model.targetLane) return v;
      // Car skids briefly forward through the impact zone after hitting chicken
      const slideDt = Math.min(0.05, safeDt);
      const skidSpeed = Math.max(0, 0.28 - model.impactElapsedSec * 0.45);
      return {
        ...v,
        yNorm: v.yNorm + v.direction * skidSpeed * slideDt,
      };
    });

    if (nextImpactTime >= CHICKEN_IMPACT_SETTLE_SEC && !model.roundSettled) {
      return {
        model: {
          ...model,
          state: 'GAME_OVER',
          vehicles: settlingVehicles,
          impactElapsedSec: nextImpactTime,
          roundSettled: true,
          outcome: 'collision',
          payout: 0,
          lastEvent: `GAME_OVER@L${model.targetLane}`,
        },
        enteredSafeLane: null,
        triggeredCollisionLane: null,
        finishedRound: true,
        lanePos: model.targetLane,
        arc01: 0,
      };
    }

    return {
      model: {
        ...model,
        vehicles: settlingVehicles,
        impactElapsedSec: nextImpactTime,
      },
      enteredSafeLane: null,
      triggeredCollisionLane: null,
      finishedRound: false,
      lanePos: model.targetLane,
      arc01: 0,
    };
  }

  // READY, SAFE, or GAME_OVER: cruise ambient upcoming traffic cleanly
  const cruising = advanceAmbientTraffic(
    model.vehicles,
    safeDt,
    model.confirmedLane,
    model.state === 'GAME_OVER' ? model.targetLane : -1,
    false,
    model.state === 'GAME_OVER' && model.outcome === 'collision',
    model.targetLane
  );

  return {
    model: { ...model, vehicles: cruising },
    enteredSafeLane: null,
    triggeredCollisionLane: null,
    finishedRound: false,
    lanePos:
      model.state === 'GAME_OVER' && model.outcome === 'collision'
        ? model.targetLane
        : model.confirmedLane,
    arc01: 0,
  };
}

export function cashOutChickenRound(model: ChickenRoundModel): {
  model: ChickenRoundModel;
  cashedOut: boolean;
} {
  if (model.state !== 'SAFE' || model.confirmedLane < 0 || model.roundSettled) {
    return { model, cashedOut: false };
  }
  const mult = getChickenLaneMultiplier(model.confirmedLane, model.difficulty);
  const payout = Math.floor(model.bet * mult + 1e-9);
  return {
    cashedOut: true,
    model: {
      ...model,
      state: 'GAME_OVER',
      roundSettled: true,
      outcome: 'cashed',
      payout,
      lastEvent: `CASHOUT@L${model.confirmedLane}`,
    },
  };
}

export function restartChickenRound(
  difficulty: ChickenDifficulty,
  bet: number,
  rng: () => number = Math.random
): ChickenRoundModel {
  return createChickenRound(difficulty, bet, rng);
}
