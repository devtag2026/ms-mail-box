import React, { useState } from "react";

export default function LoginPanel({ log }) {
  const [email, setEmail] = useState("");
  const [authUrl, setAuthUrl] = useState("");

  const login = async () => {
    log("Requesting OAuth login URL...");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();

    if (data.success) {
      setAuthUrl(data.authUrl);
      log("Login URL generated.");
    } else {
      log("Auth error.");
    }
  };

  return (
    <div>
      <h1>Microsoft Login</h1>

      <input
        placeholder="Office365 Email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        style={{ width: "300px", padding: "10px" }}
      />

      <br /><br />

      <button onClick={login} style={{ padding: "10px 20px" }}>
        Generate Login URL
      </button>

      {authUrl && (
        <div style={{ marginTop: "20px" }}>
          <h3>Auth URL</h3>
          <textarea style={{ width: "100%", height: "60px" }} readOnly value={authUrl}></textarea>
        </div>
      )}
    </div>
  );
}
