export type TargetType = 'coin' | 'carpet' | 'ruby' | 'orb_bonus';

export interface TargetItem {
  id: number;
  type: TargetType;
  x: number;
  y: number;
  baseX: number;
  radius?: number;
  width?: number;
  height?: number;
  hp: number;
  maxHp: number;
  rotation: number;
  rotSpeed: number;
  animPhase: number;
  moveRange?: number;
  moveSpeed?: number;
}

export interface TrailPoint {
  x: number;
  y: number;
}

export interface MagicBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  trail: TrailPoint[];
  piercing?: boolean;
  comboCount: number;
  bouncesWithoutHit: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
  decay: number;
  color: string;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  alpha: number;
  vy: number;
  color?: string;
}

export interface Star {
  x: number;
  y: number;
  r: number;
  blinkSpeed: number;
  phase: number;
}

export type WishId = 'multi_orb' | 'piercing_flame' | 'energy_refill';

export interface WishState {
  id: WishId;
  name: string;
  subtitle: string;
  description: string;
  used: boolean;
  activeForNextShot: boolean;
}

export interface StageConfig {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  maxEnergy: number;
  buildTargets: (vWidth: number, vHeight: number) => TargetItem[];
}

export interface GameSessionRecord {
  id: string;
  stageId: number;
  stageName: string;
  score: number;
  won: boolean;
  remainingShots: number;
  maxCombo: number;
  timestamp: string;
}
