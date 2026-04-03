import QRCode from "react-qr-code";
import useAddTotp from "../hooks/useAddTotp";
import useLoginContext from "../hooks/useLoginContext";
import { useState } from "react";
import { verifyFirstTimeTOTP } from "../services/userService";
import useAuth from "../hooks/useAuth";
import { useNavigate } from "react-router-dom";

export default function AddTotp() {
  const [err, setErr] = useState<string>("");
  const { user, pass } = useLoginContext();
  const [totpCode, setTotpCode] = useState<string>("");
  const uri = useAddTotp();
  const userInfo = useAuth();
  const navigate = useNavigate();

  return (
    <div style={{ textAlign: "center", padding: "20px" }}>
      <h1>Set Up Two-Factor Authentication</h1>
      {uri ? (
        <div>
          <p>Scan this QR code with your authenticator app:</p>
          <div style={{ marginTop: "20px", display: "inline-block" }}>
            <QRCode value={"uri" in uri ? uri.uri : ""} size={256} />
          </div>
        </div>
      ) : (
        <p>Loading QR code...</p>
      )}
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

          const userAuth = {
            username: userInfo.username,
            password: userInfo.password,
            accessToken: user.accessToken,
            refreshToken: user.refreshToken,
          };
          if ("message" in uri) {
            return;
          }
          const tokenAuth = {
            username: userInfo.username,
            password: pass,
            secret: uri.secret,
            totpCode: totpCode,
          };

          const result = await verifyFirstTimeTOTP(userAuth, tokenAuth);

          if ("error" in result) {
            setErr(result.error);
          } else if (!result.success) {
            setErr("invalid code");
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
