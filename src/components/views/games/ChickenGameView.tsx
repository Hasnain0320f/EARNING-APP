import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  CHICKEN_LANE_MULTIPLIERS,
  clampCrashBet,
  formatCoins,
  getChickenCrashChance,
  getChickenLaneMultiplier,
  type ChickenDifficulty,
} from '../../../utils/rewardsLogic';
import {
  advanceChickenRound,
  beginChickenStep,
  cashOutChickenRound,
  CHICKEN_ROAD_Y_NORM,
  createChickenRound,
  restartChickenRound,
  type ChickenGameState,
  type ChickenRoundModel,
  type TrafficVehicle,
} from '../../../utils/chickenPhysics';
import { CoinIcon } from '../../Icons';
import { GameLoader } from '../../GameLoader';

interface ChickenGameViewProps {
  coins: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExit: () => void;
  onRoundComplete: (bet: number, payout: number, laneReached: number, cashedOut: boolean) => void;
  onNavigateStore: () => void;
}

interface ImpactParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'feather' | 'star';
}

interface HudSnapshot {
  state: ChickenGameState;
  confirmedLane: number;
  targetLane: number;
  outcome: ChickenRoundModel['outcome'];
  payout: number;
  lastEvent: string;
  impactVehicleKind: ChickenRoundModel['impactVehicleKind'];
}

const BET_PRESETS = [50, 100, 250, 500];
const DIFFICULTIES: { id: ChickenDifficulty; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
  { id: 'hardcore', label: 'Hardcore' },
];

function isDebugEnabled(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('debug') === '1';
  } catch {
    return false;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawPassedGoldCoinTile(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Crisp checkmark badge for safely crossed lane
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = Math.max(2.5, r * 0.14);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.32, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.08, cy + r * 0.28);
  ctx.lineTo(cx + r * 0.35, cy - r * 0.24);
  ctx.stroke();
}

function drawRoadVehicle(
  ctx: CanvasRenderingContext2D,
  vehicle: TrafficVehicle,
  laneCenterX: number,
  laneW: number,
  roadTop: number,
  roadSpanH: number
) {
  const aspectRatio = vehicle.kind === 'truck' ? 2.05 : vehicle.kind === 'van' ? 1.82 : 1.62;
  const maxByLane = Math.round(laneW * 0.56);
  const maxByRoad = Math.round(roadSpanH * 0.42);
  let vLen = Math.max(54, Math.min(maxByRoad, Math.round(vehicle.lengthNorm * roadSpanH * 1.15)));
  let vWid = Math.min(maxByLane, Math.round(vLen / aspectRatio));
  if (vWid < 28) {
    vWid = 28;
    vLen = Math.round(vWid * aspectRatio);
  }
  const centerY = roadTop + vehicle.yNorm * roadSpanH;

  // Skip drawing if fully outside road bounds
  if (centerY + vLen < roadTop - 20 || centerY - vLen > roadTop + roadSpanH + 40) {
    return;
  }

  ctx.save();
  ctx.translate(Math.round(laneCenterX), Math.round(centerY));
  if (vehicle.direction === -1) {
    ctx.rotate(Math.PI);
  }

  const hw = vWid / 2;
  const hh = vLen / 2;

  // Subtle ground shadow under vehicle
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  drawRoundedRect(ctx, -hw + 3, -hh + 5, vWid, vLen, 9);
  ctx.fill();

  // Headlight beams pointing forward (+Y direction in local frame)
  const beamGrad = ctx.createLinearGradient(0, hh - 4, 0, hh + 38);
  beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
  beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(-hw + 4, hh - 2);
  ctx.lineTo(-hw - 8, hh + 38);
  ctx.lineTo(hw + 8, hh + 38);
  ctx.lineTo(hw - 4, hh - 2);
  ctx.closePath();
  ctx.fill();

  // Rubber tires peeking cleanly from sides
  ctx.fillStyle = '#0f172a';
  const tireW = 5;
  const tireH = Math.max(10, vLen * 0.18);
  const tireYTop = -hh + vLen * 0.18;
  const tireYBot = hh - vLen * 0.18 - tireH;
  ctx.fillRect(-hw - tireW + 2, tireYTop, tireW, tireH);
  ctx.fillRect(hw - 2, tireYTop, tireW, tireH);
  ctx.fillRect(-hw - tireW + 2, tireYBot, tireW, tireH);
  ctx.fillRect(hw - 2, tireYBot, tireW, tireH);

  // Main vehicle chassis
  ctx.fillStyle = vehicle.bodyColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, -hw, -hh, vWid, vLen, vehicle.kind === 'truck' || vehicle.kind === 'van' ? 7 : 11);
  ctx.fill();
  ctx.stroke();

  if (vehicle.kind === 'truck') {
    // Cargo trailer box + cab separation
    const cabH = vLen * 0.32;
    ctx.fillStyle = '#f1f5f9';
    drawRoundedRect(ctx, -hw + 2, -hh + 2, vWid - 4, vLen - cabH - 3, 5);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Ribbed cargo roof lines
    ctx.strokeStyle = 'rgba(100,116,139,0.45)';
    for (let ly = -hh + 10; ly < hh - cabH - 6; ly += 10) {
      ctx.beginPath();
      ctx.moveTo(-hw + 6, ly);
      ctx.lineTo(hw - 6, ly);
      ctx.stroke();
    }

    // Cab windshield
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, -hw + 5, hh - cabH + 4, vWid - 10, cabH * 0.48, 3);
    ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.globalAlpha = 0.45;
    ctx.fillRect(-hw + 7, hh - cabH + 6, vWid * 0.32, cabH * 0.25);
    ctx.globalAlpha = 1;
  } else if (vehicle.kind === 'van') {
    // Roof panel with subtle center stripe
    ctx.fillStyle = '#e2e8f0';
    drawRoundedRect(ctx, -hw + 4, -hh + 5, vWid - 8, vLen - 22, 5);
    ctx.fill();
    ctx.fillStyle = vehicle.accentColor;
    ctx.fillRect(-3, -hh + 8, 6, vLen - 30);

    // Front windshield
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -hw + 5, hh - 19, vWid - 10, 12, 3);
    ctx.fill();
  } else {
    // Sedan, taxi, or sport car styling
    // Rear window
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -hw + 6, -hh + 8, vWid - 12, vLen * 0.16, 3);
    ctx.fill();

    // Roof cap
    ctx.fillStyle = vehicle.kind === 'sport' ? vehicle.accentColor : vehicle.bodyColor;
    drawRoundedRect(ctx, -hw + 6, -hh + vLen * 0.24, vWid - 12, vLen * 0.34, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Front racing stripe on sports car
    if (vehicle.kind === 'sport') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-3, -hh + 2, 6, vLen - 4);
    }

    // Taxi roof sign
    if (vehicle.kind === 'taxi') {
      ctx.fillStyle = '#111827';
      ctx.fillRect(-9, -4, 18, 9);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-7, -2, 14, 5);
    }

    // Front windshield
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -hw + 5, hh - vLen * 0.35, vWid - 10, vLen * 0.2, 4);
    ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.globalAlpha = 0.45;
    ctx.fillRect(-hw + 8, hh - vLen * 0.33, vWid * 0.35, vLen * 0.1);
    ctx.globalAlpha = 1;
  }

  // Headlights (front, +Y)
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(-hw + 4, hh - 4, 8, 4);
  ctx.fillRect(hw - 12, hh - 4, 8, 4);

  // Taillights (rear, -Y)
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-hw + 4, -hh, 7, 3);
  ctx.fillRect(hw - 11, -hh, 7, 3);

  ctx.restore();
}

function drawArticulatedChicken(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  hopHeight: number,
  time: number,
  wingFlap: number,
  impacted: boolean,
  scale: number
) {
  const shadowScale = Math.max(0.45, 1 - hopHeight / (120 * scale));
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${0.44 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 5 * scale, 28 * scale * shadowScale, 8 * scale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const cy = groundY - hopHeight - (impacted ? 18 : 34) * scale;
  ctx.save();
  ctx.translate(x, cy);
  ctx.scale(scale, scale);

  if (impacted) {
    // Comic dizzy impact pose with spinning stars (zero fire/roast assets)
    ctx.save();
    ctx.scale(1.25, 0.72);
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 8, 28, 22, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red comb flattened
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-8, -12, 7, 0, Math.PI * 2);
    ctx.arc(2, -14, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Dizzy X eyes
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    [-6, 10].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 4, 0); ctx.lineTo(ex + 4, 8);
      ctx.moveTo(ex + 4, 0); ctx.lineTo(ex - 4, 8);
      ctx.stroke();
    });

    // Beak sideways
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(16, 4);
    ctx.lineTo(30, 8);
    ctx.lineTo(16, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Orbiting dizzy stars above chicken
    for (let i = 0; i < 3; i++) {
      const ang = time * 4.5 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(ang) * 26;
      const sy = -28 + Math.sin(ang) * 8;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  const breath = Math.sin(time * 5.2) * 1.4;
  const tilt = hopHeight > 3 ? -0.14 : Math.sin(time * 2.6) * 0.025;
  ctx.translate(0, breath);
  ctx.rotate(tilt);

  const stride = hopHeight > 3 ? 9 : Math.sin(time * 6) * 1.4;
  [-1, 1].forEach((side) => {
    const lx = side === -1 ? -8 : 10;
    const kneeY = 25 + (side === -1 ? -stride * 0.4 : stride * 0.4);
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, 17);
    ctx.lineTo(lx + (hopHeight > 3 ? side * 5 : 0), kneeY);
    ctx.lineTo(lx + (hopHeight > 3 ? side * 7 : 1), 36);
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lx + (hopHeight > 3 ? side * 7 : 1), 36);
    ctx.lineTo(lx + 11, 37);
    ctx.moveTo(lx + (hopHeight > 3 ? side * 7 : 1), 36);
    ctx.lineTo(lx - 4, 37);
    ctx.stroke();
  });

  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-25, 2, 10, 6.5, -0.55, 0, Math.PI * 2);
  ctx.ellipse(-23, -6, 9, 5.5, -0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(-2, -3, 20, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(6, 3, 12, 14, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(-11, 2);
  ctx.rotate(-0.2 + wingFlap * 0.7);
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-6, 4, 13, 8.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-2, -28, 7.5, Math.PI * 0.85, Math.PI * 2.1);
  ctx.arc(8, -31, 8.5, Math.PI * 0.8, Math.PI * 2.15);
  ctx.arc(16, -25, 6.5, Math.PI * 0.85, Math.PI * 2.1);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(17, -3, 4.8, 7.5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const isBlinking = Math.sin(time * 0.9) > 0.96;
  [
    { ex: 8, ey: -14, r: 9 },
    { ex: 19, ey: -15, r: 8 },
  ].forEach((eye) => {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(eye.ex, eye.ey, eye.r, isBlinking ? 1.5 : eye.r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isBlinking) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(eye.ex + 2.4, eye.ey - 0.5, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eye.ex + 3.6, eye.ey - 2, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(17, -11);
  ctx.lineTo(34, -7);
  ctx.lineTo(17, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (hopHeight > 3) {
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(17, -3);
    ctx.lineTo(30, 3);
    ctx.lineTo(16, 3);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function ChickenGameView({
  coins,
  soundEnabled,
  onToggleSound,
  onExit,
  onRoundComplete,
}: ChickenGameViewProps) {
  const [loading, setLoading] = useState(true);
  const [difficulty, setDifficulty] = useState<ChickenDifficulty>('hardcore');
  const [bet, setBet] = useState(100);
  const [error, setError] = useState<string | null>(null);
  const debugMode = useRef<boolean>(isDebugEnabled()).current;

  const modelRef = useRef<ChickenRoundModel>(createChickenRound('hardcore', 100));
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    state: modelRef.current.state,
    confirmedLane: modelRef.current.confirmedLane,
    targetLane: modelRef.current.targetLane,
    outcome: modelRef.current.outcome,
    payout: modelRef.current.payout,
    lastEvent: modelRef.current.lastEvent,
    impactVehicleKind: modelRef.current.impactVehicleKind,
  }));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 360, h: 360 });
  const cameraXRef = useRef(0);
  const particlesRef = useRef<ImpactParticle[]>([]);
  const shakeRef = useRef(0);
  const settlementNotifiedRef = useRef(false);
  const onRoundCompleteRef = useRef(onRoundComplete);
  const coinsRef = useRef(coins);

  useEffect(() => { onRoundCompleteRef.current = onRoundComplete; }, [onRoundComplete]);
  useEffect(() => { coinsRef.current = coins; }, [coins]);

  const syncHud = useCallback((m: ChickenRoundModel) => {
    setHud({
      state: m.state,
      confirmedLane: m.confirmedLane,
      targetLane: m.targetLane,
      outcome: m.outcome,
      payout: m.payout,
      lastEvent: m.lastEvent,
      impactVehicleKind: m.impactVehicleKind,
    });
  }, []);

  const notifySettlementOnce = useCallback((m: ChickenRoundModel) => {
    if (settlementNotifiedRef.current) return;
    settlementNotifiedRef.current = true;
    if (m.outcome === 'collision') {
      onRoundCompleteRef.current(m.bet, 0, Math.max(0, m.targetLane), false);
    } else if (m.outcome === 'cashed' || m.outcome === 'cleared') {
      onRoundCompleteRef.current(m.bet, m.payout, Math.max(0, m.confirmedLane + 1), true);
    }
  }, []);

  const handleRestart = useCallback((nextDiff?: ChickenDifficulty, nextBet?: number) => {
    const diff = nextDiff ?? modelRef.current.difficulty;
    const desiredBet = nextBet ?? bet;
    const safeBet = clampCrashBet(desiredBet, coinsRef.current);
    setError(null);
    if (safeBet <= 0 || safeBet > coinsRef.current) {
      setError('Not enough virtual points.');
      return null;
    }
    setBet(safeBet);
    settlementNotifiedRef.current = false;
    cameraXRef.current = 0;
    particlesRef.current = [];
    shakeRef.current = 0;
    const fresh = restartChickenRound(diff, safeBet);
    modelRef.current = fresh;
    syncHud(fresh);
    return fresh;
  }, [bet, syncHud]);

  const handleSelectDifficulty = useCallback((nextDiff: ChickenDifficulty) => {
    const st = modelRef.current.state;
    if (st === 'MOVING' || st === 'SAFE' || st === 'IMPACT') return;
    setDifficulty(nextDiff);
    const fresh = createChickenRound(nextDiff, clampCrashBet(bet, coinsRef.current) || bet);
    modelRef.current = fresh;
    settlementNotifiedRef.current = false;
    cameraXRef.current = 0;
    particlesRef.current = [];
    syncHud(fresh);
  }, [bet, syncHud]);

  const handleStartOrStep = useCallback(() => {
    setError(null);
    const cur = modelRef.current;

    if (cur.state === 'MOVING' || cur.state === 'IMPACT' || cur.state === 'RESTARTING') {
      return;
    }

    if (cur.state === 'GAME_OVER') {
      handleRestart(difficulty, bet);
      return;
    }

    if (cur.state === 'READY') {
      const safeBet = clampCrashBet(bet, coinsRef.current);
      if (safeBet <= 0 || safeBet > coinsRef.current) {
        setError('Not enough virtual points.');
        return;
      }
      setBet(safeBet);
      settlementNotifiedRef.current = false;
      const baseRound: ChickenRoundModel = { ...cur, bet: safeBet, difficulty };
      const step = beginChickenStep(baseRound);
      if (step.started) {
        modelRef.current = step.model;
        syncHud(step.model);
      }
      return;
    }

    if (cur.state === 'SAFE') {
      const step = beginChickenStep(cur);
      if (step.started) {
        modelRef.current = step.model;
        syncHud(step.model);
      }
    }
  }, [bet, difficulty, handleRestart, syncHud]);

  const handleCashOut = useCallback(() => {
    const res = cashOutChickenRound(modelRef.current);
    if (!res.cashedOut) return;
    modelRef.current = res.model;
    syncHud(res.model);
    notifySettlementOnce(res.model);
  }, [notifySettlementOnce, syncHud]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleStartOrStep();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleStartOrStep]);

  useEffect(() => {
    if (loading) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(240, Math.round(container.clientWidth));
      const h = Math.max(160, Math.round(container.clientHeight));
      sizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const rawDt = Math.max(0, (now - last) / 1000);
      const visualDt = Math.min(0.05, rawDt);
      last = now;
      const t = now / 1000;
      const { w, h } = sizeRef.current;

      const prevModel = modelRef.current;
      const tick = advanceChickenRound(prevModel, rawDt);
      modelRef.current = tick.model;
      const m = tick.model;

      const list = CHICKEN_LANE_MULTIPLIERS[m.difficulty];
      const totalCols = list.length + 1;
      const targetVisibleCols = w < 440 ? 3.05 : w < 720 ? 4.2 : 6.0;
      const laneW = Math.max(108, w / Math.min(totalCols, targetVisibleCols));
      const worldW = totalCols * laneW;
      const maxCamX = Math.max(0, worldW - w);

      const shoulderH = Math.max(32, Math.min(58, Math.round(h * 0.1)));
      const curbH = h < 280 ? 7 : 10;
      const roadTop = shoulderH + curbH;
      const stripH = h < 280 ? 8 : 11;
      const roadSpanH = Math.max(120, h - roadTop - stripH);
      const chickenGroundY = roadTop + roadSpanH * CHICKEN_ROAD_Y_NORM + 18;
      const charScale = Math.max(0.56, Math.min(0.98, Math.min(laneW / 130, roadSpanH / 215)));

      // Spawn comic collision dust, feathers & sparks once on vehicle impact
      if (tick.triggeredCollisionLane !== null) {
        shakeRef.current = 14;
        const ix = (tick.triggeredCollisionLane + 1.5) * laneW;
        const iy = roadTop + roadSpanH * CHICKEN_ROAD_Y_NORM;
        for (let i = 0; i < 18; i++) {
          const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
          const spd = 70 + Math.random() * 140;
          particlesRef.current.push({
            x: ix,
            y: iy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 3 + Math.random() * 4.5,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.35,
            color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#facc15' : '#94a3b8',
            shape: i % 3 === 0 ? 'feather' : i % 3 === 1 ? 'star' : 'circle',
          });
        }
        syncHud(m);
      } else if (tick.enteredSafeLane !== null || tick.finishedRound) {
        syncHud(m);
      }

      if (tick.finishedRound) {
        notifySettlementOnce(m);
      }

      const impactedNow =
        m.state === 'IMPACT' || (m.state === 'GAME_OVER' && m.outcome === 'collision');
      const hopHeight = impactedNow ? 0 : tick.arc01 * (48 * charScale);
      const wingFlap = hopHeight > 3 ? Math.sin(t * 28) : 0;

      const desiredCamX = Math.max(
        0,
        Math.min(maxCamX, (tick.lanePos + 1.5) * laneW - w * 0.36)
      );
      cameraXRef.current += (desiredCamX - cameraXRef.current) * Math.min(1, visualDt * 7);
      shakeRef.current = Math.max(0, shakeRef.current - visualDt * 28);

      particlesRef.current = particlesRef.current.filter((p) => {
        p.life += visualDt;
        p.x += p.vx * visualDt;
        p.y += p.vy * visualDt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        return p.life < p.maxLife;
      });

      // ---- DRAW HIGHWAY & VEHICLE SCENE ----
      ctx.save();
      const sx = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current : 0;
      const sy = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current : 0;
      ctx.translate(sx, sy);

      // 1. Top grass shoulder & guardrail sidewalk
      ctx.fillStyle = '#14532d';
      ctx.fillRect(0, 0, w, shoulderH);
      ctx.fillStyle = '#166534';
      ctx.fillRect(0, 0, w, Math.max(6, shoulderH - 12));

      // Concrete curb separating sidewalk & highway
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, shoulderH, w, curbH);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, shoulderH, w, 3);

      // 2. Smooth multi-lane slate asphalt road
      const roadGrad = ctx.createLinearGradient(0, roadTop, 0, h);
      roadGrad.addColorStop(0, '#2a3347');
      roadGrad.addColorStop(0.5, '#334155');
      roadGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = roadGrad;
      ctx.fillRect(0, roadTop, w, h - roadTop);

      // Clip all scrolling lanes and vehicles strictly inside the road container
      ctx.save();
      ctx.translate(-cameraXRef.current, 0);

      // Alternating painted safety guardrail posts along shoulder
      for (let gx = 0; gx < worldW; gx += 46) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(gx, Math.max(2, shoulderH - 16), 6, 16);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(gx - 18, Math.max(4, shoulderH - 13), 42, 4);
      }

      const activeImpactLane = impactedNow ? m.targetLane : -1;
      const tileR = Math.max(24, Math.min(36, laneW * 0.29, roadSpanH * 0.16));
      const ringY = roadTop + roadSpanH * 0.3;

      for (let col = 0; col < totalCols; col++) {
        const lx = col * laneW;
        const lcx = lx + laneW / 2;
        const laneIdx = col - 1;
        const isStart = col === 0;
        const isPassedBehind = laneIdx >= 0 && laneIdx < m.confirmedLane;
        const isCurrentSafe = laneIdx >= 0 && laneIdx === m.confirmedLane && !impactedNow;
        const isNext =
          (m.state === 'READY' || m.state === 'SAFE') && laneIdx === m.confirmedLane + 1;
        const isImpactedHere = laneIdx >= 0 && activeImpactLane === laneIdx;

        // Crisp vertical white dashed lane dividers
        if (col > 0) {
          ctx.strokeStyle = 'rgba(255,255,255,0.42)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([12, 12]);
          ctx.beginPath();
          ctx.moveTo(lx, roadTop + 4);
          ctx.lineTo(lx, h - stripH - 4);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Start sidewalk grass-trimmed lane vs traffic lanes
        if (isStart) {
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(lx, roadTop, laneW, h - roadTop - stripH);
          // Painted white zebra crosswalk bars on START sidewalk
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          for (let cy = roadTop + 14; cy < h - stripH - 16; cy += 24) {
            ctx.fillRect(lx + 10, cy, laneW - 20, 10);
          }
        } else if (isCurrentSafe) {
          ctx.fillStyle = 'rgba(34, 197, 94, 0.14)';
          ctx.fillRect(lx, roadTop, laneW, h - roadTop - stripH);
        } else if (isPassedBehind) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
          ctx.fillRect(lx, roadTop, laneW, h - roadTop - stripH);
        } else if (isNext) {
          ctx.fillStyle = `rgba(56, 189, 248, ${0.08 + Math.sin(t * 5.5) * 0.03})`;
          ctx.fillRect(lx, roadTop, laneW, h - roadTop - stripH);
        } else if (isImpactedHere) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
          ctx.fillRect(lx, roadTop, laneW, h - roadTop - stripH);
        }

        // Directional road arrow painting at top of each traffic lane
        if (!isStart) {
          const dir = laneIdx % 2 === 0 ? 1 : -1;
          ctx.save();
          ctx.translate(lcx, roadTop + 26);
          if (dir === -1) ctx.rotate(Math.PI);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.beginPath();
          ctx.moveTo(0, 11);
          ctx.lineTo(-9, -2);
          ctx.lineTo(-3, -2);
          ctx.lineTo(-3, -10);
          ctx.lineTo(3, -10);
          ctx.lineTo(3, -2);
          ctx.lineTo(9, -2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Subtle tire skid marks on impact lane
          if (isImpactedHere) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
            const skidTop = roadTop + roadSpanH * 0.35;
            const skidLen = roadSpanH * 0.38;
            ctx.fillRect(lcx - laneW * 0.19, skidTop, 5, skidLen);
            ctx.fillRect(lcx + laneW * 0.19 - 5, skidTop, 5, skidLen);
          }
        }

        // Bottom curb strip
        for (let sxOff = 0; sxOff < laneW; sxOff += 20) {
          ctx.fillStyle = (Math.floor(sxOff / 20) + col) % 2 === 0 ? '#1e293b' : '#475569';
          ctx.fillRect(lx + sxOff, h - stripH, 20, stripH);
        }

        if (isStart) {
          ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(lcx, chickenGroundY + 5, 36 * charScale, 12 * charScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#dcfce7';
          ctx.font = `800 ${Math.max(9, Math.round(10.5 * charScale))}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('START', lcx, chickenGroundY + 6);
        } else {
          const mult = list[laneIdx];
          const label = mult >= 100 ? `${mult.toFixed(0)}x` : `${mult.toFixed(2)}x`;

          // Circular stepping target ring painted on the road
          ctx.fillStyle = isCurrentSafe
            ? 'rgba(34, 197, 94, 0.22)'
            : isImpactedHere
            ? 'rgba(239, 68, 68, 0.24)'
            : 'rgba(15, 23, 42, 0.35)';
          ctx.strokeStyle = isCurrentSafe
            ? '#4ade80'
            : isNext
            ? '#38bdf8'
            : isImpactedHere
            ? '#ef4444'
            : 'rgba(255,255,255,0.18)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(lcx, chickenGroundY + 3, 28 * charScale, 10 * charScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Multiplier badge or passed golden checkmark coin
          if (isPassedBehind) {
            drawPassedGoldCoinTile(ctx, lcx, ringY, tileR);
          } else {
            if (isCurrentSafe || isNext) {
              ctx.fillStyle = isCurrentSafe ? 'rgba(34, 197, 94, 0.28)' : 'rgba(56, 189, 248, 0.24)';
              ctx.beginPath();
              ctx.arc(lcx, ringY, tileR + 7, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = isImpactedHere
              ? '#ef4444'
              : isCurrentSafe
              ? '#4ade80'
              : isNext
              ? '#38bdf8'
              : '#64748b';
            ctx.beginPath();
            ctx.arc(lcx, ringY, tileR + 3.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = isImpactedHere ? '#991b1b' : isCurrentSafe ? '#15803d' : '#1e293b';
            ctx.beginPath();
            ctx.arc(lcx, ringY, tileR, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = isImpactedHere ? '#dc2626' : isCurrentSafe ? '#22c55e' : '#334155';
            ctx.beginPath();
            ctx.arc(lcx, ringY - 2, tileR - 3.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = isCurrentSafe ? '#fef08a' : '#ffffff';
            ctx.font = `900 ${Math.max(10, Math.round((label.length > 5 ? 11.5 : 13.5) * (tileR / 34)))}px system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, lcx, ringY);
          }
        }
      }

      // Draw lane-clipped moving vehicles
      for (const v of m.vehicles) {
        const lx = (v.laneIndex + 1) * laneW;
        const lcx = lx + laneW / 2;
        ctx.save();
        ctx.beginPath();
        ctx.rect(lx + 2, roadTop, laneW - 4, roadSpanH);
        ctx.clip();
        drawRoadVehicle(ctx, v, lcx, laneW, roadTop, roadSpanH);
        ctx.restore();
      }

      // Re-draw chicken on top when safe/moving, or underneath front bumper bounce during impact
      const chickenWorldX = (tick.lanePos + 1.5) * laneW;
      drawArticulatedChicken(
        ctx,
        chickenWorldX,
        chickenGroundY,
        hopHeight,
        t,
        wingFlap,
        impactedNow,
        charScale
      );

      // Impact comic dust/feather/star burst particles
      particlesRef.current.forEach((p) => {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        if (p.shape === 'feather') {
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size * 1.4, p.size * 0.6, p.vx * 0.02, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;

      // Optional hidden dev/debug badges (?debug=1 only)
      if (debugMode) {
        for (let i = 0; i < list.length; i++) {
          const lcx = (i + 1.5) * laneW;
          const isHaz = Boolean(m.hazardMap[i]);
          ctx.fillStyle = isHaz ? 'rgba(220, 38, 38, 0.9)' : 'rgba(22, 163, 74, 0.9)';
          ctx.fillRect(lcx - 20, roadTop + 4, 40, 15);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 9px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isHaz ? 'CAR' : 'SAFE', lcx, roadTop + 11.5);
        }
      }

      ctx.restore();
      ctx.restore();
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
    };
  }, [debugMode, loading, notifySettlementOnce, syncHud]);

  if (loading) {
    return (
      <GameLoader
        kind="chicken"
        title="Chicken Road"
        subtitle="Preparing traffic lanes..."
        durationMs={560}
        onComplete={() => setLoading(false)}
      />
    );
  }

  const multipliers = CHICKEN_LANE_MULTIPLIERS[difficulty];
  const currentMult = hud.confirmedLane >= 0 ? getChickenLaneMultiplier(hud.confirmedLane, difficulty) : 1;
  const potentialWin = Math.floor(bet * currentMult + 1e-9);
  const crashChancePct = Math.round(getChickenCrashChance(difficulty) * 100);
  const isLocked = hud.state === 'MOVING' || hud.state === 'IMPACT' || hud.state === 'RESTARTING';
  const isRoundActive = hud.state === 'MOVING' || hud.state === 'SAFE' || hud.state === 'IMPACT';
  const isGameOver = hud.state === 'GAME_OVER';
  const isWinOutcome = hud.outcome === 'cashed' || hud.outcome === 'cleared';

  return (
    <div
      className="fixed inset-0 h-screen supports-[height:100dvh]:h-[100dvh] w-full overflow-hidden flex flex-col bg-[#111827] text-white select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <header className="shrink-0 z-30 h-11 sm:h-12 flex items-center justify-between gap-2 px-2.5 sm:px-4 bg-[#181f2e] border-b border-white/10">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Back to Games"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-display text-sm sm:text-base font-black tracking-wide truncate">
            CHICKEN R<span className="text-amber-400">O</span>AD
          </span>
          <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/35 text-[11px] font-bold text-sky-200 capitalize">
            {difficulty} · {crashChancePct}%
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0f172a] border border-white/15 text-xs sm:text-sm font-black tabular-nums">
            <CoinIcon className="w-3.5 h-3.5" />
            <span>{formatCoins(coins)}</span>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Toggle sound"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div
        ref={containerRef}
        onClick={() => {
          if (hud.state === 'SAFE') handleStartOrStep();
        }}
        className="relative flex-1 min-h-0 w-full overflow-hidden cursor-pointer"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />

        <div className="pointer-events-none absolute top-1 inset-x-2 flex items-center justify-between gap-2">
          <span className="sm:hidden px-2 py-0.5 rounded-lg bg-slate-950/82 border border-white/15 text-[10px] font-extrabold capitalize text-sky-300">
            {difficulty} · {crashChancePct}%
          </span>
          {isRoundActive ? (
            <span className="ml-auto px-2 py-0.5 rounded-full bg-slate-950/82 border border-sky-400/40 text-[10px] font-extrabold text-sky-200 whitespace-nowrap leading-none">
              {currentMult.toFixed(2)}x · Max {multipliers[multipliers.length - 1]}x
            </span>
          ) : null}
        </div>

        {debugMode ? (
          <div className="pointer-events-none absolute bottom-2 left-2 px-2 py-0.5 rounded bg-slate-950/88 border border-cyan-400/45 font-mono text-[10px] text-cyan-200">
            {hud.state} · {hud.lastEvent}
          </div>
        ) : null}

        {isGameOver ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 z-20 flex items-center justify-center p-3 bg-slate-950/40"
          >
            <div className="w-full max-w-[260px] rounded-2xl p-4 sm:p-5 bg-[#232b3b]/95 border border-white/20 shadow-2xl text-center space-y-2 animate-pop-in">
              <div
                className={`font-display text-lg font-black tracking-wide ${
                  isWinOutcome ? 'text-white' : 'text-rose-400'
                }`}
              >
                {isWinOutcome ? 'SAFE WIN!' : 'HIT BY TRAFFIC!'}
              </div>
              <div
                className={`font-display text-3xl sm:text-4xl font-black tabular-nums ${
                  isWinOutcome ? 'text-[#facc15]' : 'text-sky-300'
                }`}
              >
                {isWinOutcome ? `x${currentMult.toFixed(2)}` : `Lane ${hud.targetLane + 1}`}
              </div>
              <div
                className={`font-display text-base font-extrabold tabular-nums ${
                  isWinOutcome ? 'text-emerald-400' : 'text-rose-300'
                }`}
              >
                {isWinOutcome ? `+${formatCoins(hud.payout)} pts` : `-${formatCoins(bet)} pts`}
              </div>
              <button
                type="button"
                onClick={handleStartOrStep}
                className="mt-1 w-full py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-white font-display font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>PLAY AGAIN</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <footer className="shrink-0 z-30 bg-[#181f2e] border-t border-white/10 px-2.5 sm:px-4 py-2 landscape:py-1.5">
        {error ? (
          <div className="text-center text-[11px] font-bold text-rose-300 mb-1">{error}</div>
        ) : null}
        <div className="max-w-5xl mx-auto flex flex-col landscape:flex-row lg:flex-row gap-1.5 sm:gap-2 items-stretch landscape:items-center lg:items-center">
          <div className="flex items-center gap-1.5 landscape:flex-1 lg:flex-1 min-w-0">
            <div className="flex items-center gap-1 bg-white/8 rounded-lg px-1 py-0.5 border border-white/10 shrink-0">
              <button
                type="button"
                disabled={isRoundActive}
                onClick={() => setBet(50)}
                className="px-1.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold cursor-pointer disabled:opacity-40"
              >
                MIN
              </button>
              <span className="font-display text-xs sm:text-sm font-black tabular-nums px-1 min-w-[36px] text-center">
                {bet}
              </span>
              <button
                type="button"
                disabled={isRoundActive}
                onClick={() => setBet(Math.min(1000, Math.max(50, coins)))}
                className="px-1.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold cursor-pointer disabled:opacity-40"
              >
                MAX
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1 flex-1 min-w-0">
              {BET_PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={isRoundActive}
                  onClick={() => {
                    setError(null);
                    setBet(amt);
                  }}
                  className={`py-1 rounded-lg text-[10px] sm:text-[11px] font-black tabular-nums cursor-pointer disabled:opacity-45 ${
                    bet === amt ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-white'
                  }`}
                >
                  {amt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 landscape:w-[235px] lg:w-[280px] shrink-0">
            <span className="text-[10px] font-bold text-slate-400 hidden sm:inline landscape:hidden shrink-0">
              Traffic
            </span>
            <div className="grid grid-cols-4 gap-0.5 flex-1 bg-white/8 p-0.5 rounded-lg border border-white/10">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  disabled={isRoundActive}
                  onClick={() => handleSelectDifficulty(d.id)}
                  className={`py-1 rounded-md text-[10px] sm:text-[11px] font-black cursor-pointer disabled:opacity-45 transition-colors truncate px-0.5 ${
                    difficulty === d.id
                      ? d.id === 'hardcore'
                        ? 'bg-rose-500 text-white shadow'
                        : 'bg-sky-600 text-white shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {d.label === 'Hardcore' ? 'Core' : d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 landscape:w-[195px] lg:w-[260px] shrink-0">
            <button
              type="button"
              disabled={hud.state !== 'SAFE' || hud.confirmedLane < 0}
              onClick={handleCashOut}
              className={`py-1.5 px-2 rounded-xl font-display font-black text-[11px] sm:text-xs leading-tight min-h-[42px] transition-all ${
                hud.state === 'SAFE' && hud.confirmedLane >= 0
                  ? 'bg-[#facc15] hover:bg-[#fde047] text-[#1f1606] shadow-md shadow-amber-500/25 cursor-pointer'
                  : 'bg-white/10 text-slate-400 cursor-not-allowed'
              }`}
            >
              <div>CASH OUT</div>
              <div className="text-[10px] font-extrabold tabular-nums">
                {hud.state === 'SAFE' && hud.confirmedLane >= 0 ? `${formatCoins(potentialWin)} pts` : '—'}
              </div>
            </button>
            <button
              type="button"
              disabled={isLocked}
              onClick={handleStartOrStep}
              className="py-1.5 px-2 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-55 active:translate-y-0.5 text-white font-display font-black text-base min-h-[42px] shadow-md shadow-emerald-600/25 cursor-pointer"
            >
              {isGameOver ? 'RETRY' : 'GO'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
