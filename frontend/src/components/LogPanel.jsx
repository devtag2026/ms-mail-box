import React from "react";

export default function LogPanel({ logs }) {
  return (
    <div>
      <h1>Activity Log</h1>
      <textarea readOnly value={logs.join("\n")}
        style={{ width: "100%", height: "400px" }} />
    </div>
  );
}
