import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, Eye } from 'lucide-react';
import { Sound } from './audio/soundEngine';
import { STAGES } from './data/stages';
import {
  drawAimGuide,
  drawBackground,
  drawBall,
  drawCarpet,
  drawCoin,
  drawGenieLamp,
  drawOrbBonus,
  drawParticlesAndTexts,
  drawRuby,
} from './canvas/renderer';
import {
  FloatingText,
  GameSessionRecord,
  MagicBall,
  Particle,
  Star,
  TargetItem,
  WishId,
  WishState,
} from './types/game';

const V_WIDTH = 450;
const V_HEIGHT = 650;

const INITIAL_WISHES: WishState[] = [
  {
    id: 'multi_orb',
    name: '願望一：多重幻影',
    subtitle: 'Triple Mirage Orbs',
    description: '下次發射時，神燈同時噴出 3 顆扇形擴散的精靈光球。',
    used: false,
    activeForNextShot: false,
  },
  {
    id: 'piercing_flame',
    name: '願望二：穿透神火',
    subtitle: 'Piercing Solar Flame',
    description: '下次發射化為金紅神火，直接貫穿金幣與寶石而不被彈開。',
    used: false,
    activeForNextShot: false,
  },
  {
    id: 'energy_refill',
    name: '願望三：魔力充能',
    subtitle: 'Lamp Mana Surge',
    description: '立即呼喚精靈之力，當場回復 2 顆神燈發射魔力球。',
    used: false,
    activeForNextShot: false,
  },
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // UI & Stage State
  const [currentStageIndex, setCurrentStageIndex] = useState<number>(0);
  // 手機上「寶藏圖鑑與計分規則」「尋寶許願紀錄」預設收起，避免頁面太長；電腦版一律展開
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash === '#compendium' || window.location.hash === '#records') setGuideOpen(true);
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);
  const currentStage = STAGES[currentStageIndex];

  const [score, setScore] = useState<number>(0);
  const [remainingShots, setRemainingShots] = useState<number>(currentStage.maxEnergy);
  const [remainingTargetsCount, setRemainingTargetsCount] = useState<number>(35);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [liveCombo, setLiveCombo] = useState<number>(0);
  const [activeBallsCount, setActiveBallsCount] = useState<number>(0);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [didWin, setDidWin] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [extendedGuide, setExtendedGuide] = useState<boolean>(true);
  const [wishes, setWishes] = useState<WishState[]>(INITIAL_WISHES);
  const [bestScores, setBestScores] = useState<Record<number, number>>({
    1: 3500,
    2: 4200,
    3: 4800,
  });
  const [history, setHistory] = useState<GameSessionRecord[]>([]);

  // Mutable Game Engine Refs for 60fps requestAnimationFrame loop
  const scoreRef = useRef<number>(0);
  const remainingShotsRef = useRef<number>(currentStage.maxEnergy);
  const isGameOverRef = useRef<boolean>(false);
  const maxComboRef = useRef<number>(0);
  const stageIndexRef = useRef<number>(0);
  const extendedGuideRef = useRef<boolean>(true);
  const wishesRef = useRef<WishState[]>(INITIAL_WISHES);

  const lampRef = useRef({
    x: V_WIDTH / 2,
    y: V_HEIGHT - 38,
    angle: -Math.PI / 2,
  });

  const ballsRef = useRef<MagicBall[]>([]);
  const targetsRef = useRef<TargetItem[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const starsRef = useRef<Star[]>(
    Array.from({ length: 45 }, () => ({
      x: Math.random() * V_WIDTH,
      y: Math.random() * (V_HEIGHT * 0.72),
      r: Math.random() * 1.5 + 0.5,
      blinkSpeed: Math.random() * 0.04 + 0.01,
      phase: Math.random() * Math.PI * 2,
    }))
  );

  useEffect(() => {
    extendedGuideRef.current = extendedGuide;
  }, [extendedGuide]);

  const createExplosion = useCallback(
    (x: number, y: number, colorType: 'gold' | 'magic' | 'ruby' = 'gold') => {
      const count = 16;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = Math.random() * 4 + 1.5;
        let color = '#ffd700';
        if (colorType === 'gold') {
          color = Math.random() > 0.5 ? '#ffd700' : '#ffe875';
        } else if (colorType === 'ruby') {
          color = Math.random() > 0.5 ? '#ff2a6d' : '#ffb3c6';
        } else {
          color = Math.random() > 0.5 ? '#00f0ff' : '#d280ff';
        }
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          alpha: 1,
          size: Math.random() * 3 + 2,
          decay: Math.random() * 0.03 + 0.02,
          color,
        });
      }
    },
    []
  );

  const addFloatingText = useCallback(
    (x: number, y: number, text: string, color = '#ffd700') => {
      floatingTextsRef.current.push({
        x,
        y,
        text,
        alpha: 1,
        vy: -1.25,
        color,
      });
    },
    []
  );

  const recordGameFinish = useCallback(
    (won: boolean, finalScore: number, shotsLeft: number, comboMax: number) => {
      const stg = STAGES[stageIndexRef.current];
      setBestScores((prev) => ({
        ...prev,
        [stg.id]: Math.max(prev[stg.id] || 0, finalScore),
      }));
      const newRecord: GameSessionRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        stageId: stg.id,
        stageName: stg.name,
        score: finalScore,
        won,
        remainingShots: shotsLeft,
        maxCombo: comboMax,
        timestamp: new Date().toLocaleTimeString('zh-TW', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      };
      setHistory((prev) => [newRecord, ...prev.slice(0, 5)]);
    },
    []
  );

  const checkGameState = useCallback(() => {
    if (isGameOverRef.current) return;

    if (targetsRef.current.length === 0) {
      isGameOverRef.current = true;
      const energyBonus = remainingShotsRef.current * 250;
      if (energyBonus > 0) {
        scoreRef.current += energyBonus;
        setScore(scoreRef.current);
      }
      setIsGameOver(true);
      setDidWin(true);
      setLiveCombo(0);
      Sound.win();
      recordGameFinish(
        true,
        scoreRef.current,
        remainingShotsRef.current,
        maxComboRef.current
      );
    } else if (remainingShotsRef.current <= 0 && ballsRef.current.length === 0) {
      isGameOverRef.current = true;
      setIsGameOver(true);
      setDidWin(false);
      setLiveCombo(0);
      Sound.lose();
      recordGameFinish(
        false,
        scoreRef.current,
        0,
        maxComboRef.current
      );
    }
  }, [recordGameFinish]);

  const initStage = useCallback((stageIdx: number) => {
    const stg = STAGES[stageIdx];
    stageIndexRef.current = stageIdx;
    scoreRef.current = 0;
    remainingShotsRef.current = stg.maxEnergy;
    isGameOverRef.current = false;
    maxComboRef.current = 0;

    ballsRef.current = [];
    particlesRef.current = [];
    floatingTextsRef.current = [];
    targetsRef.current = stg.buildTargets(V_WIDTH, V_HEIGHT);

    const freshWishes = INITIAL_WISHES.map((w) => ({
      ...w,
      used: false,
      activeForNextShot: false,
    }));
    wishesRef.current = freshWishes;

    setScore(0);
    setRemainingShots(stg.maxEnergy);
    setRemainingTargetsCount(targetsRef.current.length);
    setMaxCombo(0);
    setLiveCombo(0);
    setActiveBallsCount(0);
    setIsGameOver(false);
    setDidWin(false);
    setShowHint(true);
    setWishes(freshWishes);
  }, []);

  useEffect(() => {
    initStage(0);
  }, [initStage]);

  const handleSelectStage = (idx: number) => {
    setCurrentStageIndex(idx);
    initStage(idx);
  };

  const handleRestart = () => {
    initStage(currentStageIndex);
  };

  const handleNextStage = () => {
    const nextIdx = (currentStageIndex + 1) % STAGES.length;
    setCurrentStageIndex(nextIdx);
    initStage(nextIdx);
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    Sound.isMuted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleActivateWish = (wishId: WishId) => {
    if (isGameOverRef.current) return;
    const targetWish = wishesRef.current.find((w) => w.id === wishId);
    if (!targetWish || targetWish.used) return;

    if (wishId === 'energy_refill') {
      const updated = wishesRef.current.map((w) =>
        w.id === wishId ? { ...w, used: true, activeForNextShot: false } : w
      );
      wishesRef.current = updated;
      setWishes(updated);

      remainingShotsRef.current += 2;
      setRemainingShots(remainingShotsRef.current);
      Sound.orbRestore();
      createExplosion(lampRef.current.x, lampRef.current.y - 20, 'magic');
      addFloatingText(lampRef.current.x, lampRef.current.y - 38, '神燈魔力 +2！', '#00f0ff');
      return;
    }

    const updated = wishesRef.current.map((w) =>
      w.id === wishId
        ? { ...w, activeForNextShot: !w.activeForNextShot }
        : w
    );
    wishesRef.current = updated;
    setWishes(updated);
    Sound.wishActivate();
  };

  const shootBall = useCallback(() => {
    if (remainingShotsRef.current <= 0 || isGameOverRef.current) return;

    remainingShotsRef.current--;
    setRemainingShots(remainingShotsRef.current);
    setShowHint(false);

    const speed = 8.5;
    const baseAngle = lampRef.current.angle;
    const startX = lampRef.current.x + Math.cos(baseAngle) * 36;
    const startY = lampRef.current.y + Math.sin(baseAngle) * 36;

    const multiWish = wishesRef.current.find((w) => w.id === 'multi_orb');
    const piercingWish = wishesRef.current.find((w) => w.id === 'piercing_flame');

    const isMulti = Boolean(multiWish?.activeForNextShot && !multiWish.used);
    const isPiercing = Boolean(piercingWish?.activeForNextShot && !piercingWish.used);

    if (isMulti || isPiercing) {
      const updatedWishes = wishesRef.current.map((w) => {
        if (w.activeForNextShot) {
          return { ...w, used: true, activeForNextShot: false };
        }
        return w;
      });
      wishesRef.current = updatedWishes;
      setWishes(updatedWishes);
    }

    const anglesToShoot = isMulti
      ? [baseAngle - 0.14, baseAngle, baseAngle + 0.14]
      : [baseAngle];

    anglesToShoot.forEach((ang) => {
      ballsRef.current.push({
        x: startX,
        y: startY,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius: 8.5,
        trail: [],
        piercing: isPiercing,
        comboCount: 0,
        bouncesWithoutHit: 0,
      });
    });

    setActiveBallsCount(ballsRef.current.length);
    Sound.shoot(isPiercing, isMulti);
    createExplosion(startX, startY, isPiercing ? 'gold' : 'magic');
  }, [createExplosion]);

  const handleRecallBalls = () => {
    if (ballsRef.current.length === 0) return;
    ballsRef.current.forEach((b) => {
      createExplosion(b.x, b.y, 'magic');
    });
    ballsRef.current = [];
    setActiveBallsCount(0);
    setLiveCombo(0);
    checkGameState();
  };

  const updateAim = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = V_WIDTH / rect.width;
    const scaleY = V_HEIGHT / rect.height;
    const mouseX = (clientX - rect.left) * scaleX;
    const mouseY = (clientY - rect.top) * scaleY;

    let angle = Math.atan2(mouseY - lampRef.current.y, mouseX - lampRef.current.x);

    const minAngle = -Math.PI * 0.9;
    const maxAngle = -Math.PI * 0.1;
    if (angle > 0) {
      angle = mouseX < lampRef.current.x ? minAngle : maxAngle;
    } else {
      angle = Math.max(minAngle, Math.min(maxAngle, angle));
    }

    lampRef.current.angle = angle;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isGameOverRef.current) return;
      const minAngle = -Math.PI * 0.9;
      const maxAngle = -Math.PI * 0.1;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        lampRef.current.angle = Math.max(minAngle, lampRef.current.angle - 0.06);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        lampRef.current.angle = Math.min(maxAngle, lampRef.current.angle + 0.06);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        shootBall();
      } else if (e.key === '1') {
        handleActivateWish('multi_orb');
      } else if (e.key === '2') {
        handleActivateWish('piercing_flame');
      } else if (e.key === '3') {
        handleActivateWish('energy_refill');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shootBall]);

  useEffect(() => {
    let animationFrameId: number;

    const renderLoop = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      drawBackground(ctx, V_WIDTH, V_HEIGHT, starsRef.current);

      const now = Date.now();
      targetsRef.current.forEach((t) => {
        if (t.moveRange && t.moveSpeed) {
          t.x = t.baseX + Math.sin(now * t.moveSpeed + t.animPhase) * t.moveRange;
        }
        if (t.type === 'coin') drawCoin(ctx, t);
        else if (t.type === 'carpet') drawCarpet(ctx, t);
        else if (t.type === 'ruby') drawRuby(ctx, t);
        else if (t.type === 'orb_bonus') drawOrbBonus(ctx, t);
      });

      const isPiercingArmed = wishesRef.current.some(
        (w) => w.id === 'piercing_flame' && w.activeForNextShot
      );
      const isMultiArmed = wishesRef.current.some(
        (w) => w.id === 'multi_orb' && w.activeForNextShot
      );

      drawAimGuide(
        ctx,
        lampRef.current.x,
        lampRef.current.y,
        lampRef.current.angle,
        isGameOverRef.current,
        remainingShotsRef.current,
        extendedGuideRef.current,
        V_WIDTH
      );

      drawGenieLamp(
        ctx,
        lampRef.current.x,
        lampRef.current.y,
        lampRef.current.angle,
        isPiercingArmed,
        isMultiArmed
      );

      for (let i = ballsRef.current.length - 1; i >= 0; i--) {
        const b = ballsRef.current[i];

        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 8) b.trail.shift();

        b.x += b.vx;
        b.y += b.vy;

        if (b.x - b.radius <= 0) {
          b.x = b.radius;
          b.vx = Math.abs(b.vx);
          b.bouncesWithoutHit++;
          Sound.bounce();
        } else if (b.x + b.radius >= V_WIDTH) {
          b.x = V_WIDTH - b.radius;
          b.vx = -Math.abs(b.vx);
          b.bouncesWithoutHit++;
          Sound.bounce();
        }

        if (b.y - b.radius <= 0) {
          b.y = b.radius;
          b.vy = Math.abs(b.vy);
          b.bouncesWithoutHit++;
          Sound.bounce();
        }

        if (Math.abs(b.vy) < 0.65) {
          b.vy = b.vy >= 0 ? 0.85 : -0.85;
        }
        if (b.bouncesWithoutHit > 8) {
          b.vy += 0.18;
        }

        for (let j = targetsRef.current.length - 1; j >= 0; j--) {
          const t = targetsRef.current[j];
          let hit = false;

          if (t.type === 'coin' || t.type === 'ruby' || t.type === 'orb_bonus') {
            const targetRadius = t.radius || 15;
            const dx = b.x - t.x;
            const dy = b.y - t.y;
            const dist = Math.hypot(dx, dy);
            if (dist < b.radius + targetRadius) {
              hit = true;
              if (!b.piercing) {
                const nx = dx / (dist || 1);
                const ny = dy / (dist || 1);
                const dot = b.vx * nx + b.vy * ny;
                b.vx = b.vx - 2 * dot * nx;
                b.vy = b.vy - 2 * dot * ny;
                const overlap = b.radius + targetRadius - dist + 0.5;
                b.x += nx * overlap;
                b.y += ny * overlap;
              }
            }
          } else if (t.type === 'carpet') {
            const w = t.width || 44;
            const h = t.height || 22;
            const cx = Math.max(t.x - w / 2, Math.min(b.x, t.x + w / 2));
            const cy = Math.max(t.y - h / 2, Math.min(b.y, t.y + h / 2));
            const dx = b.x - cx;
            const dy = b.y - cy;
            if (dx * dx + dy * dy < b.radius * b.radius) {
              hit = true;
              if (!b.piercing) {
                if (Math.abs(dx) > Math.abs(dy)) {
                  b.vx = -b.vx;
                  b.x += dx >= 0 ? 2 : -2;
                } else {
                  b.vy = -b.vy;
                  b.y += dy >= 0 ? 2 : -2;
                }
              }
            }
          }

          if (hit) {
            t.hp--;
            b.comboCount++;
            b.bouncesWithoutHit = 0;

            if (b.comboCount > maxComboRef.current) {
              maxComboRef.current = b.comboCount;
              setMaxCombo(b.comboCount);
            }
            setLiveCombo(b.comboCount);

            const comboBonus = b.comboCount > 1 ? (b.comboCount - 1) * 25 : 0;

            if (t.type === 'orb_bonus') {
              Sound.orbRestore();
              createExplosion(t.x, t.y, 'magic');
              remainingShotsRef.current++;
              setRemainingShots(remainingShotsRef.current);
              const pts = 150 + comboBonus;
              scoreRef.current += pts;
              addFloatingText(t.x, t.y - 6, `魔力+1 · +${pts}`, '#00f0ff');
              targetsRef.current.splice(j, 1);
            } else if (t.type === 'ruby') {
              Sound.rubyHit();
              createExplosion(t.x, t.y, 'ruby');
              const pts = 200 + comboBonus;
              scoreRef.current += pts;
              addFloatingText(
                t.x,
                t.y,
                b.comboCount > 1 ? `+${pts} (${b.comboCount}連擊)` : `+${pts}`,
                '#ff85a1'
              );
              targetsRef.current.splice(j, 1);
            } else if (t.hp <= 0) {
              Sound.hit(b.comboCount);
              createExplosion(t.x, t.y, t.type === 'coin' ? 'gold' : 'magic');
              const pts = 100 + comboBonus;
              scoreRef.current += pts;
              addFloatingText(
                t.x,
                t.y,
                b.comboCount > 2 ? `+${pts} (${b.comboCount}連擊)` : `+${pts}`,
                '#ffd700'
              );
              targetsRef.current.splice(j, 1);
            } else {
              Sound.hit(b.comboCount);
              createExplosion(t.x, t.y, 'magic');
              const pts = 50 + comboBonus;
              scoreRef.current += pts;
              addFloatingText(t.x, t.y, `+${pts}`, '#e0aaff');
            }

            setScore(scoreRef.current);
            setRemainingTargetsCount(targetsRef.current.length);
            break;
          }
        }

        if (b.y - b.radius > V_HEIGHT) {
          ballsRef.current.splice(i, 1);
          setActiveBallsCount(ballsRef.current.length);
          if (ballsRef.current.length === 0) {
            setLiveCombo(0);
          }
          checkGameState();
          continue;
        }

        drawBall(ctx, b);
      }

      drawParticlesAndTexts(ctx, particlesRef.current, floatingTextsRef.current);

      if (targetsRef.current.length === 0 && !isGameOverRef.current) {
        checkGameState();
      }

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    animationFrameId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [addFloatingText, checkGameState, createExplosion]);

  const maxOrbsToRender = Math.max(currentStage.maxEnergy, remainingShots);

  return (
    <div className="min-h-screen flex flex-col text-[#f7d070]">
      {/* Top Bar Contract: Zone 1 (Brand) — Zone 2 (Nav Links) — Zone 3 (Primary Actions) */}
      <header data-lf="static" className="w-full border-b border-[#d4af37]/25 bg-[#080314]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 min-h-14 py-2 sm:py-0 flex items-center justify-between gap-4 flex-wrap gap-y-2">
          <a
            href="#arena"
            className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#ffd700] whitespace-nowrap shrink-0"
          >
            Genie's Magic Coins
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#d8c796]">
            <a
              href="#stages"
              className="hover:text-[#ffd700] hover:underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              奇蹟洞窟關卡
            </a>
            <a
              href="#wishes"
              className="hover:text-[#ffd700] hover:underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              神燈三個願望
            </a>
            <a
              href="#compendium"
              className="hover:text-[#ffd700] hover:underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              寶藏圖鑑與規則
            </a>
            <a
              href="#records"
              className="hover:text-[#ffd700] hover:underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              尋寶許願紀錄
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleToggleMute}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[#d4af37]/40 bg-[#150a2a] text-[#ffe680] hover:bg-[#21113f] transition-colors whitespace-nowrap cursor-pointer"
              aria-label={isMuted ? '開啟音效' : '關閉音效'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-[#ff6b8b]" /> : <Volume2 className="w-4 h-4 text-[#00f0ff]" />}
              <span>{isMuted ? '音效：靜音' : '音效：開啟'}</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg bg-gradient-to-r from-[#d4af37] to-[#aa7c11] text-[#120422] hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重新許願</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left/Center Focal Anchor: The Interactive Canvas Game Arena */}
        <section
          id="arena"
          className="lg:col-span-6 xl:col-span-5 flex flex-col items-center justify-center w-full"
        >
          <div
            id="game-container"
            data-lf="frame"
            className="relative w-full max-w-[460px] aspect-[9/13] bg-[#080314] shadow-[0_0_35px_rgba(243,156,18,0.38),0_0_10px_rgba(0,240,255,0.2)] border-2 border-[#d4af37] rounded-2xl overflow-hidden flex flex-col touch-none"
          >
            {/* 頂部 HUD 狀態列 */}
            <div
              id="hud"
              className="absolute top-0 left-0 w-full h-[54px] flex justify-between items-center px-4 bg-gradient-to-b from-[#0d061a]/90 to-transparent z-10 pointer-events-none"
            >
              <div className="flex items-center gap-2 font-bold text-base drop-shadow-[0_0_8px_rgba(255,215,0,0.7)]">
                <span>寶藏分</span>
                <span
                  id="score-text"
                  className="text-white text-xl font-extrabold font-mono-num"
                >
                  {score}
                </span>
                {liveCombo >= 2 && (
                  <span className="ml-1 text-xs font-bold text-[#00f0ff] font-mono-num">
                    · {liveCombo} 連擊
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 font-bold text-base drop-shadow-[0_0_8px_rgba(255,215,0,0.7)]">
                <span>神燈魔力</span>
                <div className="flex items-center gap-1.5" id="orb-icons">
                  {Array.from({ length: maxOrbsToRender }).map((_, idx) => {
                    const isAvailable = idx < remainingShots;
                    return (
                      <div
                        key={idx}
                        className={`w-3.5 h-3.5 rounded-full transition-all duration-300 ${
                          isAvailable
                            ? 'bg-[radial-gradient(circle_at_35%_35%,#e0ffff,#00d2ff_60%,#0044ff_100%)] shadow-[0_0_8px_#00d2ff] scale-100 opacity-100'
                            : 'bg-[#00d2ff] opacity-20 scale-70 shadow-none'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 底部瞄準操作提示 */}
            {showHint && !isGameOver && (
              <div
                id="hint-text"
                className="absolute bottom-[62px] w-full text-center text-[13px] text-[#ffebb3]/75 pointer-events-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] animate-pulse-hint z-10"
              >
                滑動左右瞄準・點擊發射精靈光球
              </div>
            )}

            {/* 當球在場上彈跳時，提供快速召回按鈕避免等待 */}
            {activeBallsCount > 0 && !isGameOver && (
              <button
                type="button"
                onClick={handleRecallBalls}
                className="absolute bottom-3 right-3 z-10 px-2.5 py-1 text-xs font-semibold rounded-md bg-[#160b2e]/90 border border-[#00f0ff]/40 text-[#80f5ff] hover:bg-[#221147] transition-colors cursor-pointer"
              >
                召回光球
              </button>
            )}

            {/* 主遊戲 Canvas */}
            <canvas
              ref={canvasRef}
              id="gameCanvas"
              width={V_WIDTH}
              height={V_HEIGHT}
              onMouseMove={(e) => updateAim(e.clientX, e.clientY)}
              onPointerDown={(e) => {
                if (isGameOver) return;
                updateAim(e.clientX, e.clientY);
                shootBall();
              }}
              onTouchMove={(e) => {
                if (e.touches.length > 0) {
                  updateAim(e.touches[0].clientX, e.touches[0].clientY);
                }
              }}
              className="w-full h-full block cursor-crosshair touch-none"
            />

            {/* 彈窗（勝負結算） */}
            <div
              id="overlay"
              className={`absolute inset-0 bg-[#080314]/90 backdrop-blur-sm flex flex-col items-center justify-center z-20 px-6 transition-opacity duration-300 ${
                isGameOver ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
              }`}
            >
              <h2
                id="modal-title"
                className="text-3xl font-black mb-2 text-center bg-gradient-to-tr from-[#ffd700] via-[#ffae19] to-[#fff2a3] bg-clip-text text-transparent drop-shadow-[0_0_20px_rgba(255,215,0,0.5)]"
              >
                {didWin ? '精靈願望成真！' : '願望次數用盡'}
              </h2>

              <p
                id="modal-desc"
                className="text-[#bfa8e6] text-[15px] mb-4 text-center max-w-[88%] leading-relaxed"
              >
                {didWin
                  ? `太神奇了！你清空了所有的寶藏庫，含剩餘魔力獎勵共獲得最終總分 ${score} 分！`
                  : `魔力暫時消散了... 最終獲得分數 ${score} 分（剩餘 ${remainingTargetsCount} 件寶藏）。再來一次試試看？`}
              </p>

              <div className="flex items-center gap-3 text-xs text-[#d8c796] mb-6 font-mono-num">
                <span>最終得分: {score}</span>
                <span aria-hidden="true">·</span>
                <span>最高連擊: {maxCombo}x</span>
                <span aria-hidden="true">·</span>
                <span>剩餘魔力: {remainingShots}</span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  id="btn-restart"
                  onClick={handleRestart}
                  className="bg-gradient-to-br from-[#d4af37] to-[#aa7c11] text-[#120422] border border-[#ffe680] px-7 py-3 text-base font-extrabold rounded-full cursor-pointer shadow-[0_0_15px_rgba(255,215,0,0.5),inset_0_1px_2px_#fff] hover:scale-105 active:scale-95 transition-transform whitespace-nowrap"
                >
                  再次許願
                </button>

                {didWin && (
                  <button
                    type="button"
                    onClick={handleNextStage}
                    className="bg-[#150a2a] text-[#00f0ff] border border-[#00f0ff]/60 px-6 py-3 text-base font-bold rounded-full cursor-pointer shadow-[0_0_15px_rgba(0,240,255,0.3)] hover:bg-[#1e103a] active:scale-95 transition-all whitespace-nowrap"
                  >
                    挑戰下一座寶庫
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Right Tactical & Progression Panel */}
        <section className="lg:col-span-6 xl:col-span-7 flex flex-col gap-6 w-full">
          {/* 01. 奇蹟洞窟關卡選擇與瞄準設定 */}
          <div
            id="stages"
            className="bg-[#100721]/90 border border-[#d4af37]/25 rounded-xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#ffd700]">
                  01. 奇蹟洞窟關卡與瞄準輔助
                </h2>
                <p className="text-xs text-[#bfa8e6] mt-0.5">
                  切換不同陣列的阿拉伯寶庫，或開關牆面反射預測軌跡
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#d8c796] font-mono-num">
                <span>場上剩餘寶藏: {remainingTargetsCount}</span>
                <span aria-hidden="true">·</span>
                <span>單發最高連擊: {maxCombo}x</span>
                <span aria-hidden="true">·</span>
                <span>本關最高分: {bestScores[currentStage.id] || 0}</span>
              </div>
            </div>

            {/* Stage Selector Tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              {STAGES.map((stg, idx) => {
                const isSelected = idx === currentStageIndex;
                return (
                  <button
                    key={stg.id}
                    type="button"
                    onClick={() => handleSelectStage(idx)}
                    className={`text-left p-3.5 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#1f0f3d] border-[#ffd700] shadow-[0_0_15px_rgba(255,215,0,0.2)]'
                        : 'bg-[#140929]/70 border-[#d4af37]/20 hover:border-[#d4af37]/50'
                    }`}
                  >
                    <div className="text-sm font-bold text-[#ffe680] whitespace-nowrap truncate">
                      {stg.name}
                    </div>
                    <div className="text-[11px] text-[#bfa8e6] mt-1 font-mono-num">
                      初始魔力 {stg.maxEnergy} 顆 · 紀錄 {bestScores[stg.id] || 0} 分
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#d4af37]/15 text-xs text-[#d8c796]">
              <p className="leading-relaxed">{currentStage.description}</p>

              <button
                type="button"
                onClick={() => setExtendedGuide((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg border font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  extendedGuide
                    ? 'bg-[#16263b] border-[#00f0ff]/60 text-[#80f5ff]'
                    : 'bg-[#150a2a] border-[#d4af37]/30 text-[#bfa8e6]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{extendedGuide ? '反射預測線：開啟' : '反射預測線：經典'}</span>
              </button>
            </div>
          </div>

          {/* 02. 神燈三個願望加持 */}
          <div
            id="wishes"
            className="bg-[#100721]/90 border border-[#d4af37]/25 rounded-xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#ffd700]">
                  02. 神燈三個願望加持
                </h2>
                <p className="text-xs text-[#bfa8e6] mt-0.5">
                  每局可向神燈許下三個奇蹟願望（亦可使用鍵盤數字鍵 1 / 2 / 3 施放）
                </p>
              </div>
              <span className="text-xs text-[#00f0ff] font-mono-num">
                可用願望: {wishes.filter((w) => !w.used).length} / 3
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {wishes.map((w, idx) => {
                const isArmed = w.activeForNextShot;
                return (
                  <button
                    key={w.id}
                    type="button"
                    disabled={w.used || isGameOver}
                    onClick={() => handleActivateWish(w.id)}
                    className={`flex flex-col justify-between text-left p-3.5 rounded-lg border transition-all ${
                      w.used
                        ? 'bg-[#0c0519]/50 border-[#d4af37]/10 opacity-45 cursor-not-allowed'
                        : isArmed
                        ? 'bg-[#28134a] border-[#00f0ff] shadow-[0_0_16px_rgba(0,240,255,0.35)] cursor-pointer'
                        : 'bg-[#160a2c] border-[#d4af37]/30 hover:border-[#ffd700] cursor-pointer'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#ffe680] whitespace-nowrap">
                          {w.name}
                        </span>
                        <span className="text-[11px] font-mono-num text-[#d8c796]">
                          [{idx + 1}]
                        </span>
                      </div>
                      <p className="text-xs text-[#bfa8e6] mt-1.5 leading-relaxed">
                        {w.description}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-[#d4af37]/15 text-[11px] font-semibold">
                      {w.used ? (
                        <span className="text-[#8e79b8]">已實現願望</span>
                      ) : isArmed ? (
                        <span className="text-[#00f0ff]">✦ 已裝填於下一發光球</span>
                      ) : (
                        <span className="text-[#ffd700]">點擊向神燈許願</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 手機上的收合鈕（電腦版不顯示） */}
          <button
            type="button"
            onClick={() => setGuideOpen((v) => !v)}
            aria-expanded={guideOpen}
            className="lg:hidden w-full min-h-[44px] rounded-xl border border-[#d4af37]/40 bg-[#100721]/90 text-[#f3d98a] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            {guideOpen ? '收起寶藏圖鑑與許願紀錄 ▲' : '展開寶藏圖鑑與許願紀錄 ▼'}
          </button>

          {/* 03. 寶藏圖鑑與計分規則 */}
          <div
            id="compendium"
            className={`bg-[#100721]/90 border border-[#d4af37]/25 rounded-xl p-5 sm:p-6 ${guideOpen ? '' : 'hidden lg:block'}`}
          >
            <h2 className="text-lg font-bold text-[#ffd700] mb-3">
              03. 寶藏圖鑑與物理規則
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-[#150a2a]/80 border border-[#d4af37]/15">
                <div className="font-bold text-sm text-[#ffe680] mb-1">
                  ✦ 精靈魔法金幣 (Magic Coin)
                </div>
                <div className="text-[#d8c796] font-mono-num mb-1">
                  耐久度: 1 HP · 擊破得分: +100 分
                </div>
                <p className="text-[#bfa8e6] leading-relaxed">
                  刻有阿拉伯星芒紋理的純金古幣，受光球撞擊即化為金粉並觸發法向量物理反彈。
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#150a2a]/80 border border-[#d4af37]/15">
                <div className="font-bold text-sm text-[#e0aaff] mb-1">
                  ◆ 皇家魔法飛毯 (Magic Carpet)
                </div>
                <div className="text-[#d8c796] font-mono-num mb-1">
                  耐久度: 2 HP · 首次 +50 分 / 消除 +100 分
                </div>
                <p className="text-[#bfa8e6] leading-relaxed">
                  鑲有黃金流蘇的紫紅飛毯，需撞擊兩次方可收服；高階關卡中更會在星夜裡左右巡弋。
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#150a2a]/80 border border-[#d4af37]/15">
                <div className="font-bold text-sm text-[#ff85a1] mb-1">
                  ❖ 蘇丹沙漠紅寶石 (Royal Ruby)
                </div>
                <div className="text-[#d8c796] font-mono-num mb-1">
                  耐久度: 1 HP · 擊破得分: +200 分
                </div>
                <p className="text-[#bfa8e6] leading-relaxed">
                  深藏於拱門與星陣核心的八角切割紅寶石，擊碎時伴隨高亢清脆的水晶泛音。
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#150a2a]/80 border border-[#d4af37]/15">
                <div className="font-bold text-sm text-[#80f5ff] mb-1">
                  +1 精靈魔力水晶 (Mana Orb)
                </div>
                <div className="text-[#d8c796] font-mono-num mb-1">
                  耐久度: 1 HP · 效果: 神燈魔力 +1 · 得分 +150 分
                </div>
                <p className="text-[#bfa8e6] leading-relaxed">
                  凝聚精靈藍火的懸浮光球，擊中後立即為神燈補充一發額外射擊機會。
                </p>
              </div>
            </div>
          </div>

          {/* 04. 尋寶許願紀錄 */}
          <div
            id="records"
            className={`bg-[#100721]/90 border border-[#d4af37]/25 rounded-xl p-5 sm:p-6 ${guideOpen ? '' : 'hidden lg:block'}`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-lg font-bold text-[#ffd700]">
                04. 尋寶許願紀錄
              </h2>
              <span className="text-xs text-[#bfa8e6] font-mono-num">
                單球連擊獎勵: 每次連擊額外 +25 分 · 過關剩餘魔力每顆 +250 分
              </span>
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-[#bfa8e6] py-3">
                尚無完成局數紀錄。瞄準上方寶庫發射精靈光球，完成第一場尋寶吧！
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-mono-num">
                  <thead>
                    <tr className="border-b border-[#d4af37]/20 text-[#d8c796]">
                      <th className="py-2 pr-3 font-semibold">時間</th>
                      <th className="py-2 px-3 font-semibold">寶庫關卡</th>
                      <th className="py-2 px-3 font-semibold">結算狀態</th>
                      <th className="py-2 px-3 font-semibold">最高連擊</th>
                      <th className="py-2 pl-3 text-right font-semibold">寶藏總分</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10">
                    {history.map((item) => (
                      <tr key={item.id} className="text-[#f7d070]">
                        <td className="py-2 pr-3 text-[#bfa8e6]">{item.timestamp}</td>
                        <td className="py-2 px-3 font-sans">{item.stageName}</td>
                        <td className="py-2 px-3 font-sans">
                          {item.won ? (
                            <span className="text-[#00f0ff]">✦ 願望成真 (剩餘 {item.remainingShots} 球)</span>
                          ) : (
                            <span className="text-[#ff85a1]">◇ 魔力耗盡</span>
                          )}
                        </td>
                        <td className="py-2 px-3">{item.maxCombo}x</td>
                        <td className="py-2 pl-3 text-right font-bold text-white">
                          {item.score}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
