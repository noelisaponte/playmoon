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
            <QRCode
              bgColor="transparent"
              fgColor="rgba(243, 255, 72, 0.8)"
              value={"uri" in uri ? uri.uri : ""}
              size={256}
            />
          </div>
        </div>
      ) : (
        <p>Loading QR code...</p>
      )}
      <h2 style={{ margin: "0.5rem", marginTop: "1rem" }}>Enter authentication code</h2>
      {err && <p className="error-message centered">{err}</p>}
      <div style={{ display: "flex", justifyContent: "center" }}>
        <input
          type="text"
          value={totpCode}
          onChange={(event) => setTotpCode(event.target.value)}
          placeholder="Code"
          className="widefill"
          style={{ maxWidth: "12rem" }}
        />
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "0.5rem",
          padding: "10px",
        }}
      >
        <button
          className="narrowcenter primary"
          style={{ marginInline: 0 }}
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
              setErr("Invalid code");
            } else if (!result.success) {
              setErr("Invalid code");
            } else {
              navigate("/");
            }
          }}
        >
          Verify Code
        </button>

        <button
          className="narrowcenter primary"
          style={{ marginInline: 0 }}
          onClick={() => navigate("/")}
        >
          Skip
        </button>
      </div>
    </div>
  );
}
