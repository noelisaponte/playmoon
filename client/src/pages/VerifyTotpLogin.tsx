import { useState } from "react";
import { loginUser, logoutUser } from "../services/userService";
import { useNavigate, useLocation } from "react-router-dom";
import type { SafeUserAuth, ErrorMsg } from "@gamenite/shared";
import type { AuthContext } from "../contexts/LoginContext";
import "./Login.css";
import Logo from "../components/Logo.tsx";
import StarCanvas from "../components/StarCanvas.tsx";
import { handleErrorMessage } from "../util/errorMessages.ts";

type LocationState = {
  username: string;
  password: string;
};

interface VerifyTotpLoginProps {
  setAuth: (auth: AuthContext | null) => void;
}

export default function VerifyTotpLogin({ setAuth }: VerifyTotpLoginProps) {
  const [err, setErr] = useState<string>("");
  const [totpCode, setTotpCode] = useState<string>("");
  const navigate = useNavigate();
  const location = useLocation();
  const { username, password } = location.state as LocationState;

  return (
    <div className="login-root">
      <StarCanvas />

      <div className="login-content">
        <Logo />

        <form
          className="login"
          onSubmit={async (e) => {
            e.preventDefault();
            const user: SafeUserAuth | ErrorMsg = await loginUser({ username, password, totpCode });
            if ("error" in user) {
              setErr(handleErrorMessage(user.error));
            } else {
              setAuth({
                user,
                pass: password,
                accessToken: user.accessToken,
                refreshToken: user.refreshToken,
                reset: () => {
                  logoutUser({
                    username,
                    password,
                    accessToken: user.accessToken,
                    refreshToken: user.refreshToken,
                  });
                  setAuth(null);
                },
              });
              navigate("/");
            }
          }}
        >
          <h2>Two-factor auth</h2>

          <input
            type="text"
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            placeholder="Authentication code"
            aria-label="Authentication code"
            className="widefill"
            autoComplete="one-time-code"
            autoFocus
          />

          {err && <p className="error-message centered">{err}</p>}

          <button type="submit" className="widefill primary">
            Verify code
          </button>

          <div className="intertext">or</div>

          <button
            className="narrowcenter secondary"
            onClick={(e) => {
              e.preventDefault();
              navigate("/login");
            }}
          >
            Back to login
          </button>
        </form>
      </div>
    </div>
  );
}
