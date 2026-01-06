import { useState } from "react";
import { apiPost } from "../utils/api";

export default function AzurePage() {
  const [output, setOutput] = useState("");

  async function createApp() {
    const res = await apiPost("/azure/register", {});
    setOutput(JSON.stringify(res, null, 2));
  }

  async function giveConsent() {
    const res = await apiPost("/azure/consent", {});
    setOutput(JSON.stringify(res, null, 2));
  }

  return (
    <div>
      <h1>Azure Setup</h1>

      <button onClick={createApp}>Register App</button>
      <button onClick={giveConsent}>Auto Consent</button>

      <pre>{output}</pre>
    </div>
  );
}
