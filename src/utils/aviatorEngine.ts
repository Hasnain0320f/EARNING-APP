export type AviatorPhase = 'IDLE' | 'FLYING' | 'CASHED' | 'CRASHED';

export interface AviatorConfig {
  /** Linear growth term per second of elapsed flight time */
  linearRate: number;
  /** Quadratic acceleration term per second squared */
  quadRate: number;
  /** Probability of an immediate/near-1.00x round ending (0..1) */
  instantCrashChance: number;
  /** Probability of a short low-multiplier flight (0..1, cumulative after instant) */
  shortFlightChance: number;
  /** Probability of a medium flight (0..1, cumulative after short) */
  mediumFlightChance: number;
  /** Probability of a long flight (0..1, cumulative after medium); remainder is rare high */
  longFlightChance: number;
  /** Minimum multiplier (inclusive) */
  minMultiplier: number;
  /** Maximum multiplier cap (inclusive) */
  maxMultiplier: number;
}

export const DEFAULT_AVIATOR_CONFIG: AviatorConfig = {
  linearRate: 0.24,
  quadRate: 0.032,
  instantCrashChance: 0.14, // ~14% end immediately around 1.00x - 1.08x
  shortFlightChance: 0.36, // ~36% end early 1.09x - 1.65x
  mediumFlightChance: 0.3, // ~30% medium 1.66x - 3.00x
  longFlightChance: 0.15, // ~15% long 3.01x - 6.50x (remainder 5%: 6.51x - 12.00x)
  minMultiplier: 1.0,
  maxMultiplier: 12.0,
};

export interface AviatorRound {
  phase: AviatorPhase;
  bet: number;
  startTimeMs: number;
  crashPoint: number;
  crashDurationSec: number;
  currentMultiplier: number;
  payout: number;
  settled: boolean;
  endedReason: 'none' | 'manual_cashout' | 'auto_cashout' | 'round_ended';
}

/**
 * Pure timestamp-based multiplier growth curve (completely independent of FPS).
 * M(t) = 1 + linearRate * t + quadRate * t^2
 */
export function getMultiplierAtElapsedSec(
  elapsedSec: number,
  config: AviatorConfig = DEFAULT_AVIATOR_CONFIG
): number {
  const t = Math.max(0, elapsedSec);
  const raw = 1 + config.linearRate * t + config.quadRate * t * t;
  return Math.round(Math.min(config.maxMultiplier, Math.max(1, raw)) * 100) / 100;
}

/**
 * Exact inverse of M(t) so every target crashPoint maps to an exact frame-rate-independent duration.
 */
export function getElapsedSecForMultiplier(
  targetMultiplier: number,
  config: AviatorConfig = DEFAULT_AVIATOR_CONFIG
): number {
  const clamped = Math.max(1, Math.min(config.maxMultiplier, targetMultiplier));
  const delta = clamped - 1;
  if (delta <= 0) return 0;
  if (config.quadRate <= 0) {
    return delta / Math.max(0.01, config.linearRate);
  }
  const disc = config.linearRate * config.linearRate + 4 * config.quadRate * delta;
  return Math.max(0, (-config.linearRate + Math.sqrt(disc)) / (2 * config.quadRate));
}

/**
 * Samples a variable round ending multiplier from transparent, configurable demo brackets.
 */
export function sampleVariableCrashPoint(
  roll01: number,
  config: AviatorConfig = DEFAULT_AVIATOR_CONFIG
): number {
  const r = Math.max(0, Math.min(0.999999, roll01));
  const c1 = Math.max(0, Math.min(1, config.instantCrashChance));
  const c2 = Math.max(c1, Math.min(1, c1 + config.shortFlightChance));
  const c3 = Math.max(c2, Math.min(1, c2 + config.mediumFlightChance));
  const c4 = Math.max(c3, Math.min(1, c3 + config.longFlightChance));

  let val = 1.0;
  if (r < c1) {
    // Immediate / ultra-early end including exact 1.00x
    const t = c1 > 0 ? r / c1 : 0;
    val = 1.0 + t * 0.08;
  } else if (r < c2) {
    const t = c2 > c1 ? (r - c1) / (c2 - c1) : 0;
    val = 1.09 + t * 0.56;
  } else if (r < c3) {
    const t = c3 > c2 ? (r - c2) / (c3 - c2) : 0;
    val = 1.66 + t * 1.34;
  } else if (r < c4) {
    const t = c4 > c3 ? (r - c3) / (c4 - c3) : 0;
    val = 3.01 + t * 3.49;
  } else {
    const t = 1 > c4 ? (r - c4) / (1 - c4) : 0;
    val = 6.51 + t * (config.maxMultiplier - 6.51);
  }

  return Math.round(Math.max(config.minMultiplier, Math.min(config.maxMultiplier, val)) * 100) / 100;
}

export function calculateAviatorPayout(bet: number, multiplier: number): number {
  if (bet <= 0 || multiplier < 1) return 0;
  return Math.floor(bet * multiplier + 1e-9);
}

export function createAviatorRound(
  bet: number,
  nowMs: number,
  options?: {
    config?: AviatorConfig;
    roll01?: number;
    fixedCrashPoint?: number;
  }
): AviatorRound {
  const cfg = options?.config ?? DEFAULT_AVIATOR_CONFIG;
  const crashPoint =
    options?.fixedCrashPoint !== undefined
      ? Math.round(Math.max(1.0, Math.min(cfg.maxMultiplier, options.fixedCrashPoint)) * 100) / 100
      : sampleVariableCrashPoint(options?.roll01 ?? Math.random(), cfg);
  const crashDurationSec = getElapsedSecForMultiplier(crashPoint, cfg);

  return {
    phase: 'FLYING',
    bet,
    startTimeMs: nowMs,
    crashPoint,
    crashDurationSec,
    currentMultiplier: 1.0,
    payout: 0,
    settled: false,
    endedReason: 'none',
  };
}

/**
 * Evaluates exact wall-clock round state.
 * Always checks round ending FIRST so neither auto-cashout nor frame spikes can pay after crash.
 */
export function resolveAviatorTick(
  round: AviatorRound,
  nowMs: number,
  autoCashOutEnabled: boolean,
  autoCashOutTarget: number,
  config: AviatorConfig = DEFAULT_AVIATOR_CONFIG
): { round: AviatorRound; justEnded: boolean; justCashed: boolean } {
  if (round.phase !== 'FLYING') {
    return { round, justEnded: false, justCashed: false };
  }

  const elapsedSec = Math.max(0, (nowMs - round.startTimeMs) / 1000);

  // Check crash deadline FIRST (includes instant 1.00x rounds where crashDurationSec === 0)
  if (elapsedSec >= round.crashDurationSec) {
    return {
      justEnded: true,
      justCashed: false,
      round: {
        ...round,
        phase: 'CRASHED',
        currentMultiplier: round.crashPoint,
        payout: 0,
        settled: true,
        endedReason: 'round_ended',
      },
    };
  }

  const mult = getMultiplierAtElapsedSec(elapsedSec, config);
  if (
    autoCashOutEnabled &&
    Number.isFinite(autoCashOutTarget) &&
    autoCashOutTarget >= 1.1 &&
    mult >= autoCashOutTarget &&
    autoCashOutTarget < round.crashPoint
  ) {
    const lockedMult = Math.round(autoCashOutTarget * 100) / 100;
    const payout = calculateAviatorPayout(round.bet, lockedMult);
    return {
      justEnded: false,
      justCashed: true,
      round: {
        ...round,
        phase: 'CASHED',
        currentMultiplier: lockedMult,
        payout,
        settled: true,
        endedReason: 'auto_cashout',
      },
    };
  }

  return {
    justEnded: false,
    justCashed: false,
    round: {
      ...round,
      currentMultiplier: mult,
    },
  };
}

/**
 * Attempts a manual cash-out strictly verifying wall-clock time BEFORE accepting.
 * Returns cashedOut=false if the round has already expired (never falsely pays after crash).
 */
export function attemptAviatorCashOut(
  round: AviatorRound,
  nowMs: number,
  config: AviatorConfig = DEFAULT_AVIATOR_CONFIG
): { round: AviatorRound; cashedOut: boolean; expiredOnTap: boolean } {
  if (round.phase !== 'FLYING' || round.settled) {
    return { round, cashedOut: false, expiredOnTap: false };
  }

  const elapsedSec = Math.max(0, (nowMs - round.startTimeMs) / 1000);
  if (elapsedSec >= round.crashDurationSec) {
    return {
      cashedOut: false,
      expiredOnTap: true,
      round: {
        ...round,
        phase: 'CRASHED',
        currentMultiplier: round.crashPoint,
        payout: 0,
        settled: true,
        endedReason: 'round_ended',
      },
    };
  }

  const mult = getMultiplierAtElapsedSec(elapsedSec, config);
  const payout = calculateAviatorPayout(round.bet, mult);
  return {
    cashedOut: true,
    expiredOnTap: false,
    round: {
      ...round,
      phase: 'CASHED',
      currentMultiplier: mult,
      payout,
      settled: true,
      endedReason: 'manual_cashout',
    },
  };
}
