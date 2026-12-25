<div align="center">

<!-- Cosmic Hero Header -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:070312,45:240b50,100:6d28d9&height=220&section=header&text=COSMIC%20MERGER&fontSize=52&fontColor=f5f3ff&fontAlignY=40&desc=3D%20Celestial%20Drop-and-Merge%20Physics%20Puzzle&descAlignY=63&descSize=18&animation=fadeIn" alt="Cosmic Merger Banner" width="100%" />

<p>
  <strong>Drop meteorites, fuse worlds, survive solar flares, and forge singularities inside a real-time Three.js containment field.</strong>
</p>

<p>
  <a href="https://rrkpublisher56955.github.io/Cosmic-Merger/">
    <img src="https://img.shields.io/badge/PLAY%20LIVE-GitHub%20Pages-7c3aed?style=for-the-badge&logo=githubpages&logoColor=white" alt="Play Live on GitHub Pages" />
  </a>
  <img src="https://img.shields.io/badge/Three.js-0.188-049ef4?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=0b1020" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Vite-6.2-646cff?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
</p>

<p>
  <a href="https://rrkpublisher56955.github.io/Cosmic-Merger/">Live Game</a> •
  <a href="#-features">Features</a> •
  <a href="#-game-modes">Game Modes</a> •
  <a href="#-controls">Controls</a> •
  <a href="#-progression--sectors">55-Stage Progression</a> •
  <a href="#-local-development">Local Setup</a>
</p>

</div>

---

## ✨ Overview

**Cosmic Merger** is a 3D physics-driven celestial drop-and-merge puzzle game. Aim and release orbiting bodies—starting from **Cosmic Meteorites** and **Luna** up through **Earth**, **Saturn**, **Sol**, and **55 escalating cosmic tiers** ending at **Omega Singularity**—while navigating rising gravity, solar flares, drifting debris, and micro gravity wells.

> [!TIP]
> **Play instantly in your browser:** [https://rrkpublisher56955.github.io/Cosmic-Merger/](https://rrkpublisher56955.github.io/Cosmic-Merger/)

---

## 🚀 Features

| Category | Highlights |
| :--- | :--- |
| **3D WebGL Engine** | Real-time Three.js containment jar, procedural planetary textures (`cosmicTextures3D.ts`), selective Unreal Bloom post-processing, 3D shockwave rings, and an animated 3D intro backdrop (`CosmicIntroBackdrop3D.tsx`). |
| **55 Cosmic Tiers** | Climb from **Level 0 (Cosmic Meteorite)** to **Level 54 (Omega Singularity)**—plus endless `Apex Singularity Mk.N` scaling beyond Level 54. |
| **Dynamic Stage Hazards** | 55 escalating difficulty stages across **7 sectors**, featuring **Boss / Challenge stages every 10 levels**, drifting **Debris** obstacles, and **Micro Gravity Wells**. |
| **Tactical Mechanics** | **Hold-to-Swap** reserve slot (once per drop), **Gravity Shake** jolt with emergency **RESCUE** mode, match-highlight glow on identical spheres, and **Close-Call Rescue (+250 pts)** bonuses. |
| **Cosmic Events** | Periodic **Solar Flares** spike gravity to `2.5x`, while fusing two **Level 9 Sol** stars unleashes a 3D **Black Hole** accretion vortex. |
| **Daily Missions** | Daily rotating mission pool with live progress bars, score bonuses, and stackable multipliers. |
| **WebAudio Soundscape** | Built-in **Cosmic Soundboard** (`CosmicSoundboardModal.tsx`), 3 procedural ambient soundscapes (*Starlight Drift*, *Nebula Echoes*, *Supernova Pulse*) with optional 90s auto-cycle, and fusion chime synthesis. |
| **Visual Customization** | Choose between 3 particle aesthetics in **Quantum Settings**: **Nebula Dust**, **Quantum Sparkles**, and **Starfire Trails**. |
| **Archives & Leaderboards** | Built-in **Planet Pedia** lore encyclopedia and mode-filtered **High Scores** with local persistence. |

---

## 🎮 Game Modes

| Mode | Ruleset | Best For |
| :--- | :--- | :--- |
| **Classic** | Settled bodies crossing the top danger line start a **4-second** collapse countdown. Pull them back under to earn a **+250 Close-Call Rescue** bonus. | High-stakes survival & stage climbing |
| **Zen** | Disables game-over collapse so you can experiment freely with giant fusions and chain reactions. | Relaxed sandbox experimentation |
| **3-Min Blitz** | Race against a **3-minute** (`180s`) countdown while avoiding danger-line overflow to maximize your score. | Fast-paced arcade runs |

---

## 🕹️ Controls

| Action | Mouse / Touch | Keyboard |
| :--- | :--- | :--- |
| **Aim Sphere** | Move cursor (or drag on touch) | `←` / `→` or `A` / `D` |
| **Drop Sphere** | Left-click (or release touch) | `Space` or `Enter` |
| **Hold / Swap Sphere** | Click the **Hold** slot | `C` or `Shift` |
| **Pause / Resume** | Pause button | `P` |
| **Close Modal / Pause** | Modal close button | `Esc` |

---

## 🌌 Progression & Sectors

Every 8 stages advances you deeper into the cosmos, increasing gravity, solar flare intensity, score multipliers, and unlocking higher starting drop tiers (`maxDropLevel` from `4` up to `8`). Stages divisible by `10` trigger golden **BOSS** challenge stages with extra score bonuses.

<details>
<summary><strong>View Core Celestial Tiers (Levels 0–10) &amp; 7 Cosmic Sectors</strong></summary>

| Level | Celestial Body | Sector |
| :---: | :--- | :--- |
| `0` | **Cosmic Meteorite** | Asteroid Belt |
| `1` | **Luna (The Moon)** | Lunar Orbit |
| `2` | **Pluto (Dwarf Planet)** | Kuiper Rim |
| `3` | **Mercury** | Inner System |
| `4` | **Mars** | Inner System |
| `5` | **Earth** | Habitable Zone |
| `6` | **Neptune** | Gas Giant Ring |
| `7` | **Saturn** | Gas Giant Ring |
| `8` | **Jupiter** | Gas Giant Ring |
| `9` | **Sol (Yellow Dwarf)** | Solar Core |
| `10` | **Event Horizon Singularity** | Singularity Apex |

**Beyond Level 10:** Levels `11–54` continue through *Sirius Beacon*, *Crab Pulsar*, *Cygnus X-1*, *Sagittarius A\**, *TON 618 Titan*, and *Omega Singularity* across **Pulsar Drift**, **Quasar Frontier**, and **Singularity Apex**.

</details>

---

## 🗂️ Project Structure

```text
Cosmic-Merger/
├── .github/workflows/pages.yml          # Automated build & GitHub Pages deployment
├── index.html                           # App entry document & SVG icon
├── package.json                         # Dependencies and npm scripts
├── vite.config.ts                       # Vite + Tailwind v4 configuration
└── src/
    ├── App.tsx                          # Core game loop, modes, missions & HUD
    ├── constants.ts                     # 55 celestial bodies, stages & balance curves
    ├── types.ts                         # Physics, stage, hazard & mission types
    ├── components/
    │   ├── CosmicIntroBackdrop3D.tsx    # 3D animated start screen backdrop
    │   ├── CosmicScene3D.tsx            # Three.js containment jar, bloom & shockwaves
    │   ├── CosmicSoundboardModal.tsx    # Interactive WebAudio soundboard
    │   ├── DailyMissionCard.tsx         # Daily mission objectives & boost HUD
    │   ├── HighScoresModal.tsx          # Mode-filtered leaderboard & milestones
    │   ├── HowToPlay.tsx                # Mission Rules & 55-tier Planet Pedia
    │   ├── ProgressionLegend.tsx        # Celestial tier reference strip
    │   ├── ScoreBoard.tsx               # Live score, stage progress & controls
    │   └── SettingsModal.tsx            # Particle aesthetics & ambient audio settings
    └── utils/
        ├── audio.ts                     # Procedural WebAudio synth & soundscapes
        ├── cosmicTextures3D.ts          # Procedural Three.js planetary textures
        └── physics.ts                   # 2D collision, gravity & settling physics
```

---

## 🛠️ Local Development

```bash
# 1. Clone the repository
git clone https://github.com/rrkpublisher56955/Cosmic-Merger.git
cd Cosmic-Merger

# 2. Install dependencies
npm install

# 3. Start the Vite dev server (http://localhost:3000)
npm run dev

# 4. Type-check and build for production
npm run lint
npm run build
```

---

<div align="center">
  <sub>Built with React, TypeScript, Three.js, Tailwind CSS, and Vite • Deployed via GitHub Actions &amp; GitHub Pages</sub>
</div>
