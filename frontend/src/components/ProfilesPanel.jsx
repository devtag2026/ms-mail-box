import React, { useEffect, useState } from "react";

export default function ProfilesPanel({ log }) {
  const [profiles, setProfiles] = useState({});
  const [editing, setEditing] = useState({
    name: "",
    method: "smtp",
    host: "",
    port: "",
    username: "",
    password: "",
    from: "",
    graphEmail: "",
  });

  const load = async () => {
    const res = await fetch("/api/profiles");
    const data = await res.json();
    setProfiles(data.profiles || {});
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    const res = await fetch("/api/profiles/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    const data = await res.json();
    log("Profile saved.");
    load();
  };

  const remove = async (name) => {
    await fetch(`/api/profiles/delete/${name}`, { method: "DELETE" });
    log("Profile deleted.");
    load();
  };

  return (
    <div>
      <h1>Profiles</h1>

      <h3>Create / Edit Profile</h3>

      <input placeholder="Name" value={editing.name}
        onChange={(e) => setEditing({ ...editing, name: e.target.value })}
      /><br /><br />

      <select value={editing.method}
        onChange={(e) => setEditing({ ...editing, method: e.target.value })}
      >
        <option value="smtp">SMTP</option>
        <option value="graph">Microsoft Graph</option>
      </select><br /><br />

      {editing.method === "smtp" && (
        <>
          <input placeholder="SMTP Host" value={editing.host}
            onChange={(e) => setEditing({ ...editing, host: e.target.value })}
          /><br /><br />
          <input placeholder="Port" value={editing.port}
            onChange={(e) => setEditing({ ...editing, port: e.target.value })}
          /><br /><br />
          <input placeholder="Username" value={editing.username}
            onChange={(e) => setEditing({ ...editing, username: e.target.value })}
          /><br /><br />
          <input placeholder="Password" value={editing.password}
            onChange={(e) => setEditing({ ...editing, password: e.target.value })}
          /><br /><br />
          <input placeholder="From Name <email>" value={editing.from}
            onChange={(e) => setEditing({ ...editing, from: e.target.value })}
          /><br /><br />
        </>
      )}

      {editing.method === "graph" && (
        <>
          <input placeholder="Graph Email" value={editing.graphEmail}
            onChange={(e) => setEditing({ ...editing, graphEmail: e.target.value })}
          /><br /><br />
        </>
      )}

      <button onClick={save}>Save Profile</button>

      <hr />

      <h3>Saved Profiles</h3>

      <ul>
        {Object.keys(profiles).map((p) => (
          <li key={p} style={{ marginBottom: "10px" }}>
            <b>{p}</b> ({profiles[p].method})
            <button style={{ marginLeft: "10px" }}
              onClick={() => setEditing(profiles[p])}
            >Edit</button>
            <button style={{ marginLeft: "10px" }}
              onClick={() => remove(p)}
            >Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
