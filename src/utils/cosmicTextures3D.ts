import * as THREE from "three";
import { CelestialType } from "../types";

export interface PlanetTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

// Deterministic PRNG for repeatable, artifact-free procedural maps
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, periodX: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;

  const a = hash2D(x0, yi, seed);
  const b = hash2D(x1, yi, seed);
  const c = hash2D(x0, yi + 1, seed);
  const d = hash2D(x1, yi + 1, seed);

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, basePeriodX: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x * freq, y * freq, basePeriodX * freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function configureTexture(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  anisotropy: number,
  wrapS: THREE.Wrapping = THREE.RepeatWrapping
): THREE.CanvasTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export class CosmicTextureCache {
  private anisotropy: number;
  private isSoftwareGl: boolean;
  private planetCache = new Map<number, PlanetTextureSet>();
  private ringCache = new Map<string, THREE.CanvasTexture>();
  private cloudTexture: THREE.CanvasTexture | null = null;
  private accretionTexture: THREE.CanvasTexture | null = null;
  private glowSpriteTexture: THREE.CanvasTexture | null = null;
  private crystalSpriteTexture: THREE.CanvasTexture | null = null;
  private brushedMetalTexture: THREE.CanvasTexture | null = null;

  constructor(anisotropy: number, isSoftwareGl: boolean) {
    this.anisotropy = isSoftwareGl ? 1 : Math.min(8, anisotropy);
    this.isSoftwareGl = isSoftwareGl;
  }

  public getPlanetTextures(cfg: CelestialType): PlanetTextureSet {
    const existing = this.planetCache.get(cfg.level);
    if (existing) return existing;

    const width = this.isSoftwareGl ? 256 : 512;
    const height = this.isSoftwareGl ? 128 : 256;
    const kind = cfg.textureKind || "rocky";
    const seed = cfg.level * 137 + 29;
    const rand = mulberry32(seed);

    const albedoCanvas = document.createElement("canvas");
    albedoCanvas.width = width;
    albedoCanvas.height = height;
    const aCtx = albedoCanvas.getContext("2d")!;

    const bumpCanvas = document.createElement("canvas");
    bumpCanvas.width = width;
    bumpCanvas.height = height;
    const bCtx = bumpCanvas.getContext("2d")!;

    const roughCanvas = document.createElement("canvas");
    roughCanvas.width = width;
    roughCanvas.height = height;
    const rCtx = roughCanvas.getContext("2d")!;

    const cStart = new THREE.Color(cfg.gradientStart);
    const cCore = new THREE.Color(cfg.color);
    const cEnd = new THREE.Color(cfg.gradientEnd);

    const aImg = aCtx.createImageData(width, height);
    const bImg = bCtx.createImageData(width, height);
    const rImg = rCtx.createImageData(width, height);
    const temp = new THREE.Color();

    let emissiveCanvas: HTMLCanvasElement | undefined;
    let eCtx: CanvasRenderingContext2D | undefined;
    let eImg: ImageData | undefined;

    if (kind === "star" || kind === "exotic" || kind === "singularity") {
      emissiveCanvas = document.createElement("canvas");
      emissiveCanvas.width = width;
      emissiveCanvas.height = height;
      eCtx = emissiveCanvas.getContext("2d")!;
      eImg = eCtx.createImageData(width, height);
    }

    for (let y = 0; y < height; y++) {
      const v = y / height;
      const lat = Math.abs(v - 0.5) * 2; // 0 equator -> 1 pole
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const idx = (y * width + x) * 4;

        let n = 0;
        let bump = 0.5;
        let rough = 0.72;
        let em = 0;

        if (kind === "gas") {
          const warp = fbm(u * 8, v * 8, 8, seed, 4) * 0.22;
          const bands = Math.sin((v * 14 + warp) * Math.PI * 2) * 0.5 + 0.5;
          const fine = fbm(u * 16 + warp * 2, v * 10, 16, seed + 17, 3);
          n = bands * 0.68 + fine * 0.32;
          bump = 0.46 + (bands - 0.5) * 0.14;
          rough = 0.68 - fine * 0.14;
        } else if (kind === "ocean") {
          const cont = fbm(u * 6, v * 4, 6, seed, 5);
          const detail = fbm(u * 14, v * 10, 14, seed + 41, 3);
          const isIce = lat > 0.8 + (detail - 0.5) * 0.15;
          if (isIce) {
            temp.setRGB(0.88, 0.94, 0.98);
            bump = 0.58;
            rough = 0.48;
          } else if (cont > 0.53) {
            // Landmasses with coastal greens & alpine tans
            const elev = Math.min(1, (cont - 0.53) / 0.3);
            temp.setRGB(
              0.16 + elev * 0.34,
              0.42 + (1 - elev) * 0.18 - elev * 0.08,
              0.16 + elev * 0.14
            );
            bump = 0.62 + elev * 0.32;
            rough = 0.86;
          } else {
            // Deep to shallow ocean
            const depth = Math.max(0, cont / 0.53);
            temp.copy(cEnd).lerp(cCore, depth * 0.85).lerp(cStart, Math.pow(depth, 4) * 0.4);
            bump = 0.35;
            rough = 0.22;
          }
          aImg.data[idx] = Math.min(255, Math.round(temp.r * 255));
          aImg.data[idx + 1] = Math.min(255, Math.round(temp.g * 255));
          aImg.data[idx + 2] = Math.min(255, Math.round(temp.b * 255));
          aImg.data[idx + 3] = 255;
          const bv = Math.round(Math.max(0, Math.min(1, bump)) * 255);
          const rv = Math.round(Math.max(0, Math.min(1, rough)) * 255);
          bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
          bImg.data[idx + 3] = 255;
          rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
          rImg.data[idx + 3] = 255;
          continue;
        } else if (kind === "star") {
          const gran = fbm(u * 12, v * 8, 12, seed, 4);
          const flare = fbm(u * 6 + gran * 1.4, v * 6, 6, seed + 53, 3);
          n = Math.min(1, gran * 0.55 + flare * 0.65);
          bump = 0.4 + n * 0.25;
          rough = 0.45;
          em = Math.pow(n, 0.85);
        } else if (kind === "singularity") {
          const swirl = fbm(u * 10 + Math.sin(v * Math.PI * 6) * 0.35, v * 8, 10, seed, 4);
          const eqGlow = Math.exp(-Math.pow((v - 0.5) * 6.5, 2));
          n = Math.min(1, swirl * 0.42 + eqGlow * 0.58);
          bump = 0.3 + eqGlow * 0.35;
          rough = 0.14;
          em = Math.min(1, eqGlow * 0.92 + swirl * 0.35);
        } else if (kind === "exotic") {
          const plasma = fbm(u * 10, v * 8, 10, seed, 4);
          const vein = Math.abs(Math.sin((plasma * 5 + u * 3 + v * 2) * Math.PI));
          n = plasma * 0.6 + (1 - vein) * 0.4;
          bump = 0.35 + (1 - vein) * 0.5;
          rough = 0.28 + vein * 0.3;
          em = Math.pow(1 - vein, 2) * 0.95;
        } else if (kind === "icy") {
          const ridges = fbm(u * 8, v * 6, 8, seed, 4);
          const cracks = Math.abs(Math.sin((ridges * 6 + u * 4) * Math.PI));
          n = ridges * 0.72 + (1 - cracks) * 0.28 + (lat > 0.75 ? 0.15 : 0);
          bump = 0.35 + (1 - cracks) * 0.45 + ridges * 0.15;
          rough = 0.24 + cracks * 0.28;
        } else if (kind === "desert") {
          const dunes = fbm(u * 10, v * 6, 10, seed, 4);
          const canyon = Math.abs(dunes - 0.48) < 0.04 ? 0.18 : 0;
          n = Math.max(0, dunes - canyon) + (lat > 0.87 ? 0.35 : 0);
          bump = 0.5 + (dunes - 0.5) * 0.55 - canyon * 1.4;
          rough = lat > 0.87 ? 0.42 : 0.88;
        } else {
          // rocky / lunar
          const base = fbm(u * 8, v * 6, 8, seed, 4);
          const micro = fbm(u * 20, v * 14, 20, seed + 19, 3);
          n = base * 0.68 + micro * 0.32;
          bump = 0.25 + n * 0.75;
          rough = 0.78 + (1 - micro) * 0.18;
        }

        if (kind === "singularity") {
          temp.setRGB(0.03, 0.01, 0.06).lerp(cCore, n * 0.75).lerp(cStart, Math.pow(n, 3) * 0.9);
        } else {
          const clamped = Math.max(0, Math.min(1, n));
          if (clamped < 0.5) {
            temp.copy(cEnd).lerp(cCore, clamped * 2);
          } else {
            temp.copy(cCore).lerp(cStart, (clamped - 0.5) * 2);
          }
        }

        aImg.data[idx] = Math.min(255, Math.round(temp.r * 255));
        aImg.data[idx + 1] = Math.min(255, Math.round(temp.g * 255));
        aImg.data[idx + 2] = Math.min(255, Math.round(temp.b * 255));
        aImg.data[idx + 3] = 255;

        const bv = Math.round(Math.max(0, Math.min(1, bump)) * 255);
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;

        const rv = Math.round(Math.max(0, Math.min(1, rough)) * 255);
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;

        if (eImg) {
          eImg.data[idx] = Math.min(255, Math.round(temp.r * em * 255));
          eImg.data[idx + 1] = Math.min(255, Math.round(temp.g * em * 255));
          eImg.data[idx + 2] = Math.min(255, Math.round(temp.b * em * 255));
          eImg.data[idx + 3] = 255;
        }
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    if (eCtx && eImg) eCtx.putImageData(eImg, 0, 0);

    // Stamp realistic multi-scale impact craters onto rocky/lunar/desert bodies
    if (kind === "rocky" || kind === "lunar" || kind === "desert") {
      const craterCount = kind === "lunar" ? 28 : 16;
      for (let i = 0; i < craterCount; i++) {
        const cx = rand() * width;
        const cy = (0.12 + rand() * 0.76) * height;
        const cr = (0.02 + rand() * 0.055) * height;

        const cGrad = aCtx.createRadialGradient(cx, cy, cr * 0.1, cx, cy, cr);
        cGrad.addColorStop(0, "rgba(0,0,0,0.28)");
        cGrad.addColorStop(0.7, "rgba(0,0,0,0.18)");
        cGrad.addColorStop(0.88, "rgba(255,255,255,0.22)");
        cGrad.addColorStop(1, "rgba(255,255,255,0)");
        aCtx.fillStyle = cGrad;
        aCtx.beginPath();
        aCtx.arc(cx, cy, cr, 0, Math.PI * 2);
        aCtx.fill();

        const bGrad = bCtx.createRadialGradient(cx, cy, cr * 0.05, cx, cy, cr);
        bGrad.addColorStop(0, "rgba(20,20,20,0.75)");
        bGrad.addColorStop(0.76, "rgba(20,20,20,0.5)");
        bGrad.addColorStop(0.9, "rgba(245,245,245,0.85)");
        bGrad.addColorStop(1, "rgba(128,128,128,0)");
        bCtx.fillStyle = bGrad;
        bCtx.beginPath();
        bCtx.arc(cx, cy, cr, 0, Math.PI * 2);
        bCtx.fill();
      }
    }

    // Stamp Great Red/Azure Spot oval vortex on gas giants
    if (kind === "gas" && cfg.hasStorms) {
      const sx = width * (0.35 + rand() * 0.3);
      const sy = height * (0.58 + (rand() - 0.5) * 0.14);
      const rx = width * 0.085;
      const ry = height * 0.068;
      aCtx.save();
      aCtx.translate(sx, sy);
      const sGrad = aCtx.createRadialGradient(0, 0, ry * 0.1, 0, 0, rx);
      sGrad.addColorStop(0, cfg.level === 8 ? "rgba(182, 58, 28, 0.92)" : "rgba(255,255,255,0.32)");
      sGrad.addColorStop(0.6, cfg.level === 8 ? "rgba(235, 118, 62, 0.65)" : "rgba(140,210,255,0.22)");
      sGrad.addColorStop(1, "rgba(0,0,0,0)");
      aCtx.scale(1, ry / rx);
      aCtx.fillStyle = sGrad;
      aCtx.beginPath();
      aCtx.arc(0, 0, rx, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    }

    const result: PlanetTextureSet = {
      map: configureTexture(new THREE.CanvasTexture(albedoCanvas), true, this.anisotropy),
      bumpMap: configureTexture(new THREE.CanvasTexture(bumpCanvas), false, this.anisotropy),
      roughnessMap: configureTexture(new THREE.CanvasTexture(roughCanvas), false, this.anisotropy),
      emissiveMap: emissiveCanvas
        ? configureTexture(new THREE.CanvasTexture(emissiveCanvas), true, this.anisotropy)
        : undefined,
    };

    this.planetCache.set(cfg.level, result);
    return result;
  }

  public getCloudTexture(): THREE.CanvasTexture {
    if (this.cloudTexture) return this.cloudTexture;
    const width = this.isSoftwareGl ? 256 : 512;
    const height = this.isSoftwareGl ? 128 : 256;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const v = y / height;
        const n = fbm(u * 8, v * 5, 8, 911, 4);
        const alpha = n > 0.5 ? Math.min(1, (n - 0.5) * 3.1) : 0;
        const idx = (y * width + x) * 4;
        img.data[idx] = 255;
        img.data[idx + 1] = 255;
        img.data[idx + 2] = 255;
        img.data[idx + 3] = Math.round(alpha * 225);
      }
    }
    ctx.putImageData(img, 0, 0);
    this.cloudTexture = configureTexture(new THREE.CanvasTexture(canvas), true, this.anisotropy);
    return this.cloudTexture;
  }

  public getRingTexture(ringColor: string): THREE.CanvasTexture {
    const cached = this.ringCache.get(ringColor);
    if (cached) return cached;

    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const cx = size / 2;
    const cy = size / 2;
    const col = new THREE.Color(ringColor.startsWith("hsla") || ringColor.startsWith("rgba") ? "#f5deb3" : ringColor);
    const match = ringColor.match(/hsla?\(([\d.]+),\s*([\d.]+)%?,\s*([\d.]+)%?/);
    if (match) {
      col.setHSL(parseFloat(match[1]) / 360, parseFloat(match[2]) / 100, parseFloat(match[3]) / 100);
    }

    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);

    const grad = ctx.createRadialGradient(cx, cy, size * 0.22, cx, cy, size * 0.49);
    grad.addColorStop(0.0, `rgba(${r},${g},${b},0)`);
    grad.addColorStop(0.12, `rgba(${r},${g},${b},0.65)`);
    grad.addColorStop(0.28, `rgba(${Math.min(255, r + 25)},${Math.min(255, g + 25)},${Math.min(255, b + 20)},0.92)`);
    grad.addColorStop(0.45, `rgba(${r},${g},${b},0.55)`);
    grad.addColorStop(0.56, `rgba(${r},${g},${b},0.12)`); // Cassini-style gap
    grad.addColorStop(0.62, `rgba(${r},${g},${b},0.78)`);
    grad.addColorStop(0.84, `rgba(${Math.max(0, r - 30)},${Math.max(0, g - 30)},${Math.max(0, b - 25)},0.45)`);
    grad.addColorStop(1.0, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
    ctx.fill();

    // Subtle concentric ice track rings
    for (let rad = size * 0.25; rad < size * 0.48; rad += 6) {
      ctx.strokeStyle = `rgba(255,255,255,${0.04 + (rad % 18 === 0 ? 0.08 : 0)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    const tex = configureTexture(
      new THREE.CanvasTexture(canvas),
      true,
      this.anisotropy,
      THREE.ClampToEdgeWrapping
    );
    this.ringCache.set(ringColor, tex);
    return tex;
  }

  public getAccretionTexture(): THREE.CanvasTexture {
    if (this.accretionTexture) return this.accretionTexture;
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.5);
    grad.addColorStop(0.0, "rgba(0,0,0,0)");
    grad.addColorStop(0.18, "rgba(255,245,210,0.98)");
    grad.addColorStop(0.32, "rgba(245,158,11,0.85)");
    grad.addColorStop(0.55, "rgba(139,92,246,0.68)");
    grad.addColorStop(0.82, "rgba(56,189,248,0.22)");
    grad.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Spiral arms
    ctx.save();
    ctx.translate(cx, cy);
    for (let arm = 0; arm < 5; arm++) {
      ctx.rotate((Math.PI * 2) / 5);
      ctx.strokeStyle = arm % 2 === 0 ? "rgba(255,230,180,0.35)" : "rgba(167,139,250,0.4)";
      ctx.lineWidth = 10;
      ctx.beginPath();
      for (let t = 0; t < 1; t += 0.04) {
        const rr = size * (0.14 + t * 0.34);
        const aa = t * Math.PI * 1.4;
        if (t === 0) ctx.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
        else ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
      }
      ctx.stroke();
    }
    ctx.restore();

    this.accretionTexture = configureTexture(
      new THREE.CanvasTexture(canvas),
      true,
      this.anisotropy,
      THREE.ClampToEdgeWrapping
    );
    return this.accretionTexture;
  }

  public getGlowSpriteTexture(): THREE.CanvasTexture {
    if (this.glowSpriteTexture) return this.glowSpriteTexture;
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, "rgba(255,255,255,1)");
    grad.addColorStop(0.28, "rgba(255,255,255,0.68)");
    grad.addColorStop(0.6, "rgba(255,255,255,0.18)");
    grad.addColorStop(1.0, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    this.glowSpriteTexture = configureTexture(
      new THREE.CanvasTexture(canvas),
      true,
      1,
      THREE.ClampToEdgeWrapping
    );
    return this.glowSpriteTexture;
  }

  public getCrystalSpriteTexture(): THREE.CanvasTexture {
    if (this.crystalSpriteTexture) return this.crystalSpriteTexture;
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const c = size / 2;
    ctx.translate(c, c);
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.moveTo(0, -c * 0.92);
    ctx.lineTo(c * 0.22, -c * 0.22);
    ctx.lineTo(c * 0.92, 0);
    ctx.lineTo(c * 0.22, c * 0.22);
    ctx.lineTo(0, c * 0.92);
    ctx.lineTo(-c * 0.22, c * 0.22);
    ctx.lineTo(-c * 0.92, 0);
    ctx.lineTo(-c * 0.22, -c * 0.22);
    ctx.closePath();
    ctx.fill();
    this.crystalSpriteTexture = configureTexture(
      new THREE.CanvasTexture(canvas),
      true,
      1,
      THREE.ClampToEdgeWrapping
    );
    return this.crystalSpriteTexture;
  }

  public getBrushedMetalTexture(): THREE.CanvasTexture {
    if (this.brushedMetalTexture) return this.brushedMetalTexture;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#262238";
    ctx.fillRect(0, 0, 256, 256);
    const rand = mulberry32(404);
    for (let y = 0; y < 256; y++) {
      const lum = Math.round(32 + rand() * 34);
      ctx.fillStyle = `rgb(${lum},${Math.max(0, lum - 4)},${Math.min(255, lum + 16)})`;
      ctx.fillRect(0, y, 256, 1);
    }
    this.brushedMetalTexture = configureTexture(new THREE.CanvasTexture(canvas), true, this.anisotropy);
    return this.brushedMetalTexture;
  }

  public disposeAll() {
    this.planetCache.forEach((set) => {
      set.map.dispose();
      set.bumpMap.dispose();
      set.roughnessMap.dispose();
      set.emissiveMap?.dispose();
    });
    this.planetCache.clear();
    this.ringCache.forEach((t) => t.dispose());
    this.ringCache.clear();
    this.cloudTexture?.dispose();
    this.accretionTexture?.dispose();
    this.glowSpriteTexture?.dispose();
    this.crystalSpriteTexture?.dispose();
    this.brushedMetalTexture?.dispose();
    this.cloudTexture = null;
    this.accretionTexture = null;
    this.glowSpriteTexture = null;
    this.crystalSpriteTexture = null;
    this.brushedMetalTexture = null;
  }
}
