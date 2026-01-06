import React, { useState } from "react";
import axios from "axios";
import Button from "../components/Button.jsx";

export default function ExtractPage() {
  const [email, setEmail] = useState("");
  const [filter, setFilter] = useState("all");
  const [result, setResult] = useState(null);

  const API = "/api/contacts/extract";

  async function extract() {
    const res = await axios.post(API, { email, filter });
    setResult(res.data);
  }

  return (
    <div style={{ maxWidth: "600px" }}>
      <h2>Extract Contacts</h2>

      <input
        type="text"
        value={email}
        placeholder="Account Email"
        onChange={(e) => setEmail(e.target.value)}
        style={{ width: "100%", padding: "12px", marginBottom: "10px" }}
      />

      <select
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        style={{ width: "100%", padding: "10px" }}
      >
        <option value="all">All Contacts</option>
        <option value="internal">Internal Only</option>
        <option value="external">External Only</option>
      </select>

      <br /><br />

      <Button onClick={extract}>Extract</Button>

      {result && (
        <div style={{ marginTop: "20px" }}>
          <h3>Extraction Result</h3>
          <pre>{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
