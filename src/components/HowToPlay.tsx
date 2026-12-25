import React, { useState } from "react";
import { HelpCircle, Star, Move, HeartCrack, Zap, BookOpen, Lock, Globe, Sparkles, ChevronRight } from "lucide-react";
import { CELESTIAL_BODIES, getCelestialConfig } from "../constants";

interface HelpProps {
  isOpen: boolean;
  onClose: () => void;
  highestLevelMerged?: number;
}

export const HowToPlay: React.FC<HelpProps> = ({ isOpen, onClose, highestLevelMerged = 0 }) => {
  const [activeTab, setActiveTab] = useState<"rules" | "pedia">("rules");
  const [pediaRange, setPediaRange] = useState<[number, number]>([0, 10]);

  if (!isOpen) return null;

  const baseMeteoriteRadius = CELESTIAL_BODIES[0].radius; // 16px
  const filteredBodies = CELESTIAL_BODIES.filter(
    (b) => b.level >= pediaRange[0] && b.level <= pediaRange[1]
  );

  return (
    <div className="fixed inset-0 bg-black/82 flex items-center justify-center z-50 p-4" id="how-to-play">
      <div className="rounded-2xl max-w-lg w-full p-6 relative border border-white/15 bg-[#0c0818]/98 shadow-2xl flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
          <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-purple-400" />
            Cosmic Archives
          </h3>

          {/* Navigation Tabs */}
          <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setActiveTab("rules")}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                activeTab === "rules"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                  : "text-purple-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Mission Rules
            </button>
            <button
              onClick={() => setActiveTab("pedia")}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                activeTab === "pedia"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                  : "text-purple-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Planet Pedia
              <span className="text-[9px] bg-purple-950 px-1.5 py-0.5 rounded border border-purple-400/30 text-purple-200">
                {Math.min(highestLevelMerged + 1, CELESTIAL_BODIES.length)}/{CELESTIAL_BODIES.length}
              </span>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="py-4 overflow-y-auto pr-2 space-y-4 flex-1 custom-scrollbar">
          {activeTab === "rules" ? (
            <div className="space-y-3.5">
              {/* Controls */}
              <div className="flex gap-3 items-start p-3 rounded-xl bg-white/5 border border-white/5">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center shrink-0">
                  <Move className="w-4 h-4 text-purple-300" />
                </div>
                <div>
                  <h4 className="font-display text-[14px] font-bold text-purple-200">Aim, Drop &amp; Hold Swap</h4>
                  <p className="text-xs text-purple-200/80 leading-relaxed mt-1">
                    Move your mouse (or use <strong className="text-white">Arrow / A-D</strong> keys) to aim, then <strong className="text-white">click</strong> or press <strong className="text-white">Space</strong> to drop. On touchscreens, drag to aim and lift to release. Press <strong className="text-white">C / Shift</strong> or tap the Hold slot once per drop to stow or swap a sphere.
                  </p>
                </div>
              </div>

              {/* Merge rule */}
              <div className="flex gap-3 items-start p-3 rounded-xl bg-white/5 border border-white/5">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                  <Star className="w-4 h-4 text-indigo-300" />
                </div>
                <div>
                  <h4 className="font-display text-[14px] font-bold text-indigo-200">55 Escalating Stages &amp; Match Glow</h4>
                  <p className="text-xs text-purple-200/80 leading-relaxed mt-1">
                    Climb through <strong className="text-white">55 cosmic levels</strong> across 7 sectors. Each stage gradually raises gravity and Solar Flare intensity while unlocking bigger stage score multipliers. Matching spheres glow inside the 3D containment jar while you aim.
                  </p>
                </div>
              </div>

              {/* Game Modes */}
              <div className="flex gap-3 items-start p-3 rounded-xl bg-white/5 border border-white/5">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                </div>
                <div>
                  <h4 className="font-display text-[14px] font-bold text-cyan-200">Three Game Modes</h4>
                  <p className="text-xs text-purple-200/80 leading-relaxed mt-1">
                    <strong className="text-white">Classic</strong> ends after 4s above the danger line. <strong className="text-emerald-300">Zen</strong> removes game-over collapse so you can experiment freely. <strong className="text-amber-300">3-Min Blitz</strong> races the clock for maximum score.
                  </p>
                </div>
              </div>

              {/* Danger rule */}
              <div className="flex gap-3 items-start p-3 rounded-xl bg-white/5 border border-white/5">
                <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                  <HeartCrack className="w-4 h-4 text-rose-400" />
                </div>
                <div>
                  <h4 className="font-display text-[14px] font-bold text-rose-300">Danger Line &amp; Close-Call Rescue</h4>
                  <p className="text-xs text-purple-200/80 leading-relaxed mt-1">
                    In Classic and Blitz, settled bodies above the danger line glow red and start a <strong className="text-rose-200">4-second</strong> countdown. Pull them back below the line in time to earn a <strong className="text-emerald-300">+250 Close Call Rescue</strong> bonus.
                  </p>
                </div>
              </div>

              {/* Special action */}
              <div className="flex gap-3 items-start p-3 rounded-xl bg-white/5 border border-white/5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h4 className="font-display text-[14px] font-bold text-amber-300">Gravity Shake &amp; Cosmic Events</h4>
                  <p className="text-xs text-purple-200/80 leading-relaxed mt-1">
                    Use <strong className="text-amber-200">Gravity Shake</strong> (glows <strong className="text-rose-300">RESCUE</strong> during danger) to jolt the stack. Random <strong className="text-amber-200">Solar Flares</strong> spike gravity to 2.5x, and fusing two <strong className="text-white">Level 9 Sol</strong> stars spawns a 3D <strong className="text-purple-300">Black Hole</strong> accretion vortex!
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="text-[11px] font-mono text-purple-300/80 bg-purple-950/40 p-2.5 rounded-xl border border-purple-500/20 flex items-center gap-2">
                <Globe className="w-4 h-4 text-purple-400 shrink-0" />
                <span>Every discovered celestial world stays permanently unlocked across all runs.</span>
              </div>

              {/* Range filter for 55 levels */}
              <div className="grid grid-cols-5 gap-1.5">
                {(
                  [
                    [0, 10],
                    [11, 21],
                    [22, 32],
                    [33, 43],
                    [44, 54],
                  ] as [number, number][]
                ).map(([start, end]) => {
                  const active = pediaRange[0] === start;
                  return (
                    <button
                      key={start}
                      onClick={() => setPediaRange([start, end])}
                      className={`py-1.5 rounded-lg text-[10px] font-mono font-bold border transition-colors ${
                        active
                          ? "bg-purple-600/40 border-purple-400 text-white"
                          : "bg-black/30 border-white/10 text-purple-300/75 hover:bg-white/5"
                      }`}
                    >
                      L{start}–{end}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3">
                {filteredBodies.map((body) => {
                  const isDiscovered = body.level <= highestLevelMerged;
                  const relativeScale = (body.radius / baseMeteoriteRadius).toFixed(1);
                  const prevBody = body.level > 0 ? getCelestialConfig(body.level - 1) : null;
                  const nextBody = body.level < CELESTIAL_BODIES.length - 1 ? getCelestialConfig(body.level + 1) : null;

                  return (
                    <div
                      key={body.level}
                      className={`p-3.5 rounded-2xl border transition-all duration-200 flex flex-col gap-2.5 ${
                        isDiscovered
                          ? "bg-slate-950/60 border-purple-500/30 shadow-lg shadow-purple-500/5"
                          : "bg-black/30 border-white/5 opacity-60"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center shrink-0 relative overflow-hidden shadow-md"
                          style={
                            isDiscovered
                              ? {
                                  background: `radial-gradient(circle at 35% 35%, ${body.gradientStart}, ${body.color} 60%, ${body.gradientEnd})`,
                                  boxShadow: `0 0 12px ${body.glowColor}`,
                                }
                              : { background: "#1a1625" }
                          }
                        >
                          {isDiscovered ? (
                            <span className="text-[10px] font-mono font-bold text-white drop-shadow-md">
                              L{body.level}
                            </span>
                          ) : (
                            <Lock className="w-5 h-5 text-purple-400/60" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-display text-sm font-bold text-white truncate">
                              {isDiscovered ? body.name : `Level ${body.level} Unknown`}
                            </h4>
                            <span
                              className={`text-[9px] font-mono px-2 py-0.5 rounded border shrink-0 ${
                                isDiscovered
                                  ? "bg-purple-950/50 text-purple-300 border-purple-500/30"
                                  : "bg-white/5 text-slate-500 border-white/10"
                              }`}
                            >
                              {isDiscovered ? `${relativeScale}x Scale` : "LOCKED"}
                            </span>
                          </div>

                          <p className="text-xs text-purple-200/80 mt-0.5 leading-relaxed">
                            {isDiscovered ? body.description : "Fuse celestial bodies in simulation to unlock lore coordinates."}
                          </p>
                        </div>
                      </div>

                      {isDiscovered && (
                        <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-purple-300/80 gap-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="text-purple-400/60">From:</span>
                            <span className="font-bold text-purple-200 truncate">
                              {prevBody ? `2x ${prevBody.name}` : "Primary Drop"}
                            </span>
                          </div>

                          <ChevronRight className="w-3 h-3 text-purple-400/40 shrink-0" />

                          <div className="flex items-center gap-1 min-w-0">
                            <span className="text-purple-400/60">Next:</span>
                            <span className="font-bold text-purple-200 truncate">
                              {nextBody ? nextBody.name : "Omega Apex"}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <button
          onClick={onClose}
          id="close-help-btn"
          className="mt-4 w-full py-2.5 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl font-display font-medium text-sm transition-all duration-200 hover:shadow-lg hover:shadow-purple-600/20 shrink-0"
        >
          Resume System Core
        </button>
      </div>
    </div>
  );
};

