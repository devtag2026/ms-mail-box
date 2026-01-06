import React, { useState, useEffect } from "react";

export default function SendPanel({ log }) {
  const [profiles, setProfiles] = useState({});
  const [selected, setSelected] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [emails, setEmails] = useState("");

  const load = async () => {
    const res = await fetch("/api/profiles");
    const data = await res.json();
    setProfiles(data.profiles || {});
  };

  useEffect(() => {
    load();
  }, []);

  const send = async () => {
    log("Sending emails...");

    const res = await fetch("/api/send/dispatch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile: selected,
        subject,
        body,
        emails: emails.split("\n").filter(a => a.trim() !== ""),
      }),
    });

    const data = await res.json();

    if (data.success) {
      log(`Emails sent: ${data.sent}`);
    } else {
      log("Sending failed.");
    }
  };

  return (
    <div>
      <h1>Send Email</h1>

      <select value={selected} onChange={e => setSelected(e.target.value)}>
        <option value="">Select Profile</option>
        {Object.keys(profiles).map((p) => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select><br /><br />

      <input placeholder="Subject"
        value={subject} onChange={e => setSubject(e.target.value)}
      /><br /><br />

      <textarea placeholder="Message Body"
        value={body} onChange={e => setBody(e.target.value)}
        style={{ width: "100%", height: "120px" }}
      /><br /><br />

      <textarea placeholder="Emails (one per line)"
        value={emails} onChange={e => setEmails(e.target.value)}
        style={{ width: "100%", height: "120px" }}
      /><br /><br />

      <button onClick={send}>Send</button>
    </div>
  );
}
