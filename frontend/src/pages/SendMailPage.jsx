import { useState } from "react";
import { apiPost } from "../utils/api";

export default function SendMailPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [output, setOutput] = useState("");

  async function sendMail() {
    const res = await apiPost("/send/mail", {
      to: email,
      message,
    });

    setOutput(JSON.stringify(res, null, 2));
  }

  return (
    <div>
      <h1>Send Email</h1>

      <input
        placeholder="Recipient Email"
        onChange={(e) => setEmail(e.target.value)}
      />

      <textarea
        placeholder="Message Body"
        onChange={(e) => setMessage(e.target.value)}
      />

      <button onClick={sendMail}>Send</button>

      <pre>{output}</pre>
    </div>
  );
}
