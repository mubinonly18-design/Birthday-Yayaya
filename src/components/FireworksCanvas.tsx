import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
}

interface FireworksCanvasProps {
  /** Increment this trigger key to launch a gentle burst of pastel fireworks */
  burstKey: number;
  enabled: boolean;
}

const COLORS = [
  '#f4a7c8',
  '#c89ef2',
  '#ffe18a',
  '#ffb7d5',
  '#d7baff',
  '#ffffff',
  '#e56b9a',
  '#a66fd4',
];

/**
 * Lightweight, non-blocking HTML5 canvas that launches dreamy pastel
 * fireworks & sparkling particles whenever `burstKey` increments.
 */
export function FireworksCanvas({ burstKey, enabled }: FireworksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || burstKey <= 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const spawnBurst = (cx: number, cy: number, count = 44) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 1.6 + Math.random() * 4.4;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.2 + Math.random() * 3.2,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          alpha: 1,
          decay: 0.011 + Math.random() * 0.012,
          gravity: 0.045,
        });
      }
    };

    const w = canvas.width;
    const h = canvas.height;
    const timers: number[] = [];

    // Choreographed gentle pastel firework bursts
    spawnBurst(w * 0.28, h * 0.28, 42);
    timers.push(window.setTimeout(() => spawnBurst(w * 0.72, h * 0.24, 46), 340));
    timers.push(window.setTimeout(() => spawnBurst(w * 0.5, h * 0.22, 54), 760));
    timers.push(window.setTimeout(() => spawnBurst(w * 0.34, h * 0.38, 38), 1250));
    timers.push(window.setTimeout(() => spawnBurst(w * 0.68, h * 0.36, 38), 1620));

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const list = particlesRef.current;

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          list.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (list.length > 0) {
        rafRef.current = requestAnimationFrame(loop);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafRef.current = null;
      }
    };

    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(loop);
    }

    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [burstKey, enabled]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-40"
      aria-hidden="true"
    />
  );
}
