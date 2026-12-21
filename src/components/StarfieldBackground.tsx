import { useEffect, useRef } from 'react';

interface StarDot {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  color: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

/**
 * Rich flat-illustrated 2D Motion Graphics cosmos:
 * Deep indigo #13162E, organic layered nebulae, crisp twinkling stars,
 * subtle constellation lines, and occasional shooting stars.
 */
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
    let stars: StarDot[] = [];
    let shooter: ShootingStar | null = null;
    let nextShootAt = 2500;

    const palette = ['#FFF8EB', '#FFD166', '#A5F3FC', '#C4B5FD', '#FECDD3'];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(130, Math.max(60, Math.floor((w * h) / 11000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2.2 + 0.9,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.4,
        color: palette[Math.floor(Math.random() * palette.length)],
      }));
    };

    const draw = (time: number) => {
      const t = time * 0.001;
      ctx.fillStyle = '#13162E';
      ctx.fillRect(0, 0, w, h);

      // Organic illustrated flat nebula clouds
      ctx.save();
      ctx.fillStyle = '#1C2147';
      ctx.beginPath();
      ctx.ellipse(w * 0.18, h * 0.24, w * 0.28, h * 0.22, -0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#25214E';
      ctx.beginPath();
      ctx.ellipse(w * 0.82, h * 0.72, w * 0.3, h * 0.25, 0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#17324A';
      ctx.beginPath();
      ctx.ellipse(w * 0.72, h * 0.22, w * 0.18, h * 0.14, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle background constellation lines
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.09)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h * 0.18);
      ctx.lineTo(w * 0.14, h * 0.25);
      ctx.lineTo(w * 0.22, h * 0.21);
      ctx.moveTo(w * 0.78, h * 0.82);
      ctx.lineTo(w * 0.85, h * 0.75);
      ctx.lineTo(w * 0.92, h * 0.8);
      ctx.stroke();

      // Crisp stars (dot or tiny 4-point sparkle for larger ones)
      for (const s of stars) {
        const tw = 0.45 + 0.55 * Math.sin(t * s.speed + s.phase);
        ctx.globalAlpha = tw;
        ctx.fillStyle = s.color;
        if (s.r > 2.4) {
          const r = s.r * 2.1;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - r);
          ctx.lineTo(s.x + r * 0.28, s.y - r * 0.28);
          ctx.lineTo(s.x + r, s.y);
          ctx.lineTo(s.x + r * 0.28, s.y + r * 0.28);
          ctx.lineTo(s.x, s.y + r);
          ctx.lineTo(s.x - r * 0.28, s.y + r * 0.28);
          ctx.lineTo(s.x - r, s.y);
          ctx.lineTo(s.x - r * 0.28, s.y - r * 0.28);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Occasional illustrated shooting star
      if (!shooter && time > nextShootAt) {
        shooter = {
          x: Math.random() * w * 0.65,
          y: Math.random() * h * 0.35,
          vx: 8 + Math.random() * 4,
          vy: 3.5 + Math.random() * 2,
          life: 1,
        };
        nextShootAt = time + 4800 + Math.random() * 5500;
      }

      if (shooter) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 248, 235, ${shooter.life})`;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(shooter.x, shooter.y);
        ctx.lineTo(shooter.x - shooter.vx * 8, shooter.y - shooter.vy * 8);
        ctx.stroke();
        ctx.fillStyle = '#FFD166';
        ctx.beginPath();
        ctx.arc(shooter.x, shooter.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        shooter.x += shooter.vx;
        shooter.y += shooter.vy;
        shooter.life -= 0.022;
        if (shooter.life <= 0) shooter = null;
      }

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
