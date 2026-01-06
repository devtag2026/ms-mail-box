import React, { useState } from "react";
import axios from "axios";
import Button from "../components/Button.jsx";
import ProgressDisplay from "../components/ProgressDisplay.jsx";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [authUrl, setAuthUrl] = useState("");
  const [consentUrl, setConsentUrl] = useState("");
  const [progress, setProgress] = useState("");

  const API = "/api/auth";

  async function start() {
    setProgress("Generating login link...");
    const res = await axios.post(`${API}/start`, { email });
    setAuthUrl(res.data.authUrl);
    setProgress("Copy the link below:");
  }

  async function generateConsent() {
    setProgress("Building consent link...");
    const res = await axios.post(`${API}/consent`, { email });
    setConsentUrl(res.data.consentUrl);
    setProgress("Consent link ready.");
  }

  return (
    <div style={{ maxWidth: "600px" }}>
      <h2>Authenticate Microsoft Account</h2>

      <input
        type="text"
        value={email}
        placeholder="Enter Office365 Email"
        onChange={(e) => setEmail(e.target.value)}
        style={{
          width: "100%",
          padding: "12px",
          marginBottom: "12px",
          borderRadius: "4px",
        }}
      />

      <Button onClick={start}>Generate App Registration Link</Button>

      {authUrl && (
        <>
          <p>Login URL:</p>
          <textarea
            readOnly
            value={authUrl}
            style={{ width: "100%", height: "80px" }}
          />
        </>
      )}

      <br /><br />

      <Button onClick={generateConsent}>Generate Consent Link</Button>

      {consentUrl && (
        <>
          <p>Consent URL:</p>
          <textarea
            readOnly
            value={consentUrl}
            style={{ width: "100%", height: "80px" }}
          />
        </>
      )}

      {progress && <ProgressDisplay text={progress} />}
    </div>
  );
}
