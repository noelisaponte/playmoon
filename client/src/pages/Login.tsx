import useLoginForm from "../hooks/useLoginForm.ts";
import "./Login.css";
import { useEffect, useRef, useState } from "react";
import { type AuthContext } from "../contexts/LoginContext.ts";
import Logo from "../components/Logo.tsx";

interface LoginProps {
  setAuth: (s: AuthContext | null) => void;
}

/** Animated long-exposure star trail canvas */
function StarCanvas() {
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

    const stars: Star[] = Array.from({ length: 320 }, () => {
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
      ctx.fillStyle = "rgba(26, 8, 48, 0.04)";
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

/**
 * Login / signup page with animated starry-night background.
 */
export default function Login({ setAuth }: LoginProps) {
  const { mode, username, password, confirm, err, handleInputChange, handleSubmit, toggleMode } =
    useLoginForm(setAuth);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="login-root">
      <StarCanvas />

      <div className="login-content">
        {/* Brand lockup */}
        <Logo />

        {/* Form card */}
        <form className="login" onSubmit={(e) => handleSubmit(e)}>
          <h2>{mode === "signup" ? "Create an account" : "Welcome back"}</h2>

          <input
            type="text"
            value={username}
            onChange={(event) => handleInputChange(event, "username")}
            placeholder="Username"
            aria-label="Username"
            className="widefill"
          />
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) => handleInputChange(event, "password")}
            placeholder="Password"
            aria-label="Password"
            className="widefill"
          />
          {mode === "signup" && (
            <input
              type={showPassword ? "text" : "password"}
              value={confirm}
              onChange={(event) => handleInputChange(event, "confirm")}
              placeholder="Confirm Password"
              aria-label="Confirm Password"
              className="widefill"
            />
          )}

          <div className="labeled-section">
            <input
              type="checkbox"
              id="showPasswordToggle"
              checked={showPassword}
              onChange={() => setShowPassword((v) => !v)}
            />
            <label htmlFor="showPasswordToggle">Show password</label>
          </div>

          {err && <p className="error-message centered">{err}</p>}

          <button type="submit" className="widefill primary">
            {mode === "signup" ? "Sign Up" : "Log In"}
          </button>

          <div className="intertext">or</div>

          <button
            className="narrowcenter secondary"
            onClick={(e) => {
              e.preventDefault();
              toggleMode();
            }}
          >
            {mode === "signup" ? "Use Existing Account" : "Create New Account"}
          </button>
        </form>

        <div className="login-warning">
          PlayMoon stores passwords in cleartext — please don&apos;t reuse passwords from other
          sites.
        </div>
      </div>
    </div>
  );
}
