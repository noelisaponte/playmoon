import useLoginForm from "../hooks/useLoginForm.ts";
import "./Login.css";
import { useState } from "react";
import { type AuthContext } from "../contexts/LoginContext.ts";
import Logo from "../components/Logo.tsx";
import StarCanvas from "../components/StarCanvas.tsx";

interface LoginProps {
  setAuth: (s: AuthContext | null) => void;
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
