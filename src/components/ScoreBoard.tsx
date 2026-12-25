import React from "react";
import { DifficultyStage, GameMode, GameStats } from "../types";
import { Trophy, Flame, Zap, RefreshCw, Volume2, VolumeX, HelpCircle, Pause, Play, Settings, ArrowLeftRight, Music, SkipForward, Timer, Infinity as InfinityIcon, Sparkles, Layers } from "lucide-react";
import { getCelestialConfig, TOTAL_LEVELS } from "../constants";

interface ScoreBoardProps {
  stats: GameStats;
  gameMode: GameMode;
  blitzTimeLeftMs: number;
  currentStage: DifficultyStage;
  nextStage: DifficultyStage | null;
  nextBodyLevel: number;
  holdBodyLevel: number | null;
  canSwap: boolean;
  onSwap: () => void;
  shakeCooldown: number;
  canShake: boolean;
  isDangerActive: boolean;
  onShake: () => void;
  onRestart: () => void;
  volume: number;
  onVolumeChange: (vol: number) => void;
  onOpenHelp: () => void;
  initialHighScore: number;
  isPaused: boolean;
  onTogglePause: () => void;
  onOpenSettings: () => void;
  consecutiveDays: number;
  streakBonusPercent: number;
  musicTrackName: string;
  isMusicMuted: boolean;
  onSkipTrack: () => void;
}

export const ScoreBoard: React.FC<ScoreBoardProps> = ({
  stats,
  gameMode,
  blitzTimeLeftMs,
  currentStage,
  nextStage,
  nextBodyLevel,
  holdBodyLevel,
  canSwap,
  onSwap,
  shakeCooldown,
  canShake,
  isDangerActive,
  onShake,
  onRestart,
  volume,
  onVolumeChange,
  onOpenHelp,
  initialHighScore,
  isPaused,
  onTogglePause,
  onOpenSettings,
  consecutiveDays,
  streakBonusPercent,
  musicTrackName,
  isMusicMuted,
  onSkipTrack,
}) => {
  const nextBody = getCelestialConfig(nextBodyLevel);
  const holdBody = holdBodyLevel !== null ? getCelestialConfig(holdBodyLevel) : null;
  const stageSpan = nextStage ? Math.max(1, nextStage.targetScore - currentStage.targetScore) : 1;
  const stagePct = nextStage
    ? Math.max(0, Math.min(100, ((stats.score - currentStage.targetScore) / stageSpan) * 100))
    : 100;

  const isNewRecord = stats.score > initialHighScore && stats.score > 0;
  const [confirmRestart, setConfirmRestart] = React.useState(false);

  React.useEffect(() => {
    if (!confirmRestart) return;
    const t = window.setTimeout(() => setConfirmRestart(false), 4500);
    return () => window.clearTimeout(t);
  }, [confirmRestart]);

  React.useEffect(() => {
    if (stats.isGameOver) setConfirmRestart(false);
  }, [stats.isGameOver]);

  const handleResetClick = () => {
    if (stats.score > 500 && !stats.isGameOver) {
      setConfirmRestart(true);
      return;
    }
    setConfirmRestart(false);
    onRestart();
  };

  const formatBlitzTime = (ms: number) => {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const [prevVolume, setPrevVolume] = React.useState(0.4);
  const handleIconClick = () => {
    if (volume > 0) {
      setPrevVolume(volume);
      onVolumeChange(0);
    } else {
      onVolumeChange(prevVolume > 0 ? prevVolume : 0.4);
    }
  };

  const renderSphere = (level: number | null, sizeScale = 0.8) => {
    if (level === null) {
      return (
        <div className="w-9 h-9 rounded-full border border-dashed border-purple-400/35 flex items-center justify-center text-[9px] font-mono text-purple-300/60">
          EMPTY
        </div>
      );
    }
    const cfg = getCelestialConfig(level);
    const dim = Math.max(20, Math.min(40, cfg.radius * sizeScale));
    return (
      <div
        className="rounded-full shadow-lg relative transition-transform duration-300"
        style={{
          width: `${dim}px`,
          height: `${dim}px`,
          background: `radial-gradient(circle at 30% 30%, ${cfg.gradientStart}, ${cfg.gradientEnd})`,
          boxShadow: `0 0 12px ${cfg.glowColor}, inset -2px -2px 5px rgba(0,0,0,0.4)`,
        }}
      >
        {cfg.clouds && (
          <div className="absolute inset-0 rounded-full opacity-35 bg-[radial-gradient(circle_at_70%_70%,#ffffff_10%,transparent_50%)]" />
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3 w-full select-none" id="scoreboard-hud">
      {/* Mode Status Strip */}
      <div className={`flex items-center justify-between px-3 py-1.5 rounded-xl border text-[10px] font-mono ${
        gameMode === "blitz"
          ? blitzTimeLeftMs <= 30000
            ? "bg-rose-950/50 border-rose-400/50 text-rose-200 animate-pulse"
            : "bg-amber-950/35 border-amber-400/35 text-amber-200"
          : gameMode === "zen"
            ? "bg-emerald-950/35 border-emerald-400/35 text-emerald-200"
            : "bg-white/5 border-white/10 text-purple-200"
      }`}>
        <span className="flex items-center gap-1.5 font-bold tracking-wider uppercase">
          {gameMode === "blitz" && <Timer className="w-3.5 h-3.5" />}
          {gameMode === "zen" && <InfinityIcon className="w-3.5 h-3.5" />}
          {gameMode === "classic" && <Sparkles className="w-3.5 h-3.5 text-purple-300" />}
          {gameMode === "blitz" ? "3-Min Blitz" : gameMode === "zen" ? "Zen Mode" : "Classic Mode"}
        </span>
        {gameMode === "blitz" ? (
          <span className="font-bold text-xs tabular-nums tracking-wider">
            {formatBlitzTime(blitzTimeLeftMs)}
          </span>
        ) : (
          <span className="opacity-75">
            {gameMode === "zen" ? "No game over" : "4s danger line"}
          </span>
        )}
      </div>

      {/* 55-Level Escalating Difficulty Stage Strip */}
      <div
        className={`px-3 py-2 rounded-xl border flex flex-col gap-1.5 transition-colors ${
          currentStage.isChallenge
            ? "border-amber-400/60 bg-amber-950/30"
            : "border-white/10 bg-[#120b24]/92"
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
          <span className="flex items-center gap-1.5 font-bold text-white min-w-0">
            <Layers className="w-3.5 h-3.5 shrink-0" style={{ color: currentStage.accentColor }} />
            <span className="truncate">
              LVL {currentStage.stage}/{TOTAL_LEVELS} · {currentStage.sector}
            </span>
            {currentStage.isChallenge && (
              <span className="text-[8px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-amber-400 text-black shrink-0">
                BOSS
              </span>
            )}
          </span>
          <span className="text-[10px] font-mono font-bold shrink-0" style={{ color: currentStage.accentColor }}>
            {currentStage.scoreMultiplier.toFixed(2)}x · {(currentStage.gravity / 0.28).toFixed(2)}G
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-black/50 overflow-hidden border border-white/10">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${stagePct}%`,
              backgroundColor: currentStage.accentColor,
            }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-[9px] font-mono text-purple-200/75">
          <span className="truncate">
            Drop 0–{currentStage.maxDropLevel}
            {currentStage.hazardType === "debris"
              ? " · Debris"
              : currentStage.hazardType === "gravity_well"
                ? " · Grav Well"
                : ""}
          </span>
          <span className="shrink-0 tabular-nums">
            {nextStage ? `Next: ${nextStage.targetScore.toLocaleString()}` : "MAX STAGE"}
          </span>
        </div>
      </div>

      {/* Top Banner (Score & HighScore) */}
      <div className="grid grid-cols-2 gap-3">
        {/* Score Card */}
        <div className={`glass-panel p-3.5 rounded-2xl relative overflow-hidden flex flex-col justify-between transition-all duration-500 ${
          isNewRecord
            ? "border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.25)] bg-amber-950/20"
            : ""
        }`}>
          <div className="text-[10px] font-mono text-purple-300/80 flex items-center justify-between gap-1 w-full">
            <span className="flex items-center gap-1">
              <Flame className={`w-3.5 h-3.5 ${isNewRecord ? "text-amber-500 animate-bounce" : "text-amber-400"}`} />
              SCORE
            </span>
            {isNewRecord ? (
              <span className="text-[8px] font-mono font-bold bg-amber-500 text-black px-1.5 py-0.5 rounded tracking-tighter">
                NEW BEST
              </span>
            ) : (
              <span className="text-[9px] font-mono text-amber-300/90" title={`${consecutiveDays}-day streak bonus`}>
                {consecutiveDays}d · +{streakBonusPercent}%
              </span>
            )}
          </div>
          <div className={`text-2xl sm:text-3xl font-display font-medium tracking-tight mt-0.5 truncate transition-all duration-300 ${
            isNewRecord
              ? "text-amber-300 drop-shadow-[0_0_8px_rgba(245,158,11,0.4)]"
              : "text-white"
          }`}>
            {stats.score.toLocaleString()}
          </div>
          <div className="text-[10px] text-purple-200/80 mt-0.5 font-mono truncate">
            {stats.mergesCount} merges
          </div>
          <div className={`absolute -right-6 -bottom-6 w-16 h-16 rounded-full blur-xl pointer-events-none transition-all duration-500 ${
            isNewRecord ? "bg-amber-500/20" : "bg-purple-600/10"
          }`} />
        </div>

        {/* High Score Card */}
        <div className="glass-panel p-3.5 rounded-2xl relative overflow-hidden flex flex-col justify-between">
          <div className="text-[10px] font-mono text-purple-300/80 flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-yellow-400" />
            BEST SCORE
          </div>
          <div className="text-2xl sm:text-3xl font-display font-medium text-yellow-300 tracking-tight mt-0.5 truncate">
            {stats.highScore.toLocaleString()}
          </div>
          <div className="text-[10px] text-purple-200/80 mt-0.5 font-mono truncate">
            {stats.lastMergedName ? `Last: ${stats.lastMergedName}` : "All-time high"}
          </div>
          <div className="absolute -right-6 -bottom-6 w-16 h-16 bg-yellow-500/10 rounded-full blur-xl pointer-events-none" />
        </div>
      </div>

      {/* Hold-to-Swap & Next Sphere Row */}
      <div className="grid grid-cols-2 gap-3">
        {/* Hold Slot (Clickable Swap) */}
        <button
          onClick={onSwap}
          disabled={!canSwap || isPaused || stats.isGameOver}
          id="hold-swap-btn"
          className={`glass-panel p-3 rounded-2xl flex items-center gap-2.5 text-left transition-all duration-200 active:scale-[0.98] ${
            canSwap && !isPaused && !stats.isGameOver
              ? "hover:border-cyan-400/50 hover:bg-cyan-950/20 cursor-pointer"
              : "opacity-60 cursor-not-allowed"
          }`}
          title="Swap current sphere with reserve (Press C or Shift)"
        >
          <div className="relative w-12 h-12 rounded-xl bg-black/30 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
            {renderSphere(holdBodyLevel, 0.8)}
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[9px] font-mono text-cyan-300 tracking-wider flex items-center gap-1">
              <ArrowLeftRight className="w-3 h-3" />
              HOLD [C]
            </span>
            <span className="font-display text-xs font-bold text-white block truncate mt-0.5">
              {holdBody ? holdBody.name : "Stow sphere"}
            </span>
            <span className="text-[9px] font-mono text-purple-200/70 block">
              {holdBody ? `Lv.${holdBody.level}` : canSwap ? "Ready" : "Used"}
            </span>
          </div>
        </button>

        {/* Next Sphere Preview */}
        <div className="glass-panel p-3 rounded-2xl flex items-center gap-2.5">
          <div className="relative w-12 h-12 rounded-xl bg-black/30 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
            {renderSphere(nextBodyLevel, 0.8)}
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[9px] font-mono text-purple-300 tracking-wider block">NEXT</span>
            <span className="font-display text-xs font-bold text-white block truncate mt-0.5">
              {nextBody.name}
            </span>
            <span className="text-[9px] font-mono text-purple-200/70 block">
              Lv.{nextBody.level} · {nextBody.radius * 2}px
            </span>
          </div>
        </div>
      </div>

      {/* Control Actions Panel */}
      <div className="flex flex-col gap-2 bg-black/25 p-2 rounded-2xl border border-white/10">
        <div className="grid grid-cols-5 gap-1.5">
          {/* Gravity Shake (pulses brightly during danger rescue!) */}
          <button
            onClick={onShake}
            disabled={!canShake || isPaused}
            id="gravity-shake-btn"
            className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all duration-300 ${
              canShake && !isPaused
                ? isDangerActive
                  ? "bg-rose-600/30 border-rose-400 text-rose-100 shadow-lg shadow-rose-500/30 animate-pulse active:scale-95"
                  : "bg-amber-950/25 border-amber-500/40 text-amber-300 hover:bg-amber-900/20 hover:border-amber-400 active:scale-95"
                : "bg-white/5 border-white/10 text-slate-500 cursor-not-allowed"
            }`}
            title="Shake the jar to settle spheres"
          >
            <Zap className={`w-4 h-4 mb-1 ${canShake && !isPaused && isDangerActive ? "animate-bounce" : ""}`} />
            <span className="text-[9px] font-mono leading-none">
              {canShake ? (isDangerActive ? "RESCUE" : "SHAKE") : `${Math.ceil(shakeCooldown / 60)}s`}
            </span>
          </button>

          {/* Pause / Resume */}
          <button
            onClick={onTogglePause}
            id="pause-simulation-btn"
            className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-200 active:scale-95 ${
              isPaused
                ? "bg-violet-950/45 border-violet-500 text-violet-300 shadow-lg shadow-violet-500/10"
                : "border-white/10 bg-white/5 text-purple-200 hover:bg-white/10 hover:border-white/20 hover:text-white"
            }`}
            title={isPaused ? "Resume (P / Esc)" : "Pause (P / Esc)"}
          >
            {isPaused ? <Play className="w-4 h-4 mb-1 text-emerald-400" /> : <Pause className="w-4 h-4 mb-1" />}
            <span className="text-[9px] font-mono leading-none">{isPaused ? "RESUME" : "PAUSE"}</span>
          </button>

          {/* Settings */}
          <button
            onClick={onOpenSettings}
            id="open-settings-btn"
            className="flex flex-col items-center justify-center p-2 rounded-xl border border-white/10 bg-white/5 text-purple-200 hover:bg-white/10 hover:border-white/20 hover:text-white transition-all duration-200 active:scale-95"
            title="Audio & Particle Settings"
          >
            <Settings className="w-4 h-4 mb-1" />
            <span className="text-[9px] font-mono leading-none">THEME</span>
          </button>

          {/* Restart */}
          <button
            onClick={handleResetClick}
            id="restart-game-btn"
            className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-200 active:scale-95 ${
              confirmRestart
                ? "border-rose-400/60 bg-rose-500/25 text-rose-100"
                : "border-white/10 bg-white/5 text-purple-200 hover:bg-white/10 hover:border-white/20 hover:text-white"
            }`}
            title="Restart Run"
          >
            <RefreshCw className="w-4 h-4 mb-1" />
            <span className="text-[9px] font-mono leading-none">{confirmRestart ? "SURE?" : "RESET"}</span>
          </button>

          {/* Help & Planet Pedia */}
          <button
            onClick={onOpenHelp}
            id="open-how-to-play-btn"
            className="flex flex-col items-center justify-center p-2 rounded-xl border border-white/10 bg-white/5 text-purple-200 hover:bg-white/10 hover:border-white/20 hover:text-white transition-all duration-200 active:scale-95"
            title="Rules & Planet Pedia"
          >
            <HelpCircle className="w-4 h-4 mb-1" />
            <span className="text-[9px] font-mono leading-none">HELP</span>
          </button>
        </div>

        {/* Inline Restart Confirmation Banner for runs over 500 pts */}
        {confirmRestart && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-rose-950/60 border border-rose-500/40 text-[10px] font-mono text-rose-100">
            <span>Restart run ({stats.score.toLocaleString()} pts)?</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setConfirmRestart(false)}
                className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200"
              >
                Keep
              </button>
              <button
                onClick={() => {
                  setConfirmRestart(false);
                  onRestart();
                }}
                id="confirm-restart-run-btn"
                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold"
              >
                Restart
              </button>
            </div>
          </div>
        )}

        {/* Slim Audio & Now Playing Row */}
        <div className="flex items-center gap-2 p-1.5 px-2.5 bg-white/5 rounded-xl border border-white/5">
          <button
            onClick={handleIconClick}
            className="text-purple-300 hover:text-white transition-colors shrink-0 p-1 hover:bg-white/5 rounded-lg"
            title="Mute / Unmute All Audio"
          >
            {volume === 0 ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-purple-300" />}
          </button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="flex-1 min-w-[60px] h-1.5 bg-black/40 rounded-lg appearance-none cursor-pointer accent-purple-500"
            style={{
              background: `linear-gradient(to right, rgb(139, 92, 246) 0%, rgb(139, 92, 246) ${volume * 100}%, rgba(255, 255, 255, 0.1) ${volume * 100}%, rgba(255, 255, 255, 0.1) 100%)`
            }}
            aria-label="Master Volume"
          />

          <button
            onClick={onSkipTrack}
            className="flex items-center gap-1 pl-2 ml-1 border-l border-white/10 text-[9px] font-mono text-purple-200/80 hover:text-white transition-colors shrink-0"
            title="Next ambient soundscape"
            id="skip-music-track-btn"
          >
            <Music className={`w-3 h-3 ${isMusicMuted ? "text-slate-500" : "text-purple-400"}`} />
            <span className="max-w-[78px] truncate">{isMusicMuted ? "Muted" : musicTrackName}</span>
            <SkipForward className="w-3 h-3 opacity-70" />
          </button>
        </div>
      </div>
    </div>
  );
};
