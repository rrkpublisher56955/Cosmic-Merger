import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  CONTAINER_HEIGHT,
  CONTAINER_WIDTH,
  DANGER_ZONE_Y,
  GAME_OVER_TIME_LIMIT,
  getCelestialConfig,
} from "../constants";
import { FloatingPopup, Particle, PhysicsBody, SectorHazard, ShockwaveEvent } from "../types";
import { CosmicTextureCache } from "../utils/cosmicTextures3D";

export interface BlackHoleVisualState {
  active: boolean;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  absorbedCount: number;
}

export interface CosmicScene3DProps {
  bodiesRef: React.MutableRefObject<PhysicsBody[]>;
  particlesRef: React.MutableRefObject<Particle[]>;
  floatingTextsRef: React.MutableRefObject<FloatingPopup[]>;
  shockwavesRef: React.MutableRefObject<ShockwaveEvent[]>;
  hazardsRef: React.MutableRefObject<SectorHazard[]>;
  previewXRef: React.MutableRefObject<number>;
  currentHeldLevelRef: React.MutableRefObject<number>;
  isHoldingRef: React.MutableRefObject<boolean>;
  isPausedRef: React.MutableRefObject<boolean>;
  isReplayingRef: React.MutableRefObject<boolean>;
  solarFlareActiveRef: React.MutableRefObject<boolean>;
  blackHoleEventRef: React.MutableRefObject<BlackHoleVisualState | null>;
  cameraPanRef: React.MutableRefObject<{ x: number; y: number }>;
  canvasShakeRef: React.MutableRefObject<number>;
  dangerRescueFlashRef: React.MutableRefObject<number>;
  particleAestheticRef: React.MutableRefObject<string>;
  timeRemainingRef: React.MutableRefObject<number>;
  stageAccentColorRef: React.MutableRefObject<string>;
  onPointerMoveX: (clientX: number) => void;
  onDropRelease: () => void;
}

// World-space scale: 1 Three unit = 100 physics pixels (jar is 4.6w x 6.8h)
const SCALE = 0.01;
const JAR_W = CONTAINER_WIDTH * SCALE; // 4.6
const JAR_H = CONTAINER_HEIGHT * SCALE; // 6.8
const JAR_D = 2.6;

function physToWorldX(px: number): number {
  return (px - CONTAINER_WIDTH / 2) * SCALE;
}
function physToWorldY(py: number): number {
  return (CONTAINER_HEIGHT / 2 - py) * SCALE;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement("canvas");
    const gl =
      (probe.getContext("webgl2") as WebGL2RenderingContext | null) ||
      (probe.getContext("webgl") as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    const isSoft = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return isSoft;
  } catch {
    return true;
  }
}

// Pre-allocated scratch math objects (zero GC inside render loop)
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

interface BodyMeshBundle {
  group: THREE.Group;
  core: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  atmo?: THREE.Mesh;
  atmoMat?: THREE.MeshBasicMaterial;
  cloud?: THREE.Mesh;
  ring?: THREE.Mesh;
  moonPivot?: THREE.Group;
  matchRing: THREE.Mesh;
  matchMat: THREE.MeshBasicMaterial;
  dangerRing: THREE.Mesh;
  dangerMat: THREE.MeshBasicMaterial;
  level: number;
  baseRadius: number;
}

function disposeObject3D(root: THREE.Object3D, skipSharedGeos: Set<THREE.BufferGeometry>) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      if (mesh.geometry && !skipSharedGeos.has(mesh.geometry)) {
        mesh.geometry.dispose();
      }
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else if (mesh.material) {
        mesh.material.dispose();
      }
    }
  });
}

function parseColorSafe(input: string, fallback = "#a78bfa"): THREE.Color {
  const c = new THREE.Color();
  try {
    const rgbaMatch = input.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
    if (rgbaMatch) {
      c.setRGB(
        parseFloat(rgbaMatch[1]) / 255,
        parseFloat(rgbaMatch[2]) / 255,
        parseFloat(rgbaMatch[3]) / 255
      );
      return c;
    }
    const hslaMatch = input.match(/hsla?\(([\d.]+),\s*([\d.]+)%?,\s*([\d.]+)%?/);
    if (hslaMatch) {
      c.setHSL(
        parseFloat(hslaMatch[1]) / 360,
        parseFloat(hslaMatch[2]) / 100,
        parseFloat(hslaMatch[3]) / 100
      );
      return c;
    }
    c.set(input);
    return c;
  } catch {
    return c.set(fallback);
  }
}

export const CosmicScene3D: React.FC<CosmicScene3DProps> = (props) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const popupLayerRef = useRef<HTMLDivElement | null>(null);
  const isTouchDraggingRef = useRef(false);
  const [webglError, setWebglError] = useState(false);

  // Store latest props in ref so isolated mount effect stays zero-teardown
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.id = "cosmic-webgl-canvas";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#070312");
    scene.fog = new THREE.FogExp2("#070312", 0.032);

    // Mandatory Studio RoomEnvironment on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const texCache = new CosmicTextureCache(maxAniso, isSoftwareGl);

    // Perspective camera framed tightly around the 4.6 x 6.8 containment jar
    const aspect = CONTAINER_WIDTH / CONTAINER_HEIGHT;
    const camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 60);
    const baseCamZ = 10.65;
    camera.position.set(0, 0.1, baseCamZ);
    camera.lookAt(0, -0.05, 0);

    // Three-point cosmic studio lighting + dynamic Solar Flare & Stage rim lights
    const hemiLight = new THREE.HemisphereLight("#b8c4ff", "#251447", 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight("#fff5e6", 2.35);
    keyLight.position.set(5.5, 8.2, 7.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#7aa2ff", 0.95);
    fillLight.position.set(-6.0, 2.0, 5.0);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight("#a78bfa", 8, 18, 2);
    rimLight.position.set(0, 5.2, -3.8);
    scene.add(rimLight);

    const flareLight = new THREE.DirectionalLight("#ff8c1a", 0);
    flareLight.position.set(0, 8, 4);
    scene.add(flareLight);

    // ---------------------------------------------------------
    // 1. COMPOSITE CONTAINMENT VESSEL (Multi-part PBR Group)
    // ---------------------------------------------------------
    const vesselGroup = new THREE.Group();
    const brushedMetal = texCache.getBrushedMetalTexture();

    const frameMat = new THREE.MeshStandardMaterial({
      color: "#332d4d",
      map: brushedMetal,
      metalness: 0.78,
      roughness: 0.42,
      envMapIntensity: 0.45,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: "#7c5cf5",
      metalness: 0.65,
      roughness: 0.35,
      envMapIntensity: 0.35,
      emissive: "#4c1d95",
      emissiveIntensity: 0.28,
    });
    const brassTrimMat = new THREE.MeshStandardMaterial({
      color: "#c8a972",
      metalness: 0.85,
      roughness: 0.32,
      envMapIntensity: 0.55,
    });

    // Bottom plinth deck
    const baseGeo = new THREE.BoxGeometry(JAR_W + 0.58, 0.28, JAR_D + 0.35);
    const baseMesh = new THREE.Mesh(baseGeo, frameMat);
    baseMesh.position.set(0, -JAR_H / 2 - 0.14, 0);
    baseMesh.receiveShadow = !isSoftwareGl;
    vesselGroup.add(baseMesh);

    const baseDeckMat = new THREE.MeshStandardMaterial({
      color: "#150e2b",
      map: brushedMetal,
      metalness: 0.48,
      roughness: 0.68,
      envMapIntensity: 0.25,
      emissive: "#1a0b3d",
      emissiveIntensity: 0.14,
    });
    const baseInsetGeo = new THREE.BoxGeometry(JAR_W + 0.12, 0.08, JAR_D + 0.08);
    const baseInset = new THREE.Mesh(baseInsetGeo, baseDeckMat);
    baseInset.position.set(0, -JAR_H / 2 + 0.01, 0);
    baseInset.receiveShadow = !isSoftwareGl;
    vesselGroup.add(baseInset);

    // Inner recessed floor glow plate
    const floorGlowMat = new THREE.MeshBasicMaterial({
      color: "#22104a",
      transparent: true,
      opacity: 0.22,
    });
    const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(JAR_W - 0.08, JAR_D - 0.18), floorGlowMat);
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.set(0, -JAR_H / 2 + 0.055, 0);
    vesselGroup.add(floorGlow);

    // 4 Corner chamfered framing pillars
    const pillarGeo = new THREE.CylinderGeometry(0.085, 0.095, JAR_H + 0.24, 12);
    const capGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12);
    const pillarCoords = [
      [-JAR_W / 2 - 0.09, -JAR_D / 2],
      [JAR_W / 2 + 0.09, -JAR_D / 2],
      [-JAR_W / 2 - 0.09, JAR_D / 2 * 0.65],
      [JAR_W / 2 + 0.09, JAR_D / 2 * 0.65],
    ];
    pillarCoords.forEach(([px, pz], idx) => {
      const p = new THREE.Mesh(pillarGeo, frameMat);
      p.position.set(px, 0.02, pz);
      vesselGroup.add(p);

      const cap = new THREE.Mesh(capGeo, brassTrimMat);
      cap.position.set(px, JAR_H / 2 + 0.1, pz);
      vesselGroup.add(cap);

      const foot = new THREE.Mesh(capGeo, trimMat);
      foot.position.set(px, -JAR_H / 2 + 0.06, pz);
      vesselGroup.add(foot);

      // Subtle glowing accent strips on back pillars
      if (idx < 2) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, JAR_H - 0.2, 0.03), trimMat);
        strip.position.set(px + (idx === 0 ? 0.09 : -0.09), 0, pz + 0.06);
        vesselGroup.add(strip);
      }
    });

    // Top launch gantry bar
    const gantryGeo = new THREE.BoxGeometry(JAR_W + 0.44, 0.08, 0.12);
    const gantry = new THREE.Mesh(gantryGeo, frameMat);
    gantry.position.set(0, JAR_H / 2 + 0.12, -0.35);
    vesselGroup.add(gantry);

    // Side elevation calibrated tick markers
    const tickGeo = new THREE.BoxGeometry(0.14, 0.025, 0.04);
    for (let i = 1; i <= 6; i++) {
      const ty = -JAR_H / 2 + (JAR_H / 7) * i;
      const tL = new THREE.Mesh(tickGeo, brassTrimMat);
      tL.position.set(-JAR_W / 2 - 0.02, ty, JAR_D * 0.32);
      const tR = new THREE.Mesh(tickGeo, brassTrimMat);
      tR.position.set(JAR_W / 2 + 0.02, ty, JAR_D * 0.32);
      vesselGroup.add(tL, tR);
    }

    // Back obsidian glass panel (low-glare so planets and starfield stay crisp)
    const backGlassMat = new THREE.MeshStandardMaterial({
      color: "#090418",
      metalness: 0.05,
      roughness: 0.92,
      envMapIntensity: 0.08,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(JAR_W, JAR_H), backGlassMat);
    backGlass.position.set(0, 0, -JAR_D / 2 + 0.06);
    backGlass.renderOrder = 0;
    vesselGroup.add(backGlass);

    // Subtle side glass containment walls
    const sideGlassMat = new THREE.MeshPhysicalMaterial({
      color: "#7c6bc4",
      metalness: 0.0,
      roughness: 0.25,
      envMapIntensity: 0.18,
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const sideGeo = new THREE.PlaneGeometry(JAR_D * 0.85, JAR_H);
    const leftGlass = new THREE.Mesh(sideGeo, sideGlassMat);
    leftGlass.rotation.y = Math.PI / 2;
    leftGlass.position.set(-JAR_W / 2, 0, -0.08);
    leftGlass.renderOrder = 1;
    const rightGlass = new THREE.Mesh(sideGeo, sideGlassMat);
    rightGlass.rotation.y = -Math.PI / 2;
    rightGlass.position.set(JAR_W / 2, 0, -0.08);
    rightGlass.renderOrder = 1;
    vesselGroup.add(leftGlass, rightGlass);

    // Front danger zone threshold line
    const dangerY = physToWorldY(DANGER_ZONE_Y);
    const dangerLineMat = new THREE.MeshBasicMaterial({
      color: "#a78bfa",
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const dangerLine = new THREE.Mesh(new THREE.BoxGeometry(JAR_W - 0.08, 0.028, 0.028), dangerLineMat);
    dangerLine.position.set(0, dangerY, JAR_D * 0.22);
    dangerLine.renderOrder = 4;
    vesselGroup.add(dangerLine);

    scene.add(vesselGroup);

    // Subtle floor contact shadow pad underneath vessel
    const shadowPadMat = new THREE.MeshBasicMaterial({
      color: "#000000",
      map: texCache.getGlowSpriteTexture(),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const shadowPad = new THREE.Mesh(new THREE.PlaneGeometry(JAR_W * 1.35, 1.8), shadowPadMat);
    shadowPad.rotation.x = -Math.PI / 2;
    shadowPad.position.set(0, -JAR_H / 2 - 0.29, 0);
    scene.add(shadowPad);

    // Solar flare warm border wash plane inside background
    const flareBackdropMat = new THREE.MeshBasicMaterial({
      color: "#f59e0b",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const flareBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(JAR_W * 2.1, JAR_H * 1.5), flareBackdropMat);
    flareBackdrop.position.set(0, 0, -JAR_D - 0.8);
    scene.add(flareBackdrop);

    // ---------------------------------------------------------
    // 2. COSMIC DRIFT 3D STARFIELD (InstancedMesh)
    // ---------------------------------------------------------
    const STAR_COUNT = isSoftwareGl ? 140 : 280;
    const starGeo = new THREE.SphereGeometry(0.028, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.88,
    });
    const starsMesh = new THREE.InstancedMesh(starGeo, starMat, STAR_COUNT);
    starsMesh.frustumCulled = false;

    const starData: { x: number; y: number; z: number; speed: number; size: number; phase: number }[] = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      const z = -2.2 - Math.random() * 11.5;
      const sx = (Math.random() - 0.5) * 14.5;
      const sy = (Math.random() - 0.5) * 13.5;
      const speed = 0.08 + Math.random() * 0.24;
      const size = 0.45 + Math.random() * 1.5;
      const phase = Math.random() * Math.PI * 2;
      starData.push({ x: sx, y: sy, z, speed, size, phase });

      const huePick = i % 5 === 0 ? "#c4b5fd" : i % 7 === 0 ? "#7dd3fc" : i % 11 === 0 ? "#fde68a" : "#ffffff";
      _color.set(huePick);
      starsMesh.setColorAt(i, _color);
    }
    if (starsMesh.instanceColor) starsMesh.instanceColor.needsUpdate = true;
    scene.add(starsMesh);

    // ---------------------------------------------------------
    // 3. SHARED GEOMETRIES FOR BODIES & AIMING RETICLE
    // ---------------------------------------------------------
    const sphereSeg = isSoftwareGl ? 24 : 48;
    const unitSphereGeo = new THREE.SphereGeometry(1, sphereSeg, sphereSeg);
    const unitAtmoGeo = new THREE.SphereGeometry(1.12, 24, 24);
    const unitCloudGeo = new THREE.SphereGeometry(1.03, 28, 28);
    const unitRingGeo = new THREE.RingGeometry(1.22, 2.05, 48);
    const unitMoonGeo = new THREE.SphereGeometry(0.16, 12, 12);
    const unitMatchRingGeo = new THREE.TorusGeometry(1.16, 0.045, 10, 48);
    const unitDangerRingGeo = new THREE.TorusGeometry(1.1, 0.05, 10, 48);
    const sharedGeos = new Set<THREE.BufferGeometry>([
      unitSphereGeo,
      unitAtmoGeo,
      unitCloudGeo,
      unitRingGeo,
      unitMoonGeo,
      unitMatchRingGeo,
      unitDangerRingGeo,
    ]);

    // Aiming vertical laser beam + landing reticle + preview ghost sphere
    const aimGroup = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({
      color: "#c4b5fd",
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const beamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, JAR_H - 0.7, 6), beamMat);
    beamMesh.position.y = -(JAR_H - 0.7) / 2;
    aimGroup.add(beamMesh);

    const reticleMat = new THREE.MeshBasicMaterial({
      color: "#a78bfa",
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const reticleMesh = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 32), reticleMat);
    reticleMesh.rotation.x = Math.PI / 2;
    reticleMesh.position.y = -0.22;
    aimGroup.add(reticleMesh);

    const previewAnchor = new THREE.Group();
    aimGroup.add(previewAnchor);
    let previewBundle: BodyMeshBundle | null = null;
    let previewBundleLevel = -1;

    aimGroup.renderOrder = 6;
    scene.add(aimGroup);

    // ---------------------------------------------------------
    // 4. BLACK HOLE SINGULARITY VORTEX GROUP
    // ---------------------------------------------------------
    const bhGroup = new THREE.Group();
    bhGroup.visible = false;
    const bhCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 32, 32),
      new THREE.MeshBasicMaterial({ color: "#020008" })
    );
    const bhPhotonRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.055, 16, 64),
      new THREE.MeshBasicMaterial({
        color: "#fde68a",
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      })
    );
    const bhDisk = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({
        map: texCache.getAccretionTexture(),
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    bhDisk.rotation.x = Math.PI / 2.6;
    bhGroup.add(bhDisk, bhPhotonRing, bhCore);
    bhGroup.renderOrder = 8;
    scene.add(bhGroup);

    // ---------------------------------------------------------
    // 5. 3D PARTICLE POOL (Adapts to Nebula Dust / Quantum Sparkles / Starfire Trails)
    // ---------------------------------------------------------
    const MAX_PARTICLES = isSoftwareGl ? 180 : 420;
    const dustGeo = new THREE.SphereGeometry(0.055, 8, 8);
    const crystalGeo = new THREE.OctahedronGeometry(0.075, 0);
    const dustMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, MAX_PARTICLES);
    dustInst.frustumCulled = false;
    dustInst.count = 0;

    const crystalInst = new THREE.InstancedMesh(crystalGeo, dustMat, MAX_PARTICLES);
    crystalInst.frustumCulled = false;
    crystalInst.count = 0;

    scene.add(dustInst, crystalInst);

    // Helper: create composite 3D celestial bundle for any level 0..54+
    function createBodyBundle(level: number, isGhost = false): BodyMeshBundle {
      const cfg = getCelestialConfig(level);
      const tex = texCache.getPlanetTextures(cfg);
      const rWorld = cfg.radius * SCALE;
      const kind = cfg.textureKind || "rocky";

      const group = new THREE.Group();

      const coreMat = new THREE.MeshStandardMaterial({
        map: tex.map,
        bumpMap: tex.bumpMap,
        bumpScale: kind === "rocky" || kind === "lunar" || kind === "desert" ? 0.045 : 0.015,
        roughnessMap: tex.roughnessMap,
        roughness: kind === "ocean" ? 0.52 : kind === "star" ? 0.4 : 0.78,
        metalness: kind === "singularity" ? 0.72 : kind === "exotic" ? 0.38 : kind === "rocky" ? 0.25 : 0.08,
        emissive:
          kind === "star" || kind === "exotic" || kind === "singularity"
            ? parseColorSafe(cfg.gradientStart)
            : new THREE.Color("#000000"),
        emissiveMap: tex.emissiveMap || null,
        emissiveIntensity: kind === "star" ? 1.15 : kind === "singularity" ? 0.95 : kind === "exotic" ? 0.85 : 0,
        transparent: isGhost,
        opacity: isGhost ? 0.9 : 1,
      });

      const core = new THREE.Mesh(unitSphereGeo, coreMat);
      core.scale.setScalar(rWorld);
      core.castShadow = !isSoftwareGl && !isGhost;
      core.receiveShadow = !isSoftwareGl && !isGhost;
      group.add(core);

      // Fresnel-style additive atmosphere shell
      let atmo: THREE.Mesh | undefined;
      let atmoMat: THREE.MeshBasicMaterial | undefined;
      if (cfg.level >= 2 || kind === "star" || kind === "exotic" || kind === "singularity") {
        atmoMat = new THREE.MeshBasicMaterial({
          color: parseColorSafe(cfg.glowColor, cfg.color),
          transparent: true,
          opacity: kind === "star" || kind === "singularity" ? 0.28 : 0.16,
          blending: THREE.AdditiveBlending,
          side: THREE.BackSide,
          depthWrite: false,
        });
        atmo = new THREE.Mesh(unitAtmoGeo, atmoMat);
        atmo.scale.setScalar(rWorld * (kind === "star" ? 1.16 : 1.06));
        group.add(atmo);
      }

      // Rotating cloud shell for ocean planets
      let cloud: THREE.Mesh | undefined;
      if (cfg.clouds) {
        const cloudMat = new THREE.MeshStandardMaterial({
          map: texCache.getCloudTexture(),
          transparent: true,
          opacity: 0.72,
          roughness: 0.92,
          depthWrite: false,
        });
        cloud = new THREE.Mesh(unitCloudGeo, cloudMat);
        cloud.scale.setScalar(rWorld);
        group.add(cloud);
      }

      // Concentric tilted planetary rings
      let ring: THREE.Mesh | undefined;
      if (cfg.hasRings) {
        const rTex = texCache.getRingTexture(cfg.ringColor || cfg.gradientStart);
        const ringMat = new THREE.MeshBasicMaterial({
          map: rTex,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        ring = new THREE.Mesh(unitRingGeo, ringMat);
        ring.scale.setScalar(rWorld);
        ring.rotation.x = Math.PI * 0.41;
        ring.rotation.y = (level % 3) * 0.18 - 0.12;
        group.add(ring);
      }

      // Orbiting 3D moon on select hero worlds
      let moonPivot: THREE.Group | undefined;
      if (cfg.hasMoon && !isGhost) {
        moonPivot = new THREE.Group();
        const moonMat = new THREE.MeshStandardMaterial({
          color: "#cfd6e0",
          roughness: 0.88,
          metalness: 0.1,
        });
        const moon = new THREE.Mesh(unitMoonGeo, moonMat);
        moon.scale.setScalar(Math.max(0.28, rWorld * 0.82));
        moon.position.set(rWorld * 1.32, rWorld * 0.14, 0.08);
        moonPivot.add(moon);
        group.add(moonPivot);
      }

      // Match-glow ring (illuminates spheres matching the currently aimed level!)
      const matchMat = new THREE.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const matchRing = new THREE.Mesh(unitMatchRingGeo, matchMat);
      matchRing.scale.setScalar(rWorld);
      group.add(matchRing);

      // Danger line warning ring
      const dangerMat = new THREE.MeshBasicMaterial({
        color: "#fb7185",
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const dangerRing = new THREE.Mesh(unitDangerRingGeo, dangerMat);
      dangerRing.scale.setScalar(rWorld * 1.04);
      group.add(dangerRing);

      return {
        group,
        core,
        coreMat,
        atmo,
        atmoMat,
        cloud,
        ring,
        moonPivot,
        matchRing,
        matchMat,
        dangerRing,
        dangerMat,
        level,
        baseRadius: rWorld,
      };
    }

    const bodyBundles = new Map<string, BodyMeshBundle>();

    // Pooled 3D Shockwave Rings (up to 16 simultaneous rings)
    const shockwaveGeo = new THREE.TorusGeometry(1, 0.055, 10, 48);
    const shockwavePool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(shockwaveGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 9;
      scene.add(mesh);
      shockwavePool.push({ mesh, mat });
    }

    // Dynamic 3D Sector Hazards (drifting debris asteroids & micro gravity wells)
    const hazardMeshes = new Map<string, THREE.Group>();
    const debrisGeo = new THREE.DodecahedronGeometry(1, 0);
    const wellOuterGeo = new THREE.TorusGeometry(1, 0.06, 10, 40);
    const wellInnerGeo = new THREE.SphereGeometry(0.32, 16, 16);
    sharedGeos.add(debrisGeo);
    sharedGeos.add(wellOuterGeo);
    sharedGeos.add(wellInnerGeo);

    // Optional GPU-only Selective Bloom Composer (never enabled under software WebGL)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      const rect0 = container.getBoundingClientRect();
      const cw = Math.max(1, Math.floor(rect0.width || CONTAINER_WIDTH));
      const ch = Math.max(1, Math.floor(rect0.height || CONTAINER_HEIGHT));
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(cw, ch), 0.28, 0.5, 0.82);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Resize observer keeping aspect ratio crisp
    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
      if (composer) composer.setSize(rect.width, rect.height);
      if (bloomPass) bloomPass.resolution.set(rect.width, rect.height);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    // WebGL2 fenceSync helper for software WebGL frame pacing (no runaway setTimeout)
    const gl = renderer.getContext();
    const isWebGL2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;

    const afterDraw = (next: () => void) => {
      if (disposed) return;
      if (isWebGL2) {
        const gl2 = gl as WebGL2RenderingContext;
        const fence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (disposed) {
            if (fence) gl2.deleteSync(fence);
            return;
          }
          if (!fence || gl2.getSyncParameter(fence, gl2.SYNC_STATUS) === gl2.SIGNALED) {
            if (fence) gl2.deleteSync(fence);
            timeoutId = window.setTimeout(next, 80);
          } else {
            timeoutId = window.setTimeout(poll, 16);
          }
        };
        timeoutId = window.setTimeout(poll, 16);
      } else {
        timeoutId = window.setTimeout(next, 90);
      }
    };

    const startTime = performance.now();

    const renderFrame = () => {
      if (disposed) return;
      const elapsed = (performance.now() - startTime) * 0.001;
      const p = propsRef.current;

      // 1. Dynamic Stage Rim, Solar Flare & Danger lighting
      const isFlare = p.solarFlareActiveRef.current;
      const timeRem = p.timeRemainingRef.current;
      const isDanger = timeRem < GAME_OVER_TIME_LIMIT;

      _color.set(p.stageAccentColorRef.current || "#a78bfa");
      rimLight.color.lerp(isFlare ? _color.set("#ff9f1c") : _color, 0.08);
      flareLight.intensity += ((isFlare ? 2.4 : 0) - flareLight.intensity) * 0.08;
      flareBackdropMat.opacity += ((isFlare ? 0.14 + Math.sin(elapsed * 8) * 0.04 : 0) - flareBackdropMat.opacity) * 0.08;

      if (isDanger) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 10);
        dangerLineMat.color.set("#fb7185");
        dangerLineMat.opacity = 0.55 + pulse * 0.45;
      } else {
        dangerLineMat.color.set("#a78bfa");
        dangerLineMat.opacity = 0.35;
      }

      // Close-call rescue emerald flash
      if (p.dangerRescueFlashRef.current > 0) {
        const alpha = (p.dangerRescueFlashRef.current / 42) * 0.42;
        floorGlowMat.color.set("#34d399");
        floorGlowMat.opacity = 0.25 + alpha;
      } else {
        floorGlowMat.color.set("#5b21b6");
        floorGlowMat.opacity = 0.18;
      }

      // 2. Smooth camera pan + micro shockwave shake + gentle alive breathing
      const panX = p.cameraPanRef.current.x * SCALE * 0.38;
      const panY = -p.cameraPanRef.current.y * SCALE * 0.28;
      const shakeAmt = p.canvasShakeRef.current * SCALE * 0.5;
      const shX = shakeAmt > 0 ? (Math.random() - 0.5) * shakeAmt : 0;
      const shY = shakeAmt > 0 ? (Math.random() - 0.5) * shakeAmt : 0;
      camera.position.set(panX + shX, 0.08 + panY + shY, baseCamZ);
      camera.lookAt(panX * 0.45, -0.05 + panY * 0.35, 0);

      // 3. Cosmic Drift parallax starfield
      for (let i = 0; i < STAR_COUNT; i++) {
        const s = starData[i];
        let x = s.x + elapsed * s.speed - panX * (Math.abs(s.z) * 0.08);
        x = ((((x + 7.25) % 14.5) + 14.5) % 14.5) - 7.25;
        const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.2 + s.phase);
        _vec3.set(x, s.y, s.z);
        _scale.setScalar(s.size * twinkle);
        _quat.identity();
        _mat4.compose(_vec3, _quat, _scale);
        starsMesh.setMatrixAt(i, _mat4);
      }
      starsMesh.instanceMatrix.needsUpdate = true;

      // 4. Reconcile 3D celestial bodies with physics bodiesRef
      const bodies = p.bodiesRef.current;
      const activeIds = new Set<string>();
      const heldLevel = p.currentHeldLevelRef.current;
      const showMatch = p.isHoldingRef.current && !p.isReplayingRef.current && !p.isPausedRef.current;

      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (b.isGhost) continue;
        activeIds.add(b.id);

        let bundle = bodyBundles.get(b.id);
        if (!bundle || bundle.level !== b.level) {
          if (bundle) {
            scene.remove(bundle.group);
            disposeObject3D(bundle.group, sharedGeos);
          }
          bundle = createBodyBundle(b.level, false);
          bodyBundles.set(b.id, bundle);
          scene.add(bundle.group);
        }

        const wx = physToWorldX(b.x);
        const wy = physToWorldY(b.y);
        // Subtle Z variation by body level gives real 3D shelf depth while keeping collisions exact
        const wz = Math.sin(b.level * 1.1) * 0.04;
        bundle.group.position.set(wx, wy, wz);

        // Birth squash/stretch zoom animation when newly merged
        const bounce = b.shakingTime > 0 ? 1 + Math.sin(b.shakingTime * 0.65) * 0.14 : 1;
        bundle.group.scale.setScalar(bounce);

        // Rotate textured core from physics angle + slow axial drift
        bundle.core.rotation.set(0.18 + Math.sin(elapsed * 0.35 + b.level) * 0.08, elapsed * 0.22 + b.level, -b.angle);

        if (bundle.cloud) {
          bundle.cloud.rotation.y = elapsed * 0.38;
        }
        if (bundle.ring) {
          bundle.ring.rotation.z = elapsed * 0.15;
        }
        if (bundle.moonPivot) {
          bundle.moonPivot.rotation.y = elapsed * 1.2 + b.level;
          bundle.moonPivot.rotation.x = 0.25;
        }

        // Opacity fade during Black Hole absorption
        const op = b.opacity ?? 1;
        if (op < 0.99) {
          bundle.coreMat.transparent = true;
          bundle.coreMat.opacity = Math.max(0.05, op);
        } else if (bundle.coreMat.transparent) {
          bundle.coreMat.transparent = false;
          bundle.coreMat.opacity = 1;
        }

        // Match Glow highlight ring when matching currently held sphere
        if (showMatch && b.level === heldLevel) {
          bundle.matchMat.opacity = 0.5 + 0.38 * Math.sin(elapsed * 7);
          bundle.matchRing.rotation.z = elapsed * 1.2;
        } else {
          bundle.matchMat.opacity = 0;
        }

        // Danger Line warning ring
        if (isDanger && b.y - b.radius < DANGER_ZONE_Y) {
          bundle.dangerMat.opacity = 0.65 + 0.35 * Math.sin(elapsed * 14);
        } else {
          bundle.dangerMat.opacity = 0;
        }
      }

      // Dispose removed bodies cleanly
      bodyBundles.forEach((bundle, id) => {
        if (!activeIds.has(id)) {
          scene.remove(bundle.group);
          disposeObject3D(bundle.group, sharedGeos);
          bodyBundles.delete(id);
        }
      });

      // 5. Aiming Reticle & Preview Ghost Sphere
      const showAim = p.isHoldingRef.current && !p.isReplayingRef.current;
      aimGroup.visible = showAim;
      if (showAim) {
        const ax = physToWorldX(p.previewXRef.current);
        const ay = physToWorldY(70);
        aimGroup.position.set(ax, ay, 0.05);
        reticleMesh.rotation.z = elapsed * 1.4;

        if (!previewBundle || previewBundleLevel !== heldLevel) {
          if (previewBundle) {
            previewAnchor.remove(previewBundle.group);
            disposeObject3D(previewBundle.group, sharedGeos);
          }
          previewBundle = createBodyBundle(heldLevel, true);
          previewBundleLevel = heldLevel;
          previewAnchor.add(previewBundle.group);
        }
        previewBundle.core.rotation.y = elapsed * 0.65;
        if (previewBundle.cloud) previewBundle.cloud.rotation.y = elapsed * 0.85;
        if (previewBundle.ring) previewBundle.ring.rotation.z = elapsed * 0.25;
      }

      // 6. Black Hole Singularity Vortex
      const bh = p.blackHoleEventRef.current;
      if (bh && bh.active) {
        bhGroup.visible = true;
        bhGroup.position.set(physToWorldX(bh.x), physToWorldY(bh.y), 0.25);
        const progress = 1 - bh.timer / Math.max(1, bh.maxTimer);
        const pulse = 0.9 + Math.sin(elapsed * 16) * 0.1 + progress * 0.35;
        bhGroup.scale.setScalar(pulse);
        bhDisk.rotation.z = elapsed * 3.8;
        bhPhotonRing.rotation.y = Math.sin(elapsed * 2) * 0.25;
      } else {
        bhGroup.visible = false;
      }

      // 7. 3D Particle Pool (Nebula Dust / Quantum Sparkles / Starfire Trails)
      const particles = p.particlesRef.current;
      const aesthetic = p.particleAestheticRef.current;
      const useCrystal = aesthetic === "quantum_sparkles";
      const isStarfire = aesthetic === "starfire_trails";

      const targetInst = useCrystal ? crystalInst : dustInst;
      const otherInst = useCrystal ? dustInst : crystalInst;
      otherInst.count = 0;

      const count = Math.min(MAX_PARTICLES, particles.length);
      targetInst.count = count;
      for (let i = 0; i < count; i++) {
        const pt = particles[i];
        _vec3.set(physToWorldX(pt.x), physToWorldY(pt.y), 0.18 + (i % 7) * 0.04);
        const sBase = Math.max(0.25, pt.radius * 0.48 * Math.max(0.2, pt.alpha));
        if (isStarfire) {
          _scale.set(sBase * 0.85, sBase * 2.1, sBase * 0.85);
          _euler.set(0, 0, Math.atan2(pt.vy, pt.vx) + Math.PI / 2);
        } else if (useCrystal) {
          _scale.setScalar(sBase * 1.15);
          _euler.set(pt.spin, pt.spin * 0.7, pt.spin * 0.4);
        } else {
          _scale.setScalar(sBase * 1.35);
          _euler.set(0, 0, 0);
        }
        _quat.setFromEuler(_euler);
        _mat4.compose(_vec3, _quat, _scale);
        targetInst.setMatrixAt(i, _mat4);
        _color.copy(parseColorSafe(pt.color));
        targetInst.setColorAt(i, _color);
      }
      targetInst.instanceMatrix.needsUpdate = true;
      if (targetInst.instanceColor) targetInst.instanceColor.needsUpdate = true;

      // 7b. Expanding 3D Merge Shockwave Rings
      const waves = p.shockwavesRef.current;
      let poolIdx = 0;
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i];
        if (!p.isPausedRef.current) {
          w.age += isSoftwareGl ? 0.08 : 0.016;
        }
        const progress = Math.min(1, w.age / Math.max(0.05, w.duration));
        if (progress >= 1) {
          waves.splice(i, 1);
          continue;
        }
        const rings = w.isDouble ? 2 : 1;
        for (let rIdx = 0; rIdx < rings; rIdx++) {
          if (poolIdx >= shockwavePool.length) break;
          const slot = shockwavePool[poolIdx++];
          const rProg = Math.max(0, Math.min(1, progress - rIdx * 0.14));
          const ease = 1 - Math.pow(1 - rProg, 3);
          const rad = Math.max(0.08, w.maxRadius * SCALE * (0.28 + ease * 1.18));
          slot.mesh.visible = rProg > 0;
          slot.mesh.position.set(physToWorldX(w.x), physToWorldY(w.y), 0.35 + rIdx * 0.12);
          slot.mesh.scale.setScalar(rad);
          slot.mat.color.copy(parseColorSafe(rIdx === 1 ? "#fde68a" : w.color));
          slot.mat.opacity = (1 - rProg) * (w.isDouble ? 0.92 : 0.78);
        }
      }
      for (let i = poolIdx; i < shockwavePool.length; i++) {
        shockwavePool[i].mesh.visible = false;
      }

      // 7c. 3D Sector Hazards (drifting debris & micro gravity wells)
      const hazards = p.hazardsRef.current;
      const aliveHaz = new Set<string>();
      for (let i = 0; i < hazards.length; i++) {
        const h = hazards[i];
        aliveHaz.add(h.id);
        let grp = hazardMeshes.get(h.id);
        if (!grp) {
          grp = new THREE.Group();
          if (h.kind === "gravity_well") {
            const coreMat = new THREE.MeshBasicMaterial({
              color: "#22d3ee",
              transparent: true,
              opacity: 0.78,
              blending: THREE.AdditiveBlending,
            });
            const ringMat = new THREE.MeshBasicMaterial({
              color: "#a78bfa",
              transparent: true,
              opacity: 0.65,
              blending: THREE.AdditiveBlending,
            });
            const inner = new THREE.Mesh(wellInnerGeo, coreMat);
            const r1 = new THREE.Mesh(wellOuterGeo, ringMat);
            const r2 = new THREE.Mesh(wellOuterGeo, ringMat.clone());
            r2.scale.setScalar(0.68);
            r2.rotation.x = Math.PI * 0.32;
            grp.add(inner, r1, r2);
          } else {
            const rockMat = new THREE.MeshStandardMaterial({
              color: "#7f726b",
              roughness: 0.85,
              metalness: 0.32,
              emissive: "#451a03",
              emissiveIntensity: 0.35,
            });
            const boulder = new THREE.Mesh(debrisGeo, rockMat);
            grp.add(boulder);
          }
          hazardMeshes.set(h.id, grp);
          scene.add(grp);
        }
        grp.position.set(physToWorldX(h.x), physToWorldY(h.y), 0.14);
        const fade = Math.min(1, h.life / 35, (h.maxLife - h.life + 15) / 25);
        grp.scale.setScalar(Math.max(0.05, h.radius * SCALE * fade));
        if (h.kind === "gravity_well") {
          grp.rotation.z = elapsed * 2.8;
          grp.rotation.x = Math.sin(elapsed * 1.4) * 0.25;
        } else {
          grp.rotation.x = elapsed * 1.6 + i;
          grp.rotation.y = elapsed * 2.1;
        }
      }
      hazardMeshes.forEach((grp, id) => {
        if (!aliveHaz.has(id)) {
          scene.remove(grp);
          disposeObject3D(grp, sharedGeos);
          hazardMeshes.delete(id);
        }
      });

      // 8. Tick & render semantic DOM floating score popups (smooth zero React re-renders)
      const popupLayer = popupLayerRef.current;
      if (popupLayer) {
        const texts = p.floatingTextsRef.current;
        if (!p.isPausedRef.current) {
          for (let i = texts.length - 1; i >= 0; i--) {
            const ft = texts[i];
            ft.y -= 0.75;
            ft.life -= 1;
            ft.alpha = Math.max(0, Math.min(1, ft.life / 24));
            if (ft.life <= 0) texts.splice(i, 1);
          }
        }
        const rect = popupLayer.getBoundingClientRect();
        const children = popupLayer.children;
        // Keep DOM nodes synced cleanly
        while (children.length < texts.length) {
          const el = document.createElement("div");
          el.className = "absolute pointer-events-none font-mono font-bold whitespace-nowrap";
          el.style.transform = "translate(-50%, -50%)";
          el.style.textShadow = "0 2px 8px rgba(0,0,0,0.9)";
          popupLayer.appendChild(el);
        }
        while (children.length > texts.length) {
          popupLayer.removeChild(popupLayer.lastChild!);
        }
        for (let i = 0; i < texts.length; i++) {
          const ft = texts[i];
          const el = children[i] as HTMLDivElement;
          el.textContent = ft.text;
          el.style.left = `${(ft.x / CONTAINER_WIDTH) * rect.width}px`;
          el.style.top = `${(ft.y / CONTAINER_HEIGHT) * rect.height}px`;
          el.style.color = ft.color;
          el.style.opacity = String(ft.alpha);
          el.style.fontSize = `${ft.fontSize}px`;
        }
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(renderFrame);
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (isSoftwareGl) {
      afterDraw(renderFrame);
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      ro.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", handleContextRestored);

      bodyBundles.forEach((b) => disposeObject3D(b.group, sharedGeos));
      bodyBundles.clear();
      hazardMeshes.forEach((g) => disposeObject3D(g, sharedGeos));
      hazardMeshes.clear();
      shockwavePool.forEach((s) => s.mat.dispose());
      shockwaveGeo.dispose();
      if (previewBundle) disposeObject3D(previewBundle.group, sharedGeos);
      sharedGeos.forEach((g) => g.dispose());
      starGeo.dispose();
      starMat.dispose();
      dustGeo.dispose();
      crystalGeo.dispose();
      dustMat.dispose();
      texCache.disposeAll();
      envTarget.dispose();
      if (composer) composer.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="w-full aspect-[460/680] flex flex-col items-center justify-center p-6 text-center bg-[#0c071b] text-purple-200 font-mono text-xs border border-purple-500/30">
        <p className="font-display text-base font-bold text-white mb-2">3D Renderer Unavailable</p>
        <p className="opacity-80">WebGL hardware context could not be created on this browser.</p>
      </div>
    );
  }

  return (
    <div
      className="w-full relative aspect-[460/680] cursor-crosshair select-none touch-none overflow-hidden"
      id="cosmic-canvas"
      onPointerDown={(e) => {
        if (e.pointerType === "touch") {
          isTouchDraggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        props.onPointerMoveX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse" || isTouchDraggingRef.current) {
          props.onPointerMoveX(e.clientX);
        }
      }}
      onPointerUp={(e) => {
        if (e.pointerType === "touch") {
          if (!isTouchDraggingRef.current) return;
          isTouchDraggingRef.current = false;
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {}
        }
        props.onPointerMoveX(e.clientX);
        props.onDropRelease();
      }}
      onPointerCancel={() => {
        isTouchDraggingRef.current = false;
      }}
    >
      {/* Isolated empty WebGL mount div */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Semantic floating score popup overlay (zero backdrop-blur) */}
      <div ref={popupLayerRef} className="absolute inset-0 pointer-events-none z-20 overflow-hidden" />
    </div>
  );
};
