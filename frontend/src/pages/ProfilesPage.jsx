import { useEffect, useState } from "react";
import { apiGet, apiPost } from "../utils/api";

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState([]);
  const [form, setForm] = useState({ name: "", type: "smtp", config: "" });

  useEffect(() => {
    apiGet("/profiles/list").then((r) => setProfiles(r.profiles));
  }, []);

  async function save() {
    await apiPost("/profiles/save", form);
    const list = await apiGet("/profiles/list");
    setProfiles(list.profiles);
  }

  return (
    <div>
      <h1>Profiles</h1>

      <div>
        <input
          placeholder="Profile Name"
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <select
          onChange={(e) => setForm({ ...form, type: e.target.value })}
        >
          <option value="smtp">SMTP</option>
          <option value="graph">Graph API</option>
        </select>

        <textarea
          placeholder="JSON Config"
          onChange={(e) => setForm({ ...form, config: e.target.value })}
        />

        <button onClick={save}>Save Profile</button>
      </div>

      <h2>Saved Profiles</h2>
      <ul>
        {profiles.map((p) => (
          <li key={p.name}>{p.name} — {p.type}</li>
        ))}
      </ul>
    </div>
  );
}
