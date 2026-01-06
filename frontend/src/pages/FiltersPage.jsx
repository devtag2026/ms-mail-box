import React, { useState } from "react";
import axios from "axios";
import Button from "../components/Button.jsx";

export default function FiltersPage() {
  const [email, setEmail] = useState("");
  const [keywords, setKeywords] = useState("");
  const [type, setType] = useState("subject");
  const [result, setResult] = useState(null);

  const API = "/api/contacts/search";

  async function search() {
    const list = keywords.split(",").map((k) => k.trim());
    const res = await axios.post(API, {
      email,
      type,
      keywords: list,
    });
    setResult(res.data);
  }

  return (
    <div style={{ maxWidth: "600px" }}>
      <h2>Message Filter</h2>

      <input
        type="text"
        placeholder="Account Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={{ width: "100%", padding: "10px" }}
      />

      <br /><br />

      <select
        value={type}
        onChange={(e) => setType(e.target.value)}
        style={{ width: "100%", padding: "10px" }}
      >
        <option value="subject">Subject Only</option>
        <option value="body">Subject + Body</option>
      </select>

      <br /><br />

      <textarea
        rows="4"
        placeholder="Keywords, comma separated"
        value={keywords}
        onChange={(e) => setKeywords(e.target.value)}
        style={{ width: "100%", padding: "10px" }}
      />

      <br /><br />

      <Button onClick={search}>Search</Button>

      {result && (
        <pre style={{ marginTop: "20px" }}>{JSON.stringify(result, null, 2)}</pre>
      )}
    </div>
  );
}
