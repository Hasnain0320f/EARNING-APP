import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  History,
  ListOrdered,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ToastMessage, TransactionItem } from '../../../types';
import {
  clampCrashBet,
  filterAndSortCrashTopWins,
  formatCoins,
  getCrashMultiplierTier,
  type CrashTopCategory,
} from '../../../utils/rewardsLogic';
import {
  attemptAviatorCashOut,
  calculateAviatorPayout,
  createAviatorRound,
  DEFAULT_AVIATOR_CONFIG,
  resolveAviatorTick,
  type AviatorRound,
} from '../../../utils/aviatorEngine';
import { CRASH_DEMO_PILOTS, CRASH_TOP_WINS } from '../../../data/seedData';
import { CoinIcon } from '../../Icons';
import { GameLoader } from '../../GameLoader';

interface CrashGameViewProps {
  coins: number;
  history: number[];
  myBets: TransactionItem[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExit: () => void;
  onRoundComplete: (bet: number, payout: number, crashPoint: number, cashedOut: boolean) => void;
  toast?: ToastMessage | null;
  onDismissToast?: () => void;
}

const BET_PRESETS = [50, 100, 250, 500];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

function pillColorForMultiplier(mult: number): string {
  const tier = getCrashMultiplierTier(mult);
  if (tier === 'high') {
    return 'bg-[#931d8e]/35 text-[#f472ff] border-[#c026d3]/45';
  }
  if (tier === 'mid') {
    return 'bg-[#6b21a8]/38 text-[#c084fc] border-[#9333ea]/45';
  }
  return 'bg-[#1e3a5f]/48 text-[#60a5fa] border-[#38bdf8]/35';
}

function drawAviatorPlane(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  propPhase: number,
  scale: number,
  isCrashed: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);

  // Subtle crimson glow behind aircraft matching Aviator reference
  ctx.shadowColor = isCrashed ? 'rgba(255, 59, 92, 0.85)' : 'rgba(229, 5, 57, 0.65)';
  ctx.shadowBlur = 14;

  // Tail fin
  ctx.beginPath();
  ctx.moveTo(-26, 1);
  ctx.lineTo(-37, -14);
  ctx.lineTo(-24, -13);
  ctx.lineTo(-14, -2);
  ctx.closePath();
  ctx.fillStyle = '#E50539';
  ctx.fill();

  // Back wing
  ctx.beginPath();
  ctx.moveTo(-8, -1);
  ctx.lineTo(-18, -15);
  ctx.lineTo(-5, -14);
  ctx.lineTo(7, -1);
  ctx.closePath();
  ctx.fillStyle = '#B8042E';
  ctx.fill();

  // Main fuselage
  const bodyGrad = ctx.createLinearGradient(-28, -9, 32, 9);
  bodyGrad.addColorStop(0, '#FF2E5C');
  bodyGrad.addColorStop(0.45, '#E50539');
  bodyGrad.addColorStop(1, '#9E0228');
  ctx.beginPath();
  ctx.moveTo(-30, 2);
  ctx.quadraticCurveTo(-25, -8, -4, -9);
  ctx.lineTo(18, -7);
  ctx.quadraticCurveTo(33, -3, 34, 2);
  ctx.quadraticCurveTo(30, 9, 13, 9);
  ctx.lineTo(-20, 7);
  ctx.quadraticCurveTo(-28, 6, -30, 2);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Cockpit stripe
  ctx.beginPath();
  ctx.moveTo(-4, -7);
  ctx.quadraticCurveTo(7, -14, 18, -6);
  ctx.closePath();
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.strokeStyle = '#FF5C82';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // White racing stripe
  ctx.beginPath();
  ctx.moveTo(-22, 2);
  ctx.lineTo(25, 1.5);
  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Front wing
  ctx.beginPath();
  ctx.moveTo(-5, 4);
  ctx.lineTo(-15, 15);
  ctx.lineTo(2, 15);
  ctx.lineTo(12, 4);
  ctx.closePath();
  ctx.fillStyle = '#FF1F53';
  ctx.fill();

  // Spinning nose propeller
  ctx.shadowBlur = 0;
  const bladeH = 11 + Math.abs(Math.sin(propPhase)) * 13;
  ctx.beginPath();
  ctx.ellipse(35, 2, 2.5, bladeH, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(33, 2, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.restore();
}

export function CrashGameView({
  coins,
  history,
  myBets,
  soundEnabled,
  onToggleSound,
  onExit,
  onRoundComplete,
  toast,
  onDismissToast,
}: CrashGameViewProps) {
  const [loading, setLoading] = useState(true);
  const [deckMode, setDeckMode] = useState<'bet' | 'auto'>('bet');
  const [feedTab, setFeedTab] = useState<'all' | 'my' | 'top'>('all');
  const [topCategory, setTopCategory] = useState<CrashTopCategory>('huge');
  const [topPeriod, setTopPeriod] = useState<'day' | 'month' | 'year'>('day');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [betsDrawerOpen, setBetsDrawerOpen] = useState(false);
  const [showPrevHand, setShowPrevHand] = useState(false);

  const [bet, setBet] = useState(100);
  const [autoCashOutEnabled, setAutoCashOutEnabled] = useState(false);
  const [autoTargetStr, setAutoTargetStr] = useState('2.00');
  const [phase, setPhase] = useState<'idle' | 'running' | 'cashed' | 'crashed'>('idle');
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState(2.5);
  const [lastPayout, setLastPayout] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 360, h: 240 });
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);
  const crashPointRef = useRef<number>(2.5);
  const betRef = useRef<number>(100);
  const phaseRef = useRef<'idle' | 'running' | 'cashed' | 'crashed'>('idle');
  const multiplierRef = useRef<number>(1.0);
  const autoEnabledRef = useRef<boolean>(false);
  const autoTargetRef = useRef<number>(2.0);
  const roundRef = useRef<AviatorRound | null>(null);
  const settledRef = useRef<boolean>(false);
  const onRoundCompleteRef = useRef(onRoundComplete);
  const particlesRef = useRef<Particle[]>([]);
  const propPhaseRef = useRef<number>(0);
  const rayAngleRef = useRef<number>(0);
  const dotScrollRef = useRef<number>(0);
  const flyAwayRef = useRef<number>(0);

  autoEnabledRef.current = autoCashOutEnabled;
  autoTargetRef.current = Number(autoTargetStr);
  useEffect(() => {
    onRoundCompleteRef.current = onRoundComplete;
  }, [onRoundComplete]);

  const spawnExplosion = (x: number, y: number) => {
    const colors = ['#E50539', '#FF6B8B', '#FBBF24', '#FFFFFF'];
    const burst: Particle[] = [];
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24 + Math.random() * 0.25;
      const spd = 55 + Math.random() * 140;
      burst.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2 + Math.random() * 4,
        alpha: 1,
        color: colors[i % colors.length],
      });
    }
    particlesRef.current = burst;
  };

  useEffect(() => {
    if (loading) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(220, Math.round(stage.clientWidth));
      const h = Math.max(150, Math.round(stage.clientHeight));
      sizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);

    const renderScene = (
      dtSec: number,
      mult: number,
      state: 'idle' | 'running' | 'cashed' | 'crashed'
    ) => {
      const { w, h } = sizeRef.current;
      ctx.clearRect(0, 0, w, h);

      // 1. Deep obsidian base
      ctx.fillStyle = '#090a0d';
      ctx.fillRect(0, 0, w, h);

      // 2. Signature Aviator radial sunburst rays from bottom-left
      const originX = 18;
      const originY = h - 18;
      const rayCount = 24;
      const maxRadius = Math.hypot(w, h) * 1.15;
      ctx.save();
      ctx.translate(originX, originY);
      for (let i = 0; i < rayCount; i++) {
        if (i % 2 === 0) continue;
        const a0 = rayAngleRef.current + (i / rayCount) * Math.PI * 2;
        const a1 = rayAngleRef.current + ((i + 1) / rayCount) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, maxRadius, a0, a1);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.036)';
        ctx.fill();
      }
      ctx.restore();

      // Atmospheric center glow behind curve
      const glowR = Math.max(120, Math.min(w, h) * 0.65);
      const glowGrad = ctx.createRadialGradient(w * 0.48, h * 0.56, 8, w * 0.48, h * 0.56, glowR);
      if (state === 'crashed') {
        glowGrad.addColorStop(0, 'rgba(229, 5, 57, 0.25)');
      } else if (state === 'cashed') {
        glowGrad.addColorStop(0, 'rgba(40, 169, 9, 0.22)');
      } else if (state === 'running') {
        glowGrad.addColorStop(0, 'rgba(229, 5, 57, 0.17)');
      } else {
        glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
      }
      glowGrad.addColorStop(1, 'rgba(9, 10, 13, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, w, h);

      // 3. Axis border lines + moving dots
      const leftX = 22;
      const bottomY = h - 22;
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(leftX, 10);
      ctx.lineTo(leftX, bottomY);
      ctx.lineTo(w - 10, bottomY);
      ctx.stroke();

      const vStep = 38;
      const vOffset = (dotScrollRef.current * 0.75) % vStep;
      for (let y = bottomY - 16 + vOffset; y > 14; y -= vStep) {
        if (y < bottomY - 4) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(11, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const hStep = 52;
      const hOffset = dotScrollRef.current % hStep;
      for (let x = leftX + 20 - hOffset; x < w - 12; x += hStep) {
        if (x > leftX + 6) {
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.beginPath();
          ctx.arc(x, h - 11, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Exponential flight curve & proportionally scaled crimson plane
      const planeScale = Math.max(0.62, Math.min(1.05, Math.min(w / 420, h / 250)));
      const startX = leftX + 2;
      const startY = bottomY - 2;
      const norm = state === 'idle' ? 0 : Math.min(1, (mult - 1) / 4.2);

      const padRight = 56 * planeScale + 18;
      const padTop = 44 * planeScale + 18;
      const maxSpanX = Math.max(80, w - startX - padRight);
      const maxSpanY = Math.min(Math.max(60, startY - padTop), maxSpanX * 0.88);
      const idleBobY = Math.sin(propPhaseRef.current * 0.35) * 3.5;

      const planeX =
        state === 'idle'
          ? startX + 34 * planeScale
          : state === 'crashed'
          ? startX + norm * maxSpanX + flyAwayRef.current * 42
          : startX + norm * maxSpanX;
      const planeY =
        state === 'idle'
          ? startY - 12 * planeScale + idleBobY
          : state === 'crashed'
          ? startY - Math.pow(norm, 0.72) * maxSpanY - flyAwayRef.current * 24
          : startY - Math.pow(norm, 0.72) * maxSpanY + Math.sin(propPhaseRef.current * 0.38) * 2.2;

      if (state !== 'idle') {
        const lineColor = state === 'cashed' ? '#28a909' : '#e50539';
        const fillTop =
          state === 'cashed' ? 'rgba(40, 169, 9, 0.34)' : 'rgba(229, 5, 57, 0.44)';
        const fillBottom =
          state === 'cashed' ? 'rgba(40, 169, 9, 0.03)' : 'rgba(229, 5, 57, 0.04)';

        const ctrlX = (startX + planeX) * 0.58;
        const ctrlY = startY;

        const areaGrad = ctx.createLinearGradient(0, planeY, 0, startY);
        areaGrad.addColorStop(0, fillTop);
        areaGrad.addColorStop(1, fillBottom);

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, planeX, planeY);
        ctx.lineTo(planeX, startY);
        ctx.closePath();
        ctx.fillStyle = areaGrad;
        ctx.fill();

        ctx.save();
        ctx.shadowColor = lineColor;
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, planeX, planeY);
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = Math.max(3, 4 * planeScale);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }

      const angle = state === 'idle' ? -0.1 : -0.14 - norm * 0.36;
      if (state !== 'crashed' || flyAwayRef.current < 1) {
        drawAviatorPlane(ctx, planeX, planeY, angle, propPhaseRef.current, planeScale, state === 'crashed');
      }

      // 5. Crash burst particles
      if (particlesRef.current.length > 0) {
        for (const p of particlesRef.current) {
          p.x += p.vx * dtSec;
          p.y += p.vy * dtSec;
          p.vy += 120 * dtSec;
          p.alpha = Math.max(0, p.alpha - dtSec * 1.25);
          if (p.alpha > 0) {
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
        particlesRef.current = particlesRef.current.filter((p) => p.alpha > 0.02);
      }
    };

    lastFrameRef.current = performance.now();
    const loop = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;
      propPhaseRef.current += dtSec * (phaseRef.current === 'running' ? 30 : 12);
      rayAngleRef.current += dtSec * (phaseRef.current === 'running' ? 0.14 : 0.035);
      if (phaseRef.current === 'running') {
        dotScrollRef.current += dtSec * 52;
      }

      if (phaseRef.current === 'running' && roundRef.current) {
        const tick = resolveAviatorTick(
          roundRef.current,
          now,
          autoEnabledRef.current,
          autoTargetRef.current,
          DEFAULT_AVIATOR_CONFIG
        );
        roundRef.current = tick.round;

        if (tick.justCashed) {
          multiplierRef.current = tick.round.currentMultiplier;
          setMultiplier(tick.round.currentMultiplier);
          phaseRef.current = 'cashed';
          setPhase('cashed');
          setLastPayout(tick.round.payout);
          if (!settledRef.current) {
            settledRef.current = true;
            onRoundCompleteRef.current(
              tick.round.bet,
              tick.round.payout,
              tick.round.currentMultiplier,
              true
            );
          }
        } else if (tick.justEnded) {
          multiplierRef.current = tick.round.crashPoint;
          setMultiplier(tick.round.crashPoint);
          phaseRef.current = 'crashed';
          setPhase('crashed');
          flyAwayRef.current = 0;
          const { w, h } = sizeRef.current;
          const planeScale = Math.max(0.62, Math.min(1.05, Math.min(w / 420, h / 250)));
          const norm = Math.min(1, (tick.round.crashPoint - 1) / 4.2);
          const spanX = Math.max(80, w - 24 - (56 * planeScale + 18));
          const spanY = Math.min(Math.max(60, h - 24 - (44 * planeScale + 18)), spanX * 0.88);
          const ex = 24 + norm * spanX;
          const ey = h - 24 - Math.pow(norm, 0.72) * spanY;
          spawnExplosion(ex, ey);
          setLastPayout(0);
          if (!settledRef.current) {
            settledRef.current = true;
            onRoundCompleteRef.current(tick.round.bet, 0, tick.round.crashPoint, false);
          }
        } else {
          multiplierRef.current = tick.round.currentMultiplier;
          setMultiplier(tick.round.currentMultiplier);
        }
      } else if (phaseRef.current === 'crashed') {
        flyAwayRef.current = Math.min(1.5, flyAwayRef.current + dtSec * 1.4);
      }

      renderScene(dtSec, multiplierRef.current, phaseRef.current);
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
    };
  }, [loading]);

  const launch = () => {
    setError(null);
    const safeBet = clampCrashBet(bet, coins);
    if (safeBet <= 0 || safeBet > coins) {
      setError('Not enough virtual points for this play.');
      return;
    }
    setBet(safeBet);
    const now = performance.now();
    const newRound = createAviatorRound(safeBet, now, { config: DEFAULT_AVIATOR_CONFIG });
    roundRef.current = newRound;
    settledRef.current = false;
    crashPointRef.current = newRound.crashPoint;
    betRef.current = safeBet;
    startTimeRef.current = now;
    particlesRef.current = [];
    flyAwayRef.current = 0;
    setCrashPoint(newRound.crashPoint);
    setMultiplier(1.0);
    multiplierRef.current = 1.0;

    // Immediate round-end handling when crashDurationSec === 0 (e.g., exact 1.00x round)
    if (newRound.crashDurationSec <= 0) {
      roundRef.current = {
        ...newRound,
        phase: 'CRASHED',
        settled: true,
        endedReason: 'round_ended',
      };
      phaseRef.current = 'crashed';
      setPhase('crashed');
      setLastPayout(0);
      settledRef.current = true;
      onRoundCompleteRef.current(safeBet, 0, newRound.crashPoint, false);
      return;
    }

    setLastPayout(null);
    phaseRef.current = 'running';
    setPhase('running');
  };

  const cashOut = () => {
    if (phaseRef.current !== 'running' || !roundRef.current || settledRef.current) return;
    const res = attemptAviatorCashOut(roundRef.current, performance.now(), DEFAULT_AVIATOR_CONFIG);
    roundRef.current = res.round;

    if (res.expiredOnTap) {
      phaseRef.current = 'crashed';
      setPhase('crashed');
      multiplierRef.current = res.round.crashPoint;
      setMultiplier(res.round.crashPoint);
      setLastPayout(0);
      if (!settledRef.current) {
        settledRef.current = true;
        onRoundCompleteRef.current(res.round.bet, 0, res.round.crashPoint, false);
      }
      return;
    }

    if (!res.cashedOut) return;
    phaseRef.current = 'cashed';
    setPhase('cashed');
    multiplierRef.current = res.round.currentMultiplier;
    setMultiplier(res.round.currentMultiplier);
    setLastPayout(res.round.payout);
    if (!settledRef.current) {
      settledRef.current = true;
      onRoundCompleteRef.current(
        res.round.bet,
        res.round.payout,
        res.round.currentMultiplier,
        true
      );
    }
  };

  const adjustBet = (nextVal: number) => {
    setError(null);
    setBet(clampCrashBet(nextVal, Math.max(coins, 50)));
  };

  const potentialWin = calculateAviatorPayout(bet, multiplier);
  const topWins = useMemo(
    () => filterAndSortCrashTopWins(CRASH_TOP_WINS, topPeriod, topCategory),
    [topPeriod, topCategory]
  );

  const renderFeedPanel = () => (
    <div className="flex flex-col h-full min-h-0 space-y-2.5">
      <div className="shrink-0 grid grid-cols-3 bg-[#111215] p-0.5 rounded-full border border-white/8">
        {(
          [
            { id: 'all', label: 'All Plays' },
            { id: 'my', label: 'My Plays' },
            { id: 'top', label: 'Top' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFeedTab(t.id)}
            className={`py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              feedTab === t.id ? 'bg-[#2a2c32] text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedTab === 'all' ? (
        <div className="flex-1 min-h-0 flex flex-col space-y-2">
          <div className="shrink-0 flex items-center justify-between px-1">
            <div className="text-[11px] font-bold uppercase tracking-wide text-zinc-400 tabular-nums">
              Total: <span className="text-[#4ade80]">{CRASH_DEMO_PILOTS.length}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowPrevHand((p) => !p)}
              className="px-2.5 py-1 rounded-full bg-[#24262b] border border-white/10 text-[11px] font-semibold text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <History className="w-3 h-3" />
              <span>{showPrevHand ? 'Hide last' : 'Previous'}</span>
            </button>
          </div>

          {showPrevHand && history.length > 0 ? (
            <div className="shrink-0 rounded-xl bg-[#111215] border border-white/8 p-2 flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-semibold">Last Result</span>
              <span
                className={`font-extrabold tabular-nums px-2.5 py-0.5 rounded-full border ${pillColorForMultiplier(
                  history[0]
                )}`}
              >
                {history[0].toFixed(2)}x
              </span>
            </div>
          ) : null}

          <div className="shrink-0 grid grid-cols-12 gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            <span className="col-span-4">Player</span>
            <span className="col-span-2 text-right">Pts</span>
            <span className="col-span-3 text-center">Mult</span>
            <span className="col-span-3 text-right">Won</span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-1 pr-0.5">
            {CRASH_DEMO_PILOTS.map((pilot) => {
              const cashed =
                phase !== 'idle' &&
                multiplier >= pilot.target &&
                (phase !== 'crashed' || crashPoint >= pilot.target);
              const busted = phase === 'crashed' && crashPoint < pilot.target;
              return (
                <div
                  key={pilot.name}
                  className={`grid grid-cols-12 gap-2 items-center px-2 py-1.5 rounded-xl text-xs border ${
                    cashed ? 'bg-[#122616] border-[#28a909]/40' : 'bg-[#121316] border-white/5'
                  }`}
                >
                  <div className="col-span-4 flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full bg-gradient-to-br ${pilot.avatarTone} text-[10px] font-black text-white flex items-center justify-center shrink-0`}
                    >
                      {pilot.initials}
                    </span>
                    <span className="truncate font-semibold text-zinc-200">{pilot.name}</span>
                  </div>
                  <div className="col-span-2 text-right font-bold tabular-nums text-zinc-200">
                    {pilot.bet}
                  </div>
                  <div className="col-span-3 text-center">
                    {cashed ? (
                      <span
                        className={`inline-block text-[10px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-full border ${pillColorForMultiplier(
                          pilot.target
                        )}`}
                      >
                        {pilot.target.toFixed(2)}x
                      </span>
                    ) : busted ? (
                      <span className="text-[10px] font-bold text-rose-400">—</span>
                    ) : (
                      <span className="text-[10px] font-semibold text-zinc-500">-</span>
                    )}
                  </div>
                  <div className="col-span-3 text-right font-extrabold tabular-nums">
                    {cashed ? (
                      <span className="text-[#4ade80]">{Math.floor(pilot.bet * pilot.target)}</span>
                    ) : (
                      <span className="text-zinc-500">-</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {feedTab === 'my' ? (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
          {myBets.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-400">
              Your flights will appear here after your first play.
            </div>
          ) : (
            myBets.map((tx) => {
              const won = tx.amount > 0;
              return (
                <div
                  key={tx.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
                    won ? 'bg-[#122616] border-[#28a909]/40' : 'bg-[#121316] border-white/6'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-zinc-100 truncate">{tx.title}</div>
                    <div className="text-[11px] text-zinc-400">{tx.timestamp}</div>
                  </div>
                  <div
                    className={`font-extrabold tabular-nums shrink-0 ${
                      won ? 'text-[#4ade80]' : 'text-rose-400'
                    }`}
                  >
                    {won ? `+${formatCoins(tx.amount)}` : `-${formatCoins(Math.abs(tx.amount))}`}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : null}

      {feedTab === 'top' ? (
        <div className="flex-1 min-h-0 flex flex-col space-y-2">
          <div className="shrink-0 grid grid-cols-3 gap-1 bg-[#111215] p-1 rounded-xl border border-white/8 text-[10px] font-extrabold uppercase tracking-tight">
            {(
              [
                { id: 'huge', label: 'Huge' },
                { id: 'biggest', label: 'Biggest' },
                { id: 'coeff', label: 'Mult' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setTopCategory(cat.id)}
                className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                  topCategory === cat.id
                    ? 'bg-[#2a2c32] text-[#ff4d7d] border border-[#e50539]/35'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <div className="shrink-0 grid grid-cols-3 bg-[#111215] p-0.5 rounded-full border border-white/8 text-xs font-bold">
            {(['day', 'month', 'year'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setTopPeriod(p)}
                className={`py-1 rounded-full capitalize cursor-pointer transition-colors ${
                  topPeriod === p ? 'bg-[#2a2c32] text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
            {topWins.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-[#121316] border border-white/10 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-full bg-gradient-to-br ${item.avatarTone} text-xs font-black text-white flex items-center justify-center shrink-0`}
                  >
                    {item.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-zinc-200 truncate">{item.user}</div>
                    <div className="text-[10px] text-zinc-500 tabular-nums">
                      Pts: {formatCoins(item.bet)}
                    </div>
                  </div>
                </div>
                <div className="text-right space-y-0.5 shrink-0">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-gradient-to-r from-[#a21caf] to-[#d946ef] text-[10px] text-white font-extrabold tabular-nums">
                    {item.coeff.toFixed(2)}x
                  </span>
                  <div className="text-[11px] font-extrabold text-white tabular-nums">
                    {formatCoins(item.win)} pts
                  </div>
                </div>
                <MessageCircle className="w-3.5 h-3.5 text-[#4ade80]/80 shrink-0 hidden sm:block" />
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );

  if (loading) {
    return (
      <GameLoader
        kind="crash"
        title="Aviator"
        subtitle="Preparing flight graph..."
        durationMs={620}
        onComplete={() => setLoading(false)}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 h-screen supports-[height:100dvh]:h-[100dvh] w-full overflow-hidden flex flex-col bg-[#0b0c0e] text-white select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {/* Compact Dedicated Aviator Header */}
      <header className="shrink-0 z-30 h-11 sm:h-12 px-2.5 sm:px-4 bg-[#1b1c20] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Back to Games"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-200 hover:bg-white/10 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-display italic text-xl sm:text-2xl font-black tracking-tight text-[#e50539] leading-none truncate">
            Aviator
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111215] border border-white/10 text-xs sm:text-sm font-extrabold tabular-nums">
            <span className="text-[#4ade80]">{formatCoins(coins)}</span>
            <CoinIcon className="w-3.5 h-3.5 shrink-0" />
          </div>
          <button
            type="button"
            onClick={() => setBetsDrawerOpen(true)}
            aria-label="Open plays list"
            className="lg:hidden w-8 h-8 rounded-lg bg-[#111215] border border-white/10 flex items-center justify-center text-zinc-200 hover:bg-white/10 cursor-pointer"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="w-8 h-8 rounded-lg bg-[#111215] border border-white/10 flex items-center justify-center text-zinc-200 hover:bg-white/10 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-zinc-500" />}
          </button>
        </div>
      </header>

      {/* Main Zero-Scroll Responsive Flight Layout */}
      <main className="flex-1 min-h-0 w-full max-w-6xl mx-auto px-2 sm:px-3 py-1.5 sm:py-2.5 flex flex-col lg:grid lg:grid-cols-12 gap-2 overflow-hidden">
        {/* Flight Graph + Controls Column */}
        <section className="flex-1 min-h-0 lg:col-span-8 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
          {/* Single-Row History Strip */}
          <div className="shrink-0 relative flex items-center gap-1 bg-[#121316] rounded-lg px-1.5 py-1 border border-white/8">
            <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar">
              {history.slice(0, 12).map((h, i) => (
                <span
                  key={`${h}-${i}`}
                  className={`text-[10px] sm:text-xs font-extrabold tabular-nums px-2 py-0.5 rounded-full border whitespace-nowrap ${pillColorForMultiplier(
                    h
                  )}`}
                >
                  {h.toFixed(2)}x
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setHistoryOpen((o) => !o)}
              aria-label="Toggle flight history"
              className="w-7 h-6 rounded-full bg-[#24262b] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white shrink-0 cursor-pointer"
            >
              <Clock className="w-3 h-3" />
            </button>

            {historyOpen ? (
              <div className="absolute top-8 right-0 z-40 w-64 sm:w-72 bg-[#1a1b20] border border-white/15 rounded-2xl p-3 shadow-2xl animate-pop-in">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[#e50539]" />
                    Round History
                  </span>
                  <button
                    type="button"
                    onClick={() => setHistoryOpen(false)}
                    aria-label="Close round history"
                    className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {history.map((h, i) => (
                    <span
                      key={`pop-${h}-${i}`}
                      className={`text-xs font-extrabold tabular-nums px-2 py-0.5 rounded-full border ${pillColorForMultiplier(
                        h
                      )}`}
                    >
                      {h.toFixed(2)}x
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Main Area: Portrait stacks Control under Canvas; Landscape places them side-by-side! */}
          <div className="flex-1 min-h-0 flex flex-col landscape:flex-row lg:flex-col gap-1.5 sm:gap-2 overflow-hidden">
            {/* Iconic Aviator Sunburst HiDPI Canvas */}
            <div
              ref={stageRef}
              className="relative flex-1 min-h-[150px] rounded-2xl overflow-hidden border border-white/10 bg-[#090a0d] shadow-[0_10px_30px_rgba(0,0,0,0.65)]"
            >
              <canvas
                ref={canvasRef}
                className="block w-full h-full"
                data-testid="crash-canvas"
                aria-label="Aviator plane crash multiplier flight screen"
              />

              {/* Centered Status & Giant Multiplier */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pb-8 sm:pb-12 pointer-events-none px-3">
                {phase === 'crashed' ? (
                  <div className="text-[11px] sm:text-sm font-extrabold tracking-widest uppercase text-[#e50539] mb-0.5">
                    FLEW AWAY!
                  </div>
                ) : phase === 'cashed' ? (
                  <div className="text-[11px] sm:text-sm font-extrabold tracking-wider uppercase text-[#4ade80] mb-0.5">
                    CASHED +{formatCoins(lastPayout ?? 0)} PTS
                  </div>
                ) : phase === 'running' ? (
                  <div className="text-[10px] sm:text-xs font-bold tracking-widest uppercase text-zinc-400 mb-0.5">
                    FLYING
                  </div>
                ) : null}

                <div
                  className={`font-display text-4xl sm:text-6xl lg:text-7xl font-black tabular-nums leading-none drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)] ${
                    phase === 'crashed'
                      ? 'text-[#e50539]'
                      : phase === 'cashed'
                      ? 'text-[#4ade80]'
                      : 'text-white'
                  }`}
                >
                  {multiplier.toFixed(2)}x
                </div>

                {phase === 'idle' ? (
                  <div className="mt-1.5 text-[11px] font-semibold text-zinc-400 text-center">
                    Virtual demo points · Variable duration · Tap{' '}
                    <span className="text-[#4ade80] font-bold">PLAY</span>
                  </div>
                ) : phase === 'crashed' ? (
                  <div className="mt-1 text-[11px] font-semibold text-zinc-400">
                    Round ended at {crashPoint.toFixed(2)}x
                  </div>
                ) : null}
              </div>
            </div>

            {/* Compact Fixed Control Deck (never covers flight stage!) */}
            <div
              className={`shrink-0 landscape:w-[248px] lg:w-full rounded-2xl bg-[#1a1b20] p-2.5 sm:p-3 border transition-colors flex flex-col justify-between gap-2 ${
                phase === 'running'
                  ? 'border-[#d97706] shadow-[0_0_20px_rgba(217,119,6,0.2)]'
                  : 'border-white/10'
              }`}
            >
              {/* Bet / Auto Segmented Row + Quick Add */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-grid grid-cols-2 bg-[#111215] p-0.5 rounded-full border border-white/8 w-32 sm:w-40">
                  <button
                    type="button"
                    onClick={() => setDeckMode('bet')}
                    className={`py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                      deckMode === 'bet' ? 'bg-[#2a2c32] text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Play
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeckMode('auto')}
                    className={`py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                      deckMode === 'auto' ? 'bg-[#2a2c32] text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Auto
                  </button>
                </div>
                <span className="text-[10px] font-semibold text-zinc-400 hidden sm:inline landscape:hidden">
                  Demo pts only
                </span>
                <button
                  type="button"
                  disabled={phase === 'running'}
                  onClick={() => adjustBet(bet + 50)}
                  aria-label="Quick add 50 points"
                  className="w-6 h-6 rounded-full bg-[#28a909] text-white flex items-center justify-center hover:brightness-110 cursor-pointer disabled:opacity-40 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </button>
              </div>

              <div className="grid grid-cols-12 landscape:grid-cols-1 lg:grid-cols-12 gap-2 items-stretch">
                {/* Stepper + Preset Chips */}
                <div className="col-span-6 landscape:col-span-1 lg:col-span-5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between bg-[#101114] border border-white/10 rounded-full px-1 py-0.5">
                    <button
                      type="button"
                      disabled={phase === 'running'}
                      onClick={() => adjustBet(bet - 10)}
                      aria-label="Decrease points by 10"
                      className="w-7 h-7 rounded-full bg-[#23252a] text-zinc-200 flex items-center justify-center cursor-pointer disabled:opacity-40 shrink-0"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      aria-label="Virtual points amount"
                      disabled={phase === 'running'}
                      value={bet}
                      onChange={(e) => adjustBet(Number(e.target.value))}
                      className="w-16 text-center bg-transparent font-display text-sm sm:text-base font-extrabold tabular-nums text-white focus:outline-none min-w-0"
                    />
                    <button
                      type="button"
                      disabled={phase === 'running'}
                      onClick={() => adjustBet(bet + 10)}
                      aria-label="Increase points by 10"
                      className="w-7 h-7 rounded-full bg-[#23252a] text-zinc-200 flex items-center justify-center cursor-pointer disabled:opacity-40 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    {BET_PRESETS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        disabled={phase === 'running'}
                        onClick={() => adjustBet(p)}
                        className={`py-1 rounded-full text-[11px] font-extrabold tabular-nums border cursor-pointer transition-colors disabled:opacity-45 ${
                          bet === p
                            ? 'bg-[#2e3138] border-white/30 text-white'
                            : 'bg-[#131417] border-white/8 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Primary Action Button: PLAY (green) / CASHOUT (amber) */}
                <div className="col-span-6 landscape:col-span-1 lg:col-span-7 flex">
                  {phase === 'running' ? (
                    <button
                      type="button"
                      onClick={cashOut}
                      data-testid="crash-cashout-btn"
                      className="w-full rounded-2xl border-2 border-[#fde68a]/40 bg-gradient-to-b from-[#f59e0b] to-[#c26d06] hover:brightness-105 active:scale-[0.98] transition-all text-white flex flex-col items-center justify-center px-2 py-2.5 shadow-[0_6px_18px_rgba(245,158,11,0.35)] cursor-pointer min-h-[76px]"
                    >
                      <span className="font-display text-base sm:text-xl font-black tracking-wide uppercase leading-none">
                        Cashout
                      </span>
                      <span className="mt-1 font-display text-sm sm:text-xl font-extrabold tabular-nums leading-none">
                        {formatCoins(potentialWin)} pts
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={launch}
                      data-testid="crash-bet-btn"
                      className="w-full rounded-2xl border-2 border-[#86efac]/35 bg-gradient-to-b from-[#2ec40e] to-[#1f8a06] hover:brightness-105 active:scale-[0.98] transition-all text-white flex flex-col items-center justify-center px-2 py-2.5 shadow-[0_6px_18px_rgba(40,169,9,0.32)] cursor-pointer min-h-[76px]"
                    >
                      <span className="font-display text-xl sm:text-2xl font-black tracking-wide uppercase leading-none">
                        {phase === 'idle' ? 'PLAY' : 'PLAY AGAIN'}
                      </span>
                      <span className="mt-1 font-display text-xs sm:text-sm font-bold tabular-nums opacity-95">
                        {formatCoins(bet)} pts
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {deckMode === 'auto' ? (
                <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                  <label className="flex items-center gap-1.5 font-bold text-zinc-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoCashOutEnabled}
                      disabled={phase === 'running'}
                      onChange={(e) => setAutoCashOutEnabled(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#28a909] rounded"
                    />
                    <ShieldCheck className="w-3.5 h-3.5 text-[#4ade80]" />
                    <span>Auto Cashout</span>
                  </label>
                  <div className="flex items-center gap-1 bg-[#101114] border border-white/10 rounded-full px-2.5 py-0.5">
                    <input
                      type="number"
                      step="0.1"
                      min="1.2"
                      max="10"
                      aria-label="Auto cashout multiplier"
                      disabled={!autoCashOutEnabled || phase === 'running'}
                      value={autoTargetStr}
                      onChange={(e) => setAutoTargetStr(e.target.value)}
                      className="w-12 text-right bg-transparent text-[11px] font-extrabold tabular-nums text-white focus:outline-none disabled:opacity-45"
                    />
                    <span className="font-bold text-zinc-400">x</span>
                  </div>
                </div>
              ) : null}

              {error ? (
                <p className="text-[11px] font-semibold text-rose-400 text-center" role="alert">
                  {error}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        {/* Desktop Sidebar Feed (zero scroll on page; internal list scrolls cleanly) */}
        <aside className="hidden lg:flex lg:col-span-4 flex-col min-h-0 rounded-2xl bg-[#1a1b20] border border-white/10 p-3 overflow-hidden">
          {renderFeedPanel()}
        </aside>
      </main>

      {/* Mobile Drawer for All Plays / My Plays / Top (keeps game screen zero-scroll!) */}
      {betsDrawerOpen ? (
        <div
          onClick={() => setBetsDrawerOpen(false)}
          className="fixed inset-0 z-50 lg:hidden bg-black/65 flex items-end justify-center p-2"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-[68dvh] rounded-2xl bg-[#1a1b20] border border-white/15 p-3 flex flex-col shadow-2xl animate-pop-in"
          >
            <div className="shrink-0 flex items-center justify-between mb-2">
              <span className="font-display text-sm font-black text-white">Live Plays & History</span>
              <button
                type="button"
                onClick={() => setBetsDrawerOpen(false)}
                aria-label="Close plays list"
                className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">{renderFeedPanel()}</div>
          </div>
        </div>
      ) : null}

      {/* Floating Toast Notification */}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-14 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-sm animate-pop-in"
        >
          <div
            className={`flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl shadow-2xl border text-xs font-bold ${
              toast.tone === 'success'
                ? 'bg-[#122616] text-[#86efac] border-[#28a909]/50'
                : toast.tone === 'warning'
                ? 'bg-[#2c0d16] text-rose-200 border-[#e50539]/50'
                : 'bg-[#1a1b20] text-white border-white/20'
            }`}
          >
            <span>{toast.text}</span>
            {onDismissToast ? (
              <button
                type="button"
                onClick={onDismissToast}
                aria-label="Dismiss notification"
                className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-white/10 shrink-0 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
