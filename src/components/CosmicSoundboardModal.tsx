import React, { useEffect, useState } from "react";
import {
  X,
  AudioLines,
  Play,
  Square,
  Volume2,
  Sparkles,
  Zap,
  ArrowLeftRight,
  Shield,
  AlertTriangle,
  Radio,
} from "lucide-react";
import { CosmicAudio } from "../utils/audio";
import { getCelestialConfig } from "../constants";

interface CosmicSoundboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeMusicTrack: number;
  onApplyMusicTrack: (trackIndex: number) => void;
}

const SAMPLE_LEVELS = [0, 1, 2, 3, 4, 5, 7, 9, 10, 18, 30, 54];

export const CosmicSoundboardModal: React.FC<CosmicSoundboardModalProps> = ({
  isOpen,
  onClose,
  activeMusicTrack,
  onApplyMusicTrack,
}) => {
  const [previewTrack, setPreviewTrack] = useState<number | null>(null);
  const [previewVolume, setPreviewVolume] = useState(65);
  const [customFreq, setCustomFreq] = useState(440);
  const [waveform, setWaveform] = useState<OscillatorType>("sine");
  const [activePad, setActivePad] = useState<string | null>(null);

  const tracks = CosmicAudio.getTrackMetadata();

  useEffect(() => {
    if (!isOpen) {
      CosmicAudio.stopSoundscapePreview();
      setPreviewTrack(null);
      setActivePad(null);
    }
    return () => {
      CosmicAudio.stopSoundscapePreview();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const flashPad = (id: string, duration = 420) => {
    setActivePad(id);
    window.setTimeout(() => {
      setActivePad((curr) => (curr === id ? null : curr));
    }, duration);
  };

  const handleToggleTrackPreview = (trackId: number) => {
    if (previewTrack === trackId) {
      CosmicAudio.stopSoundscapePreview();
      setPreviewTrack(null);
      return;
    }
    CosmicAudio.previewSoundscape(trackId, previewVolume);
    setPreviewTrack(trackId);
  };

  const handleLevelChime = (level: number) => {
    const freq = CosmicAudio.getChimeFrequencyForLevel(level);
    setCustomFreq(freq);
    CosmicAudio.playFrequencyTone(freq, waveform, 0.52, previewVolume);
    flashPad(`lv-${level}`);
  };

  const handleTestCustomFreq = () => {
    CosmicAudio.playFrequencyTone(customFreq, waveform, 0.65, previewVolume);
    flashPad("custom-tone", 550);
  };

  const sfxPads = [
    {
      id: "drop",
      label: "Drop Swoosh",
      detail: "350Hz → 100Hz",
      icon: <ArrowLeftRight className="w-3.5 h-3.5 rotate-90 text-cyan-300" />,
      run: () => CosmicAudio.playDropSwoosh(),
    },
    {
      id: "swap",
      label: "Hold Swap",
      detail: "420Hz → 680Hz",
      icon: <ArrowLeftRight className="w-3.5 h-3.5 text-sky-300" />,
      run: () => CosmicAudio.playSwapChime(),
    },
    {
      id: "rescue",
      label: "Rescue Chord",
      detail: "C5 · E5 · G5",
      icon: <Shield className="w-3.5 h-3.5 text-emerald-300" />,
      run: () => CosmicAudio.playRescueChime(),
    },
    {
      id: "warn",
      label: "Danger Radar",
      detail: "660Hz Ping",
      icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-300" />,
      run: () => CosmicAudio.playWarningBeep(),
    },
    {
      id: "nova",
      label: "Supernova",
      detail: "Bass + Sweep",
      icon: <Zap className="w-3.5 h-3.5 text-amber-300" />,
      run: () => CosmicAudio.playSupernova(),
    },
  ];

  return (
    <div
      className="fixed inset-0 bg-black/82 flex items-center justify-center z-[60] p-4"
      id="cosmic-soundboard-modal"
    >
      <div className="rounded-2xl max-w-2xl w-full p-6 relative border border-white/15 bg-[#0b0718]/98 shadow-2xl max-h-[88vh] flex flex-col">
        <button
          onClick={() => {
            CosmicAudio.stopSoundscapePreview();
            setPreviewTrack(null);
            onClose();
          }}
          className="absolute top-4 right-4 text-purple-300 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
          title="Close Soundboard"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10 shrink-0 pr-8">
          <div>
            <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <AudioLines className="w-5 h-5 text-cyan-300" />
              Cosmic Soundboard
            </h3>
            <p className="text-[11px] font-mono text-purple-300/80 mt-0.5">
              Preview ambient space soundscapes, harmonic fusion chimes, and ship cues
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 bg-black/40 border border-white/10 px-3 py-1.5 rounded-xl">
            <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
            <input
              type="range"
              min="10"
              max="100"
              value={previewVolume}
              onChange={(e) => setPreviewVolume(parseInt(e.target.value, 10))}
              className="w-20 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              aria-label="Soundboard preview volume"
            />
            <span className="text-[10px] font-mono text-cyan-200 w-7 text-right">
              {previewVolume}%
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-5 overflow-y-auto py-4 pr-1 custom-scrollbar flex-1">
          {/* Ambient Soundscapes */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-purple-300">
                Ambient Space Soundscapes
              </span>
              {previewTrack !== null && (
                <button
                  onClick={() => {
                    CosmicAudio.stopSoundscapePreview();
                    setPreviewTrack(null);
                  }}
                  className="text-[10px] font-mono text-rose-300 hover:text-rose-200 flex items-center gap-1"
                >
                  <Square className="w-3 h-3 fill-current" />
                  Stop Preview
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {tracks.map((tr) => {
                const isPreviewing = previewTrack === tr.id;
                const isEquipped = activeMusicTrack === tr.id;
                return (
                  <div
                    key={tr.id}
                    className={`rounded-xl p-3 border transition-all flex flex-col gap-2.5 ${
                      isPreviewing
                        ? "border-cyan-400/70 bg-cyan-950/25 shadow-lg shadow-cyan-500/10"
                        : "border-white/10 bg-white/[0.03]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-display font-bold text-white truncate">
                          {tr.name}
                        </div>
                        <div className="text-[10px] font-mono text-purple-300/75 mt-0.5">
                          {tr.key}
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggleTrackPreview(tr.id)}
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-all ${
                          isPreviewing
                            ? "bg-cyan-500 text-slate-950 border-cyan-300"
                            : "bg-white/5 text-white border-white/15 hover:bg-white/15"
                        }`}
                        title={isPreviewing ? "Stop preview" : `Preview ${tr.name}`}
                      >
                        {isPreviewing ? (
                          <Square className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        )}
                      </button>
                    </div>

                    {/* Visual frequency bar strip */}
                    <div className="flex items-end gap-1 h-6 px-1 bg-black/35 rounded-md border border-white/5">
                      {[0.4, 0.75, 0.55, 0.95, 0.6, 0.85, 0.45, 0.7, 0.5].map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-sm transition-all duration-300"
                          style={{
                            height: isPreviewing ? `${Math.round(h * 100)}%` : "18%",
                            backgroundColor: isPreviewing ? tr.accent : "rgba(255,255,255,0.14)",
                            opacity: isPreviewing ? 0.95 : 0.45,
                          }}
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-slate-400">
                        {tr.f1}Hz · LFO {tr.lfoFreq}Hz
                      </span>
                      <button
                        onClick={() => onApplyMusicTrack(tr.id)}
                        className={`px-2 py-0.5 rounded border transition-colors ${
                          isEquipped
                            ? "border-emerald-400/50 text-emerald-300 bg-emerald-950/40"
                            : "border-white/10 text-purple-200 hover:bg-white/10"
                        }`}
                      >
                        {isEquipped ? "Active" : "Equip"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Fusion Chime Frequencies across 55 Levels */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-purple-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Celestial Fusion Chime Frequencies
              </span>
              <span className="text-[10px] font-mono text-slate-400">Lv.0 – Lv.54 scale</span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {SAMPLE_LEVELS.map((level) => {
                const cfg = getCelestialConfig(level);
                const freq = CosmicAudio.getChimeFrequencyForLevel(level);
                const isActive = activePad === `lv-${level}`;
                return (
                  <button
                    key={level}
                    onClick={() => handleLevelChime(level)}
                    className={`rounded-xl p-2 border text-left transition-all active:scale-95 ${
                      isActive
                        ? "border-white bg-white/15 scale-[1.03]"
                        : "border-white/10 bg-black/35 hover:border-white/25 hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, ${cfg.gradientStart}, ${cfg.gradientEnd})`,
                        }}
                      />
                      <span className="text-[10px] font-mono font-bold text-white">
                        Lv.{level}
                      </span>
                    </div>
                    <div className="text-[9px] font-mono text-purple-200/80 truncate mt-1">
                      {cfg.name.split(" ")[0]}
                    </div>
                    <div className="text-[10px] font-mono text-cyan-300 mt-0.5 tabular-nums">
                      {freq} Hz
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Frequency Synthesizer */}
            <div className="mt-3 p-3.5 rounded-xl bg-black/40 border border-white/10 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <Radio className="w-4 h-4 text-cyan-300" />
                <span className="text-[11px] font-mono font-bold text-white tabular-nums w-16">
                  {customFreq} Hz
                </span>
              </div>
              <input
                type="range"
                min="120"
                max="1480"
                step="10"
                value={customFreq}
                onChange={(e) => setCustomFreq(parseInt(e.target.value, 10))}
                className="flex-1 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                aria-label="Chime frequency in Hertz"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                {(["sine", "triangle", "sawtooth"] as OscillatorType[]).map((w) => (
                  <button
                    key={w}
                    onClick={() => setWaveform(w)}
                    className={`px-2 py-1 rounded-lg text-[9px] font-mono uppercase border transition-colors ${
                      waveform === w
                        ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-100"
                        : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {w.slice(0, 3)}
                  </button>
                ))}
                <button
                  onClick={handleTestCustomFreq}
                  className={`px-3 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all ${
                    activePad === "custom-tone"
                      ? "bg-cyan-400 text-slate-950 border-cyan-200"
                      : "bg-purple-600/80 hover:bg-purple-500 text-white border-purple-400/50"
                  }`}
                >
                  Test Tone
                </button>
              </div>
            </div>
          </section>

          {/* Core SFX Preview Pads */}
          <section>
            <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-purple-300 block mb-2.5">
              Physics &amp; Alert Cues
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {sfxPads.map((pad) => {
                const isActive = activePad === pad.id;
                return (
                  <button
                    key={pad.id}
                    onClick={() => {
                      pad.run();
                      flashPad(pad.id);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all active:scale-95 ${
                      isActive
                        ? "border-amber-300 bg-amber-500/20"
                        : "border-white/10 bg-black/35 hover:bg-white/[0.06] hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      {pad.icon}
                      <span className="text-[10px] font-display font-bold text-white truncate">
                        {pad.label}
                      </span>
                    </div>
                    <span className="text-[9px] font-mono text-slate-400 block">
                      {pad.detail}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <button
          onClick={() => {
            CosmicAudio.stopSoundscapePreview();
            setPreviewTrack(null);
            onClose();
          }}
          className="mt-2 w-full py-2.5 px-4 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-xl font-display font-medium text-sm transition-all shrink-0"
        >
          Close Soundboard
        </button>
      </div>
    </div>
  );
};
