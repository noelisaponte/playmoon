import { useEffect, useRef } from "react";

/** Animated long-exposure star trail canvas */
export default function StarCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      // repaint solid background on resize so trails don't streak
      ctx.fillStyle = "rgba(26, 8, 48, 1)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    type Star = {
      angle: number;
      dist: number;
      size: number;
      brightness: number;
      speed: number;
      kind: "white" | "purple" | "blue";
    };

    const stars: Star[] = Array.from({ length: 620 }, () => {
      const maxDim = Math.max(window.innerWidth, window.innerHeight);
      const kind = Math.random() < 0.25 ? "purple" : Math.random() < 0.45 ? "blue" : "white";
      return {
        angle: Math.random() * Math.PI * 2,
        dist: Math.random() * maxDim * 0.62 + 30,
        size: Math.random() * 1.1 + 0.45,
        brightness: Math.random() * 0.65 + 0.35,
        speed: (Math.random() * 0.00007 + 0.00002) * (Math.random() < 0.5 ? 1 : -1),
        kind,
      };
    });

    let animId: number;
    let initialized = false;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;

      if (!initialized) {
        ctx.fillStyle = "#07050f";
        ctx.fillRect(0, 0, w, h);
        initialized = true;
      }

      // very transparent fill — creates the long-exposure trailing effect
      ctx.fillStyle = "rgba(26, 8, 48, 0.1)";
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.46;

      for (const star of stars) {
        star.angle += star.speed;

        const x = cx + Math.cos(star.angle) * star.dist;
        const y = cy + Math.sin(star.angle) * star.dist;

        if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue;

        ctx.beginPath();
        ctx.arc(x, y, star.size, 0, Math.PI * 2);

        let r: number, g: number, b: number;
        if (star.kind === "purple") {
          [r, g, b] = [192, 132, 252];
        } else if (star.kind === "blue") {
          [r, g, b] = [147, 197, 253];
        } else {
          [r, g, b] = [240, 230, 255];
        }

        ctx.fillStyle = `rgba(${r},${g},${b},${star.brightness})`;
        ctx.fill();
      }

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="star-canvas" />;
}
