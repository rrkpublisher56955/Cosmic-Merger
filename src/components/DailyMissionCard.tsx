import React from "react";
import { Trophy, Calendar, CheckCircle, Clock, Zap, Sparkles, Target } from "lucide-react";
import { DailyMission } from "../types";

interface DailyMissionCardProps {
  missions: DailyMission[];
}

export const DailyMissionCard: React.FC<DailyMissionCardProps> = ({ missions }) => {
  if (!missions || missions.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-5 flex flex-col items-center justify-center text-center border border-white/5 bg-white/5">
        <Clock className="w-7 h-7 text-purple-400 mb-2 animate-spin-slow" />
        <span className="text-xs font-mono text-purple-300">Synchronizing solar cycles...</span>
      </div>
    );
  }

  const completedCount = missions.filter((m) => m.isCompleted).length;
  const combinedMultiplier = Math.min(
    3,
    missions.reduce((acc, m) => (m.isCompleted ? acc * m.multiplier : acc), 1)
  );
  const totalBonusPts = missions.reduce((acc, m) => acc + m.scoreBonus, 0);

  const getHoursUntilReset = () => {
    const now = new Date();
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const diffMs = midnight.getTime() - now.getTime();
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${diffHrs}h ${diffMins}m`;
  };

  const getMissionIcon = (mission: DailyMission) => {
    if (mission.isCompleted) {
      return <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />;
    }
    switch (mission.goalType) {
      case "shake_usage":
        return <Zap className="w-3.5 h-3.5 text-amber-300" />;
      case "specific_level_merge":
        return <Sparkles className="w-3.5 h-3.5 text-cyan-300" />;
      case "score_target":
        return <Trophy className="w-3.5 h-3.5 text-amber-300" />;
      default:
        return <Target className="w-3.5 h-3.5 text-purple-300" />;
    }
  };

  return (
    <div
      className="glass-panel rounded-2xl p-3.5 flex flex-col relative overflow-hidden select-none h-full justify-between"
      id="daily-mission-panel"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h3 className="font-display text-sm font-bold text-purple-200 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-purple-400" />
            Daily Missions
            <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/50 border border-emerald-500/30 px-1.5 py-0.5 rounded">
              {completedCount}/{missions.length}
            </span>
          </h3>

          <span className="text-[9px] font-mono text-purple-300/80 bg-white/5 px-2 py-0.5 rounded border border-white/10 flex items-center gap-1 shrink-0">
            <Clock className="w-2.5 h-2.5 text-purple-400" />
            {getHoursUntilReset()}
          </span>
        </div>

        <div className="space-y-2">
          {missions.map((mission) => {
            const pct = Math.min(100, Math.round((mission.currentValue / Math.max(1, mission.targetValue)) * 100));
            return (
              <div
                key={mission.id}
                className={`p-2.5 rounded-xl border transition-colors ${
                  mission.isCompleted
                    ? "bg-emerald-950/25 border-emerald-500/30"
                    : "bg-black/35 border-white/10"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                      mission.isCompleted
                        ? "bg-emerald-950/40 border-emerald-500/40"
                        : "bg-white/5 border-white/10"
                    }`}
                  >
                    {getMissionIcon(mission)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <h4 className="font-display text-[11px] font-bold text-white leading-tight truncate">
                        {mission.description}
                      </h4>
                      <span
                        className={`text-[9px] font-mono shrink-0 font-bold ${
                          mission.isCompleted ? "text-emerald-300" : "text-purple-200/80"
                        }`}
                      >
                        {mission.currentValue}/{mission.targetValue}
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-black/50 rounded-full border border-white/5 overflow-hidden mt-1.5">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ease-out ${
                          mission.isCompleted
                            ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                            : "bg-gradient-to-r from-purple-500 to-indigo-400"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between mt-1 text-[9px] font-mono">
                      <span className="text-purple-300/70">
                        {mission.isCompleted ? "Completed" : `${pct}% complete`}
                      </span>
                      <span className={mission.isCompleted ? "text-emerald-300 font-bold" : "text-amber-200/80"}>
                        +{mission.scoreBonus} · {mission.multiplier.toFixed(1)}x
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[10px] font-mono pt-2.5 border-t border-white/10">
        <span className="text-purple-300/75">
          {completedCount === missions.length ? "ALL CLEARED" : `POOL: +${totalBonusPts} pts`}
        </span>
        <span
          className={`font-bold tracking-wide px-2 py-0.5 rounded border ${
            combinedMultiplier > 1
              ? "bg-emerald-950/45 text-emerald-300 border-emerald-500/30"
              : "bg-purple-950/40 text-purple-300 border-purple-500/20"
          }`}
        >
          Boost: {combinedMultiplier.toFixed(2)}x
        </span>
      </div>
    </div>
  );
};
