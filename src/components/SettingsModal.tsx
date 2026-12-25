import React from "react";
import {
  Settings,
  Sparkles,
  Flame,
  Gem,
  X,
  Music,
  Volume2,
  VolumeX,
  Disc,
  AudioLines,
  ChevronRight,
} from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  particleAesthetic: string;
  onParticleAestheticChange: (aesthetic: string) => void;
  musicTrack: number;
  onMusicTrackChange: (track: number) => void;
  musicVolume: number;
  onMusicVolumeChange: (vol: number) => void;
  isMusicMuted: boolean;
  onToggleMusicMute: () => void;
  autoCycleMusic: boolean;
  onToggleAutoCycleMusic: () => void;
  onOpenSoundboard: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  particleAesthetic,
  onParticleAestheticChange,
  musicTrack,
  onMusicTrackChange,
  musicVolume,
  onMusicVolumeChange,
  isMusicMuted,
  onToggleMusicMute,
  autoCycleMusic,
  onToggleAutoCycleMusic,
  onOpenSoundboard,
}) => {
  if (!isOpen) return null;

  const musicTracks = [
    { id: 0, name: "Starlight Drift", desc: "Warm harmonic low-pass A pad" },
    { id: 1, name: "Nebula Echoes", desc: "Detuned ethereal Minor 7th space resonance" },
    { id: 2, name: "Supernova Pulse", desc: "Deep space rhythmic synth pulse" },
  ];

  const aesthetics = [
    {
      id: "nebula_dust",
      name: "Nebula Dust",
      description: "Soft volumetric stardust puffs tinted to each planet's atmosphere.",
      icon: <Sparkles className="w-5 h-5 text-purple-300" />,
      colorClass: "border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/10 hover:border-purple-400",
      activeClass: "border-purple-400 bg-purple-500/20 text-white shadow-lg shadow-purple-500/10",
      pillBg: "bg-purple-500/25 text-purple-200",
    },
    {
      id: "quantum_sparkles",
      name: "Quantum Sparkles",
      description: "Spinning crystalline shards and prismatic diamond sparks across orbits.",
      icon: <Gem className="w-5 h-5 text-cyan-300" />,
      colorClass: "border-cyan-500/30 bg-cyan-500/5 hover:bg-cyan-500/10 hover:border-cyan-400",
      activeClass: "border-cyan-400 bg-cyan-500/20 text-white shadow-lg shadow-cyan-500/10",
      pillBg: "bg-cyan-500/25 text-cyan-200",
    },
    {
      id: "starfire_trails",
      name: "Starfire Trails",
      description: "Blazing plasma streaks and rising solar embers from every collision.",
      icon: <Flame className="w-5 h-5 text-amber-400" />,
      colorClass: "border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 hover:border-amber-400",
      activeClass: "border-amber-400 bg-amber-500/20 text-white shadow-lg shadow-amber-500/10",
      pillBg: "bg-amber-500/25 text-amber-200",
    },
  ];

  return (
    <div
      className="fixed inset-0 bg-black/82 flex items-center justify-center z-50 p-4"
      id="cosmic-settings-modal"
    >
      <div className="rounded-2xl max-w-lg w-full p-6 relative border border-white/15 bg-[#0c0818]/98 shadow-2xl max-h-[86vh] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-purple-300 hover:text-white p-1.5 rounded-full hover:bg-white/5 transition-colors"
          title="Close Settings"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="font-display text-xl font-bold text-white text-center mb-4 flex items-center justify-center gap-2 shrink-0">
          <Settings className="w-5 h-5 text-purple-400" />
          Quantum Settings
        </h3>

        <div className="space-y-5 overflow-y-auto pr-2 custom-scrollbar flex-1">
          {/* Cosmic Soundboard Launch Card */}
          <button
            onClick={onOpenSoundboard}
            id="open-soundboard-btn"
            className="w-full p-3.5 rounded-xl bg-gradient-to-r from-cyan-950/60 to-indigo-950/60 border border-cyan-400/35 hover:border-cyan-300/70 transition-all flex items-center justify-between gap-3 text-left group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
                <AudioLines className="w-5 h-5 text-cyan-300" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-white">
                  Cosmic Soundboard
                </div>
                <div className="text-[11px] font-mono text-cyan-200/75 truncate">
                  Preview soundscapes &amp; fusion chime frequencies
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-cyan-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>

          {/* Background Ambient Soundscapes */}
          <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/20 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase flex items-center gap-2">
                <Music className="w-4 h-4 text-purple-400" />
                Deep Space Ambient Soundscapes
              </label>

              <button
                onClick={onToggleMusicMute}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono bg-white/5 border border-white/10 hover:bg-white/10 text-purple-200"
              >
                {isMusicMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                )}
                {isMusicMuted ? "MUTED" : "MUSIC ON"}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {musicTracks.map((t) => {
                const isActive = musicTrack === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => onMusicTrackChange(t.id)}
                    className={`p-2.5 rounded-lg border text-left transition-all flex items-center gap-3 ${
                      isActive
                        ? "bg-purple-600/30 border-purple-400 text-white shadow-md shadow-purple-500/10"
                        : "bg-black/30 border-white/5 text-purple-200/70 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Disc className={`w-4 h-4 ${isActive ? "text-purple-300 animate-spin" : "text-purple-400/50"}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-display font-bold text-white truncate">{t.name}</div>
                      <div className="text-[10px] font-mono text-purple-300/60 truncate">{t.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <span className="text-[10px] font-mono text-purple-300/80 shrink-0">VOL</span>
              <input
                type="range"
                min="0"
                max="100"
                value={isMusicMuted ? 0 : musicVolume}
                onChange={(e) => onMusicVolumeChange(parseInt(e.target.value, 10))}
                className="w-full h-1.5 bg-black/40 rounded-lg appearance-none cursor-pointer accent-purple-500"
                style={{
                  background: `linear-gradient(to right, rgb(168, 85, 247) 0%, rgb(168, 85, 247) ${musicVolume}%, rgba(255, 255, 255, 0.1) ${musicVolume}%, rgba(255, 255, 255, 0.1) 100%)`
                }}
              />
              <span className="text-[10px] font-mono text-purple-300/80 w-8 text-right shrink-0">
                {isMusicMuted ? "0%" : `${musicVolume}%`}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <div>
                <div className="text-[11px] font-mono font-bold text-purple-200">Auto-cycle soundscapes</div>
                <div className="text-[10px] text-purple-300/60">Rotate tracks every 90 seconds during play</div>
              </div>
              <button
                onClick={onToggleAutoCycleMusic}
                id="toggle-auto-cycle-music-btn"
                aria-pressed={autoCycleMusic}
                className={`px-3 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all ${
                  autoCycleMusic
                    ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                    : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
                }`}
              >
                {autoCycleMusic ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          {/* Particle Aesthetics */}
          <div>
            <label className="text-[11px] font-mono font-bold tracking-wider text-purple-400 uppercase block mb-3">
              3D Particle Trail Aesthetic
            </label>

            <div className="flex flex-col gap-2.5">
              {aesthetics.map((aes) => {
                const isActive = particleAesthetic === aes.id;
                return (
                  <button
                    key={aes.id}
                    onClick={() => onParticleAestheticChange(aes.id)}
                    className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all duration-200 active:scale-[0.98] ${
                      isActive ? aes.activeClass : `text-slate-300 ${aes.colorClass}`
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-black/40 border border-white/5 flex items-center justify-center shrink-0">
                      {aes.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xs font-bold text-white">{aes.name}</span>
                        {isActive && (
                          <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${aes.pillBg}`}>
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-purple-200/75 leading-relaxed mt-0.5">
                        {aes.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          id="close-settings-btn"
          className="mt-4 w-full py-2.5 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl font-display font-medium text-sm transition-all duration-200 hover:shadow-lg hover:shadow-purple-600/20 shrink-0"
        >
          Confirm Alignments
        </button>
      </div>
    </div>
  );
};
