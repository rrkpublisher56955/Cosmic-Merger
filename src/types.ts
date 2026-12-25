export interface CelestialType {
  level: number;
  name: string;
  radius: number;
  mass: number;
  color: string;           // Core color
  gradientStart: string;   // Shading start
  gradientEnd: string;     // Shading end
  glowColor: string;       // Atmospheric aura color
  description: string;     // Short fun line
  hasRings?: boolean;      // For Saturn style
  ringColor?: string;      // Color of rings
  hasStorms?: boolean;     // For Jupiter-like circular bands
  clouds?: boolean;        // For Earth-like marbled shapes
  starsCount?: number;     // For stellar cores
  sparkle?: boolean;       // Blazing effect
  hasMoon?: boolean;       // Small orbiting 3D moon
  sector?: string;         // Cosmic sector name
  textureKind?: "rocky" | "lunar" | "icy" | "desert" | "ocean" | "gas" | "star" | "singularity" | "exotic";
}

export interface DifficultyStage {
  stage: number;           // 1..55
  title: string;
  sector: string;
  targetScore: number;     // Cumulative score to advance to this stage
  gravity: number;         // Base gravity per 60Hz tick
  flareChance: number;     // Per-tick probability once eligible
  scoreMultiplier: number; // Bonus score multiplier for playing at this stage
  accentColor: string;
}

export type ParticleAesthetic = "nebula_dust" | "quantum_sparkles" | "starfire_trails";

export interface PhysicsBody {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  level: number;
  angle: number;
  angularVelocity: number;
  opacity: number;         // For spawning/merging animation
  shakingTime: number;     // Visual bounce animation scale
  isGhost?: boolean;
  dropTime?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  spin: number;
  spinSpeed: number;
  isSpark: boolean;
}

export interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  life: number;
  maxLife?: number;
  fontSize: number;
  multiplier?: number;
}

export type GameMode = "classic" | "zen" | "blitz";

export interface GameStats {
  score: number;
  highScore: number;
  mergesCount: number;
  lastMergedName: string;
  isGameOver: boolean;
  timeRemainingBeforeGameOver: number; // For warning timer when planet is above danger line
}
