import React, { useState, useEffect } from "react";
import { apiService } from "../../utils/api";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { Button } from "../ui/button";

export default function Sender({ accounts }) {
  const [accountId, setAccountId] = useState("");
  const [contacts, setContacts] = useState([]);

  const [templates, setTemplates] = useState({ general: [], project: [] });
  const [category, setCategory] = useState("general");
  const [templateName, setTemplateName] = useState("");

  const [link, setLink] = useState("");
  const [maxPerDomain, setMaxPerDomain] = useState(1);

  const [subjectStrategy, setSubjectStrategy] = useState("random");

  const [testEmail, setTestEmail] = useState("");

  const [loading, setLoading] = useState("");
  const [result, setResult] = useState(null);

  /* ============================================================
     LOAD CONTACTS + TEMPLATES WHEN ACCOUNT CHANGES
     ============================================================ */
  useEffect(() => {
    if (!accountId) return;
    loadContacts();
  }, [accountId]);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const res = await apiService.getSenderTemplates();
      setTemplates(res);     // OLD FORMAT: { general: [], project: [] }
    } catch (err) {
      console.error("Failed to load templates", err);
    }
  };

  const loadContacts = async () => {
    setLoading("loading...");
    try {
      const res = await apiService.getSenderContacts(accountId);

      // Ensure unique
      const unique = Array.from(new Set(res.contacts || []));

      setContacts(unique);
    } catch (err) {
      console.error(err);
      setContacts([]);
    }
    setLoading("");
  };

  /* ============================================================
     SEND TEST EMAIL
     ============================================================ */
  const handleTestSend = async () => {
    if (!accountId) return alert("Select account");
    if (!testEmail) return alert("Enter test email");
    if (!templateName) return alert("Select template");
    if (!link) return alert("Enter link");

    setLoading("sending-test...");
    try {
      await apiService.sendTestEmail({
        accountId,
        testEmail,
        category,
        template: templateName,
        subject: "Test Message",
        link
      });

      alert("Test email sent!");
    } catch (err) {
      console.error(err);
      alert("Failed to send test email");
    }
    setLoading("");
  };

  /* ============================================================
     BULK SEND
     ============================================================ */
  const handleBulkSend = async () => {
    if (!accountId) return alert("Select account");
    if (!templateName) return alert("Select a template first");
    if (!link) return alert("Enter link URL");

    setLoading("sending...");

    try {
      const res = await apiService.sendBulk({
        accountId,
        category,
        template: templateName,
        link,
        maxPerDomain: Number(maxPerDomain),
        subjectStrategy
      });

      setResult(res);
      alert(`Sent: ${res.sent} / ${res.total}`);
    } catch (err) {
      console.error(err);
      alert("Sending failed");
    }

    setLoading("");
  };

  /* ============================================================
     UI
     ============================================================ */
  return (
    <Card className="p-4">
      <CardHeader>
        <CardTitle>📤 Bulk Sender (Per Account)</CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">

        {/* ACCOUNT SELECTOR */}
        <div>
          <label>Select Account</label>
          <select
            className="border p-2 rounded w-full mt-1"
            value={accountId}
            onChange={e => setAccountId(e.target.value)}
          >
            <option value="">-- Select --</option>
            {accounts.map(acc => (
              <option key={acc.client_id} value={acc.client_id}>
                {acc.email}
              </option>
            ))}
          </select>
        </div>

        {/* CONTACT COUNT */}
        {accountId && (
          <p className="text-sm text-gray-600">
            Contacts Loaded: <b>{contacts.length}</b>
          </p>
        )}

        {/* CATEGORY (GENERAL / PROJECT) */}
        <div>
          <label className="font-medium">Template Category</label>
          <select
            className="border p-2 rounded w-full mt-1"
            value={category}
            onChange={e => {
              setCategory(e.target.value);
              setTemplateName("");
            }}
          >
            <option value="general">General Templates</option>
            <option value="project">Project Templates</option>
          </select>
        </div>

        {/* TEMPLATE SELECTOR */}
        <div>
          <label className="font-medium">Select Template</label>
          <select
            className="border p-2 rounded w-full mt-1"
            value={templateName}
            onChange={e => setTemplateName(e.target.value)}
          >
            <option value="">-- Select Template --</option>
            {(templates[category] || []).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* LINK FIELD */}
        <div>
          <label className="font-medium">Link (will be injected into template)</label>
          <input
            className="border p-2 rounded w-full mt-1"
            placeholder="https://example.com/login?email=${recipientEmail}"
            value={link}
            onChange={e => setLink(e.target.value)}
          />
        </div>

        {/* SUBJECT STRATEGY */}
        <div>
          <label className="font-medium">Subject Strategy</label>
          <select
            className="border p-2 rounded w-full mt-1"
            value={subjectStrategy}
            onChange={e => setSubjectStrategy(e.target.value)}
          >
            <option value="random">Random (from subjects.txt)</option>
            <option value="default">Default Subject</option>
          </select>
        </div>

        {/* MAX PER DOMAIN */}
        <div>
          <label className="font-medium">Max Users Per Domain</label>
          <input
            type="number"
            className="border p-2 rounded w-full mt-1"
            value={maxPerDomain}
            onChange={e => setMaxPerDomain(e.target.value)}
          />
        </div>

        {/* TEST EMAIL */}
        <div className="space-y-2">
          <label className="font-medium">Send Test Email</label>
          <input
            className="border p-2 rounded w-full"
            placeholder="someone@example.com"
            value={testEmail}
            onChange={e => setTestEmail(e.target.value)}
          />
          <Button
            disabled={loading === "sending-test..."}
            onClick={handleTestSend}
          >
            {loading === "sending-test..." ? "Sending..." : "Send Test"}
          </Button>
        </div>

        {/* BULK SEND BUTTON */}
        <Button
          disabled={loading === "sending..."}
          onClick={handleBulkSend}
          className="w-full"
        >
          {loading === "sending..." ? "Sending..." : "Send Bulk"}
        </Button>

        {/* RESULT */}
        {result && (
          <div className="mt-6 p-4 border rounded bg-gray-50">
            <h3 className="font-bold mb-2">Summary</h3>
            <p>Total: {result.total}</p>
            <p>Sent: {result.sent}</p>
            <p>Not Sent: {result.notSent?.length}</p>
          </div>
        )}

      </CardContent>
    </Card>
  );
}
