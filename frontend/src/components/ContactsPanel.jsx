import React, { useState } from "react";

export default function ContactsPanel({ log }) {
  const [email, setEmail] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [domains, setDomains] = useState("");
  const [output, setOutput] = useState([]);

  const extract = async () => {
    log("Extracting contacts...");

    const res = await fetch("/api/contacts/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountEmail: email,
        filterType,
        domainFilter: domains,
      }),
    });

    const data = await res.json();

    if (data.success) {
      log("Contacts extracted.");
      setOutput(data.output);
    } else {
      log("Extraction failed.");
    }
  };

  return (
    <div>
      <h1>Extract Contacts</h1>

      <input placeholder="Account Email"
        value={email} onChange={e => setEmail(e.target.value)}
      /><br /><br />

      <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
        <option value="all">All Contacts</option>
        <option value="external">External</option>
        <option value="internal">Internal</option>
      </select><br /><br />

      <input placeholder="Filter Domains (comma separated)"
        value={domains} onChange={e => setDomains(e.target.value)}
      /><br /><br />

      <button onClick={extract}>Start Extraction</button>

      <hr />

      <h3>Output ({output.length})</h3>
      <textarea style={{ width: "100%", height: "200px" }} readOnly value={output.join("\n")} />
    </div>
  );
}
