import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  calculateCrashPayout,
  clampCrashBet,
  formatCoins,
  getBuildingFloorMultiplier,
} from '../../../utils/rewardsLogic';
import {
  BASE_TOWER_HEIGHT,
  BASE_TOWER_WIDTH,
  getTowerSpeedForFloor,
  resolveTowerPlacement,
  stepFallingPiece,
  stepMovingTowerBlock,
  type FallingTowerPiece,
  type MovingTowerBlock,
  type TowerBlockRect,
} from '../../../utils/buildingPhysics';
import { CoinIcon } from '../../Icons';
import { GameLoader } from '../../GameLoader';

interface BuildingGameViewProps {
  coins: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExit: () => void;
  onRoundComplete: (bet: number, payout: number, floorReached: number, cashedOut: boolean) => void;
  onNavigateStore: () => void;
}

interface PlacedTowerBlock extends TowerBlockRect {
  perfect: boolean;
  bounce: number;
  floorNum: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'dust' | 'spark';
}

interface Parachutist {
  x: number;
  y: number;
  vy: number;
  phase: number;
  color: string;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
}

const BET_PRESETS = [50, 100, 250, 500];
const GROUND_H = 38;
const BEST_FLOOR_KEY = 'primelink_tower_best_v1';

function formatMult(mult: number): string {
  return Number.isInteger(mult * 10) ? `${mult.toFixed(1)}x` : `${mult.toFixed(2)}x`;
}

function loadBestFloor(): number {
  try {
    const raw = window.localStorage.getItem(BEST_FLOOR_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

function saveBestFloor(val: number): void {
  try {
    window.localStorage.setItem(BEST_FLOOR_KEY, String(val));
  } catch {
    // ignore storage errors
  }
}

function drawPixelCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  dimmed: boolean
) {
  const px = Math.max(3, Math.round(6 * scale));
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  ctx.fillStyle = dimmed ? 'rgba(186, 230, 253, 0.25)' : '#cbeaf9';
  ctx.fillRect(-5 * px, 1 * px, 14 * px, 1 * px);
  ctx.fillRect(-6 * px, 0, 16 * px, 1 * px);

  ctx.fillStyle = dimmed ? 'rgba(255,255,255,0.28)' : '#f8fcff';
  ctx.fillRect(-5 * px, -1 * px, 14 * px, 2 * px);
  ctx.fillRect(-3 * px, -2 * px, 10 * px, 1 * px);
  ctx.fillRect(-1 * px, -3 * px, 5 * px, 1 * px);
  ctx.fillRect(6 * px, -1 * px, 3 * px, 1 * px);

  ctx.restore();
}

function drawPixelBrickFloor(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topScreenY: number,
  blockW: number,
  blockH: number,
  isFoundation: boolean,
  perfect: boolean,
  tiltRad: number,
  bounceAmt: number,
  floorNum: number,
  badgeLabel?: string
) {
  if (blockW < 2) return;
  ctx.save();
  const pivotY = topScreenY + blockH;
  ctx.translate(Math.round(centerX), Math.round(pivotY));
  ctx.rotate(tiltRad);
  if (bounceAmt > 0) {
    const sy = 1 - Math.sin(bounceAmt * Math.PI) * 0.08;
    const sx = 1 + Math.sin(bounceAmt * Math.PI) * 0.04;
    ctx.scale(sx, sy);
  }

  const x = Math.round(-blockW / 2);
  const y = Math.round(-blockH);
  const w = Math.max(4, Math.round(blockW));
  const h = Math.max(8, Math.round(blockH));
  const roofH = Math.max(6, Math.round(h * 0.16));
  const rimH = Math.max(4, Math.round(h * 0.1));

  ctx.fillStyle = isFoundation ? '#1e293b' : '#4a060b';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);

  if (isFoundation) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x, y, w, roofH);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x, y + h - rimH, w, rimH);

    const dw = Math.round(w * 0.32);
    const dh = Math.round(h * 0.56);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-Math.round(dw / 2), y + h - rimH - dh, dw, dh);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-Math.round(dw / 2) + 3, y + h - rimH - dh + 3, Math.max(2, Math.round(dw / 2) - 4), Math.max(2, dh - 6));
    ctx.fillRect(1, y + h - rimH - dh + 3, Math.max(2, Math.round(dw / 2) - 4), Math.max(2, dh - 6));
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-Math.round(dw / 2) + 5, y + h - rimH - dh + 5, 3, Math.max(4, Math.round(dh * 0.35)));

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-20, y + 3, 40, Math.max(11, Math.round(h * 0.24)));
    ctx.fillStyle = '#fde047';
    ctx.font = `900 ${Math.max(8, Math.round(h * 0.16))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BASE', 0, y + 3 + Math.max(11, Math.round(h * 0.24)) / 2);
  } else {
    ctx.fillStyle = '#e11d2e';
    ctx.fillRect(x, y + roofH, w, h - roofH);

    const shadeW = Math.min(w, Math.max(4, Math.round(w * 0.08)));
    ctx.fillStyle = '#a80d1d';
    ctx.fillRect(x + w - shadeW, y + roofH, shadeW, h - roofH);
    ctx.fillRect(x, y + h - rimH, w, rimH);

    if (w > 22) {
      ctx.fillStyle = '#8b0b18';
      const bStepY = Math.max(7, Math.round(h * 0.22));
      for (let by = y + roofH + bStepY; by < y + h - rimH; by += bStepY) {
        ctx.fillRect(x + 2, by, Math.min(8, w - 4), 2);
        if (w > 34) ctx.fillRect(x + w - 10, by, 8, 2);
      }
    }

    ctx.fillStyle = perfect ? '#fde047' : '#d6a16c';
    ctx.fillRect(x - 1, y, w + 2, roofH);
    ctx.fillStyle = perfect ? '#eab308' : '#a96e3d';
    ctx.fillRect(x - 1, y + roofH - 2, w + 2, 2);
    ctx.fillStyle = '#fff3df';
    ctx.fillRect(x + 2, y + 1, Math.round(w * 0.25), 2);

    // Dynamic pixel windows fitting cleanly inside trimmed widths
    const winH = Math.max(12, Math.round((h - roofH - rimH) * 0.68));
    const winY = y + roofH + Math.round((h - roofH - rimH - winH) / 2);

    const drawWindow = (wx: number, ww: number) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(wx, winY, ww, winH);
      if (ww > 8) {
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(wx + 2, winY + 2, ww - 4, winH - 4);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(wx + 3, winY + 3, Math.max(2, ww - 8), Math.max(2, Math.round(winH * 0.24)));
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(wx + Math.round(ww / 2) - 1, winY, 2, winH);
        ctx.fillRect(wx, winY + Math.round(winH / 2) - 1, ww, 2);
      }
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(wx - 1, winY + winH - 1, ww + 2, 2);
    };

    if (w >= 68) {
      const ww = Math.min(24, Math.round(w * 0.24));
      drawWindow(x + Math.round(w * 0.14), ww);
      drawWindow(x + w - Math.round(w * 0.14) - ww, ww);
    } else if (w >= 34) {
      const ww = Math.min(22, Math.round(w * 0.44));
      drawWindow(-Math.round(ww / 2), ww);
    }

    if (w >= 46 && floorNum > 0) {
      const multText = badgeLabel || formatMult(getBuildingFloorMultiplier(floorNum - 1));
      const pillW = Math.min(w - 8, Math.max(30, Math.round(w * 0.34)));
      const pillH = Math.max(11, Math.round(h * 0.26));
      const pillY = y + h - rimH - pillH + 1;
      ctx.fillStyle = perfect ? '#fef08a' : '#0f172a';
      ctx.fillRect(-Math.round(pillW / 2), pillY, pillW, pillH);
      ctx.strokeStyle = perfect ? '#b45309' : '#facc15';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-Math.round(pillW / 2), pillY, pillW, pillH);
      ctx.fillStyle = perfect ? '#451a03' : '#fde047';
      ctx.font = `900 ${Math.max(8, Math.round(pillH * 0.66))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(multText, 0, pillY + pillH / 2 + 0.5);
    }
  }

  if (perfect && !isFoundation && w >= 20) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x - 4, y - 4, 4, 4);
    ctx.fillRect(x + w, y - 4, 4, 4);
    ctx.fillRect(x - 4, y + h, 4, 4);
    ctx.fillRect(x + w, y + h, 4, 4);
  }

  ctx.restore();
}

export function BuildingGameView({
  coins,
  soundEnabled,
  onToggleSound,
  onExit,
  onRoundComplete,
}: BuildingGameViewProps) {
  const [loading, setLoading] = useState(true);
  const [bet, setBet] = useState(100);
  const [phase, setPhase] = useState<'idle' | 'playing' | 'falling' | 'cashed' | 'crashed'>('idle');
  const [floorCount, setFloorCount] = useState(0);
  const [bestFloor, setBestFloor] = useState<number>(() => loadBestFloor());
  const [lastWin, setLastWin] = useState(0);
  const [lastGainPopup, setLastGainPopup] = useState<number | null>(null);
  const [perfectStreak, setPerfectStreak] = useState(0);
  const [statusBanner, setStatusBanner] = useState<{ text: string; tone: 'gold' | 'red' } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 360, h: 460 });

  const phaseRef = useRef(phase);
  const betRef = useRef(bet);
  const bestFloorRef = useRef(bestFloor);
  const roundSettledRef = useRef(false);
  const onRoundCompleteRef = useRef(onRoundComplete);
  const cameraYRef = useRef(0);
  const targetCameraYRef = useRef(0);
  const screenShakeRef = useRef(0);

  const blocksRef = useRef<PlacedTowerBlock[]>([
    {
      centerX: 0,
      width: BASE_TOWER_WIDTH,
      height: BASE_TOWER_HEIGHT,
      y: 0,
      perfect: true,
      bounce: 0,
      floorNum: 0,
    },
  ]);
  const movingBlockRef = useRef<MovingTowerBlock | null>(null);
  const fallingPiecesRef = useRef<FallingTowerPiece[]>([]);
  const fallEndTimerRef = useRef(0);
  const collapseFloorsReachedRef = useRef(0);
  const particlesRef = useRef<Particle[]>([]);
  const parachutesRef = useRef<Parachutist[]>([]);
  const cloudsRef = useRef<Cloud[]>(
    Array.from({ length: 8 }, (_, i) => ({
      x: (i * 0.19) % 1,
      y: 110 + i * 115,
      scale: 0.72 + (i % 3) * 0.3,
      speed: 0.008 + (i % 4) * 0.004,
    }))
  );

  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { betRef.current = bet; }, [bet]);
  useEffect(() => { bestFloorRef.current = bestFloor; }, [bestFloor]);
  useEffect(() => { onRoundCompleteRef.current = onRoundComplete; }, [onRoundComplete]);

  const currentMult = floorCount > 0 ? getBuildingFloorMultiplier(floorCount - 1) : 1;
  const nextMult = getBuildingFloorMultiplier(floorCount);
  const potentialWin = calculateCrashPayout(bet, currentMult);

  const flashBanner = useCallback((text: string, tone: 'gold' | 'red') => {
    setStatusBanner({ text, tone });
    window.setTimeout(() => setStatusBanner(null), 900);
  }, []);

  const flashGain = useCallback((pts: number) => {
    setLastGainPopup(pts);
    window.setTimeout(() => setLastGainPopup(null), 900);
  }, []);

  const spawnNextMovingBlock = useCallback((support: PlacedTowerBlock, floorIdx: number) => {
    const dir = floorIdx % 2 === 0 ? 1 : -1;
    const span = 128;
    const startX = -dir * span * 0.85;
    movingBlockRef.current = {
      centerX: startX,
      width: support.width,
      height: BASE_TOWER_HEIGHT,
      y: support.y + support.height,
      vx: dir * getTowerSpeedForFloor(floorIdx),
      boundHalfSpan: span,
    };
  }, []);

  const startRound = useCallback(() => {
    setError(null);
    const safeBet = clampCrashBet(betRef.current, coins);
    if (safeBet <= 0 || safeBet > coins) {
      setError('Not enough virtual points.');
      return;
    }
    const foundation: PlacedTowerBlock = {
      centerX: 0,
      width: BASE_TOWER_WIDTH,
      height: BASE_TOWER_HEIGHT,
      y: 0,
      perfect: true,
      bounce: 0,
      floorNum: 0,
    };
    setBet(safeBet);
    roundSettledRef.current = false;
    blocksRef.current = [foundation];
    fallingPiecesRef.current = [];
    fallEndTimerRef.current = 0;
    collapseFloorsReachedRef.current = 0;
    particlesRef.current = [];
    parachutesRef.current = [];
    cameraYRef.current = 0;
    targetCameraYRef.current = 0;
    screenShakeRef.current = 0;
    spawnNextMovingBlock(foundation, 0);
    setFloorCount(0);
    setPerfectStreak(0);
    setLastWin(0);
    phaseRef.current = 'playing';
    setPhase('playing');
  }, [coins, spawnNextMovingBlock]);

  const handlePlaceBlock = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const moving = movingBlockRef.current;
    if (!moving) return;
    const topBlk = blocksRef.current[blocksRef.current.length - 1];
    if (!topBlk) return;

    // Lock synchronously so double-taps can never score twice
    movingBlockRef.current = null;
    const nextFloor = blocksRef.current.length;
    const res = resolveTowerPlacement(moving, topBlk, nextFloor);

    if (res.outcome === 'zero_overlap' || res.outcome === 'unstable_fall') {
      if (res.fallingFullBlock) {
        fallingPiecesRef.current = [...fallingPiecesRef.current, res.fallingFullBlock];
      }
      for (let i = 0; i < 12; i++) {
        particlesRef.current.push({
          x: moving.centerX + (Math.random() - 0.5) * moving.width * 0.8,
          y: topBlk.y + topBlk.height,
          vx: (Math.random() - 0.5) * 140,
          vy: Math.random() * 85 + 20,
          size: 4 + (i % 2) * 2,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          color: i % 3 === 0 ? '#fecaca' : 'rgba(255,255,255,0.88)',
          kind: 'dust',
        });
      }
      collapseFloorsReachedRef.current = Math.max(0, nextFloor - 1);
      fallEndTimerRef.current = 0;
      screenShakeRef.current = 11;
      flashBanner(res.outcome === 'zero_overlap' ? 'MISSED!' : 'UNSTABLE!', 'red');
      phaseRef.current = 'falling';
      setPhase('falling');
      return;
    }

    if (!res.placedBlock) return;
    const placed: PlacedTowerBlock = {
      ...res.placedBlock,
      perfect: res.outcome === 'perfect',
      bounce: 1,
      floorNum: nextFloor,
    };
    blocksRef.current = [...blocksRef.current, placed];
    if (res.overhangPiece) {
      fallingPiecesRef.current = [...fallingPiecesRef.current, res.overhangPiece];
    }

    setFloorCount(nextFloor);
    if (nextFloor > bestFloorRef.current) {
      bestFloorRef.current = nextFloor;
      setBestFloor(nextFloor);
      saveBestFloor(nextFloor);
    }

    const earnedSoFar = calculateCrashPayout(
      betRef.current,
      getBuildingFloorMultiplier(nextFloor - 1)
    );
    flashGain(Math.max(10, earnedSoFar - betRef.current));

    screenShakeRef.current = placed.perfect ? 3 : 5;
    if (nextFloor >= 2) {
      targetCameraYRef.current = (nextFloor - 2) * BASE_TOWER_HEIGHT;
    }

    for (let i = 0; i < (placed.perfect ? 14 : 7); i++) {
      particlesRef.current.push({
        x: placed.centerX + (Math.random() - 0.5) * placed.width,
        y: placed.y,
        vx: (Math.random() - 0.5) * (placed.perfect ? 185 : 95),
        vy: Math.random() * (placed.perfect ? 145 : 48) + 18,
        size: placed.perfect ? 5 : 4,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.28,
        color: placed.perfect ? (i % 2 === 0 ? '#fde047' : '#ffffff') : 'rgba(255,255,255,0.85)',
        kind: placed.perfect ? 'spark' : 'dust',
      });
    }

    if (placed.perfect) {
      setPerfectStreak((s) => s + 1);
      flashBanner(`PERFECT! ${formatMult(getBuildingFloorMultiplier(nextFloor - 1))}`, 'gold');
      parachutesRef.current.push({
        x: placed.centerX + (Math.random() > 0.5 ? placed.width * 0.78 : -placed.width * 0.78),
        y: placed.y + 88,
        vy: -52,
        phase: Math.random() * 6,
        color: Math.random() > 0.5 ? '#ef4444' : '#3b82f6',
      });
    } else {
      setPerfectStreak(0);
    }

    spawnNextMovingBlock(placed, nextFloor);
  }, [flashBanner, flashGain, spawnNextMovingBlock]);

  const handleCashOut = useCallback(() => {
    if (phaseRef.current !== 'playing' || roundSettledRef.current) return;
    const placed = Math.max(0, blocksRef.current.length - 1);
    if (placed <= 0) return;
    roundSettledRef.current = true;
    movingBlockRef.current = null;
    const payout = calculateCrashPayout(betRef.current, getBuildingFloorMultiplier(placed - 1));
    setLastWin(payout);
    phaseRef.current = 'cashed';
    setPhase('cashed');
    onRoundCompleteRef.current(betRef.current, payout, placed, true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && phaseRef.current === 'playing') {
        e.preventDefault();
        handlePlaceBlock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePlaceBlock]);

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
      const h = Math.max(170, Math.round(container.clientHeight));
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
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const { w, h } = sizeRef.current;
      const cx = w / 2;
      const scale = Math.max(0.62, Math.min(1.05, Math.min(w / 340, h / 340)));
      const groundH = Math.round(GROUND_H * Math.max(0.7, scale));

      cameraYRef.current += (targetCameraYRef.current - cameraYRef.current) * Math.min(1, dt * 6);
      screenShakeRef.current = Math.max(0, screenShakeRef.current - dt * 24);

      cloudsRef.current.forEach((c) => {
        c.x += c.speed * dt;
        if (c.x > 1.25) c.x = -0.25;
      });

      blocksRef.current.forEach((b) => {
        if (b.bounce > 0) b.bounce = Math.max(0, b.bounce - dt * 4.5);
      });

      if (phaseRef.current === 'playing' && movingBlockRef.current) {
        movingBlockRef.current = stepMovingTowerBlock(movingBlockRef.current, dt);
      }

      if (fallingPiecesRef.current.length > 0) {
        const minWorldY = cameraYRef.current - 260;
        fallingPiecesRef.current = fallingPiecesRef.current
          .map((p) => stepFallingPiece(p, dt))
          .filter((p) => p.y > minWorldY);
      }

      if (phaseRef.current === 'falling') {
        fallEndTimerRef.current += dt;
        if (fallEndTimerRef.current >= 0.78 && !roundSettledRef.current) {
          roundSettledRef.current = true;
          phaseRef.current = 'crashed';
          setPhase('crashed');
          setLastWin(0);
          onRoundCompleteRef.current(
            betRef.current,
            0,
            collapseFloorsReachedRef.current,
            false
          );
        }
      }

      particlesRef.current = particlesRef.current.filter((p) => {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'spark') p.vy -= 260 * dt;
        return p.life < p.maxLife;
      });
      parachutesRef.current = parachutesRef.current.filter((pc) => {
        pc.phase += dt * 3;
        pc.y += pc.vy * dt;
        pc.x += Math.sin(pc.phase) * 20 * dt;
        return pc.y > cameraYRef.current - 60;
      });

      // ---- DRAW SCENE (ZERO alignment guides, arrows, or drop shadows) ----
      ctx.save();
      const sx = screenShakeRef.current > 0 ? (Math.random() - 0.5) * screenShakeRef.current : 0;
      const sy = screenShakeRef.current > 0 ? (Math.random() - 0.5) * screenShakeRef.current : 0;
      ctx.translate(sx, sy);

      const alt = Math.min(1, cameraYRef.current / (BASE_TOWER_HEIGHT * 14));
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      if (alt < 0.5) {
        sky.addColorStop(0, '#78c5f0');
        sky.addColorStop(0.6, '#95d6f7');
        sky.addColorStop(1, '#c7ecfd');
      } else {
        sky.addColorStop(0, '#1e3a8a');
        sky.addColorStop(0.55, '#60a5fa');
        sky.addColorStop(1, '#bae6fd');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(-20, -20, w + 40, h + 40);

      const groundScreenY = h - groundH + cameraYRef.current * scale;

      cloudsRef.current.forEach((c) => {
        const cloudScreenY = groundScreenY - c.y * 0.6 * scale;
        if (cloudScreenY < -80 || cloudScreenY > h + 80) return;
        drawPixelCloud(ctx, c.x * w, cloudScreenY, c.scale * scale, alt > 0.72);
      });

      if (groundScreenY < h + 50) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, groundScreenY, w, groundH + 60);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(0, groundScreenY - 6, w, 8);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(0, groundScreenY - 6, w, 3);
        ctx.fillStyle = '#facc15';
        for (let lx = 0; lx < w; lx += 44) {
          ctx.fillRect(lx, groundScreenY + Math.round(groundH * 0.45), 22, 4);
        }
      }

      // Placed tower blocks with gentle height sway
      const swayRad =
        phaseRef.current === 'playing'
          ? Math.sin(now * 0.0022) * Math.min(0.032, Math.max(0, blocksRef.current.length - 2) * 0.0035)
          : 0;

      ctx.save();
      ctx.translate(cx, groundScreenY);
      ctx.rotate(swayRad);
      blocksRef.current.forEach((blk, idx) => {
        const topScreenY = -(blk.y + blk.height) * scale;
        drawPixelBrickFloor(
          ctx,
          blk.centerX * scale,
          topScreenY,
          blk.width * scale,
          blk.height * scale,
          idx === 0,
          blk.perfect && idx > 0,
          0,
          blk.bounce,
          blk.floorNum
        );
      });
      ctx.restore();

      // Active horizontal sliding block + golden cable latch (no guides or shadows)
      if (phaseRef.current === 'playing' && movingBlockRef.current) {
        const mb = movingBlockRef.current;
        const mScreenX = cx + mb.centerX * scale;
        const mTopY = groundScreenY - (mb.y + mb.height) * scale;
        const latchY = mTopY - 8 * scale;

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(4, Math.round(5 * scale));
        ctx.beginPath();
        ctx.moveTo(mScreenX, -4);
        ctx.lineTo(mScreenX, latchY);
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(mScreenX - 9 * scale, latchY - 5 * scale, 18 * scale, 12 * scale);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(mScreenX - 7 * scale, latchY - 3 * scale, 14 * scale, 8 * scale);

        const nextLabel = formatMult(getBuildingFloorMultiplier(Math.max(0, blocksRef.current.length - 1)));
        drawPixelBrickFloor(
          ctx,
          mScreenX,
          mTopY,
          mb.width * scale,
          mb.height * scale,
          false,
          false,
          0,
          0,
          blocksRef.current.length,
          nextLabel
        );
      }

      // Falling overhang slices & missed/unstable blocks under consistent gravity
      fallingPiecesRef.current.forEach((fp) => {
        drawPixelBrickFloor(
          ctx,
          cx + fp.centerX * scale,
          groundScreenY - (fp.y + fp.height) * scale,
          fp.width * scale,
          fp.height * scale,
          false,
          false,
          fp.rot,
          0,
          fp.floorNum
        );
      });

      parachutesRef.current.forEach((pc) => {
        const py = groundScreenY - pc.y * scale;
        const px = cx + pc.x * scale;
        const ps = Math.max(0.75, scale);
        ctx.save();
        ctx.translate(Math.round(px), Math.round(py));
        ctx.scale(ps, ps);
        ctx.fillStyle = pc.color;
        ctx.fillRect(-12, -6, 24, 6);
        ctx.fillRect(-8, -10, 16, 4);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-10, 0); ctx.lineTo(0, 16);
        ctx.moveTo(10, 0); ctx.lineTo(0, 16);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-3, 15, 6, 6);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(-4, 21, 8, 8);
        ctx.restore();
      });

      particlesRef.current.forEach((p) => {
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        const s = Math.max(2, Math.round(p.size * scale));
        ctx.fillRect(
          Math.round(cx + p.x * scale - s / 2),
          Math.round(groundScreenY - p.y * scale - s / 2),
          s,
          s
        );
      });
      ctx.globalAlpha = 1;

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
  }, [loading]);

  if (loading) {
    return (
      <GameLoader
        kind="building"
        title="Building Stack"
        subtitle="Preparing crane & bricks..."
        durationMs={560}
        onComplete={() => setLoading(false)}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 h-screen supports-[height:100dvh]:h-[100dvh] w-full overflow-hidden flex flex-col bg-[#78c5f0] text-slate-900 select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <header className="shrink-0 z-30 h-11 px-2.5 sm:px-4 bg-[#0f172a]/92 text-white border-b border-white/15 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Back to Games"
            className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/22 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-mono text-xs sm:text-sm font-black tracking-wide truncate">
            TOWER STACK
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 text-[10px] sm:text-xs font-mono font-black text-amber-200 tabular-nums shrink-0">
            {String(floorCount).padStart(2, '0')}F · {formatMult(currentMult)}
          </span>
          <span className="hidden landscape:inline-flex md:inline-flex items-center px-2 py-0.5 rounded bg-white/12 border border-white/20 text-[10px] font-mono font-black text-sky-200 tabular-nums shrink-0">
            BEST {String(bestFloor).padStart(2, '0')}F
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/12 border border-white/15 text-xs sm:text-sm font-black tabular-nums">
            <CoinIcon className="w-3.5 h-3.5" />
            <span>{formatCoins(coins)}</span>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Toggle sound"
            className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/22 flex items-center justify-center cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div
        ref={containerRef}
        onClick={() => {
          if (phase === 'playing') handlePlaceBlock();
        }}
        className="relative flex-1 min-h-0 w-full cursor-pointer overflow-hidden"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />

        <div className="pointer-events-none hidden sm:flex landscape:hidden sm:landscape:hidden md:flex flex-col gap-1 absolute top-2.5 left-2.5 z-10">
          <span className="text-[10px] font-mono font-black tracking-wide text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
            Ranking
          </span>
          {[
            { label: 'BEST', score: bestFloor, tone: 'bg-[#fef08a]/90 border-[#b45309]/50' },
            { label: 'NEXT', score: floorCount + 1, tone: 'bg-white/80 border-slate-600/35' },
          ].map((row) => (
            <div
              key={row.label}
              className={`flex items-center justify-between gap-2 px-2 py-0.5 rounded border text-[10px] font-mono font-black text-slate-900 min-w-[76px] ${row.tone}`}
            >
              <span>{row.label}</span>
              <span className="tabular-nums">{String(row.score).padStart(2, '0')}F</span>
            </div>
          ))}
        </div>

        <div className="pointer-events-none flex sm:hidden absolute top-2 left-2 z-10 px-2 py-0.5 rounded bg-white/82 border border-slate-700/30 text-[10px] font-mono font-black text-slate-900 tabular-nums">
          BEST {String(bestFloor).padStart(2, '0')}F
        </div>

        <div className="pointer-events-none absolute top-2 right-2.5 z-10 flex flex-col items-end gap-1">
          {lastGainPopup !== null ? (
            <span className="font-mono text-sm sm:text-base font-black text-[#fde047] drop-shadow-[0_2px_0_rgba(15,23,42,0.85)] animate-pop-in">
              +{formatCoins(lastGainPopup)}
            </span>
          ) : null}
          {perfectStreak > 0 && phase === 'playing' ? (
            <span className="px-2 py-0.5 rounded bg-amber-400 border border-amber-700 text-slate-950 text-[10px] font-mono font-black">
              {perfectStreak}× PERFECT
            </span>
          ) : null}
        </div>

        <div className="pointer-events-none absolute bottom-2 left-2 z-10 flex items-end gap-1.5">
          <div className="px-2 py-0.5 rounded bg-slate-900/80 border border-amber-300/60 text-[10px] font-mono font-black text-amber-300 tabular-nums">
            {String(floorCount).padStart(3, '0')}F
          </div>
          <div className="hidden xs:flex flex-col-reverse gap-0.5 pb-0.5">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={`w-3 h-2 border border-slate-900 ${
                  floorCount > idx ? 'bg-amber-400' : 'bg-white/60'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-2 right-2 z-10 px-2 py-0.5 rounded bg-slate-900/80 border border-white/25 text-[10px] font-mono font-black text-sky-200 tabular-nums">
          Next: {formatMult(nextMult)}
        </div>

        {statusBanner ? (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center z-10">
            <span
              className={`font-mono text-xl sm:text-3xl font-black tracking-wide drop-shadow-[0_2px_0_rgba(15,23,42,0.85)] animate-pop-in ${
                statusBanner.tone === 'gold' ? 'text-[#fde047]' : 'text-rose-500'
              }`}
            >
              {statusBanner.text}
            </span>
          </div>
        ) : null}

        {phase === 'cashed' || phase === 'crashed' ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 z-20 flex items-center justify-center p-3 bg-slate-950/35"
          >
            <div className="w-full max-w-[260px] rounded-2xl p-4 sm:p-5 bg-slate-900/95 border-2 border-amber-400/50 text-white shadow-2xl text-center space-y-2 animate-pop-in">
              <div
                className={`font-mono text-base sm:text-lg font-black ${
                  phase === 'cashed' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {phase === 'cashed' ? 'CASHED OUT!' : 'TOWER COLLAPSED!'}
              </div>
              <div className="font-mono text-3xl sm:text-4xl font-black tabular-nums text-[#fde047]">
                {formatMult(currentMult)}
              </div>
              <div className="text-xs font-bold text-slate-200">
                {floorCount} {floorCount === 1 ? 'Floor' : 'Floors'} · Best {bestFloor}F
              </div>
              <div
                className={`font-mono text-base sm:text-lg font-extrabold tabular-nums ${
                  phase === 'cashed' ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {phase === 'cashed' ? `+${formatCoins(lastWin)} pts` : `-${formatCoins(bet)} pts`}
              </div>
              <button
                type="button"
                onClick={startRound}
                className="btn-gold w-full py-2.5 rounded-xl font-display font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again ({bet} pts)</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <footer className="shrink-0 z-30 bg-[#0f172a] text-white border-t border-white/15 px-2.5 sm:px-4 py-2 landscape:py-1.5">
        {error ? (
          <div className="text-center text-[11px] font-bold text-rose-300 mb-1">{error}</div>
        ) : null}
        <div className="max-w-4xl mx-auto flex flex-col landscape:flex-row sm:flex-row items-stretch landscape:items-center sm:items-center gap-1.5 sm:gap-2">
          <div className="grid grid-cols-4 gap-1 sm:w-56 landscape:w-52 shrink-0">
            {BET_PRESETS.map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={phase === 'playing' || phase === 'falling'}
                onClick={() => {
                  setError(null);
                  setBet(amt);
                }}
                className={`py-1.5 rounded-lg text-[11px] font-mono font-black tabular-nums cursor-pointer disabled:opacity-45 transition-colors ${
                  bet === amt
                    ? 'bg-sky-400 text-slate-950 shadow'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {amt}
              </button>
            ))}
          </div>

          {phase === 'playing' || phase === 'falling' ? (
            <div className="grid grid-cols-2 gap-1.5 flex-1">
              <button
                type="button"
                disabled={phase === 'falling'}
                onClick={handlePlaceBlock}
                className="py-2 rounded-xl bg-gradient-to-r from-red-500 to-amber-500 hover:brightness-110 active:translate-y-0.5 disabled:opacity-50 text-white font-display font-black text-sm sm:text-base cursor-pointer shadow-md min-h-[40px]"
              >
                PLACE · {formatMult(nextMult)}
              </button>
              <button
                type="button"
                disabled={floorCount <= 0 || phase === 'falling'}
                onClick={handleCashOut}
                className={`py-2 rounded-xl font-display font-black text-sm sm:text-base min-h-[40px] ${
                  floorCount <= 0 || phase === 'falling'
                    ? 'bg-white/10 text-white/40 cursor-not-allowed'
                    : 'btn-gold cursor-pointer'
                }`}
              >
                {floorCount <= 0 ? 'CASHOUT 1F+' : `CASHOUT ${formatCoins(potentialWin)}`}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startRound}
              className="btn-gold flex-1 py-2 rounded-xl font-display font-black text-sm sm:text-base cursor-pointer shadow-md min-h-[40px]"
            >
              {phase === 'idle' ? `START (${bet} pts)` : `PLAY AGAIN (${bet} pts)`}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
