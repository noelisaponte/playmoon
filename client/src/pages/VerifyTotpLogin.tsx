import { useState } from "react";
import { loginUser, logoutUser } from "../services/userService";
import { useNavigate, useLocation } from "react-router-dom";
import type { SafeUserAuth, ErrorMsg } from "@gamenite/shared";
import type { AuthContext } from "../contexts/LoginContext";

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
    <div style={{ textAlign: "center", padding: "20px" }}>
      <h2>Enter authentication code</h2>
      {err && <p className="error-message centered">{err}</p>}
      <input
        type="text"
        value={totpCode}
        onChange={(event) => setTotpCode(event.target.value)}
        placeholder="TOTP"
        className="widefill"
      />
      <button
        onClick={async (e) => {
          e.preventDefault();

          const user: SafeUserAuth | ErrorMsg = await loginUser({ username, password, totpCode });
          if ("error" in user) {
            setErr(user.error);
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
        Verify code
      </button>
      <button onClick={() => navigate("/login")}>Back to login</button>
    </div>
  );
}
