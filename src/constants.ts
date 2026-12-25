import { CelestialType, DifficultyStage } from "./types";

export const TOTAL_LEVELS = 55;

const CORE_CELESTIAL_BODIES: CelestialType[] = [
  {
    level: 0,
    name: "Cosmic Meteorite",
    radius: 16,
    mass: 1.0,
    color: "#8B827D",
    gradientStart: "#C2B5AC",
    gradientEnd: "#463F3C",
    glowColor: "rgba(178, 164, 155, 0.28)",
    description: "An iron-rich asteroid fragment drifting through the belt.",
    sector: "Asteroid Belt",
    textureKind: "rocky",
  },
  {
    level: 1,
    name: "Luna (The Moon)",
    radius: 23,
    mass: 2.2,
    color: "#D3D7DE",
    gradientStart: "#FFFFFF",
    gradientEnd: "#7A8698",
    glowColor: "rgba(211, 215, 222, 0.38)",
    description: "A silver, cratered companion reflecting distant starlight.",
    sector: "Lunar Orbit",
    textureKind: "lunar",
  },
  {
    level: 2,
    name: "Pluto (Dwarf Planet)",
    radius: 30,
    mass: 4.2,
    color: "#6BA5D4",
    gradientStart: "#A6DAFF",
    gradientEnd: "#2B4C78",
    glowColor: "rgba(107, 165, 212, 0.45)",
    description: "A cryogenic wanderer sculpted from nitrogen glaciers.",
    sector: "Kuiper Rim",
    textureKind: "icy",
  },
  {
    level: 3,
    name: "Mercury",
    radius: 38,
    mass: 7.5,
    color: "#CBA469",
    gradientStart: "#FFE4A8",
    gradientEnd: "#775126",
    glowColor: "rgba(203, 164, 105, 0.42)",
    description: "A scorched metallic core forged beside the inner sun.",
    sector: "Inner System",
    textureKind: "rocky",
  },
  {
    level: 4,
    name: "Mars",
    radius: 47,
    mass: 12.0,
    color: "#CD5A3E",
    gradientStart: "#FC9373",
    gradientEnd: "#6B1F0E",
    glowColor: "rgba(205, 90, 62, 0.48)",
    description: "The rusted desert world with canyons of ancient dust.",
    sector: "Inner System",
    textureKind: "desert",
    hasMoon: true,
  },
  {
    level: 5,
    name: "Earth",
    radius: 56,
    mass: 19.0,
    color: "#2B82C9",
    gradientStart: "#7EC2FF",
    gradientEnd: "#0E395C",
    glowColor: "rgba(56, 162, 245, 0.55)",
    clouds: true,
    hasMoon: true,
    description: "A living sapphire sphere wrapped in swirling cloud decks.",
    sector: "Habitable Zone",
    textureKind: "ocean",
  },
  {
    level: 6,
    name: "Neptune",
    radius: 66,
    mass: 29.0,
    color: "#1B3B9D",
    gradientStart: "#4A8BFF",
    gradientEnd: "#0B154D",
    glowColor: "rgba(59, 125, 245, 0.58)",
    hasStorms: true,
    description: "A supersonic azure ice giant swept by diamond rain.",
    sector: "Gas Giant Ring",
    textureKind: "gas",
  },
  {
    level: 7,
    name: "Saturn",
    radius: 77,
    mass: 43.0,
    color: "#E2BF7D",
    gradientStart: "#FFF0B5",
    gradientEnd: "#8A6A2C",
    glowColor: "rgba(235, 200, 130, 0.55)",
    hasRings: true,
    ringColor: "rgba(247, 225, 172, 0.78)",
    hasStorms: true,
    description: "Crowned with luminous concentric rings of crystalline ice.",
    sector: "Gas Giant Ring",
    textureKind: "gas",
  },
  {
    level: 8,
    name: "Jupiter",
    radius: 89,
    mass: 62.0,
    color: "#D76D36",
    gradientStart: "#F6B486",
    gradientEnd: "#7A280A",
    glowColor: "rgba(215, 109, 54, 0.55)",
    hasStorms: true,
    hasMoon: true,
    description: "The storm sovereign anchored by the Great Red Vortex.",
    sector: "Gas Giant Ring",
    textureKind: "gas",
  },
  {
    level: 9,
    name: "Sol (Yellow Dwarf)",
    radius: 102,
    mass: 88.0,
    color: "#FFBD1B",
    gradientStart: "#FFFAA8",
    gradientEnd: "#AD6500",
    glowColor: "rgba(255, 189, 27, 0.75)",
    starsCount: 8,
    sparkle: true,
    description: "An incandescent fusion furnace illuminating the deep void.",
    sector: "Solar Core",
    textureKind: "star",
  },
  {
    level: 10,
    name: "Event Horizon Singularity",
    radius: 116,
    mass: 150.0,
    color: "#6D28D9",
    gradientStart: "#C4B5FD",
    gradientEnd: "#240B50",
    glowColor: "rgba(167, 139, 250, 0.85)",
    hasRings: true,
    ringColor: "rgba(196, 181, 253, 0.82)",
    starsCount: 16,
    sparkle: true,
    description: "A gravity well that twists starlight into a golden halo.",
    sector: "Singularity Apex",
    textureKind: "singularity",
  },
];

const SECTOR_NAMES = [
  "Asteroid Belt",
  "Lunar Orbit",
  "Gas Giant Ring",
  "Solar Core",
  "Pulsar Drift",
  "Quasar Frontier",
  "Singularity Apex",
];

const EXTENDED_BODY_NAMES: { name: string; kind: CelestialType["textureKind"]; hue: number; desc: string }[] = [
  { name: "Sirius Beacon", kind: "star", hue: 205, desc: "A blinding blue-white binary star blazing across nearby sectors." },
  { name: "Vega Prism", kind: "icy", hue: 192, desc: "A rapidly spinning polar star wrapped in an equatorial halo." },
  { name: "Rigel Supergiant", kind: "star", hue: 218, desc: "A colossal azure beacon radiating furious ultraviolet winds." },
  { name: "Betelgeuse Ember", kind: "star", hue: 18, desc: "A turbulent red supergiant pulsing on the edge of collapse." },
  { name: "Crab Pulsar", kind: "exotic", hue: 174, desc: "A magnetized neutron relic flashing beams thirty times a second." },
  { name: "Vela Magnetar", kind: "exotic", hue: 266, desc: "A dense star forged inside an unimaginable magnetic cage." },
  { name: "Cygnus X-1", kind: "singularity", hue: 282, desc: "A twin-bound black hole sipping plasma from a giant companion." },
  { name: "Kepler Eden", kind: "ocean", hue: 158, desc: "A lush exoplanet ringed by twin emerald aurorae." },
  { name: "Gliese Frost", kind: "icy", hue: 186, desc: "A tidally locked crystal sphere of pressurized diamond ice." },
  { name: "Proxima Flare", kind: "star", hue: 8, desc: "A feisty crimson dwarf erupting with superheated prominences." },
  { name: "Orion Nursery", kind: "exotic", hue: 312, desc: "A swirling violet nebula birthing clusters of newborn stars." },
  { name: "Carina Pillar", kind: "gas", hue: 28, desc: "Towering ribbons of ionized dust sculpted by fierce radiation." },
  { name: "Helix Iris", kind: "exotic", hue: 165, desc: "A glowing cyan planetary shell expanding in perfect symmetry." },
  { name: "Eagle Spire", kind: "desert", hue: 36, desc: "A dense cloud-forged core gilded with golden starlight." },
  { name: "Magellan Cloud", kind: "exotic", hue: 235, desc: "A dwarf galaxy compressed into a crystalline gravitational orb." },
  { name: "Andromeda Halo", kind: "gas", hue: 256, desc: "A spiral tide of a trillion shimmering suns orbiting as one." },
  { name: "Triangulum Core", kind: "star", hue: 48, desc: "A radiant spiral nucleus humming with young blue giants." },
  { name: "Sombrero Ring", kind: "gas", hue: 42, desc: "A majestic dust-ringed disk glowing with warm amber light." },
  { name: "Whirlpool Twin", kind: "exotic", hue: 295, desc: "Two locked spiral engines trading luminous bridges of gas." },
  { name: "Centaurus Jet", kind: "singularity", hue: 332, desc: "A relativistic jet engine punching clean through galactic haze." },
  { name: "Perseus Cluster", kind: "exotic", hue: 224, desc: "An echoing cosmic cavity ringing with deep acoustic waves." },
  { name: "Virgo Citadel", kind: "star", hue: 55, desc: "A towering super-cluster anchoring thousands of island universes." },
  { name: "Laniakea Current", kind: "ocean", hue: 196, desc: "A flowing river of dark matter carrying galaxies downrange." },
  { name: "Great Attractor", kind: "singularity", hue: 278, desc: "An unseen gravitational throne pulling entire filaments inward." },
  { name: "Shapley Beacon", kind: "star", hue: 34, desc: "The brightest concentration of galactic mass in the local sky." },
  { name: "Sagittarius A*", kind: "singularity", hue: 30, desc: "The swirling golden heart governing our Milky Way spiral." },
  { name: "TON 618 Titan", kind: "singularity", hue: 344, desc: "A quasar engine outshining entire galaxies from across time." },
  { name: "Phoenix A Core", kind: "star", hue: 12, desc: "A roaring furnace of fusion and relativistic fire." },
  { name: "Bootes Void Orb", kind: "singularity", hue: 248, desc: "A serene sphere carved out of absolute cosmic silence." },
  { name: "Sculptor Crown", kind: "gas", hue: 162, desc: "A starburst ring forging new worlds at blistering speed." },
  { name: "Hydra Filament", kind: "exotic", hue: 202, desc: "A braided web of glowing dark-matter nodes." },
  { name: "Fornax Lens", kind: "icy", hue: 178, desc: "A curved mirage of light bent into glowing Einstein rings." },
  { name: "Draco Citadel", kind: "rocky", hue: 268, desc: "An ancient metallic vault steeped in violet pulsar light." },
  { name: "Lyra Resonance", kind: "exotic", hue: 290, desc: "A harmonic nebula humming across celestial octave bands." },
  { name: "Cygnus Veil", kind: "ocean", hue: 184, desc: "Gossamer blue shockwaves woven from a supernova shell." },
  { name: "Tarantula Spire", kind: "star", hue: 350, desc: "The fiercest stellar foundry blazing in the local group." },
  { name: "Pleiades Seven", kind: "icy", hue: 212, desc: "A sapphire reflection cluster veiled in silver dust." },
  { name: "Hyperion Vault", kind: "rocky", hue: 40, desc: "A tumbling golden giant hiding cavernous subsurface chambers." },
  { name: "Chronos Wheel", kind: "exotic", hue: 52, desc: "A time-dilating ring spinning in crisp golden equilibrium." },
  { name: "Aether Prism", kind: "exotic", hue: 148, desc: "A refractive crystal orb splitting cosmic rays into spectra." },
  { name: "Nova Zenith", kind: "star", hue: 320, desc: "A rising magenta dawn heralding a brand-new era." },
  { name: "Astral Meridian", kind: "singularity", hue: 242, desc: "A shimmering axis aligning outer galaxies on one plane." },
  { name: "Celestial Loom", kind: "exotic", hue: 274, desc: "An interwoven lattice of glowing starlight threads." },
  { name: "Omega Singularity", kind: "singularity", hue: 300, desc: "The apex convergence where every horizon becomes pure light." },
];

export const CELESTIAL_BODIES: CelestialType[] = [
  ...CORE_CELESTIAL_BODIES,
  ...EXTENDED_BODY_NAMES.map((entry, idx) => {
    const level = CORE_CELESTIAL_BODIES.length + idx; // 11..54 (55 levels total!)
    const excess = level - 10;
    const radius = Math.min(136, 116 + Math.round(excess * 0.45));
    const mass = 150.0 * Math.pow(1.09, excess);
    const hue = entry.hue;
    const sectorIdx = Math.min(SECTOR_NAMES.length - 1, 3 + Math.floor(excess / 12));
    return {
      level,
      name: entry.name,
      radius,
      mass,
      color: `hsl(${hue}, 82%, 54%)`,
      gradientStart: `hsl(${(hue + 22) % 360}, 92%, 74%)`,
      gradientEnd: `hsl(${(hue - 30 + 360) % 360}, 78%, 22%)`,
      glowColor: `hsla(${hue}, 90%, 62%, 0.68)`,
      description: entry.desc,
      hasRings: level % 3 === 1 || entry.kind === "singularity",
      ringColor: `hsla(${(hue + 65) % 360}, 85%, 78%, 0.72)`,
      hasStorms: entry.kind === "gas" || level % 4 === 2,
      clouds: entry.kind === "ocean",
      hasMoon: level % 5 === 0,
      starsCount: entry.kind === "star" || entry.kind === "exotic" ? 12 + (excess % 10) : undefined,
      sparkle: level % 2 === 0 || entry.kind === "singularity",
      sector: SECTOR_NAMES[sectorIdx],
      textureKind: entry.kind,
    };
  }),
];

const STAGE_ACCENTS = ["#a78bfa", "#60a5fa", "#2dd4bf", "#fbbf24", "#fb7185", "#c084fc", "#f59e0b"];

// 55 Escalating Difficulty Stages
export const DIFFICULTY_STAGES: DifficultyStage[] = Array.from({ length: TOTAL_LEVELS }, (_, idx) => {
  const stage = idx + 1; // 1..55
  const sectorIdx = Math.min(SECTOR_NAMES.length - 1, Math.floor((stage - 1) / 8));
  const sector = SECTOR_NAMES[sectorIdx];
  const body = CELESTIAL_BODIES[Math.min(CELESTIAL_BODIES.length - 1, idx)];
  // Smooth escalating score threshold curve: Stage 1 = 0, Stage 2 = 250, Stage 10 = ~7k, Stage 55 = ~310k
  const targetScore = idx === 0 ? 0 : Math.round(180 * Math.pow(idx, 1.85) / 10) * 10;
  const isChallenge = stage % 10 === 0;
  // Progressive gravity ramp from 0.28 -> 0.56 (slight extra pull on challenge stages)
  const gravity = parseFloat((0.28 + idx * 0.0052 + (isChallenge ? 0.035 : 0)).toFixed(4));
  // Solar flare chance increases smoothly with stage
  const flareChance = parseFloat((0.0009 + idx * 0.000045 + (isChallenge ? 0.0006 : 0)).toFixed(6));
  // Bonus score multiplier rewards surviving higher difficulty stages
  const scoreMultiplier = parseFloat((1.0 + idx * 0.05 + (isChallenge ? 0.25 : 0)).toFixed(2));
  // Unlock higher drop tiers as players pass stage milestones
  const maxDropLevel = stage >= 45 ? 8 : stage >= 35 ? 7 : stage >= 20 ? 6 : stage >= 10 ? 5 : 4;
  // Sector hazard type rotates between drifting debris and micro gravity wells
  const hazardType: DifficultyStage["hazardType"] =
    stage < 3
      ? "none"
      : stage < 18
        ? "debris"
        : isChallenge || stage >= 26
          ? "gravity_well"
          : stage % 2 === 0
            ? "gravity_well"
            : "debris";
  const challengeBonus = isChallenge ? stage * 120 : 0;

  return {
    stage,
    title: body.name,
    sector,
    targetScore,
    gravity,
    flareChance,
    scoreMultiplier,
    accentColor: isChallenge ? "#fbbf24" : STAGE_ACCENTS[sectorIdx],
    maxDropLevel,
    isChallenge,
    challengeBonus,
    hazardType,
  };
});

export function getStageForScore(score: number, highestLevel: number): DifficultyStage {
  let reached = DIFFICULTY_STAGES[0];
  for (let i = 0; i < DIFFICULTY_STAGES.length; i++) {
    const s = DIFFICULTY_STAGES[i];
    // Advance either by hitting the target score OR discovering that celestial level
    if (score >= s.targetScore || highestLevel >= i) {
      reached = s;
    }
  }
  return reached;
}

export function getNextStage(currentStage: number): DifficultyStage | null {
  if (currentStage >= TOTAL_LEVELS) return null;
  return DIFFICULTY_STAGES[currentStage] || null;
}

export function getCelestialConfig(level: number): CelestialType {
  if (level >= 0 && level < CELESTIAL_BODIES.length) {
    return CELESTIAL_BODIES[level];
  }

  // Fallback for ultra-endless levels beyond 54
  const excess = level - (CELESTIAL_BODIES.length - 1);
  const radius = 136;
  const mass = 150.0 * Math.pow(1.09, level - 10);
  const hue = (level * 57) % 360;
  return {
    level,
    name: `Apex Singularity Mk.${excess}`,
    radius,
    mass,
    color: `hsl(${hue}, 86%, 56%)`,
    gradientStart: `hsl(${(hue + 25) % 360}, 95%, 74%)`,
    gradientEnd: `hsl(${(hue - 35 + 360) % 360}, 85%, 22%)`,
    glowColor: `hsla(${hue}, 90%, 62%, 0.72)`,
    description: "An ultra-luminous entity forged beyond the fifty-fifth horizon.",
    hasRings: true,
    ringColor: `hsla(${(hue + 80) % 360}, 85%, 78%, 0.75)`,
    sparkle: true,
    starsCount: 18,
    sector: "Singularity Apex",
    textureKind: "singularity",
  };
}

export const MAX_DROP_LEVEL = 4;

export const CONTAINER_WIDTH = 460;
export const CONTAINER_HEIGHT = 680;
export const DANGER_ZONE_Y = 120; // settled bodies above this will trigger danger warning
export const GAME_OVER_TIME_LIMIT = 4000; // 4 seconds in danger zone triggers game over
export const BLITZ_DURATION_MS = 180000; // 3-minute Blitz countdown
