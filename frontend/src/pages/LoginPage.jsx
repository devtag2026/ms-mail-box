import { useState } from "react";
import { apiGet } from "../utils/api";

export default function LoginPage() {
  const [url, setUrl] = useState("");

  async function startLogin() {
    const res = await apiGet("/auth/login");
    if (res.url) {
      setUrl(res.url);
      window.location.href = res.url; // redirect user
    }
  }

  return (
    <div>
      <h1>Office 365 OAuth Login</h1>
      <button onClick={startLogin}>Sign in with Microsoft</button>

      {url && <p>Redirecting...</p>}
    </div>
  );
}
