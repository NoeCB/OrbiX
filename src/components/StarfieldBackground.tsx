import { useEffect, useRef } from 'react';

interface StarParticle {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  twinkleSpeed: number;
  phase: number;
  color: string;
}

export function StarfieldBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let w = 0;
    let h = 0;
    let stars: StarParticle[] = [];

    const colors = ['#f8fafc', '#bae6fd', '#ddd6fe', '#fde68a', '#a5f3fc'];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(160, Math.max(70, Math.floor((w * h) / 9500)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.7 + 0.35,
        alpha: Math.random() * 0.6 + 0.25,
        speed: Math.random() * 0.16 + 0.03,
        twinkleSpeed: Math.random() * 1.4 + 0.4,
        phase: Math.random() * Math.PI * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
      }));
    };

    const draw = (time: number) => {
      const t = time * 0.001;
      ctx.clearRect(0, 0, w, h);

      // Deep nebula glows
      const g1 = ctx.createRadialGradient(w * 0.16, h * 0.18, 0, w * 0.16, h * 0.18, Math.max(w, h) * 0.5);
      g1.addColorStop(0, 'rgba(34, 211, 238, 0.12)');
      g1.addColorStop(1, 'rgba(7, 11, 25, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.85, h * 0.8, 0, w * 0.85, h * 0.8, Math.max(w, h) * 0.52);
      g2.addColorStop(0, 'rgba(139, 92, 246, 0.12)');
      g2.addColorStop(1, 'rgba(7, 11, 25, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      const g3 = ctx.createRadialGradient(w * 0.55, h * 0.38, 0, w * 0.55, h * 0.38, Math.max(w, h) * 0.34);
      g3.addColorStop(0, 'rgba(251, 191, 36, 0.05)');
      g3.addColorStop(1, 'rgba(7, 11, 25, 0)');
      ctx.fillStyle = g3;
      ctx.fillRect(0, 0, w, h);

      for (const s of stars) {
        s.y += s.speed;
        if (s.y > h + 4) {
          s.y = -4;
          s.x = Math.random() * w;
        }
        const tw = 0.65 + 0.35 * Math.sin(t * s.twinkleSpeed + s.phase);
        ctx.globalAlpha = s.alpha * tw;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(draw);
    };

    resize();
    rafId = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
