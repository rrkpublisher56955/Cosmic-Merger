import React, { useEffect, useRef } from "react";

interface BgStar {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  color: string;
}

const STAR_PALETTE = ["#ffffff", "#e9d5ff", "#bfdbfe", "#fde68a", "#c4b5fd"];

/**
 * Lightweight full-viewport 2D starfield & nebula backdrop for active gameplay.
 */
export const CosmicStarfieldBg: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const stars: BgStar[] = [];

    const rebuildStars = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(180, Math.max(70, Math.floor((width * height) / 14000)));
      stars.length = 0;
      for (let i = 0; i < targetCount; i++) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.6 + Math.random() * 1.5,
          speed: 0.08 + Math.random() * 0.22,
          phase: Math.random() * Math.PI * 2,
          color: STAR_PALETTE[i % STAR_PALETTE.length],
        });
      }
    };

    rebuildStars();
    window.addEventListener("resize", rebuildStars);

    let t = 0;
    const draw = () => {
      t += 0.016;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.y -= s.speed;
        if (s.y < -4) {
          s.y = height + 4;
          s.x = Math.random() * width;
        }
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.6 + s.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", rebuildStars);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
    />
  );
};
