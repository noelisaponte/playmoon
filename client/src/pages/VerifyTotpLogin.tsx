import { useState } from "react";
import { loginUser } from "../services/userService";
import { useNavigate, useLocation } from "react-router-dom";

type LocationState = {
  username: string;
  password: string;
};

export default function VerifyTotpLogin() {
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

          const result = await loginUser({ username, password, totpCode });
          if ("error" in result) {
            setErr(result.error);
          } else {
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
