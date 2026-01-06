import { useEffect, useState } from "react";
import { apiGet } from "../utils/api";

export default function DashboardPage() {
  const [status, setStatus] = useState("Loading...");

  useEffect(() => {
    apiGet("/auth/status").then((res) => {
      if (res.success) {
        setStatus(`Logged in as ${res.email}`);
      } else {
        setStatus("Not logged in");
      }
    });
  }, []);

  return (
    <div>
      <h1>Dashboard</h1>
      <p>{status}</p>
    </div>
  );
}
