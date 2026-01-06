import React, { useState } from "react";

export default function AzurePanel({ log }) {
  const [email, setEmail] = useState("");
  const [registerUrl, setRegisterUrl] = useState("");
  const [consentUrl, setConsentUrl] = useState("");

  const registerApp = async () => {
    log("Requesting Azure app registration link...");
    const res = await fetch("/api/azure/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();
    if (data.success) {
      setRegisterUrl(data.registerUrl);
      log("App registration URL generated.");
    } else {
      log("Error generating registration link.");
    }
  };

  const generateConsent = async () => {
    log("Requesting Azure consent link...");
    const res = await fetch("/api/azure/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();
    if (data.success) {
      setConsentUrl(data.consentUrl);
      log("Consent URL generated.");
    } else {
      log("Error generating consent URL.");
    }
  };

  return (
    <div>
      <h1>Azure App Setup</h1>

      <input
        placeholder="Office365 Email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        style={{ width: "300px", padding: "10px" }}
      />

      <br /><br />

      <button onClick={registerApp} style={{ padding: "10px 20px" }}>
        Generate App Registration Link
      </button>

      {registerUrl && (
        <div style={{ marginTop: "20px" }}>
          <h3>Registration Link</h3>
          <textarea style={{ width: "100%", height: "60px" }} readOnly value={registerUrl}></textarea>
        </div>
      )}

      <br /><br />

      <button onClick={generateConsent} style={{ padding: "10px 20px" }}>
        Generate Consent Link
      </button>

      {consentUrl && (
        <div style={{ marginTop: "20px" }}>
          <h3>Consent Link</h3>
          <textarea style={{ width: "100%", height: "60px" }} readOnly value={consentUrl}></textarea>
        </div>
      )}
    </div>
  );
}
