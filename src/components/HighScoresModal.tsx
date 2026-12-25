import React, { useState, useEffect } from "react";
import { Trophy, Award, Calendar, Trash2, X, Sparkles, Globe, Shield, Zap, Activity, Crown, Flame, Compass } from "lucide-react";

import { GameMode } from "../types";

interface HighScoreEntry {
  id: string;
  score: number;
  merges: number;
  date: string;
  mode?: GameMode;
}

interface HighScoresModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HighScoresModal: React.FC<HighScoresModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<"scores" | "milestones">("scores");
  const [modeFilter, setModeFilter] = useState<"all" | GameMode>("all");
  const [highScores, setHighScores] = useState<HighScoreEntry[]>([]);
  const [unlockedMilestoneIds, setUnlockedMilestoneIds] = useState<string[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setConfirmClear(false);
      setClearedNotice(false);
      loadData();
    }
  }, [isOpen]);

  const loadData = () => {
    try {
      const scoresStored = localStorage.getItem("cosmic_high_scores_list");
      if (scoresStored) {
        setHighScores(JSON.parse(scoresStored));
      } else {
        // Fallback or back compatibility if they have a legacy top high score
        const legacyHighScoreStored = localStorage.getItem("cosmic_merger_highscore");
        if (legacyHighScoreStored) {
          const scoreVal = parseInt(legacyHighScoreStored, 10);
          if (scoreVal > 0) {
            const legacyEntry: HighScoreEntry = {
              id: "legacy",
              score: scoreVal,
              merges: 0,
              date: new Date().toISOString(),
            };
            setHighScores([legacyEntry]);
            localStorage.setItem("cosmic_high_scores_list", JSON.stringify([legacyEntry]));
          }
        }
      }

      const milestonesStored = localStorage.getItem("cosmic_unlocked_milestones");
      if (milestonesStored) {
        setUnlockedMilestoneIds(JSON.parse(milestonesStored));
      }
    } catch (e) {
      console.warn("Could not load high scores data", e);
    }
  };

  const handleClearHistory = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    try {
      localStorage.removeItem("cosmic_high_scores_list");
      localStorage.removeItem("cosmic_merger_highscore");
      localStorage.removeItem("cosmic_unlocked_milestones");
      setHighScores([]);
      setUnlockedMilestoneIds([]);
      setConfirmClear(false);
      setClearedNotice(true);
      setTimeout(() => setClearedNotice(false), 3000);
    } catch (e) {
      console.warn("Could not clear high scores", e);
    }
  };

  if (!isOpen) return null;

  // List of all system milestones for Tab 2
  const milestones = [
    {
      id: "first_merge",
      title: "Stellar Nucleosynthesis",
      description: "Initiate your very first fusion reaction in the core.",
      icon: <Sparkles className="w-5 h-5 text-amber-400" />,
    },
    {
      id: "score_500",
      title: "Nebula Navigator",
      description: "Generate 500 Vortex Energy units.",
      icon: <Zap className="w-5 h-5 text-indigo-400" />,
    },
    {
      id: "merges_25",
      title: "Gravity Tamer",
      description: "Successfully complete 25 consolidations.",
      icon: <Shield className="w-5 h-5 text-emerald-400" />,
    },
    {
      id: "merges_100",
      title: "Cosmic Consolidator",
      description: "Reach 100 consolidations across space-time.",
      icon: <Award className="w-5 h-5 text-violet-400" />,
    },
    {
      id: "level_5",
      title: "Blue Marble",
      description: "Synthesize a Level 5 Earth.",
      icon: <Globe className="w-5 h-5 text-cyan-400" />,
    },
    {
      id: "level_9",
      title: "Solar Architect",
      description: "Ignite a Level 9 Sol star.",
      icon: <Zap className="w-5 h-5 text-amber-300" />,
    },
    {
      id: "level_10",
      title: "Event Horizon",
      description: "Fuse two Sol stars into a Level 10 Black Hole.",
      icon: <Activity className="w-5 h-5 text-pink-400" />,
    },
    {
      id: "score_10000",
      title: "Vortex Overlord",
      description: "Accumulate 10,000 points in a single run.",
      icon: <Trophy className="w-5 h-5 text-amber-400" />,
    },
    {
      id: "boss_10",
      title: "Stage 10 Vanguard",
      description: "Reach the first Boss / Challenge stage at Level 10.",
      icon: <Flame className="w-5 h-5 text-amber-400" />,
    },
    {
      id: "stage_20",
      title: "Pulsar Veteran",
      description: "Climb to Stage 20 in the escalating cosmos.",
      icon: <Compass className="w-5 h-5 text-cyan-400" />,
    },
    {
      id: "stage_35",
      title: "Quasar Ascendant",
      description: "Ascend to Stage 35 across deep sectors.",
      icon: <Sparkles className="w-5 h-5 text-fuchsia-400" />,
    },
    {
      id: "stage_55",
      title: "Singularity Sovereign",
      description: "Conquer the pinnacle Stage 55.",
      icon: <Crown className="w-5 h-5 text-yellow-300" />,
    },
  ];

  const filteredScores = highScores.filter((entry) => {
    if (modeFilter === "all") return true;
    const entryMode: GameMode = entry.mode ?? "classic";
    return entryMode === modeFilter;
  });

  const formatDateTime = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Unknown Date";
    }
  };

  return (
    <div className="fixed inset-0 bg-black/82 flex items-center justify-center z-50 p-4" id="high-scores-modal">
      <div className="bg-[#0c0818]/98 rounded-2xl max-w-lg w-full p-6 relative animate-in fade-in zoom-in duration-200 shadow-2xl border border-white/15 flex flex-col max-h-[85vh]">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-purple-300 hover:text-white bg-white/5 hover:bg-white/10 p-1.5 rounded-full transition-colors"
          title="Close Modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Title Header */}
        <h3 className="font-display text-2xl font-black text-white text-center mb-4 flex items-center justify-center gap-2">
          <Trophy className="w-6 h-6 text-amber-400" />
          HIGH SCORES &amp; MILESTONES
        </h3>

        {/* Custom Tabs */}
        <div className="flex bg-black/40 rounded-xl p-1 mb-5 border border-white/5 shrink-0">
          <button
            onClick={() => setActiveTab("scores")}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-mono font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 ${
              activeTab === "scores"
                ? "bg-purple-600/30 text-white border border-purple-500/30 shadow-md shadow-purple-600/10"
                : "text-purple-300 hover:text-white"
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            TOP SCORES
          </button>
          <button
            onClick={() => setActiveTab("milestones")}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-mono font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 ${
              activeTab === "milestones"
                ? "bg-purple-600/30 text-white border border-purple-500/30 shadow-md shadow-purple-600/10"
                : "text-purple-300 hover:text-white"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            ACHIEVEMENTS ({unlockedMilestoneIds.length}/{milestones.length})
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-4 custom-scrollbar min-h-[250px]">
          {activeTab === "scores" ? (
            <div className="space-y-3">
              {/* Mode Filter Strip */}
              <div className="grid grid-cols-4 gap-1 bg-black/45 p-1 rounded-xl border border-white/10">
                {(["all", "classic", "zen", "blitz"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setModeFilter(m)}
                    id={`highscore-filter-${m}`}
                    className={`py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all ${
                      modeFilter === m
                        ? m === "blitz"
                          ? "bg-amber-500/25 text-amber-200 border border-amber-400/40"
                          : m === "zen"
                            ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/40"
                            : "bg-purple-600/35 text-white border border-purple-400/40"
                        : "text-purple-300/70 hover:text-white border border-transparent"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {filteredScores.length === 0 ? (
                <div className="text-center py-10">
                  <Trophy className="w-10 h-10 text-slate-600 mx-auto mb-3 opacity-30 animate-pulse" />
                  <p className="text-sm text-purple-300/70 font-mono">
                    {modeFilter === "all"
                      ? "No simulation logs saved yet."
                      : `No ${modeFilter.toUpperCase()} scores recorded yet.`}
                  </p>
                  <p className="text-xs text-purple-300/45 mt-1 font-mono">
                    Consolidate stars to register high scores!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredScores.map((entry, index) => {
                    const isTopRank = index === 0;
                    const entryMode: GameMode = entry.mode ?? "classic";
                    return (
                      <div
                        key={entry.id}
                        className={`flex items-center justify-between p-3.5 rounded-xl border transition-all duration-300 ${
                          isTopRank
                            ? "bg-amber-500/10 border-amber-500/30 shadow-lg shadow-amber-500/5 text-amber-200"
                            : "bg-white/5 border-white/5 text-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-6 h-6 rounded-lg font-mono font-bold text-xs flex items-center justify-center ${
                            isTopRank
                              ? "bg-amber-500 text-black shadow-md shadow-amber-500/20"
                              : "bg-white/5 text-purple-300 border border-white/10"
                          }`}>
                            {index + 1}
                          </span>
                          <div>
                            <div className={`text-sm font-bold font-display flex items-center gap-2 ${isTopRank ? "text-amber-200" : "text-white"}`}>
                              <span>
                                {entry.score.toLocaleString()} <span className="text-[10px] font-mono font-normal text-purple-400">PTS</span>
                              </span>
                              <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                                entryMode === "blitz"
                                  ? "bg-amber-500/20 text-amber-200 border-amber-400/30"
                                  : entryMode === "zen"
                                    ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
                                    : "bg-purple-500/20 text-purple-200 border-purple-400/30"
                              }`}>
                                {entryMode}
                              </span>
                            </div>
                            <div className="text-[10px] text-purple-300/60 font-mono mt-0.5 flex items-center gap-1.5">
                              <Calendar className="w-3 h-3 opacity-70" />
                              {formatDateTime(entry.date)}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-xs font-mono font-bold text-purple-200">{entry.merges}</div>
                          <div className="text-[9px] text-purple-300/50 font-mono">FUSIONS</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {milestones.map((milestone) => {
                const isUnlocked = unlockedMilestoneIds.includes(milestone.id);
                return (
                  <div
                    key={milestone.id}
                    className={`flex gap-3.5 items-center p-3.5 rounded-xl border transition-all duration-300 ${
                      isUnlocked
                        ? "bg-purple-950/20 border-purple-500/30 text-purple-100"
                        : "bg-black/30 border-white/5 opacity-50 text-slate-500"
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                      isUnlocked
                        ? "bg-purple-600/20 border-purple-500/30 shadow-md shadow-purple-500/10"
                        : "bg-white/5 border-white/5"
                    }`}>
                      {isUnlocked ? milestone.icon : <X className="w-5 h-5 text-slate-600" />}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className={`text-sm font-bold font-display leading-tight ${isUnlocked ? "text-purple-200" : "text-slate-400"}`}>
                          {milestone.title}
                        </h4>
                        {isUnlocked && (
                          <span className="text-[8px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1.5 py-0.5 rounded-full uppercase shrink-0">
                            UNLOCKED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-purple-300/70 leading-relaxed mt-1 line-clamp-2">
                        {milestone.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Action controls footer */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-col gap-2.5 shrink-0">
          {clearedNotice && (
            <div className="text-[11px] font-mono text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-lg px-3 py-1.5 text-center">
              History and achievements cleared.
            </div>
          )}
          <div className="flex items-center gap-2.5">
            {((activeTab === "scores" && highScores.length > 0) || (activeTab === "milestones" && unlockedMilestoneIds.length > 0)) && (
              confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleClearHistory}
                    className="px-3 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-mono font-bold rounded-xl transition-all active:scale-95"
                    id="confirm-clear-logs-btn"
                  >
                    CONFIRM
                  </button>
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-2.5 bg-white/5 hover:bg-white/10 text-purple-200 text-xs font-mono rounded-xl border border-white/10 transition-all"
                  >
                    CANCEL
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleClearHistory}
                  className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-rose-950/20 border border-rose-500/30 hover:border-rose-500 hover:bg-rose-900/10 text-rose-300 text-xs font-mono rounded-xl transition-all duration-200 active:scale-95"
                  id="clear-logs-btn"
                >
                  <Trash2 className="w-4 h-4 text-rose-400" />
                  CLEAR
                </button>
              )
            )}

            <button
              onClick={onClose}
              className="flex-1 py-2.5 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl font-display font-medium text-xs transition-all duration-200 hover:shadow-lg hover:shadow-purple-600/20 text-center"
              id="close-scores-btn"
            >
              Done
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
