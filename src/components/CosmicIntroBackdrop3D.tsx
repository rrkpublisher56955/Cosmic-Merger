import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { getCelestialConfig } from "../constants";
import { CosmicTextureCache } from "../utils/cosmicTextures3D";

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

const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();

export const CosmicIntroBackdrop3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x060211, 1);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2("#060211", 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const texCache = new CosmicTextureCache(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl);

    const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 80);
    camera.position.set(0, 1.4, 12.2);
    camera.lookAt(0, 0, 0);

    // Three-point ambient cosmic lighting
    scene.add(new THREE.HemisphereLight("#c4b5fd", "#1e1240", 0.75));
    const key = new THREE.DirectionalLight("#fff1d6", 2.4);
    key.position.set(7, 8, 9);
    scene.add(key);
    const fill = new THREE.DirectionalLight("#60a5fa", 1.1);
    fill.position.set(-8, -2, 6);
    scene.add(fill);
    const rim = new THREE.PointLight("#a855f7", 18, 28, 2);
    rim.position.set(0, 4, -6);
    scene.add(rim);

    // Starfield InstancedMesh
    const STAR_COUNT = isSoftwareGl ? 160 : 320;
    const starGeo = new THREE.SphereGeometry(0.032, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 });
    const stars = new THREE.InstancedMesh(starGeo, starMat, STAR_COUNT);
    stars.frustumCulled = false;
    const starSeeds: { x: number; y: number; z: number; size: number; speed: number; phase: number }[] = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      starSeeds.push({
        x: (Math.random() - 0.5) * 32,
        y: (Math.random() - 0.5) * 20,
        z: -2 - Math.random() * 20,
        size: 0.4 + Math.random() * 1.45,
        speed: 0.08 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      });
      _color.set(i % 4 === 0 ? "#c4b5fd" : i % 6 === 0 ? "#7dd3fc" : i % 9 === 0 ? "#fde68a" : "#ffffff");
      stars.setColorAt(i, _color);
    }
    if (stars.instanceColor) stars.instanceColor.needsUpdate = true;
    scene.add(stars);

    // Helper for showcase planets
    const disposables: (THREE.BufferGeometry | THREE.Material)[] = [starGeo, starMat];
    const buildPlanet = (level: number, radius: number) => {
      const cfg = getCelestialConfig(level);
      const tex = texCache.getPlanetTextures(cfg);
      const grp = new THREE.Group();
      const sGeo = new THREE.SphereGeometry(radius, isSoftwareGl ? 24 : 48, isSoftwareGl ? 24 : 48);
      const sMat = new THREE.MeshStandardMaterial({
        map: tex.map,
        bumpMap: tex.bumpMap,
        bumpScale: 0.04,
        roughnessMap: tex.roughnessMap,
        roughness: cfg.textureKind === "ocean" ? 0.48 : 0.72,
        metalness: cfg.textureKind === "singularity" ? 0.75 : 0.12,
        emissive:
          cfg.textureKind === "star" || cfg.textureKind === "singularity"
            ? new THREE.Color(cfg.gradientStart)
            : new THREE.Color("#000000"),
        emissiveMap: tex.emissiveMap || null,
        emissiveIntensity: cfg.textureKind === "star" ? 1.1 : cfg.textureKind === "singularity" ? 0.9 : 0,
      });
      const core = new THREE.Mesh(sGeo, sMat);
      grp.add(core);
      disposables.push(sGeo, sMat);

      let cloud: THREE.Mesh | undefined;
      if (cfg.clouds) {
        const cGeo = new THREE.SphereGeometry(radius * 1.03, 28, 28);
        const cMat = new THREE.MeshStandardMaterial({
          map: texCache.getCloudTexture(),
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
        });
        cloud = new THREE.Mesh(cGeo, cMat);
        grp.add(cloud);
        disposables.push(cGeo, cMat);
      }

      if (cfg.hasRings) {
        const rGeo = new THREE.RingGeometry(radius * 1.28, radius * 2.15, 56);
        const rMat = new THREE.MeshBasicMaterial({
          map: texCache.getRingTexture(cfg.ringColor || cfg.gradientStart),
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(rGeo, rMat);
        ring.rotation.x = Math.PI * 0.42;
        ring.rotation.y = 0.2;
        grp.add(ring);
        disposables.push(rGeo, rMat);
      }

      const aGeo = new THREE.SphereGeometry(radius * 1.14, 24, 24);
      const aMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(cfg.color),
        transparent: true,
        opacity: cfg.textureKind === "star" ? 0.3 : 0.16,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false,
      });
      const atmo = new THREE.Mesh(aGeo, aMat);
      grp.add(atmo);
      disposables.push(aGeo, aMat);

      return { grp, core, cloud };
    };

    // Hero orbital diorama framing the left & right edges of the intro card
    const saturn = buildPlanet(7, 1.38);
    saturn.grp.position.set(-5.6, 1.2, -1.8);
    scene.add(saturn.grp);

    const earth = buildPlanet(5, 0.95);
    earth.grp.position.set(5.4, -1.6, -1.0);
    scene.add(earth.grp);

    const sol = buildPlanet(9, 1.25);
    sol.grp.position.set(5.8, 2.3, -3.5);
    scene.add(sol.grp);

    const neptune = buildPlanet(6, 0.85);
    neptune.grp.position.set(-4.6, -2.5, -2.5);
    scene.add(neptune.grp);

    // Distant Singularity Accretion Disk centerpiece
    const bhGroup = new THREE.Group();
    bhGroup.position.set(0, 0.2, -5.8);
    const bhCoreGeo = new THREE.SphereGeometry(1.05, 32, 32);
    const bhCoreMat = new THREE.MeshBasicMaterial({ color: "#020008" });
    const bhRingGeo = new THREE.TorusGeometry(1.16, 0.08, 16, 64);
    const bhRingMat = new THREE.MeshBasicMaterial({
      color: "#fde68a",
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    const bhDiskGeo = new THREE.PlaneGeometry(7.2, 7.2);
    const bhDiskMat = new THREE.MeshBasicMaterial({
      map: texCache.getAccretionTexture(),
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bhDisk = new THREE.Mesh(bhDiskGeo, bhDiskMat);
    bhDisk.rotation.x = Math.PI / 2.65;
    bhGroup.add(bhDisk, new THREE.Mesh(bhRingGeo, bhRingMat), new THREE.Mesh(bhCoreGeo, bhCoreMat));
    scene.add(bhGroup);
    disposables.push(bhCoreGeo, bhCoreMat, bhRingGeo, bhRingMat, bhDiskGeo, bhDiskMat);

    // Sync resize
    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    // Software WebGL frame pacing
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
            timeoutId = window.setTimeout(next, 90);
          } else {
            timeoutId = window.setTimeout(poll, 16);
          }
        };
        timeoutId = window.setTimeout(poll, 16);
      } else {
        timeoutId = window.setTimeout(next, 100);
      }
    };

    const t0 = performance.now();
    const render = () => {
      if (disposed) return;
      const t = (performance.now() - t0) * 0.001;

      camera.position.x = Math.sin(t * 0.16) * 0.75;
      camera.position.y = 1.2 + Math.cos(t * 0.12) * 0.35;
      camera.lookAt(0, 0, -2.5);

      saturn.core.rotation.y = t * 0.18;
      saturn.grp.position.y = 1.2 + Math.sin(t * 0.5) * 0.28;

      earth.core.rotation.y = t * 0.25;
      if (earth.cloud) earth.cloud.rotation.y = t * 0.36;
      earth.grp.position.y = -1.6 + Math.cos(t * 0.55) * 0.22;

      sol.core.rotation.y = -t * 0.12;
      sol.grp.position.y = 2.3 + Math.sin(t * 0.4 + 1) * 0.2;

      neptune.core.rotation.y = t * 0.22;
      neptune.grp.position.y = -2.5 + Math.sin(t * 0.65 + 2) * 0.25;

      bhDisk.rotation.z = t * 0.45;
      bhGroup.rotation.z = Math.sin(t * 0.2) * 0.08;

      for (let i = 0; i < STAR_COUNT; i++) {
        const s = starSeeds[i];
        let sx = s.x + t * s.speed;
        sx = ((((sx + 16) % 32) + 32) % 32) - 16;
        const tw = 0.6 + 0.4 * Math.sin(t * 2.0 + s.phase);
        _vec3.set(sx, s.y, s.z);
        _scale.setScalar(s.size * tw);
        _quat.identity();
        _mat4.compose(_vec3, _quat, _scale);
        stars.setMatrixAt(i, _mat4);
      }
      stars.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(render);
      else rafId = requestAnimationFrame(render);
    };

    if (isSoftwareGl) afterDraw(render);
    else rafId = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      ro.disconnect();
      disposables.forEach((d) => d.dispose());
      texCache.disposeAll();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    />
  );
};
