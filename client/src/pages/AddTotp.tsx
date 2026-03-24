import QRCode from "react-qr-code";
import useAddTotp from "../hooks/useAddTotp";
import useLoginContext from "../hooks/useLoginContext";

export default function AddTotp() {
  const { user } = useLoginContext();
  const uri = useAddTotp();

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
    </div>
  );
}
