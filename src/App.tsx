import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Rocket, 
  HelpCircle, 
  AlertTriangle, 
  Sparkles, 
  Play, 
  RefreshCw, 
  Trophy, 
  Volume2, 
  VolumeX,
  Award,
  Globe,
  Shield,
  Zap,
  Activity,
  X,
  Pause,
  Settings as SettingsIcon,
  Flame,
  Disc,
  Calendar,
  History,
  Trash2,
  Timer,
  Infinity as InfinityIcon,
  ArrowLeftRight
} from "lucide-react";

const MUSIC_TRACK_NAMES = ["Starlight Drift", "Nebula Echoes", "Supernova Pulse"];

import {
  PhysicsBody,
  Particle,
  GameStats,
  GameMode,
  FloatingPopup,
  DifficultyStage,
  DailyMission,
  ShockwaveEvent,
  SectorHazard,
} from "./types";
import { 
  CELESTIAL_BODIES, 
  getCelestialConfig,
  getStageForScore,
  getNextStage,
  TOTAL_LEVELS,
  CONTAINER_WIDTH, 
  CONTAINER_HEIGHT, 
  DANGER_ZONE_Y, 
  GAME_OVER_TIME_LIMIT, 
  BLITZ_DURATION_MS
} from "./constants";
import { 
  createPhysicsBody, 
  updatePhysicsBodies, 
  resolveCircleCollisions, 
  spawnMergeParticles, 
  updateTrailAndMoveParticles 
} from "./utils/physics";
import { CosmicAudio } from "./utils/audio";
import { ScoreBoard } from "./components/ScoreBoard";
import { ProgressionLegend } from "./components/ProgressionLegend";
import { HowToPlay } from "./components/HowToPlay";
import { HighScoresModal } from "./components/HighScoresModal";
import { SettingsModal } from "./components/SettingsModal";
import { CosmicSoundboardModal } from "./components/CosmicSoundboardModal";
import { CosmicScene3D } from "./components/CosmicScene3D";
import { CosmicIntroBackdrop3D } from "./components/CosmicIntroBackdrop3D";
import { CosmicStarfieldBg } from "./components/CosmicStarfieldBg";
import { DailyMissionCard } from "./components/DailyMissionCard";

export default function App() {

  // Game flow & mode states
  const [hasStarted, setHasStarted] = useState(false);
  const [gameMode, setGameMode] = useState<GameMode>("classic");
  const gameModeRef = useRef<GameMode>("classic");
  const [blitzTimeLeftMs, setBlitzTimeLeftMs] = useState(BLITZ_DURATION_MS);
  const blitzTimeLeftRef = useRef(BLITZ_DURATION_MS);
  const lastBlitzSecRef = useRef(Math.ceil(BLITZ_DURATION_MS / 1000));
  const [gameOverReason, setGameOverReason] = useState<"danger" | "time" | null>(null);
  const [confirmPauseRestart, setConfirmPauseRestart] = useState(false);
  const [noPossibleMoves, setNoPossibleMoves] = useState(false);
  useEffect(() => { gameModeRef.current = gameMode; }, [gameMode]);
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    highScore: 0,
    mergesCount: 0,
    lastMergedName: "",
    isGameOver: false,
    timeRemainingBeforeGameOver: GAME_OVER_TIME_LIMIT,
  });

  // Core collections in Ref to avoid React state lag in physics loop
  const bodiesRef = useRef<PhysicsBody[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<ShockwaveEvent[]>([]);
  const hazardsRef = useRef<SectorHazard[]>([]);
  const hazardSpawnCooldownRef = useRef(480);
  
  // Highscore, combo, and floating text tracking refs
  const initialHighScoreRef = useRef(0);
  const comboRef = useRef({ count: 0, lastTime: 0 });
  const floatingTextsRef = useRef<FloatingPopup[]>([]);
  const statsRef = useRef(stats);
  const timeRemainingRef = useRef(GAME_OVER_TIME_LIMIT);

  useEffect(() => {
    statsRef.current = stats;
    timeRemainingRef.current = stats.timeRemainingBeforeGameOver;
  }, [stats]);
  
  // Game control variables
  const [currentHeldLevel, setCurrentHeldLevel] = useState(0);
  const [nextHeldLevel, setNextHeldLevel] = useState(1);
  const [holdLevel, setHoldLevel] = useState<number | null>(null);
  const [canSwap, setCanSwap] = useState(true);
  const [previewX, setPreviewX] = useState(CONTAINER_WIDTH / 2);
  const [isHolding, setIsHolding] = useState(true);
  const [dropCooldown, setDropCooldown] = useState(false);

  // Synced refs for zero-teardown game loop
  const previewXRef = useRef(previewX);
  const currentHeldLevelRef = useRef(currentHeldLevel);
  const nextHeldLevelRef = useRef(nextHeldLevel);
  const holdLevelRef = useRef(holdLevel);
  const canSwapRef = useRef(canSwap);
  const isHoldingRef = useRef(isHolding);
  const dropCooldownRef = useRef(dropCooldown);
  const dropTimeoutRef = useRef<number | null>(null);
  const dangerRescueArmedRef = useRef(false);
  const lastRescueTimeRef = useRef(0);
  const dangerRescueFlashRef = useRef(0);
  const replayCompletedRef = useRef(false);

  useEffect(() => { previewXRef.current = previewX; }, [previewX]);
  useEffect(() => { currentHeldLevelRef.current = currentHeldLevel; }, [currentHeldLevel]);
  useEffect(() => { nextHeldLevelRef.current = nextHeldLevel; }, [nextHeldLevel]);
  useEffect(() => { holdLevelRef.current = holdLevel; }, [holdLevel]);
  useEffect(() => { canSwapRef.current = canSwap; }, [canSwap]);
  useEffect(() => { isHoldingRef.current = isHolding; }, [isHolding]);
  useEffect(() => { dropCooldownRef.current = dropCooldown; }, [dropCooldown]);

  // Sidebar interactive legend & permanent Planet Pedia discovery state
  const [highestLevelMerged, setHighestLevelMerged] = useState(0);
  const [discoveredMaxLevel, setDiscoveredMaxLevel] = useState(() => {
    try {
      const saved = localStorage.getItem("cosmic_pedia_max_level");
      const parsed = saved ? parseInt(saved, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });
  const [highlightedInspectLevel, setHighlightedInspectLevel] = useState(0);
  const [sidebarTab, setSidebarTab] = useState<"mission" | "cycle">("mission");
  const highestLevelMergedRef = useRef(highestLevelMerged);
  const discoveredMaxLevelRef = useRef(discoveredMaxLevel);
  useEffect(() => { highestLevelMergedRef.current = highestLevelMerged; }, [highestLevelMerged]);
  useEffect(() => { discoveredMaxLevelRef.current = discoveredMaxLevel; }, [discoveredMaxLevel]);

  // Cooldowns and shake triggers (ref-backed to avoid per-frame React re-renders)
  const [shakeCooldown, setShakeCooldown] = useState(0); // in frames
  const shakeCooldownRef = useRef(0);
  const lastShakeSecRef = useRef(0);
  const canvasShakeRef = useRef(0);

  // Modals / Overlays
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isHighScoresOpen, setIsHighScoresOpen] = useState(false);
  const [volume, setVolume] = useState(() => CosmicAudio.getVolume());
  const [toasts, setToasts] = useState<{ id: string; title: string; description: string; icon: string }[]>([]);

  // Background Music Soundscape states
  const [musicTrack, setMusicTrack] = useState(() => CosmicAudio.getMusicTrack());
  const [musicVolume, setMusicVolume] = useState(40);
  const [isMusicMuted, setIsMusicMuted] = useState(() => CosmicAudio.getMusicMuted());
  const [autoCycleMusic, setAutoCycleMusic] = useState(() => {
    try {
      const saved = localStorage.getItem("cosmic_auto_cycle_music");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });

  // Cosmic Consecutive Days Tracker State
  const [consecutiveDays, setConsecutiveDays] = useState(1);
  const [streakBonusPercent, setStreakBonusPercent] = useState(5);
  const streakBonusPercentRef = useRef(5);
  useEffect(() => { streakBonusPercentRef.current = streakBonusPercent; }, [streakBonusPercent]);

  // Game Run Start Timestamp Ref (for Orbital Advice 30s timer & Replay recording)
  const gameStartTimestampRef = useRef<number>(Date.now());
  const [adviceElapsedSeconds, setAdviceElapsedSeconds] = useState(0);

  // Replay System Refs & States
  const recordedDropsRef = useRef<{ offsetMs: number; x: number; level: number }[]>([]);
  const [lastRunDrops, setLastRunDrops] = useState<{ offsetMs: number; x: number; level: number }[]>([]);
  const lastRunDropsRef = useRef<{ offsetMs: number; x: number; level: number }[]>([]);
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayCompleted, setReplayCompleted] = useState(false);
  const isReplayingRef = useRef(isReplaying);
  const replayIndexRef = useRef(0);
  const replayStartMsRef = useRef(0);
  useEffect(() => { isReplayingRef.current = isReplaying; }, [isReplaying]);
  useEffect(() => { lastRunDropsRef.current = lastRunDrops; }, [lastRunDrops]);

  // Floating top-right recent merge combos streak tracking (displays last 3)
  const [recentCombos, setRecentCombos] = useState<{
    id: string;
    count: number;
    multiplier: number;
    scoreGain: number;
    levelName: string;
    timestamp: number;
  }[]>([]);

  // Heat Meter State (0 to 100) & Ref (throttled state updates)
  const [heatMeter, setHeatMeter] = useState(0);
  const heatMeterRef = useRef(0);
  const lastHeatDisplayedRef = useRef(0);

  // Camera Pan Ref (Smooth Center-of-Mass Tracking)
  const cameraPanRef = useRef({ x: 0, y: 0 });

  // Black Hole Singularity Event Ref
  const blackHoleEventRef = useRef<{
    active: boolean;
    x: number;
    y: number;
    timer: number;
    maxTimer: number;
    absorbedCount: number;
  } | null>(null);

  // Solar Flare Event State & Refs
  const [solarFlareActive, setSolarFlareActive] = useState(false);
  const solarFlareActiveRef = useRef(false);
  const solarFlareTimerRef = useRef(0);
  const solarFlareCooldownRef = useRef(600); // initial grace period before solar flare

  useEffect(() => {
    if (recentCombos.length === 0) return;
    const interval = setInterval(() => {
      const now = Date.now();
      setRecentCombos(prev => prev.filter(c => now - c.timestamp < 3500));
    }, 500);
    return () => clearInterval(interval);
  }, [recentCombos.length]);

  // Pause state and Ref to sync with high-frequency game loop
  const [isPaused, setIsPaused] = useState(false);
  const isPausedRef = useRef(isPaused);
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const togglePause = () => {
    if (statsRef.current.isGameOver || !hasStarted) return;
    setIsPaused(p => !p);
  };

  // 55-Level Escalating Difficulty Stage
  const currentStage = getStageForScore(
    stats.score,
    Math.max(discoveredMaxLevel, highestLevelMerged)
  );
  const nextStage = getNextStage(currentStage.stage);
  const stageRef = useRef(currentStage);
  const stageAccentColorRef = useRef(currentStage.accentColor);
  const prevStageRef = useRef<DifficultyStage>(currentStage);

  const pushShockwave = (
    x: number,
    y: number,
    color: string,
    maxRadius: number,
    duration = 0.65,
    isDouble = false
  ) => {
    const arr = shockwavesRef.current;
    arr.push({
      id: Math.random().toString(36).slice(2),
      x,
      y,
      color,
      maxRadius,
      age: 0,
      duration,
      isDouble,
    });
    if (arr.length > 16) {
      arr.splice(0, arr.length - 16);
    }
  };

  useEffect(() => {
    stageRef.current = currentStage;
    stageAccentColorRef.current = currentStage.accentColor;
    const prevStage = prevStageRef.current;

    if (hasStarted && !isReplaying && currentStage.stage > prevStage.stage) {
      prevStageRef.current = currentStage;

      const clearedBoss = prevStage.isChallenge;
      const stageBonus = currentStage.stage * 100 + (clearedBoss ? prevStage.challengeBonus : 0);
      const tierUnlocked = currentStage.maxDropLevel > prevStage.maxDropLevel;

      setStats(p => {
        const nextScore = p.score + stageBonus;
        const nextHighScore = Math.max(p.highScore, nextScore);
        if (nextHighScore > p.highScore) {
          try {
            localStorage.setItem("cosmic_merger_highscore", nextHighScore.toString());
          } catch {}
        }
        return { ...p, score: nextScore, highScore: nextHighScore };
      });

      pushShockwave(
        CONTAINER_WIDTH / 2,
        CONTAINER_HEIGHT * 0.48,
        currentStage.isChallenge || clearedBoss ? "#fbbf24" : currentStage.accentColor,
        currentStage.isChallenge || clearedBoss ? 240 : 185,
        0.95,
        true
      );
      floatingTextsRef.current.push({
        x: CONTAINER_WIDTH / 2,
        y: CONTAINER_HEIGHT * 0.34,
        text: clearedBoss
          ? `BOSS CLEARED! +${stageBonus.toLocaleString()}`
          : `STAGE ${currentStage.stage} CLEAR! +${stageBonus.toLocaleString()}`,
        color: currentStage.isChallenge || clearedBoss ? "#fbbf24" : currentStage.accentColor,
        alpha: 1.0,
        life: 70,
        maxLife: 70,
        fontSize: 15,
        multiplier: 1,
      });

      if (clearedBoss || currentStage.isChallenge) {
        CosmicAudio.playSupernova();
        canvasShakeRef.current = Math.max(canvasShakeRef.current, 10);
      } else {
        CosmicAudio.playRescueChime();
      }

      const extras: string[] = [];
      if (tierUnlocked) extras.push(`Drop tier Lv.${currentStage.maxDropLevel} unlocked!`);
      if (currentStage.isChallenge) extras.push("Boss challenge stage active.");

      pushToast(
        currentStage.isChallenge
          ? `Challenge Stage ${currentStage.stage}`
          : clearedBoss
            ? `Boss Cleared! Stage ${currentStage.stage}`
            : `Stage ${currentStage.stage} Reached`,
        `${currentStage.sector} · +${stageBonus.toLocaleString()} bonus pts · ${currentStage.scoreMultiplier.toFixed(2)}x mult.${extras.length ? " " + extras.join(" ") : ""}`,
        currentStage.isChallenge || clearedBoss ? "Trophy" : "Sparkles",
        4600
      );
    } else if (!hasStarted || currentStage.stage < prevStage.stage) {
      prevStageRef.current = currentStage;
    }
  }, [currentStage.stage, hasStarted, isReplaying]);

  // Particle Trail Settings (gracefully migrating legacy IDs)
  const [particleAesthetic, setParticleAesthetic] = useState(() => {
    try {
      const stored = localStorage.getItem("cosmic_particle_aesthetic");
      if (stored === "neon_fire") return "starfire_trails";
      if (stored === "sparkling_crystals") return "quantum_sparkles";
      if (stored === "nebula_dust" || stored === "quantum_sparkles" || stored === "starfire_trails") {
        return stored;
      }
      return "nebula_dust";
    } catch {
      return "nebula_dust";
    }
  });
  const particleAestheticRef = useRef(particleAesthetic);
  useEffect(() => {
    particleAestheticRef.current = particleAesthetic;
  }, [particleAesthetic]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSoundboardOpen, setIsSoundboardOpen] = useState(false);

  const handleParticleAestheticChange = (aesthetic: string) => {
    setParticleAesthetic(aesthetic);
    try {
      localStorage.setItem("cosmic_particle_aesthetic", aesthetic);
    } catch {}
  };

  // Music handlers
  const handleMusicTrackChange = (track: number) => {
    const wrapped = ((track % MUSIC_TRACK_NAMES.length) + MUSIC_TRACK_NAMES.length) % MUSIC_TRACK_NAMES.length;
    setMusicTrack(wrapped);
    CosmicAudio.setMusicTrack(wrapped);
  };

  const handleSkipTrack = () => {
    CosmicAudio.init();
    handleMusicTrackChange(musicTrack + 1);
  };

  const handleMusicVolumeChange = (volPercent: number) => {
    setMusicVolume(volPercent);
    CosmicAudio.setMusicVolume(volPercent);
  };

  const handleToggleMusicMute = () => {
    const muted = CosmicAudio.toggleMusicMute();
    setIsMusicMuted(muted);
  };

  const handleToggleAutoCycleMusic = () => {
    setAutoCycleMusic(prev => {
      const next = !prev;
      try {
        localStorage.setItem("cosmic_auto_cycle_music", String(next));
      } catch {}
      return next;
    });
  };

  // Auto-cycle the 3 deep space soundscapes every 90s during active play
  useEffect(() => {
    if (!hasStarted || isPaused || stats.isGameOver || !autoCycleMusic || isMusicMuted || volume === 0) return;
    const interval = setInterval(() => {
      setMusicTrack(prev => {
        const next = (prev + 1) % MUSIC_TRACK_NAMES.length;
        CosmicAudio.setMusicTrack(next);
        return next;
      });
    }, 90000);
    return () => clearInterval(interval);
  }, [hasStarted, isPaused, stats.isGameOver, autoCycleMusic, isMusicMuted, volume]);

  // Calculate Cosmic Consecutive Days Streak on Mount
  useEffect(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    let streak = 1;
    try {
      const stored = localStorage.getItem("cosmic_consecutive_days");
      if (stored) {
        const parsed = JSON.parse(stored);
        const lastDate = parsed.lastDate;
        if (lastDate === todayStr) {
          streak = parsed.streakCount || 1;
        } else {
          const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
          if (lastDate === yesterday) {
            streak = (parsed.streakCount || 0) + 1;
          } else {
            streak = 1;
          }
        }
      }
      localStorage.setItem("cosmic_consecutive_days", JSON.stringify({ lastDate: todayStr, streakCount: streak }));
    } catch (e) {}
    setConsecutiveDays(streak);
    setStreakBonusPercent(Math.min(50, streak * 5)); // +5% bonus per day, max 50%
  }, []);

  // Update Orbital Advice Timer (tracks first 30s of play)
  useEffect(() => {
    if (!hasStarted || stats.isGameOver || isPaused || isReplaying) return;
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - gameStartTimestampRef.current) / 1000);
      setAdviceElapsedSeconds(elapsed);
    }, 500);
    return () => clearInterval(interval);
  }, [hasStarted, stats.isGameOver, isPaused, isReplaying]);

  // Replay Last Run Handlers
  const startReplay = () => {
    const dropsToReplay = lastRunDropsRef.current.length > 0 ? lastRunDropsRef.current : recordedDropsRef.current;
    if (dropsToReplay.length === 0) return;
    if (dropTimeoutRef.current !== null) {
      window.clearTimeout(dropTimeoutRef.current);
      dropTimeoutRef.current = null;
    }
    setLastRunDrops([...dropsToReplay]);
    lastRunDropsRef.current = [...dropsToReplay];
    setIsReplaying(true);
    setReplayCompleted(false);
    replayCompletedRef.current = false;
    isReplayingRef.current = true;
    setIsPaused(false);
    bodiesRef.current = [];
    particlesRef.current = [];
    shockwavesRef.current = [];
    hazardsRef.current = [];
    hazardSpawnCooldownRef.current = 480;
    floatingTextsRef.current = [];
    blackHoleEventRef.current = null;
    solarFlareActiveRef.current = false;
    setSolarFlareActive(false);
    heatMeterRef.current = 0;
    lastHeatDisplayedRef.current = 0;
    setHeatMeter(0);
    shakeCooldownRef.current = 0;
    lastShakeSecRef.current = 0;
    setShakeCooldown(0);
    canvasShakeRef.current = 0;
    cameraPanRef.current = { x: 0, y: 0 };
    replayIndexRef.current = 0;
    replayStartMsRef.current = Date.now();
    dangerRescueArmedRef.current = false;
    dangerRescueFlashRef.current = 0;
    setStats({
      score: 0,
      highScore: statsRef.current.highScore,
      mergesCount: 0,
      lastMergedName: "REPLAY MODE",
      isGameOver: false,
      timeRemainingBeforeGameOver: GAME_OVER_TIME_LIMIT,
    });
    setHighestLevelMerged(0);
    setHighlightedInspectLevel(0);
    CosmicAudio.playMergePop(5);
  };

  const stopReplay = () => {
    setIsReplaying(false);
    setReplayCompleted(false);
    replayCompletedRef.current = false;
    isReplayingRef.current = false;
    restartGame();
  };

  // Hold-to-Swap handler (swap current held sphere with reserve slot once per drop cycle)
  const handleSwapSphere = () => {
    if (
      !hasStarted ||
      statsRef.current.isGameOver ||
      isPausedRef.current ||
      isReplayingRef.current ||
      !canSwapRef.current ||
      !isHoldingRef.current ||
      dropCooldownRef.current
    ) {
      return;
    }

    const current = currentHeldLevelRef.current;
    const held = holdLevelRef.current;
    let nextActive: number;

    if (held === null) {
      // First stow: move current into hold, promote next
      nextActive = nextHeldLevelRef.current;
      const rolled = Math.floor(Math.random() * (stageRef.current.maxDropLevel + 1));
      setHoldLevel(current);
      holdLevelRef.current = current;
      setCurrentHeldLevel(nextActive);
      currentHeldLevelRef.current = nextActive;
      setNextHeldLevel(rolled);
      nextHeldLevelRef.current = rolled;
    } else {
      // Swap current and hold
      nextActive = held;
      setHoldLevel(current);
      holdLevelRef.current = current;
      setCurrentHeldLevel(nextActive);
      currentHeldLevelRef.current = nextActive;
    }

    // Re-clamp previewX to new sphere radius
    const newRad = getCelestialConfig(nextActive).radius;
    const clampedX = Math.max(newRad + 12, Math.min(CONTAINER_WIDTH - newRad - 12, previewXRef.current));
    previewXRef.current = clampedX;
    setPreviewX(clampedX);

    setCanSwap(false);
    canSwapRef.current = false;
    CosmicAudio.playSwapChime();
  };

  // Keyboard controls: Arrows/AD aim, Space/Enter drop, C/Shift swap, P/Esc pause or close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA") {
        return;
      }
      if (e.key === "Escape") {
        if (isSettingsOpen) { setIsSettingsOpen(false); return; }
        if (isHelpOpen) { setIsHelpOpen(false); return; }
        if (isHighScoresOpen) { setIsHighScoresOpen(false); return; }
        e.preventDefault();
        togglePause();
        return;
      }
      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        togglePause();
        return;
      }
      if (!hasStarted || isPausedRef.current || statsRef.current.isGameOver || isReplayingRef.current) return;
      if (isSettingsOpen || isHelpOpen || isHighScoresOpen) return;

      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        const rad = getCelestialConfig(currentHeldLevelRef.current).radius;
        const nextX = Math.max(rad + 12, previewXRef.current - 18);
        previewXRef.current = nextX;
        setPreviewX(nextX);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        const rad = getCelestialConfig(currentHeldLevelRef.current).radius;
        const nextX = Math.min(CONTAINER_WIDTH - rad - 12, previewXRef.current + 18);
        previewXRef.current = nextX;
        setPreviewX(nextX);
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        handleDropRelease();
      } else if (e.key === "c" || e.key === "C" || e.key === "Shift") {
        e.preventDefault();
        handleSwapSphere();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasStarted, isSettingsOpen, isHelpOpen, isHighScoresOpen]);

  // Daily Missions System (3 parallel missions, ref-synced for zero-lag loop reads)
  const [dailyMissions, setDailyMissions] = useState<DailyMission[]>([]);
  const dailyMissionsRef = useRef<DailyMission[]>([]);
  useEffect(() => {
    dailyMissionsRef.current = dailyMissions;
  }, [dailyMissions]);

  const getDailyMissionsForToday = (): DailyMission[] => {
    const todayStr = new Date().toISOString().split("T")[0];
    const MERGE_POOL = [
      {
        id: "merge_luna",
        goalType: "specific_level_merge" as const,
        targetValue: 5,
        level: 1,
        description: "Merge 5 Luna bodies",
        multiplier: 1.2,
        scoreBonus: 450,
      },
      {
        id: "merge_pluto",
        goalType: "specific_level_merge" as const,
        targetValue: 4,
        level: 2,
        description: "Merge 4 Pluto bodies",
        multiplier: 1.25,
        scoreBonus: 550,
      },
      {
        id: "merge_mercury",
        goalType: "specific_level_merge" as const,
        targetValue: 3,
        level: 3,
        description: "Merge 3 Mercury bodies",
        multiplier: 1.3,
        scoreBonus: 700,
      },
      {
        id: "merge_mars",
        goalType: "specific_level_merge" as const,
        targetValue: 3,
        level: 4,
        description: "Merge 3 Mars bodies",
        multiplier: 1.35,
        scoreBonus: 850,
      },
    ];

    const VOLUME_POOL = [
      {
        id: "total_merges_15",
        goalType: "total_merges" as const,
        targetValue: 15,
        description: "Complete 15 total fusions",
        multiplier: 1.2,
        scoreBonus: 600,
      },
      {
        id: "score_target_1500",
        goalType: "score_target" as const,
        targetValue: 1500,
        description: "Accumulate 1,500 score points",
        multiplier: 1.25,
        scoreBonus: 750,
      },
    ];

    const UTILITY_MISSION = {
      id: "shake_usage_3",
      goalType: "shake_usage" as const,
      targetValue: 3,
      description: "Use Gravity Shake 3 times",
      multiplier: 1.15,
      scoreBonus: 400,
    };

    const hash = todayStr.split("-").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const picked = [
      MERGE_POOL[hash % MERGE_POOL.length],
      VOLUME_POOL[hash % VOLUME_POOL.length],
      UTILITY_MISSION,
    ];

    return picked.map((m) => ({
      ...m,
      currentValue: 0,
      isCompleted: false,
      date: todayStr,
    }));
  };

  const pushToast = (title: string, description: string, icon: string, durationMs = 4500) => {
    const toastId = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev, { id: toastId, title, description, icon }]);
    window.setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== toastId));
    }, durationMs);
  };

  const updateDailyMissionProgress = (
    type: DailyMission["goalType"],
    value: number,
    details?: { level?: number }
  ) => {
    const prevList = dailyMissionsRef.current;
    if (!prevList || prevList.length === 0) return;

    let changed = false;
    let totalBonusEarned = 0;
    const completedTitles: string[] = [];

    const nextList = prevList.map((m) => {
      if (m.isCompleted || m.goalType !== type) return m;
      if (type === "specific_level_merge" && details?.level !== m.level) return m;

      changed = true;
      const nextVal = Math.min(m.targetValue, m.currentValue + value);
      const completed = nextVal >= m.targetValue;
      if (completed) {
        totalBonusEarned += m.scoreBonus;
        completedTitles.push(`${m.description} (+${m.scoreBonus} pts · ${m.multiplier.toFixed(2)}x)`);
      }
      return { ...m, currentValue: nextVal, isCompleted: completed };
    });

    if (!changed) return;
    dailyMissionsRef.current = nextList;
    setDailyMissions(nextList);

    try {
      localStorage.setItem("cosmic_daily_missions_v2", JSON.stringify(nextList));
    } catch {}

    if (totalBonusEarned > 0) {
      pushToast(
        completedTitles.length > 1 ? "DAILY MISSIONS COMPLETE!" : "DAILY MISSION COMPLETE!",
        completedTitles.join(" · "),
        "Trophy",
        5200
      );
      setStats(p => {
        const nextScore = p.score + totalBonusEarned;
        const nextHighScore = Math.max(p.highScore, nextScore);
        if (nextHighScore > p.highScore) {
          try {
            localStorage.setItem("cosmic_merger_highscore", nextHighScore.toString());
          } catch {}
        }
        return { ...p, score: nextScore, highScore: nextHighScore };
      });
      CosmicAudio.playMergePop(9);
    }
  };

  // Autosave and Session Recovery states
  const [hasAutosave, setHasAutosave] = useState(false);
  const [autosaveInfo, setAutosaveInfo] = useState<{ score: number; timestamp: number } | null>(null);

  const clearAutosave = () => {
    try {
      localStorage.removeItem("cosmic_merger_autosave_state");
      setHasAutosave(false);
      setAutosaveInfo(null);
    } catch (e) {}
  };

  const handleRestoreAutosave = () => {
    const savedGame = localStorage.getItem("cosmic_merger_autosave_state");
    if (!savedGame) return;
    try {
      const parsed = JSON.parse(savedGame);
      if (parsed && parsed.bodies) {
        // Initialize sound context on user interaction click
        CosmicAudio.init();
        setVolume(CosmicAudio.getVolume());

        // Map and parse deep physical coordinates safely
        bodiesRef.current = parsed.bodies.map((b: any) => ({
          id: b.id,
          x: b.x,
          y: b.y,
          vx: b.vx,
          vy: b.vy,
          radius: b.radius,
          mass: b.mass,
          level: b.level,
          angle: b.angle ?? 0,
          angularVelocity: b.angularVelocity ?? 0,
          opacity: b.opacity ?? 1.0,
          shakingTime: b.shakingTime ?? 0,
          isGhost: false,
        }));

        // Recover stats counters
        setStats({
          score: parsed.score ?? 0,
          highScore: Math.max(stats.highScore, parsed.score ?? 0),
          mergesCount: parsed.mergesCount ?? 0,
          lastMergedName: parsed.lastMergedName ?? "",
          isGameOver: false,
          timeRemainingBeforeGameOver: parsed.timeRemainingBeforeGameOver ?? GAME_OVER_TIME_LIMIT,
        });

        if (parsed.highestLevelMerged !== undefined) {
          setHighestLevelMerged(parsed.highestLevelMerged);
          highestLevelMergedRef.current = parsed.highestLevelMerged;
          setHighlightedInspectLevel(parsed.highestLevelMerged);
          if (parsed.highestLevelMerged > discoveredMaxLevelRef.current) {
            discoveredMaxLevelRef.current = parsed.highestLevelMerged;
            setDiscoveredMaxLevel(parsed.highestLevelMerged);
            try {
              localStorage.setItem("cosmic_pedia_max_level", String(parsed.highestLevelMerged));
            } catch {}
          }
        }
        if (parsed.currentHeldLevel !== undefined) {
          setCurrentHeldLevel(parsed.currentHeldLevel);
          currentHeldLevelRef.current = parsed.currentHeldLevel;
        }
        if (parsed.nextHeldLevel !== undefined) {
          setNextHeldLevel(parsed.nextHeldLevel);
          nextHeldLevelRef.current = parsed.nextHeldLevel;
        }
        if (parsed.holdLevel !== undefined) {
          setHoldLevel(parsed.holdLevel);
          holdLevelRef.current = parsed.holdLevel;
        }
        const restoredMode: GameMode =
          parsed.gameMode === "zen" || parsed.gameMode === "blitz" ? parsed.gameMode : "classic";
        setGameMode(restoredMode);
        gameModeRef.current = restoredMode;
        const restoredBlitz =
          typeof parsed.blitzTimeLeftMs === "number" ? Math.max(0, parsed.blitzTimeLeftMs) : BLITZ_DURATION_MS;
        setBlitzTimeLeftMs(restoredBlitz);
        blitzTimeLeftRef.current = restoredBlitz;
        lastBlitzSecRef.current = Math.ceil(restoredBlitz / 1000);
        setGameOverReason(null);

        gameStartTimestampRef.current = Date.now();
        setAdviceElapsedSeconds(0);
        setIsReplaying(false);
        isReplayingRef.current = false;
        setCanSwap(true);
        canSwapRef.current = true;
        setHasStarted(true);

        pushToast(
          "Session Restored",
          `Resumed your saved jar with a score of ${(parsed.score ?? 0).toLocaleString()}.`,
          "Shield",
          4500
        );
      }
    } catch (e) {
      console.error("Autosave state restore failed", e);
    }
  };

  // Check for autosave and load 3 daily missions on mount (migrating legacy single mission if present)
  useEffect(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    const saveFresh = () => {
      const fresh = getDailyMissionsForToday();
      try {
        const legacyRaw = localStorage.getItem("cosmic_daily_mission");
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw);
          if (legacy && legacy.date === todayStr) {
            const idx = fresh.findIndex((m) => m.goalType === legacy.goalType);
            if (idx >= 0) {
              fresh[idx] = {
                ...fresh[idx],
                currentValue: Math.min(fresh[idx].targetValue, legacy.currentValue || 0),
                isCompleted: Boolean(legacy.isCompleted),
              };
            }
          }
        }
      } catch {}
      setDailyMissions(fresh);
      dailyMissionsRef.current = fresh;
      try {
        localStorage.setItem("cosmic_daily_missions_v2", JSON.stringify(fresh));
      } catch {}
    };

    const storedV2 = localStorage.getItem("cosmic_daily_missions_v2");
    if (storedV2) {
      try {
        const parsed = JSON.parse(storedV2);
        if (Array.isArray(parsed) && parsed.length === 3 && parsed[0]?.date === todayStr) {
          setDailyMissions(parsed);
          dailyMissionsRef.current = parsed;
        } else {
          saveFresh();
        }
      } catch {
        saveFresh();
      }
    } else {
      saveFresh();
    }

    // Check for game autosave state
    const savedGame = localStorage.getItem("cosmic_merger_autosave_state");
    if (savedGame) {
      try {
        const parsed = JSON.parse(savedGame);
        if (parsed && parsed.bodies && parsed.bodies.length > 0) {
          setHasAutosave(true);
          setAutosaveInfo({ score: parsed.score, timestamp: parsed.timestamp });
        }
      } catch (e) {}
    }
  }, []);

  // Save game state periodically to survive accidental reloads
  useEffect(() => {
    if (!hasStarted || stats.isGameOver || isReplaying) return;

    const interval = setInterval(() => {
      if (bodiesRef.current.length === 0) return;
      const serializableBodies = bodiesRef.current.map(b => ({
        id: b.id,
        x: b.x,
        y: b.y,
        vx: b.vx,
        vy: b.vy,
        radius: b.radius,
        mass: b.mass,
        level: b.level,
        angle: b.angle,
        angularVelocity: b.angularVelocity,
        opacity: b.opacity,
        shakingTime: b.shakingTime,
      }));

      const stateToSave = {
        bodies: serializableBodies,
        score: stats.score,
        mergesCount: stats.mergesCount,
        lastMergedName: stats.lastMergedName,
        highestLevelMerged,
        currentHeldLevel,
        nextHeldLevel,
        holdLevel,
        gameMode,
        blitzTimeLeftMs: blitzTimeLeftRef.current,
        timeRemainingBeforeGameOver: stats.timeRemainingBeforeGameOver,
        timestamp: Date.now()
      };

      try {
        localStorage.setItem("cosmic_merger_autosave_state", JSON.stringify(stateToSave));
      } catch (e) {
        console.warn("Autosave state failed to serialize", e);
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [hasStarted, stats.score, stats.mergesCount, stats.lastMergedName, stats.isGameOver, isReplaying, highestLevelMerged, currentHeldLevel, nextHeldLevel, holdLevel, gameMode, stats.timeRemainingBeforeGameOver]);

  // Load High Score from localStorage on Mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("cosmic_merger_highscore");
      if (stored) {
        const val = parseInt(stored, 10);
        setStats(prev => ({ ...prev, highScore: val }));
        initialHighScoreRef.current = val;
      }
    } catch (e) {
      console.warn("Could not read highscore", e);
    }
  }, []);

  // Initialize and run fixed-timestep (60Hz) game loop so physics matches across 60/120/144Hz monitors
  useEffect(() => {
    if (!hasStarted) return;

    let animFrame: number;
    let warningPulseTime = 0;
    const FIXED_DT = 1000 / 60;
    let lastFrameMs = performance.now();
    let accumulator = 0;

    const gameLoop = (nowMs: number) => {
      const rawDelta = Math.min(50, Math.max(0, nowMs - lastFrameMs));
      lastFrameMs = nowMs;

      if (!isPausedRef.current) {
        accumulator = Math.min(FIXED_DT * 3, accumulator + rawDelta);
      } else {
        accumulator = 0;
      }

      // ----------------------------------------------------
      // 1. UPDATE STATES & PHYSICS (Fixed 60Hz steps)
      // ----------------------------------------------------
      while (accumulator >= FIXED_DT) {
        accumulator -= FIXED_DT;

        // Blitz Mode Countdown Timer
        if (
          gameModeRef.current === "blitz" &&
          !statsRef.current.isGameOver &&
          !isReplayingRef.current
        ) {
          blitzTimeLeftRef.current = Math.max(0, blitzTimeLeftRef.current - FIXED_DT);
          const sec = Math.ceil(blitzTimeLeftRef.current / 1000);
          if (sec !== lastBlitzSecRef.current || blitzTimeLeftRef.current === 0) {
            lastBlitzSecRef.current = sec;
            setBlitzTimeLeftMs(blitzTimeLeftRef.current);
          }
          if (blitzTimeLeftRef.current === 0) {
            statsRef.current = {
              ...statsRef.current,
              isGameOver: true,
              timeRemainingBeforeGameOver: GAME_OVER_TIME_LIMIT,
            };
            CosmicAudio.playSupernova();
            setGameOverReason("time");
            if (recordedDropsRef.current.length > 0) {
              const savedRun = [...recordedDropsRef.current];
              lastRunDropsRef.current = savedRun;
              setLastRunDrops(savedRun);
            }
            clearAutosave();
            setStats(prev => ({
              ...prev,
              isGameOver: true,
              timeRemainingBeforeGameOver: GAME_OVER_TIME_LIMIT,
            }));
          }
        }

        // Tick Cooldowns (throttled state update only when displayed second changes)
        if (shakeCooldownRef.current > 0) {
          shakeCooldownRef.current = Math.max(0, shakeCooldownRef.current - 1);
          const displaySec = Math.ceil(shakeCooldownRef.current / 60);
          if (displaySec !== lastShakeSecRef.current || shakeCooldownRef.current === 0) {
            lastShakeSecRef.current = displaySec;
            setShakeCooldown(shakeCooldownRef.current);
          }
        }
        if (canvasShakeRef.current > 0) {
          canvasShakeRef.current = Math.max(0, canvasShakeRef.current - 0.55);
        }
        if (dangerRescueFlashRef.current > 0) {
          dangerRescueFlashRef.current -= 1;
        }

        // Camera Pan Calculation: Center of Mass
        let totalMass = 0;
        let sumX = 0;
        let sumY = 0;
        for (const b of bodiesRef.current) {
          if (b.isGhost) continue;
          totalMass += b.mass;
          sumX += b.x * b.mass;
          sumY += b.y * b.mass;
        }
        let targetPanX = 0;
        let targetPanY = 0;
        if (totalMass > 0) {
          const comX = sumX / totalMass;
          const comY = sumY / totalMass;
          targetPanX = Math.min(18, Math.max(-18, (comX - CONTAINER_WIDTH / 2) * 0.12));
          targetPanY = Math.min(22, Math.max(-22, (comY - CONTAINER_HEIGHT / 2) * 0.1));
        }
        cameraPanRef.current.x += (targetPanX - cameraPanRef.current.x) * 0.04;
        cameraPanRef.current.y += (targetPanY - cameraPanRef.current.y) * 0.04;

        // Natural decay of Heat Meter (ref-backed, throttled React update)
        if (heatMeterRef.current > 0) {
          heatMeterRef.current = Math.max(0, heatMeterRef.current - 0.12);
          if (
            Math.abs(heatMeterRef.current - lastHeatDisplayedRef.current) >= 1 ||
            heatMeterRef.current === 0
          ) {
            lastHeatDisplayedRef.current = heatMeterRef.current;
            setHeatMeter(heatMeterRef.current);
          }
        }

        // Solar Flare Event Mechanics (base gravity & flare rate scale across all 55 stages)
        const stageGravity = stageRef.current.gravity;
        let currentGravity = stageGravity;
        if (solarFlareActiveRef.current) {
          solarFlareTimerRef.current -= 1;
          currentGravity = stageGravity * 2.4; // Dramatic gravity surge during Solar Flare

          // Spawn warm solar embers
          if (Math.random() < 0.35) {
            particlesRef.current.push({
              x: Math.random() * CONTAINER_WIDTH,
              y: Math.random() * CONTAINER_HEIGHT,
              vx: (Math.random() - 0.5) * 1.5,
              vy: Math.random() * 2.5 + 1.0,
              color: "#f59e0b",
              radius: Math.random() * 2.5 + 1.0,
              alpha: 0.9,
              life: 25,
              maxLife: 25,
              spin: Math.random() * Math.PI,
              spinSpeed: 0.1,
              isSpark: true,
            });
          }

          if (solarFlareTimerRef.current <= 0) {
            solarFlareActiveRef.current = false;
            setSolarFlareActive(false);
            solarFlareCooldownRef.current = Math.max(700, 1600 - stageRef.current.stage * 14);
          }
        } else {
          if (solarFlareCooldownRef.current > 0) {
            solarFlareCooldownRef.current -= 1;
          } else if (
            !statsRef.current.isGameOver &&
            !isReplayingRef.current &&
            bodiesRef.current.length >= 4 &&
            Math.random() < stageRef.current.flareChance
          ) {
            solarFlareActiveRef.current = true;
            setSolarFlareActive(true);
            solarFlareTimerRef.current = 300; // 5 seconds
            CosmicAudio.playSupernova();
            pushToast(
              "Solar Flare!",
              `Gravity surged to ${(currentGravity * 2.4 / 0.28).toFixed(1)}G for 5 seconds.`,
              "Zap",
              4500
            );
          }
        }

        // Advance active 3D shockwaves
        if (shockwavesRef.current.length > 0) {
          const dtSec = FIXED_DT / 1000;
          for (const sw of shockwavesRef.current) {
            sw.age += dtSec;
          }
          shockwavesRef.current = shockwavesRef.current.filter((sw) => sw.age < sw.duration);
        }

        // Sector Hazards (Debris boulders & micro gravity wells unlocked at higher stages)
        const hazardKind = stageRef.current.hazardType;
        if (
          !statsRef.current.isGameOver &&
          !isReplayingRef.current &&
          hazardKind !== "none" &&
          hazardsRef.current.length === 0 &&
          bodiesRef.current.length >= 4
        ) {
          if (hazardSpawnCooldownRef.current > 0) {
            hazardSpawnCooldownRef.current -= 1;
          } else {
            if (hazardKind === "debris") {
              const fromLeft = Math.random() < 0.5;
              hazardsRef.current.push({
                id: Math.random().toString(36).slice(2),
                kind: "debris",
                x: fromLeft ? -28 : CONTAINER_WIDTH + 28,
                y: 230 + Math.random() * 210,
                vx: fromLeft ? 1.15 : -1.15,
                vy: (Math.random() - 0.5) * 0.25,
                radius: 17,
                life: 480,
                maxLife: 480,
                strength: 1.6,
              });
            } else {
              hazardsRef.current.push({
                id: Math.random().toString(36).slice(2),
                kind: "gravity_well",
                x: 120 + Math.random() * (CONTAINER_WIDTH - 240),
                y: 260 + Math.random() * 170,
                vx: 0,
                vy: 0,
                radius: 34,
                life: 240,
                maxLife: 240,
                strength: 0.42,
              });
            }
            hazardSpawnCooldownRef.current = Math.max(420, 900 - stageRef.current.stage * 7);
          }
        }

        if (hazardsRef.current.length > 0) {
          for (const h of hazardsRef.current) {
            h.life -= 1;
            h.x += h.vx;
            h.y += h.vy;

            if (h.kind === "debris") {
              for (const b of bodiesRef.current) {
                if (b.isGhost) continue;
                const dx = b.x - h.x;
                const dy = b.y - h.y;
                const minDist = b.radius + h.radius;
                const distSq = dx * dx + dy * dy;
                if (distSq > 0.01 && distSq < minDist * minDist) {
                  const dist = Math.sqrt(distSq);
                  const nx = dx / dist;
                  const ny = dy / dist;
                  b.vx += nx * h.strength + h.vx * 0.22;
                  b.vy += ny * (h.strength * 0.65) - 0.3;
                }
              }
            } else {
              for (const b of bodiesRef.current) {
                if (b.isGhost) continue;
                const dx = h.x - b.x;
                const dy = h.y - b.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 8 && dist < 175) {
                  const pull = (1 - dist / 175) * h.strength;
                  b.vx += (dx / dist) * pull;
                  b.vy += (dy / dist) * pull;
                }
              }
            }
          }
          hazardsRef.current = hazardsRef.current.filter(
            (h) => h.life > 0 && h.x > -70 && h.x < CONTAINER_WIDTH + 70
          );
        }

        // Physics integration step
        updatePhysicsBodies(
          bodiesRef.current,
          CONTAINER_WIDTH,
          CONTAINER_HEIGHT,
          currentGravity,
          0.988,
          0.32
        );

        // Rare Black Hole Singularity Event Processing
        if (blackHoleEventRef.current && blackHoleEventRef.current.active) {
          const bh = blackHoleEventRef.current;
          bh.timer -= 1;

          for (const b of bodiesRef.current) {
            if (b.isGhost || b.level >= 10) continue;
            const dx = bh.x - b.x;
            const dy = bh.y - b.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 1) {
              const pullForce = (1 - Math.min(1, dist / 460)) * 1.65;
              b.vx += (dx / dist) * pullForce;
              b.vy += (dy / dist) * pullForce;
            }
            if (dist < 36) {
              b.opacity = Math.max(0, (b.opacity ?? 1.0) - 0.25);
              if (b.opacity <= 0) {
                bh.absorbedCount += 1;
                spawnMergeParticles(b.x, b.y, "#8b5cf6", particlesRef.current, 10, false);
              }
            }
          }

          bodiesRef.current = bodiesRef.current.filter(b => (b.opacity ?? 1.0) > 0);

          if (bh.timer <= 0) {
            bh.active = false;
            CosmicAudio.playSupernova();
            canvasShakeRef.current = 20.0;
            pushShockwave(bh.x, bh.y, "#c084fc", 240, 1.05, true);
            const bonusPts = 25000 + bh.absorbedCount * 1000;

            setStats(p => {
              const nextScore = p.score + bonusPts;
              const nextHighScore = Math.max(p.highScore, nextScore);
              if (nextHighScore > p.highScore) {
                try {
                  localStorage.setItem("cosmic_merger_highscore", nextHighScore.toString());
                } catch {}
              }
              return { ...p, score: nextScore, highScore: nextHighScore };
            });

            floatingTextsRef.current.push({
              x: bh.x,
              y: bh.y - 20,
              text: `+${bonusPts.toLocaleString()} SINGULARITY BONUS!`,
              color: "#a78bfa",
              alpha: 1.0,
              life: 60,
              fontSize: 16,
              multiplier: 1,
            });

            pushToast(
              "Black Hole Collapsed",
              `Absorbed ${bh.absorbedCount} bodies for +${bonusPts.toLocaleString()} bonus pts.`,
              "Zap",
              5500
            );

            blackHoleEventRef.current = null;
          }
        }

        // Handle Merges inside Collision Resolution
        const onBodiesMerge = (midX: number, midY: number, level: number, b1: PhysicsBody, b2: PhysicsBody) => {
          const nextLevel = level + 1;
          const config = getCelestialConfig(nextLevel);
          const isSupernova = nextLevel === 10 && level === 9;

          // Trigger Black Hole Singularity Event on level 10+ merge
          if (nextLevel >= 10) {
            blackHoleEventRef.current = {
              active: true,
              x: midX,
              y: midY,
              timer: 180,
              maxTimer: 180,
              absorbedCount: 0,
            };
          }

          // Combo calculations
          const nowMs = Date.now();
          let currentCombo = 1;
          if (nowMs - comboRef.current.lastTime < 2000) {
            comboRef.current.count += 1;
            currentCombo = comboRef.current.count;
          } else {
            comboRef.current.count = 1;
            currentCombo = 1;
          }
          comboRef.current.lastTime = nowMs;

          // Boost Heat Meter synchronously so score reads updated value immediately
          heatMeterRef.current = Math.min(100, heatMeterRef.current + (currentCombo > 1 ? 32 : 18));
          lastHeatDisplayedRef.current = heatMeterRef.current;
          setHeatMeter(heatMeterRef.current);

          // Create the newly fused larger body clamped inside jar walls
          const mergedBody = createPhysicsBody(midX, midY, nextLevel);
          mergedBody.x = Math.max(mergedBody.radius, Math.min(CONTAINER_WIDTH - mergedBody.radius, midX));
          mergedBody.y = Math.max(mergedBody.radius, Math.min(CONTAINER_HEIGHT - mergedBody.radius, midY));
          mergedBody.vx = (b1.vx + b2.vx) * 0.45;
          mergedBody.vy = Math.min(-2, (b1.vy + b2.vy) * 0.4) - 1.5;
          mergedBody.shakingTime = 16.0;
          bodiesRef.current.push(mergedBody);

          // Score formulation with stage multiplier, combo multiplier, streak & Heat boost
          const baseScoreGain = (level + 1) * 15;
          const multiplier = parseFloat(Math.pow(1.5, currentCombo - 1).toFixed(1));
          let finalScoreGain = Math.round(baseScoreGain * multiplier * stageRef.current.scoreMultiplier);

          // Apply Cosmic Consecutive Days streak bonus multiplier
          const streakPct = streakBonusPercentRef.current;
          if (streakPct > 0) {
            finalScoreGain = Math.round(finalScoreGain * (1 + streakPct / 100));
          }

          // Apply Max Heat 2.0x Boost if heat meter is maxed
          const isMaxHeat = heatMeterRef.current >= 100;
          if (isMaxHeat) {
            finalScoreGain = Math.round(finalScoreGain * 2.0);
          }

          // Combined multiplier from all completed daily missions (capped cleanly at 3.0x)
          const completedMissions = dailyMissionsRef.current.filter((m) => m.isCompleted);
          const hasMissionBonus = completedMissions.length > 0;
          const missionMultiplier = hasMissionBonus
            ? parseFloat(
                Math.min(
                  3.0,
                  completedMissions.reduce((acc, m) => acc * m.multiplier, 1.0)
                ).toFixed(2)
              )
            : 1.0;
          if (hasMissionBonus) {
            finalScoreGain = Math.round(finalScoreGain * missionMultiplier);
          }

          // Record recent combo streak for top-right feedback list
          if (currentCombo >= 2) {
            setRecentCombos(prev => [
              {
                id: Math.random().toString(36).slice(2),
                count: currentCombo,
                multiplier,
                scoreGain: finalScoreGain,
                levelName: config.name,
                timestamp: Date.now(),
              },
              ...prev
            ].slice(0, 3));
          }

          // Custom 3D particle trail color palettes
          let mergeColor = config.color;
          const aes = particleAestheticRef.current;
          if (aes === "starfire_trails") {
            const fireColors = ["#ff4d00", "#ff8800", "#ff1f6d", "#ffbe2e", "#ff3b1a"];
            mergeColor = fireColors[Math.floor(Math.random() * fireColors.length)];
          } else if (aes === "quantum_sparkles") {
            const crystalColors = ["#00f3ff", "#4fffe8", "#ffffff", "#c084fc", "#7dd3fc"];
            mergeColor = crystalColors[Math.floor(Math.random() * crystalColors.length)];
          }

          // Spawn floating text with full details
          let floatingText = `+${finalScoreGain}`;
          if (isMaxHeat) {
            floatingText += ` (HYPER-HEAT 2.0x)`;
          } else if (currentCombo > 1 && hasMissionBonus) {
            floatingText = `+${finalScoreGain} (${multiplier}x · ${missionMultiplier}x)`;
          } else if (currentCombo > 1) {
            floatingText = `+${finalScoreGain} (${multiplier}x)`;
          } else if (hasMissionBonus) {
            floatingText = `+${finalScoreGain} (${missionMultiplier}x Mission)`;
          }

          floatingTextsRef.current.push({
            x: midX,
            y: midY - 15,
            text: floatingText,
            color: isMaxHeat ? "#f59e0b" : mergeColor,
            alpha: 1.0,
            life: 45,
            fontSize: currentCombo > 1 || hasMissionBonus || isMaxHeat ? 13 : 11,
            multiplier: currentCombo,
          });

          // Spawn glowing stardust explosions & expanding 3D shockwave ring
          spawnMergeParticles(midX, midY, mergeColor, particlesRef.current, 24, isSupernova);
          pushShockwave(
            midX,
            midY,
            nextLevel >= 9 ? "#fbbf24" : mergeColor,
            Math.max(48, config.radius * 2.6),
            nextLevel >= 9 ? 0.92 : 0.62,
            nextLevel >= 9
          );

          // Trigger dynamic synthesized sound effects
          if (isSupernova) {
            CosmicAudio.playSupernova();
            canvasShakeRef.current = 18.0;

            // Cosmic cleanse: Eliminate all low level bodies (level <= 4)
            bodiesRef.current = bodiesRef.current.filter(b => {
              if (b.id === mergedBody.id) return true;
              if (b.level <= 4) {
                spawnMergeParticles(b.x, b.y, getCelestialConfig(b.level).color, particlesRef.current, 6, false);
                return false;
              }
              return true;
            });
          } else {
            CosmicAudio.playMergePop(nextLevel);
            canvasShakeRef.current = Math.max(canvasShakeRef.current, 4.5);
          }

          // Update highest level merged cleanly & persist Planet Pedia permanently
          if (nextLevel > highestLevelMergedRef.current) {
            highestLevelMergedRef.current = nextLevel;
            setHighestLevelMerged(nextLevel);
            setHighlightedInspectLevel(nextLevel);
          }
          if (!isReplayingRef.current && nextLevel > discoveredMaxLevelRef.current) {
            discoveredMaxLevelRef.current = nextLevel;
            setDiscoveredMaxLevel(nextLevel);
            try {
              localStorage.setItem("cosmic_pedia_max_level", String(nextLevel));
            } catch {}
          }

          setStats(prev => {
            const nextScore = prev.score + finalScoreGain;
            const nextHighScore = Math.max(prev.highScore, nextScore);
            if (nextHighScore > prev.highScore) {
              try {
                localStorage.setItem("cosmic_merger_highscore", nextHighScore.toString());
              } catch (e) {}
            }
            return {
              ...prev,
              score: nextScore,
              highScore: nextHighScore,
              mergesCount: prev.mergesCount + 1,
              lastMergedName: config.name,
            };
          });

          // Update daily mission progress purely (outside state updaters)
          if (!isReplayingRef.current) {
            updateDailyMissionProgress("specific_level_merge", 1, { level });
            updateDailyMissionProgress("total_merges", 1);
            updateDailyMissionProgress("score_target", finalScoreGain);
          }
        };

        // Resolve colliders and keep active ones
        bodiesRef.current = resolveCircleCollisions(bodiesRef.current, onBodiesMerge);

        // Comet Trail Effect: Sparkles trailing newly dropped planets for 1 second
        const nowTime = Date.now();
        for (const b of bodiesRef.current) {
          if (b.isGhost) continue;
          const dropAge = nowTime - ((b as any).dropTime || 0);
          if (dropAge < 1100 || (b.y < 380 && Math.abs(b.vy) > 0.4)) {
            if (Math.random() < 0.65) {
              const cfg = getCelestialConfig(b.level);
              particlesRef.current.push({
                x: b.x + (Math.random() - 0.5) * (b.radius * 0.7),
                y: b.y - b.radius * 0.3,
                vx: (Math.random() - 0.5) * 1.2,
                vy: -Math.random() * 1.8 - 0.4,
                color: cfg.glowColor || cfg.color,
                radius: Math.random() * 2.5 + 1.2,
                alpha: 0.9,
                life: 22,
                maxLife: 22,
                spin: Math.random() * Math.PI * 2,
                spinSpeed: 0.15,
                isSpark: true,
              });
            }
          }
        }

        // Replay Mode Automatic Drop Execution
        if (isReplayingRef.current && lastRunDropsRef.current.length > 0) {
          const drops = lastRunDropsRef.current;
          const elapsedMs = Date.now() - replayStartMsRef.current;
          while (
            replayIndexRef.current < drops.length &&
            elapsedMs >= drops[replayIndexRef.current].offsetMs
          ) {
            const dropData = drops[replayIndexRef.current];
            const newBody = createPhysicsBody(dropData.x, 70, dropData.level);
            (newBody as any).dropTime = Date.now();
            bodiesRef.current.push(newBody);
            CosmicAudio.playDropSwoosh();
            replayIndexRef.current++;
          }
          if (replayIndexRef.current >= drops.length && !replayCompletedRef.current) {
            replayCompletedRef.current = true;
            setReplayCompleted(true);
          }
        }

        // Update and filter particles
        particlesRef.current = updateTrailAndMoveParticles(
          particlesRef.current,
          CONTAINER_WIDTH,
          CONTAINER_HEIGHT
        );

        // Starfire Trails get extra upward thermal buoyancy
        if (particleAestheticRef.current === "starfire_trails") {
          for (const p of particlesRef.current) {
            p.vy -= 0.055;
          }
        }

        // Check if there are no immediate merges possible in the jar
        const nonGhostBodies = bodiesRef.current.filter(b => !b.isGhost);
        const levels = nonGhostBodies.map(b => b.level);
        const hasIdentical = levels.length !== new Set(levels).size;
        const noMoves = nonGhostBodies.length >= 3 && !hasIdentical;

        setNoPossibleMoves(prev => (prev !== noMoves ? noMoves : prev));

        // Check Danger zone violation
        let violatesDanger = false;
        for (const b of bodiesRef.current) {
          if (!b.isGhost && (b.y - b.radius) < DANGER_ZONE_Y) {
            if (Math.abs(b.vy) < 0.45 && Math.abs(b.vx) < 0.45) {
              violatesDanger = true;
              break;
            }
          }
        }

        if (violatesDanger && gameModeRef.current !== "zen") {
          warningPulseTime += FIXED_DT;
          if (Math.floor(warningPulseTime / FIXED_DT) % 70 === 0) {
            CosmicAudio.playWarningBeep();
          }

          const currentRem = statsRef.current.timeRemainingBeforeGameOver;
          const nextRem = Math.max(0, currentRem - FIXED_DT);
          if (nextRem < 3000 && !statsRef.current.isGameOver && !isReplayingRef.current) {
            dangerRescueArmedRef.current = true;
          }

          if (nextRem === 0 && !statsRef.current.isGameOver) {
            statsRef.current = {
              ...statsRef.current,
              isGameOver: true,
              timeRemainingBeforeGameOver: 0,
            };
            CosmicAudio.playSupernova();
            dangerRescueArmedRef.current = false;
            setGameOverReason("danger");
            if (!isReplayingRef.current && recordedDropsRef.current.length > 0) {
              const savedRun = [...recordedDropsRef.current];
              lastRunDropsRef.current = savedRun;
              setLastRunDrops(savedRun);
            }
            if (!isReplayingRef.current) {
              clearAutosave();
            }
            setStats(prev => ({
              ...prev,
              isGameOver: true,
              timeRemainingBeforeGameOver: 0,
            }));
          } else if (nextRem !== currentRem) {
            statsRef.current = {
              ...statsRef.current,
              timeRemainingBeforeGameOver: nextRem,
            };
            setStats(prev => ({
              ...prev,
              timeRemainingBeforeGameOver: nextRem,
            }));
          }
        } else {
          warningPulseTime = 0;
          if (!statsRef.current.isGameOver) {
            const currentRem = statsRef.current.timeRemainingBeforeGameOver;
            if (currentRem < GAME_OVER_TIME_LIMIT) {
              const recovered = Math.min(GAME_OVER_TIME_LIMIT, currentRem + 25);
              statsRef.current = {
                ...statsRef.current,
                timeRemainingBeforeGameOver: recovered,
              };
              if (
                recovered >= GAME_OVER_TIME_LIMIT &&
                dangerRescueArmedRef.current &&
                !isReplayingRef.current &&
                Date.now() - lastRescueTimeRef.current > 4000
              ) {
                dangerRescueArmedRef.current = false;
                lastRescueTimeRef.current = Date.now();
                dangerRescueFlashRef.current = 42;
                CosmicAudio.playRescueChime();
                const rescueBonus = 250;
                floatingTextsRef.current.push({
                  x: CONTAINER_WIDTH / 2,
                  y: DANGER_ZONE_Y + 34,
                  text: `+${rescueBonus} CLOSE CALL RESCUE!`,
                  color: "#34d399",
                  alpha: 1.0,
                  life: 55,
                  fontSize: 14,
                  multiplier: 2,
                });
                pushToast(
                  "Close Call Rescue!",
                  `Cleared danger line for +${rescueBonus} bonus pts.`,
                  "Shield",
                  3200
                );
                setStats(prev => {
                  const nextScore = prev.score + rescueBonus;
                  const nextHighScore = Math.max(prev.highScore, nextScore);
                  if (nextHighScore > prev.highScore) {
                    try {
                      localStorage.setItem("cosmic_merger_highscore", nextHighScore.toString());
                    } catch {}
                  }
                  return {
                    ...prev,
                    score: nextScore,
                    highScore: nextHighScore,
                    timeRemainingBeforeGameOver: recovered,
                  };
                });
              } else {
                setStats(prev => ({
                  ...prev,
                  timeRemainingBeforeGameOver: recovered,
                }));
              }
            }
          }
        }

        // Add soft cosmic background wind trail for highly dynamic objects
        for (const b of bodiesRef.current) {
          const velSq = b.vx * b.vx + b.vy * b.vy;
          if (velSq > 1.8 && Math.random() < 0.35) {
            const config = getCelestialConfig(b.level);
            const trailAngle = Math.atan2(b.vy, b.vx) + Math.PI;
            const px = b.x + Math.cos(trailAngle) * b.radius;
            const py = b.y + Math.sin(trailAngle) * b.radius;

            let pColor = config.color;
            let pVx = (Math.random() - 0.5) * 0.4 - b.vx * 0.25;
            let pVy = (Math.random() - 0.5) * 0.4 - b.vy * 0.25;
            let pRadius = 1.0 + Math.random() * 2.0;
            let pMaxLife = 25;
            let pLife = 15 + Math.random() * 10;
            let pIsSpark = false;

            const aesthetic = particleAestheticRef.current;
            if (aesthetic === "starfire_trails") {
              const fireColors = ["#ff4d00", "#ff8800", "#ff1f6d", "#ffbe2e", "#ff3b1a"];
              pColor = fireColors[Math.floor(Math.random() * fireColors.length)];
              pVy -= 0.65;
              pRadius = 1.6 + Math.random() * 2.5;
              pMaxLife = 20;
              pLife = 12 + Math.random() * 8;
              pIsSpark = Math.random() < 0.4;
            } else if (aesthetic === "quantum_sparkles") {
              const crystalColors = ["#00f3ff", "#4fffe8", "#ffffff", "#c084fc", "#7dd3fc"];
              pColor = crystalColors[Math.floor(Math.random() * crystalColors.length)];
              pRadius = 1.4 + Math.random() * 1.9;
              pMaxLife = 30;
              pLife = 20 + Math.random() * 10;
              pIsSpark = true;
            }

            particlesRef.current.push({
              x: px,
              y: py,
              vx: pVx,
              vy: pVy,
              color: pColor,
              radius: pRadius,
              alpha: 0.8,
              life: pLife,
              maxLife: pMaxLife,
              spin: Math.random() * Math.PI * 2,
              spinSpeed: 0.1,
              isSpark: pIsSpark
            });
          }
        }
      }

      // Sync dynamic Web Audio ambience with score & danger state
      timeRemainingRef.current = statsRef.current.timeRemainingBeforeGameOver;
      CosmicAudio.updateDynamicHum(statsRef.current.score, statsRef.current.timeRemainingBeforeGameOver);

      animFrame = requestAnimationFrame(gameLoop);
    };

    animFrame = requestAnimationFrame(gameLoop);
    return () => {
      cancelAnimationFrame(animFrame);
      if (dropTimeoutRef.current !== null) {
        window.clearTimeout(dropTimeoutRef.current);
        dropTimeoutRef.current = null;
      }
    };
  }, [hasStarted]);

  // Handle Drop launch release (ref-backed so keyboard & pointer share live state)
  const handleDropRelease = () => {
    if (
      !hasStarted ||
      statsRef.current.isGameOver ||
      dropCooldownRef.current ||
      !isHoldingRef.current ||
      isPausedRef.current ||
      isReplayingRef.current
    ) {
      return;
    }

    const dropX = previewXRef.current;
    const dropLevel = currentHeldLevelRef.current;

    const newBody = createPhysicsBody(dropX, 70, dropLevel);
    (newBody as any).dropTime = Date.now();
    bodiesRef.current.push(newBody);

    // Record drop sequence for replay capability
    recordedDropsRef.current.push({
      offsetMs: Date.now() - gameStartTimestampRef.current,
      x: dropX,
      level: dropLevel,
    });

    CosmicAudio.playDropSwoosh();

    setIsHolding(false);
    isHoldingRef.current = false;
    setDropCooldown(true);
    dropCooldownRef.current = true;

    if (dropTimeoutRef.current !== null) {
      window.clearTimeout(dropTimeoutRef.current);
    }

    dropTimeoutRef.current = window.setTimeout(() => {
      dropTimeoutRef.current = null;
      if (statsRef.current.isGameOver || isReplayingRef.current) return;
      const upcoming = nextHeldLevelRef.current;
      const rolled = Math.floor(Math.random() * (stageRef.current.maxDropLevel + 1));
      setCurrentHeldLevel(upcoming);
      currentHeldLevelRef.current = upcoming;
      setNextHeldLevel(rolled);
      nextHeldLevelRef.current = rolled;

      // Re-clamp aim X for the new sphere size
      const nextRad = getCelestialConfig(upcoming).radius;
      const clampedX = Math.max(nextRad + 12, Math.min(CONTAINER_WIDTH - nextRad - 12, previewXRef.current));
      previewXRef.current = clampedX;
      setPreviewX(clampedX);

      setCanSwap(true);
      canSwapRef.current = true;
      setIsHolding(true);
      isHoldingRef.current = true;
      setDropCooldown(false);
      dropCooldownRef.current = false;
    }, 450);
  };

  // Coordinated mouse/touch aim mapping with responsive CSS scaling
  const handleMoveAction = (clientX: number) => {
    if (isPausedRef.current || isReplayingRef.current || statsRef.current.isGameOver) return;
    const viewport = document.getElementById("cosmic-canvas");
    if (!viewport) return;

    const rect = viewport.getBoundingClientRect();
    if (rect.width <= 0) return;
    const scaleX = CONTAINER_WIDTH / rect.width;
    const canvasX = (clientX - rect.left) * scaleX;
    const bodyRad = getCelestialConfig(currentHeldLevelRef.current).radius;

    const cappedX = Math.max(bodyRad + 12, Math.min(CONTAINER_WIDTH - bodyRad - 12, canvasX));
    previewXRef.current = cappedX;
    setPreviewX(cappedX);
  };

  const handleStartGame = (selectedMode?: GameMode) => {
    const mode = selectedMode ?? gameMode;
    setGameMode(mode);
    gameModeRef.current = mode;
    setBlitzTimeLeftMs(BLITZ_DURATION_MS);
    blitzTimeLeftRef.current = BLITZ_DURATION_MS;
    lastBlitzSecRef.current = Math.ceil(BLITZ_DURATION_MS / 1000);
    setGameOverReason(null);
    setConfirmPauseRestart(false);
    CosmicAudio.init();
    setVolume(CosmicAudio.getVolume());
    gameStartTimestampRef.current = Date.now();
    recordedDropsRef.current = [];
    setAdviceElapsedSeconds(0);
    setIsReplaying(false);
    isReplayingRef.current = false;
    setReplayCompleted(false);
    replayCompletedRef.current = false;
    setHasStarted(true);
  };

  const handleReturnToModes = () => {
    if (dropTimeoutRef.current !== null) {
      window.clearTimeout(dropTimeoutRef.current);
      dropTimeoutRef.current = null;
    }
    bodiesRef.current = [];
    particlesRef.current = [];
    shockwavesRef.current = [];
    hazardsRef.current = [];
    hazardSpawnCooldownRef.current = 480;
    floatingTextsRef.current = [];
    blackHoleEventRef.current = null;
    solarFlareActiveRef.current = false;
    setSolarFlareActive(false);
    setIsPaused(false);
    isPausedRef.current = false;
    setConfirmPauseRestart(false);
    setIsReplaying(false);
    isReplayingRef.current = false;
    setGameOverReason(null);
    setStats(prev => ({
      ...prev,
      score: 0,
      mergesCount: 0,
      lastMergedName: "",
      isGameOver: false,
      timeRemainingBeforeGameOver: GAME_OVER_TIME_LIMIT,
    }));
    setHasStarted(false);
  };

  const restartGame = () => {
    if (dropTimeoutRef.current !== null) {
      window.clearTimeout(dropTimeoutRef.current);
      dropTimeoutRef.current = null;
    }
    if (!isReplayingRef.current && recordedDropsRef.current.length > 0) {
      const savedRun = [...recordedDropsRef.current];
      lastRunDropsRef.current = savedRun;
      setLastRunDrops(savedRun);
    }
    bodiesRef.current = [];
    particlesRef.current = [];
    shockwavesRef.current = [];
    hazardsRef.current = [];
    hazardSpawnCooldownRef.current = 480;
    floatingTextsRef.current = [];
    blackHoleEventRef.current = null;
    solarFlareActiveRef.current = false;
    setSolarFlareActive(false);
    solarFlareCooldownRef.current = 600;
    heatMeterRef.current = 0;
    lastHeatDisplayedRef.current = 0;
    setHeatMeter(0);
    cameraPanRef.current = { x: 0, y: 0 };
    dangerRescueArmedRef.current = false;
    dangerRescueFlashRef.current = 0;
    canvasShakeRef.current = 0;
    setGameOverReason(null);
    setConfirmPauseRestart(false);
    setBlitzTimeLeftMs(BLITZ_DURATION_MS);
    blitzTimeLeftRef.current = BLITZ_DURATION_MS;
    lastBlitzSecRef.current = Math.ceil(BLITZ_DURATION_MS / 1000);
    clearAutosave();
    setIsPaused(false);
    isPausedRef.current = false;
    setIsReplaying(false);
    isReplayingRef.current = false;
    setReplayCompleted(false);
    replayCompletedRef.current = false;
    gameStartTimestampRef.current = Date.now();
    recordedDropsRef.current = [];
    setAdviceElapsedSeconds(0);
    setStats({
      score: 0,
      highScore: statsRef.current.highScore,
      mergesCount: 0,
      lastMergedName: "",
      isGameOver: false,
      timeRemainingBeforeGameOver: GAME_OVER_TIME_LIMIT,
    });
    highestLevelMergedRef.current = 0;
    setHighestLevelMerged(0);
    setHighlightedInspectLevel(0);
    shakeCooldownRef.current = 0;
    lastShakeSecRef.current = 0;
    setShakeCooldown(0);
    const initialMaxDrop = getStageForScore(0, discoveredMaxLevelRef.current).maxDropLevel;
    const firstLevel = Math.floor(Math.random() * (initialMaxDrop + 1));
    const secondLevel = Math.floor(Math.random() * (initialMaxDrop + 1));
    setCurrentHeldLevel(firstLevel);
    currentHeldLevelRef.current = firstLevel;
    setNextHeldLevel(secondLevel);
    nextHeldLevelRef.current = secondLevel;
    setHoldLevel(null);
    holdLevelRef.current = null;
    setCanSwap(true);
    canSwapRef.current = true;
    setIsHolding(true);
    isHoldingRef.current = true;
    setDropCooldown(false);
    dropCooldownRef.current = false;
    setRecentCombos([]);

    CosmicAudio.playMergePop(4);
  };

  const triggerGravityShake = () => {
    if (shakeCooldownRef.current > 0 || statsRef.current.isGameOver || isPausedRef.current || isReplayingRef.current) return;

    for (const b of bodiesRef.current) {
      b.vx += (Math.random() - 0.5) * 6.5;
      b.vy -= (2.0 + Math.random() * 4.5);
      b.angularVelocity += (Math.random() - 0.5) * 0.4;
      b.shakingTime = 12;
    }

    canvasShakeRef.current = 9.0;
    CosmicAudio.playSupernova();
    shakeCooldownRef.current = 650;
    lastShakeSecRef.current = Math.ceil(650 / 60);
    setShakeCooldown(650);

    updateDailyMissionProgress("shake_usage", 1);
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    CosmicAudio.setVolume(newVol);
  };

  // Save highscore entry on Game Over
  useEffect(() => {
    if (stats.isGameOver && stats.score > 0) {
      const stored = localStorage.getItem("cosmic_high_scores_list");
      let list = [];
      if (stored) {
        try {
          list = JSON.parse(stored);
        } catch (e) {}
      }
      const newEntry = {
        id: Math.random().toString(36).substring(2, 9),
        score: stats.score,
        merges: stats.mergesCount,
        date: new Date().toISOString(),
        mode: gameModeRef.current,
      };
      list.push(newEntry);
      list.sort((a: any, b: any) => b.score - a.score);
      list = list.slice(0, 10);
      localStorage.setItem("cosmic_high_scores_list", JSON.stringify(list));
    }
  }, [stats.isGameOver]);

  // Monitor milestone thresholds
  const checkMilestones = (
    currentScore: number,
    mergesCount: number,
    maxLevel: number,
    currentStageNum: number
  ) => {
    let unlocked: string[] = [];
    try {
      const stored = localStorage.getItem("cosmic_unlocked_milestones");
      if (stored) {
        unlocked = JSON.parse(stored);
      }
    } catch (e) {}

    const milestonesToCheck = [
      {
        id: "first_merge",
        title: "Stellar Nucleosynthesis",
        description: "Initiate your very first fusion reaction in the core.",
        condition: mergesCount >= 1,
        icon: "Sparkles"
      },
      {
        id: "score_500",
        title: "Nebula Navigator",
        description: "Generate 500 Vortex Energy units.",
        condition: currentScore >= 500,
        icon: "Zap"
      },
      {
        id: "merges_25",
        title: "Gravity Tamer",
        description: "Successfully complete 25 consolidations.",
        condition: mergesCount >= 25,
        icon: "Shield"
      },
      {
        id: "merges_100",
        title: "Cosmic Consolidator",
        description: "Reach 100 consolidations across space-time.",
        condition: mergesCount >= 100,
        icon: "Award"
      },
      {
        id: "level_5",
        title: "Blue Marble",
        description: "Synthesize a Level 5 Earth.",
        condition: maxLevel >= 5,
        icon: "Globe"
      },
      {
        id: "level_9",
        title: "Solar Architect",
        description: "Ignite a Level 9 Sol star.",
        condition: maxLevel >= 9,
        icon: "Zap"
      },
      {
        id: "level_10",
        title: "Event Horizon",
        description: "Fuse two Sol stars into a Level 10 Black Hole.",
        condition: maxLevel >= 10,
        icon: "Activity"
      },
      {
        id: "score_10000",
        title: "Vortex Overlord",
        description: "Accumulate 10,000 points in a single run.",
        condition: currentScore >= 10000,
        icon: "Trophy"
      },
      {
        id: "boss_10",
        title: "Stage 10 Vanguard",
        description: "Reach the first Boss / Challenge stage at Level 10.",
        condition: currentStageNum >= 10,
        icon: "Zap"
      },
      {
        id: "stage_20",
        title: "Pulsar Veteran",
        description: "Climb to Stage 20 in the escalating cosmos.",
        condition: currentStageNum >= 20,
        icon: "Globe"
      },
      {
        id: "stage_35",
        title: "Quasar Ascendant",
        description: "Ascend to Stage 35 across deep sectors.",
        condition: currentStageNum >= 35,
        icon: "Sparkles"
      },
      {
        id: "stage_55",
        title: "Singularity Sovereign",
        description: "Conquer the pinnacle Stage 55.",
        condition: currentStageNum >= 55,
        icon: "Trophy"
      }
    ];

    let newlyUnlocked = false;
    const nextUnlocked = [...unlocked];

    for (const m of milestonesToCheck) {
      if (m.condition && !unlocked.includes(m.id)) {
        nextUnlocked.push(m.id);
        newlyUnlocked = true;

        const toastId = Math.random().toString();
        setToasts(prev => [...prev, { id: toastId, title: m.title, description: m.description, icon: m.icon }]);
        CosmicAudio.playMergePop(8);
        setTimeout(() => {
          setToasts(prev => prev.filter(t => t.id !== toastId));
        }, 4500);
      }
    }

    if (newlyUnlocked) {
      try {
        localStorage.setItem("cosmic_unlocked_milestones", JSON.stringify(nextUnlocked));
      } catch (e) {}
    }
  };

  useEffect(() => {
    if (hasStarted) {
      checkMilestones(stats.score, stats.mergesCount, highestLevelMerged, currentStage.stage);
    }
  }, [stats.score, stats.mergesCount, highestLevelMerged, currentStage.stage, hasStarted]);

  return (
    <div className="min-h-screen bg-[#0d0221] text-slate-100 flex flex-col font-sans relative overflow-x-hidden" id="cosmic-root">
      
      {/* Live Rotating 3D Celestial Showcase behind the Intro Screen */}
      {!hasStarted && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <CosmicIntroBackdrop3D />
        </div>
      )}

      {/* Mesh Background & Full-Screen Starfield for active play */}
      {hasStarted && (
        <>
          <div className="mesh-bg pointer-events-none" />
          <CosmicStarfieldBg />
        </>
      )}
      
      {/* Global Star Ambient Twinkle overlay */}
      <div className="absolute inset-0 animate-nebula bg-[radial-gradient(circle_at_30%_40%,rgba(139,92,246,0.06)_1%,transparent_100%)] pointer-events-none" />

      {/* Main Container */}
      <div className="max-w-[1540px] w-full mx-auto px-4 md:px-6 lg:px-8 py-3 md:py-4 flex-1 flex flex-col relative z-10 justify-center">
        
        {/* Header HUD Row */}
        <header className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-3 pb-2.5 border-b border-white/10" id="cosmic-header-row">
          <div className="text-center sm:text-left">
            <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tighter italic text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-purple-300 flex items-center justify-center sm:justify-start gap-2">
              COSMIC MERGER
            </h1>
            <p className="text-purple-400 text-[10px] font-bold tracking-[0.28em] uppercase mt-0.5">
              Singularity Protocol Active
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setIsHighScoresOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-amber-200 text-xs font-mono rounded-xl border border-amber-500/30 transition-all duration-200 active:scale-95"
              id="header-high-scores-btn"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              HIGH SCORES
            </button>
          </div>
        </header>

        {/* Content Board layout */}
        <AnimatePresence mode="wait">
          {!hasStarted ? (
            /* Intro Launcher Screen */
            <motion.div
              key="intro-screen"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.4 }}
              className="bg-[#0b0618]/86 text-center max-w-lg w-full mx-auto p-8 md:p-10 rounded-3xl border border-white/15 select-none shadow-2xl relative overflow-hidden"
              id="intro-card"
            >
              {/* Back ambient globe ring */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

              <span className="inline-block p-4 rounded-full bg-white/5 border border-white/10 text-purple-300 mb-6">
                <Rocket className="w-8 h-8 animate-bounce" />
              </span>

              <h2 className="font-display text-4xl font-extrabold text-white tracking-tight mb-3">
                Accretion Engine
              </h2>
              
              <p className="text-sm text-purple-200/80 leading-relaxed mb-6 max-w-sm mx-auto">
                Merge 3D worlds inside the gravity vessel across {TOTAL_LEVELS} escalating cosmic stages to forge stars, pulsars, and singularities.
              </p>

              {/* Mode Selector: Classic / Zen / 3-Min Blitz */}
              <div className="grid grid-cols-3 gap-2 mb-6" role="radiogroup" aria-label="Game mode">
                {([
                  { id: "classic", label: "Classic", sub: "4s limit", icon: Sparkles, accent: "border-purple-400 bg-purple-600/25 text-white" },
                  { id: "zen", label: "Zen", sub: "No fail", icon: InfinityIcon, accent: "border-emerald-400 bg-emerald-600/25 text-emerald-100" },
                  { id: "blitz", label: "Blitz", sub: "3:00 rush", icon: Timer, accent: "border-amber-400 bg-amber-600/25 text-amber-100" },
                ] as const).map((m) => {
                  const Icon = m.icon;
                  const active = gameMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      id={`mode-select-${m.id}`}
                      onClick={() => setGameMode(m.id)}
                      className={`p-3 rounded-2xl border text-center transition-all active:scale-95 flex flex-col items-center gap-1 ${
                        active
                          ? m.accent
                          : "border-white/10 bg-white/5 text-purple-200/75 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="font-display text-xs font-bold leading-none">{m.label}</span>
                      <span className="text-[9px] font-mono opacity-75 leading-none">{m.sub}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={() => handleStartGame(gameMode)}
                  id="btn-mission-start"
                  className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-purple-600 via-indigo-600 to-indigo-700 hover:from-purple-500 hover:to-indigo-500 text-white font-display font-medium rounded-2xl text-base shadow-xl shadow-purple-600/20 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <Play className="w-5 h-5 fill-current" />
                  {hasAutosave ? `New ${gameMode === "blitz" ? "Blitz" : gameMode === "zen" ? "Zen" : "Classic"}` : `Play ${gameMode === "blitz" ? "Blitz" : gameMode === "zen" ? "Zen" : "Classic"}`}
                </button>

                {hasAutosave && autosaveInfo && (
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={handleRestoreAutosave}
                      id="btn-resume-saved-run"
                      className="flex-1 sm:flex-none px-6 py-4 bg-emerald-600/25 hover:bg-emerald-600/35 border border-emerald-400/40 text-emerald-100 font-display font-medium rounded-2xl text-base active:scale-95 transition-all flex items-center justify-center gap-2"
                    >
                      <History className="w-4 h-4 text-emerald-300" />
                      Resume ({autosaveInfo.score.toLocaleString()})
                    </button>
                    <button
                      onClick={clearAutosave}
                      title="Discard saved run"
                      className="p-4 bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/30 text-slate-400 hover:text-rose-300 rounded-2xl transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-8 flex flex-col items-center justify-center gap-3.5 text-xs text-white/55 font-mono">
                <button
                  onClick={() => setIsHighScoresOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-amber-200 text-xs rounded-xl border border-amber-500/20 transition-all duration-200 active:scale-95"
                  id="intro-high-scores-btn"
                >
                  <Trophy className="w-4 h-4 text-amber-400" />
                  VIEW HIGH SCORES
                </button>
                <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] opacity-75">
                  <span>AIM: Hover or Arrows</span>
                  <span>•</span>
                  <span>DROP: Click or Space</span>
                  <span>•</span>
                  <span>SWAP: C</span>
                </div>
              </div>
            </motion.div>
          ) : (
            /* Active Game Field */
            <motion.div
              key="active-game-board"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
              id="active-board"
            >
              
              {/* LEFT/CENTER COLUMN: THE COSMIC JAR (GAME CANVAS) */}
              <div className="col-span-1 lg:col-span-7 flex flex-col items-center">
                {/* Compact Sticky Mobile Mini-HUD (lg:hidden) */}
                <div
                  className="lg:hidden sticky top-2 z-40 w-full mb-2 glass-panel rounded-2xl px-2.5 py-2 border border-white/15 bg-[#0a0616]/96 shadow-xl flex items-center justify-between gap-2"
                  style={{ maxWidth: "min(680px, calc(84vh * 460 / 680))" }}
                  id="mobile-sticky-hud"
                >
                  <div className="min-w-0">
                    <div className="text-[9px] font-mono tracking-wider text-purple-300/90 uppercase flex items-center gap-1.5">
                      <span>
                        {gameMode === "blitz"
                          ? `${Math.floor(Math.ceil(blitzTimeLeftMs / 1000) / 60)}:${(Math.ceil(blitzTimeLeftMs / 1000) % 60).toString().padStart(2, "0")}`
                          : gameMode === "zen"
                            ? "ZEN"
                            : "SCORE"}
                      </span>
                      <span style={{ color: currentStage.accentColor }}>
                        L{currentStage.stage}/{TOTAL_LEVELS}
                      </span>
                    </div>
                    <div className="font-display text-base font-bold text-white leading-tight tabular-nums truncate">
                      {stats.score.toLocaleString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={handleSwapSphere}
                      disabled={!(canSwap && !dropCooldown && isHolding && !isReplaying && !isPaused)}
                      className="flex items-center gap-1 px-2 py-1 rounded-xl bg-cyan-950/50 border border-cyan-400/30 disabled:opacity-50"
                      title="Swap hold sphere"
                    >
                      <ArrowLeftRight className="w-3 h-3 text-cyan-300" />
                      <span
                        className="w-5 h-5 rounded-full border border-white/25 flex items-center justify-center text-[8px] font-mono font-bold text-white"
                        style={
                          holdLevel !== null
                            ? {
                                background: `radial-gradient(circle at 30% 30%, ${getCelestialConfig(holdLevel).gradientStart}, ${getCelestialConfig(holdLevel).gradientEnd})`,
                              }
                            : { background: "rgba(255,255,255,0.08)" }
                        }
                      >
                        {holdLevel !== null ? holdLevel : "-"}
                      </span>
                    </button>

                    <div
                      className="w-7 h-7 rounded-full border border-white/25 flex items-center justify-center text-[9px] font-mono font-bold text-white"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, ${getCelestialConfig(nextHeldLevel).gradientStart}, ${getCelestialConfig(nextHeldLevel).gradientEnd})`,
                      }}
                      title={`Next: ${getCelestialConfig(nextHeldLevel).name}`}
                    >
                      {nextHeldLevel}
                    </div>

                    <button
                      onClick={triggerGravityShake}
                      disabled={shakeCooldown > 0 || isPaused || isReplaying}
                      className={`p-2 rounded-xl border transition-all ${
                        shakeCooldown === 0 && !isPaused && !isReplaying
                          ? stats.timeRemainingBeforeGameOver < GAME_OVER_TIME_LIMIT
                            ? "bg-rose-600/40 border-rose-400 text-rose-100 animate-pulse"
                            : "bg-amber-950/40 border-amber-400/40 text-amber-300"
                          : "bg-white/5 border-white/10 text-slate-500"
                      }`}
                      title="Gravity Shake"
                    >
                      <Zap className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={togglePause}
                      className="p-2 rounded-xl border border-white/15 bg-white/5 text-purple-200"
                      title={isPaused ? "Resume" : "Pause"}
                    >
                      {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                
                {/* Orbital Advice Banner (Subtle context advice for first 30s) */}
                {adviceElapsedSeconds <= 30 && !stats.isGameOver && !isReplaying && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="w-full mb-2 bg-[#160c30]/94 border border-purple-500/30 rounded-xl p-2 px-3.5 flex items-center justify-between text-xs text-purple-200 font-mono shadow-md"
                    style={{ maxWidth: "min(680px, calc(84vh * 460 / 680))" }}
                    id="orbital-advice-banner"
                  >
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-purple-300 animate-pulse shrink-0" />
                      <span className="text-[11px] font-mono text-purple-100 truncate">
                        {stats.timeRemainingBeforeGameOver < 3500
                          ? "Danger zone active! Use Rescue Shake to settle the stack."
                          : heatMeter > 50
                          ? "High heat! Keep landing fast merges for 2.0x score boost."
                          : highestLevelMerged >= 3
                          ? "Press [C] to hold a sphere for a bigger combo later!"
                          : "Move to aim, click or press Space to drop, [C] to swap."}
                      </span>
                    </div>
                    <span className="text-[9px] font-mono text-purple-300/60 shrink-0 ml-2">
                      {30 - adviceElapsedSeconds}s
                    </span>
                  </motion.div>
                )}

                {/* Replay Mode Top Banner Overlay */}
                {isReplaying && (
                  <div
                    className="w-full mb-2 bg-indigo-950/90 border border-indigo-400/50 rounded-xl p-2.5 px-4 flex items-center justify-between gap-2 text-xs text-indigo-200 font-mono shadow-xl relative z-30"
                    style={{ maxWidth: "min(680px, calc(84vh * 460 / 680))" }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Disc className={`w-4 h-4 text-indigo-300 shrink-0 ${replayCompleted ? "" : "animate-spin"}`} />
                      <span className="font-bold text-white tracking-wider truncate">
                        {replayCompleted ? "REPLAY FINISHED" : "REPLAY IN PROGRESS"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {replayCompleted && (
                        <button
                          onClick={startReplay}
                          className="px-3 py-1 bg-indigo-500/30 border border-indigo-400/50 text-indigo-100 hover:bg-indigo-500/50 rounded-lg text-[10px] font-bold transition-all"
                        >
                          WATCH AGAIN
                        </button>
                      )}
                      <button
                        onClick={stopReplay}
                        className="px-3 py-1 bg-rose-600/30 border border-rose-500/50 text-rose-300 hover:bg-rose-600/50 hover:text-white rounded-lg text-[10px] font-bold transition-all"
                      >
                        EXIT REPLAY
                      </button>
                    </div>
                  </div>
                )}

                {noPossibleMoves && !stats.isGameOver && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="w-full mb-3 bg-amber-500/15 border border-amber-500/30 rounded-xl p-3 px-4 flex items-center justify-between text-xs text-amber-200 font-mono shadow-lg shadow-amber-500/5 relative overflow-hidden"
                    style={{ maxWidth: "min(680px, calc(84vh * 460 / 680))" }}
                    id="no-moves-warning"
                  >
                    <div className="absolute inset-0 bg-amber-500/5 animate-pulse pointer-events-none" />
                    <span className="flex items-center gap-2 relative z-10">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 animate-bounce" />
                      <span>NO IMMEDIATE MERGES POSSIBLE</span>
                    </span>
                    <span className="text-[10px] bg-amber-500 text-black px-1.5 py-0.5 rounded font-bold tracking-tight animate-pulse relative z-10">
                      TRY 'SHAKE' / 'CLEAR'
                    </span>
                  </motion.div>
                )}

                {/* Physical Jar Frame */}
                <div 
                  className="w-full relative jar-container overflow-hidden select-none flex flex-col"
                  style={{ maxWidth: "min(680px, calc(84vh * 460 / 680))" }}
                  id="cosmic-jar-wrapper"
                >
                  {/* Top-Right Floating Recent Merge Combos HUD Overlay & Heat Gauge */}
                  <div className="absolute top-3 right-5 z-30 flex flex-col gap-1.5 pointer-events-none items-end max-w-[180px]">
                    <AnimatePresence>
                      {recentCombos.map((combo) => (
                        <motion.div
                          key={combo.id}
                          initial={{ opacity: 0, x: 20, scale: 0.85 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -10, scale: 0.8 }}
                          transition={{ type: "spring", damping: 22, stiffness: 320 }}
                          className="glass-panel px-3 py-1.5 rounded-xl border border-amber-500/40 bg-slate-950/85 text-amber-300 shadow-xl shadow-amber-500/10 flex items-center gap-2 w-full"
                        >
                          <Flame className="w-3.5 h-3.5 text-amber-400 animate-bounce shrink-0" />
                          <div className="flex flex-col text-right flex-1 min-w-0">
                            <span className="font-display text-[11px] font-bold text-amber-300 leading-none truncate">
                              {combo.count}x COMBO STREAK!
                            </span>
                            <span className="font-mono text-[9px] text-amber-200/80 leading-tight mt-0.5 truncate">
                              +{combo.scoreGain} pts ({combo.levelName})
                            </span>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {/* Growing Heat Meter UI Gauge */}
                    <div className="w-full glass-panel p-2 rounded-xl border border-amber-500/30 bg-slate-950/80 flex flex-col gap-1 mt-0.5 shadow-lg shadow-black/50 pointer-events-auto">
                      <div className="flex items-center justify-between text-[10px] font-mono leading-none">
                        <span className="flex items-center gap-1 text-amber-300 font-bold">
                          <Flame className={`w-3 h-3 ${heatMeter >= 100 ? "text-rose-500 animate-bounce" : "text-amber-400"}`} />
                          HYPER-HEAT
                        </span>
                        <span className={heatMeter >= 100 ? "text-rose-400 font-bold animate-pulse text-[9px]" : "text-amber-200/80 text-[9px]"}>
                          {heatMeter >= 100 ? "MAX 2.0x!" : `${Math.round(heatMeter)}%`}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/10 relative">
                        <div
                          className={`h-full transition-all duration-150 rounded-full ${
                            heatMeter >= 100
                              ? "bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 animate-pulse"
                              : "bg-gradient-to-r from-purple-500 via-indigo-400 to-amber-400"
                          }`}
                          style={{ width: `${heatMeter}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Solar Flare Active Banner & Warm Orange Tint Overlay */}
                  {solarFlareActive && (
                    <div className="absolute inset-0 border-2 border-amber-500/60 bg-amber-500/10 pointer-events-none rounded-2xl z-20 animate-pulse shadow-[0_0_50px_rgba(245,158,11,0.25)]">
                      <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 font-mono font-extrabold text-[10px] px-3 py-1 rounded-full shadow-lg flex items-center gap-1.5 animate-bounce uppercase tracking-wider">
                        <Zap className="w-3.5 h-3.5 fill-slate-950" />
                        SOLAR FLARE: GRAVITY 2.5X!
                      </div>
                    </div>
                  )}
                  
                  {/* Warning Danger Zone pulse backdrop indicator */}
                  {stats.timeRemainingBeforeGameOver < GAME_OVER_TIME_LIMIT && (
                    <div 
                      className="absolute inset-0 bg-rose-950/20 pointer-events-none transition-opacity duration-300"
                      style={{
                        opacity: 0.2 + (Math.sin(Date.now() * 0.015) * 0.15),
                        boxShadow: "inset 0 0 100px rgba(244, 63, 94, 0.35)"
                      }}
                    />
                  )}

                  {/* Top Launch Guide Bar */}
                  <div className="absolute top-0 inset-x-0 h-[60px] bg-gradient-to-b from-black/40 to-transparent flex items-center justify-center text-[10px] letter font-mono text-violet-500 tracking-wider pointer-events-none uppercase">
                    Launch Corridor limit 70km
                  </div>

                  {/* 3D PBR WebGL Viewport (Hover/Arrows to aim, Click/Space to drop, Touch drag-and-release) */}
                  <CosmicScene3D
                    bodiesRef={bodiesRef}
                    particlesRef={particlesRef}
                    floatingTextsRef={floatingTextsRef}
                    shockwavesRef={shockwavesRef}
                    hazardsRef={hazardsRef}
                    previewXRef={previewXRef}
                    currentHeldLevelRef={currentHeldLevelRef}
                    isHoldingRef={isHoldingRef}
                    isPausedRef={isPausedRef}
                    isReplayingRef={isReplayingRef}
                    solarFlareActiveRef={solarFlareActiveRef}
                    blackHoleEventRef={blackHoleEventRef}
                    cameraPanRef={cameraPanRef}
                    canvasShakeRef={canvasShakeRef}
                    dangerRescueFlashRef={dangerRescueFlashRef}
                    particleAestheticRef={particleAestheticRef}
                    timeRemainingRef={timeRemainingRef}
                    stageAccentColorRef={stageAccentColorRef}
                    onPointerMoveX={handleMoveAction}
                    onDropRelease={handleDropRelease}
                  />

                  {/* Warning pulse bar at absolute base of jar */}
                  {stats.timeRemainingBeforeGameOver < GAME_OVER_TIME_LIMIT && (
                    <div className="bg-rose-950 border-t border-rose-800 p-2.5 px-4 text-center flex items-center justify-center gap-2 text-rose-300 font-mono text-xs relative z-20 animate-pulse">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      GRAVITY ANOMALY: {Math.ceil(stats.timeRemainingBeforeGameOver / 1000)}s BEFORE IMPLOSION!
                    </div>
                  )}

                  {/* Pause Overlay Panel (no backdrop-blur over WebGL) */}
                  <AnimatePresence>
                    {isPaused && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-[#05020d]/82 z-30 flex flex-col items-center justify-center p-6 text-center"
                      >
                        <motion.div
                          initial={{ scale: 0.9, y: 15 }}
                          animate={{ scale: 1, y: 0 }}
                          exit={{ scale: 0.9, y: 15 }}
                          transition={{ type: "spring", damping: 25, stiffness: 350 }}
                          className="glass-panel p-6 rounded-2xl max-w-sm w-full flex flex-col items-center justify-center border border-violet-500/30 bg-slate-950/80 shadow-2xl shadow-violet-500/10"
                        >
                          <div className="w-14 h-14 rounded-full bg-violet-500/15 border border-violet-500/30 flex items-center justify-center mb-4 text-violet-400 animate-pulse">
                            <Pause className="w-6 h-6" />
                          </div>
                          
                          <h3 className="text-lg font-display font-bold text-white tracking-tight">NEBULA SIMULATION SUSPENDED</h3>
                          <p className="text-xs text-purple-200 mt-2 font-mono leading-relaxed">
                            Physical state coordinates have been securely frozen in local spacetime.
                          </p>

                          <div className="mt-5 w-full flex flex-col gap-2">
                            <button
                              onClick={() => {
                                setConfirmPauseRestart(false);
                                setIsPaused(false);
                              }}
                              className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-mono py-3 rounded-xl border border-violet-400/20 flex items-center justify-center gap-2 font-bold tracking-wider transition-all duration-200 shadow-lg shadow-violet-500/20 active:scale-95"
                            >
                              <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                              RESUME SIMULATION
                            </button>

                            {confirmPauseRestart ? (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => setConfirmPauseRestart(false)}
                                  className="flex-1 bg-white/5 hover:bg-white/10 text-purple-200 text-xs font-mono py-2.5 rounded-xl border border-white/10"
                                >
                                  KEEP RUN
                                </button>
                                <button
                                  onClick={restartGame}
                                  className="flex-1 bg-rose-600 hover:bg-rose-500 text-white text-xs font-mono font-bold py-2.5 rounded-xl"
                                >
                                  RESTART
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  if (stats.score > 500) {
                                    setConfirmPauseRestart(true);
                                  } else {
                                    restartGame();
                                  }
                                }}
                                className="w-full bg-white/5 hover:bg-white/10 text-purple-200 hover:text-white text-xs font-mono py-2.5 rounded-xl border border-white/5 transition-all duration-150 active:scale-95"
                              >
                                ABANDON &amp; RESTART
                              </button>
                            )}

                            <button
                              onClick={handleReturnToModes}
                              className="w-full bg-transparent hover:bg-white/5 text-purple-300/80 hover:text-white text-[11px] font-mono py-2 rounded-xl border border-white/5 transition-all"
                            >
                              SWITCH MODE
                            </button>
                          </div>

                          <div className="mt-4 text-[9px] font-mono text-purple-400/60 uppercase tracking-widest">
                            Press ESC or P to Resume
                          </div>
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Sub-label controls hint */}
                <p className="text-[10px] font-mono text-violet-400/80 mt-3 text-center tracking-wide">
                  HOVER OR ARROWS TO AIM · CLICK OR SPACE TO DROP · [C] TO SWAP · [P] PAUSE
                </p>
              </div>

              {/* RIGHT COLUMN: COMPACT HUD & TABBED SIDE PANEL */}
              <div className="col-span-1 lg:col-span-5 flex flex-col gap-4">
                {/* Core Dashboard */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.1, ease: "easeOut" }}
                >
                  <ScoreBoard
                    stats={stats}
                    gameMode={gameMode}
                    blitzTimeLeftMs={blitzTimeLeftMs}
                    currentStage={currentStage}
                    nextStage={nextStage}
                    nextBodyLevel={nextHeldLevel}
                    holdBodyLevel={holdLevel}
                    canSwap={canSwap && !dropCooldown && isHolding && !isReplaying && !isPaused}
                    onSwap={handleSwapSphere}
                    shakeCooldown={shakeCooldown}
                    canShake={shakeCooldown === 0 && !isReplaying}
                    isDangerActive={stats.timeRemainingBeforeGameOver < GAME_OVER_TIME_LIMIT}
                    onShake={triggerGravityShake}
                    onRestart={restartGame}
                    volume={volume}
                    onVolumeChange={handleVolumeChange}
                    onOpenHelp={() => setIsHelpOpen(true)}
                    initialHighScore={initialHighScoreRef.current}
                    isPaused={isPaused}
                    onTogglePause={togglePause}
                    onOpenSettings={() => setIsSettingsOpen(true)}
                    consecutiveDays={consecutiveDays}
                    streakBonusPercent={streakBonusPercent}
                    musicTrackName={MUSIC_TRACK_NAMES[musicTrack] || MUSIC_TRACK_NAMES[0]}
                    isMusicMuted={isMusicMuted}
                    onSkipTrack={handleSkipTrack}
                  />
                </motion.div>

                {/* Tabbed Mission / Fusion Cycle Panel */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.2, ease: "easeOut" }}
                  className="flex flex-col gap-2.5 flex-1 min-h-[260px]"
                >
                  <div className="flex bg-black/40 border border-white/10 rounded-xl p-1 gap-1" role="tablist">
                    <button
                      role="tab"
                      aria-selected={sidebarTab === "mission"}
                      onClick={() => setSidebarTab("mission")}
                      id="tab-mission-btn"
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-mono font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                        sidebarTab === "mission"
                          ? "bg-amber-500/20 text-amber-200 border border-amber-400/30 shadow-sm"
                          : "text-slate-400 hover:text-white border border-transparent"
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      MISSIONS
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-emerald-300">
                        {dailyMissions.filter(m => m.isCompleted).length}/{dailyMissions.length || 3}
                      </span>
                    </button>
                    <button
                      role="tab"
                      aria-selected={sidebarTab === "cycle"}
                      onClick={() => setSidebarTab("cycle")}
                      id="tab-cycle-btn"
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-mono font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                        sidebarTab === "cycle"
                          ? "bg-violet-500/25 text-violet-100 border border-violet-400/30 shadow-sm"
                          : "text-slate-400 hover:text-white border border-transparent"
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      CYCLE
                    </button>
                  </div>

                  <div className="flex-1 min-h-0">
                    {sidebarTab === "mission" ? (
                      <DailyMissionCard missions={dailyMissions} />
                    ) : (
                      <ProgressionLegend
                        highestLevelMerged={Math.max(discoveredMaxLevel, highestLevelMerged)}
                        highlightedLevel={highlightedInspectLevel}
                        onSelectLevel={(level) => setHighlightedInspectLevel(level)}
                      />
                    )}
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modal How to Play Info Rules */}
        <HowToPlay
          isOpen={isHelpOpen}
          onClose={() => setIsHelpOpen(false)}
          highestLevelMerged={Math.max(discoveredMaxLevel, highestLevelMerged)}
        />

        {/* Modal High Scores and Achievements History */}
        <HighScoresModal
          isOpen={isHighScoresOpen}
          onClose={() => setIsHighScoresOpen(false)}
        />

        {/* Quantum Settings Modal */}
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          particleAesthetic={particleAesthetic}
          onParticleAestheticChange={handleParticleAestheticChange}
          musicTrack={musicTrack}
          onMusicTrackChange={handleMusicTrackChange}
          musicVolume={musicVolume}
          onMusicVolumeChange={handleMusicVolumeChange}
          isMusicMuted={isMusicMuted}
          onToggleMusicMute={handleToggleMusicMute}
          autoCycleMusic={autoCycleMusic}
          onToggleAutoCycleMusic={handleToggleAutoCycleMusic}
          onOpenSoundboard={() => setIsSoundboardOpen(true)}
        />

        {/* Dedicated Cosmic Soundboard Preview Modal */}
        <CosmicSoundboardModal
          isOpen={isSoundboardOpen}
          onClose={() => setIsSoundboardOpen(false)}
          activeMusicTrack={musicTrack}
          onApplyMusicTrack={handleMusicTrackChange}
        />

        {/* Toast Notification Layer (Milestones) */}
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 pointer-events-none max-w-sm w-full p-4 md:p-0" id="cosmic-toasts-container">
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 50, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 50, y: -10, scale: 0.95 }}
                transition={{ type: "spring", damping: 18, stiffness: 220 }}
                className="pointer-events-auto bg-[#0c0818]/96 border border-purple-500/40 p-4 rounded-xl shadow-2xl flex items-start gap-3.5 relative overflow-hidden"
              >
                {/* Background ambient glow inside toast */}
                <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
                
                <div className="w-10 h-10 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center shrink-0">
                  {toast.icon === "Sparkles" && <Sparkles className="w-5 h-5 text-amber-400" />}
                  {toast.icon === "Zap" && <Zap className="w-5 h-5 text-indigo-400" />}
                  {toast.icon === "Shield" && <Shield className="w-5 h-5 text-emerald-400" />}
                  {toast.icon === "Award" && <Award className="w-5 h-5 text-violet-400" />}
                  {toast.icon === "Globe" && <Globe className="w-5 h-5 text-cyan-400" />}
                  {toast.icon === "Activity" && <Activity className="w-5 h-5 text-pink-400" />}
                  {toast.icon === "Trophy" && <Trophy className="w-5 h-5 text-amber-400" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold tracking-wider text-purple-400">MILESTONE ACHIEVED</span>
                    <button
                      onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                      className="text-purple-300 hover:text-white p-0.5 rounded-full hover:bg-white/5 transition-colors"
                      title="Dismiss Toast"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h4 className="text-[13px] font-bold font-display text-white mt-1 leading-tight">{toast.title}</h4>
                  <p className="text-xs text-purple-200/80 leading-normal mt-1">{toast.description}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Game Over Shockwave Backdrop Dialog Overlay */}
        <AnimatePresence>
          {stats.isGameOver && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              id="gameover-overlay"
              className="fixed inset-0 bg-black/88 flex items-center justify-center z-50 p-4 overflow-hidden"
            >
              {/* Subtle animated expanding/collapsing radial gradient simulating final implosion */}
              <motion.div
                initial={{ scale: 3.0, opacity: 0.15 }}
                animate={{ 
                  scale: [3.0, 0.1, 3.5, 2.0], 
                  opacity: [0.15, 0.9, 0.0, 0.15] 
                }}
                transition={{ 
                  duration: 5.0, 
                  repeat: Infinity, 
                  ease: "easeOut",
                  times: [0, 0.4, 0.65, 1.0]
                }}
                className="absolute inset-0 pointer-events-none mix-blend-screen flex items-center justify-center"
              >
                <div 
                  className="w-[100vw] h-[100vw] max-w-[1200px] max-h-[1200px] rounded-full blur-3xl"
                  style={{
                    background: "radial-gradient(circle, rgba(244, 63, 94, 0.45) 0%, rgba(139, 92, 246, 0.2) 45%, transparent 70%)"
                  }}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                transition={{ type: "spring", damping: 25, stiffness: 350 }}
                className="glass-panel max-w-md w-full p-8 rounded-3xl border-rose-500/40 text-center select-none relative overflow-hidden"
              >
                {/* Red radial flash behind */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />

                <span className="inline-block p-4 rounded-full bg-rose-950/50 border border-rose-900/50 text-rose-400 mb-5">
                  <AlertTriangle className="w-8 h-8 animate-bounce" />
                </span>

                <h3 className="font-display text-3xl font-extrabold text-white tracking-tight mb-2">
                  {gameOverReason === "time" ? "Time's Up!" : "Gravity Collapse"}
                </h3>
                <p className={`text-xs font-mono tracking-wider uppercase mb-6 ${
                  gameOverReason === "time" ? "text-amber-300" : "text-rose-400"
                }`}>
                  {gameOverReason === "time" ? "3-Minute Blitz Complete" : "Event horizon reached"}
                </p>

                <div className="bg-black/40 border border-violet-950 rounded-2xl p-5 mb-6 space-y-3">
                  <div className="flex justify-between items-center text-xs text-violet-400 font-mono">
                    <span>FINAL SCORE</span>
                    <span className="font-bold text-white text-sm">{stats.score.toLocaleString()}</span>
                  </div>
                  <div className="border-t border-violet-950/60 pt-2.5 flex justify-between items-center text-xs text-violet-400 font-mono">
                    <span>ALL-TIME BEST</span>
                    <span className="font-bold text-yellow-300 text-sm">{stats.highScore.toLocaleString()}</span>
                  </div>
                  <div className="border-t border-violet-950/60 pt-2.5 flex justify-between items-center text-xs text-violet-400 font-mono">
                    <span>STAGE REACHED</span>
                    <span className="font-bold text-cyan-300 text-sm">
                      {currentStage.stage}/{TOTAL_LEVELS} · {currentStage.sector}
                    </span>
                  </div>
                  <div className="border-t border-violet-950/60 pt-2.5 flex justify-between items-center text-xs text-violet-400 font-mono">
                    <span>TOTAL MERGES</span>
                    <span className="font-bold text-indigo-300 text-sm">{stats.mergesCount}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    {(lastRunDrops.length > 0 || recordedDropsRef.current.length > 0) && (
                      <button
                        onClick={startReplay}
                        id="replay-last-run-btn"
                        className="flex-1 py-3.5 px-4 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 text-indigo-200 hover:text-white rounded-xl font-display font-medium text-sm transition-all duration-200 flex items-center justify-center gap-2"
                      >
                        <Play className="w-4 h-4 text-indigo-300 fill-indigo-300" />
                        Replay Run
                      </button>
                    )}
                    <button
                      onClick={restartGame}
                      id="restart-from-gameover-btn"
                      className="flex-1 py-3.5 px-4 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:bg-violet-700 text-white rounded-xl font-display font-medium text-sm transition-all duration-200 shadow-lg shadow-violet-600/10 flex items-center justify-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Play Again
                    </button>
                  </div>
                  <button
                    onClick={handleReturnToModes}
                    className="w-full py-2.5 px-4 bg-white/5 hover:bg-white/10 text-purple-200 hover:text-white rounded-xl font-mono text-xs border border-white/10 transition-all"
                  >
                    Switch Mode
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
