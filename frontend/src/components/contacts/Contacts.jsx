import React, { useState, useEffect } from "react";
import { apiService } from "../../utils/api";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

export default function Contacts({ accounts }) {
  const [accountId, setAccountId] = useState("");
  const [folders, setFolders] = useState([]);
  const [folderId, setFolderId] = useState("all");

  const [streaming, setStreaming] = useState(true);
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState("");
  const [count, setCount] = useState(0);

  const selectedAcc = accounts.find(a => a.client_id === accountId);

  /* ============================================================
     LOAD FOLDERS + STORED CONTACTS WHEN ACCOUNT SELECTED
     ============================================================ */
  useEffect(() => {
    if (!accountId) return;
    loadFolders();
    loadStoredContacts();
  }, [accountId]);

  const loadFolders = async () => {
    try {
      setFolders([]);
      const res = await apiService.getFolders(accountId);
      setFolders(res.folders || []);
    } catch (err) {
      console.error("Failed to load folders", err);
    }
  };

  const loadStoredContacts = async () => {
    try {
      setLoading("loading saved...");

      const res = await apiService.getStoredContacts(accountId);
      const emails = (res.contacts || []).map(x => x.email);

      setOutput(emails.join("\n"));
      setCount(emails.length);
    } catch (err) {
      console.error("Failed to load stored contacts", err);
    } finally {
      setLoading("");
    }
  };

  /* ============================================================
     STREAMING EMAIL EXTRACTOR (SSE)
     ============================================================ */
  const handleExtract = async () => {
    if (!accountId) return alert("Select an account first");

    setOutput("");
    setCount(0);
    setLoading("extracting...");

    // NON-STREAM MODE
    if (!streaming) {
      try {
        const res = await apiService.extractContacts(accountId, folderId);
        const list = res.contacts || [];
        setOutput(list.join("\n"));
        setCount(list.length);
      } catch (err) {
        console.error("Non-stream extraction failed:", err);
      } finally {
        setLoading("");
      }
      return;
    }

    // STREAM MODE
    const url = `${apiService.baseURL}/contacts/stream?accountId=${accountId}&folderId=${folderId}`;
    const eventSource = new EventSource(url);

    eventSource.onmessage = (event) => {
      if (!event.data) return;

      if (event.data === "__END__") {
        eventSource.close();
        setLoading("");
        return;
      }

      setOutput(prev => prev + event.data + "\n");
      setCount(prev => prev + 1);
    };

    eventSource.onerror = () => {
      eventSource.close();
      setLoading("");
    };
  };

  /* ============================================================
     CLEAN CONTACTS
     ============================================================ */
  const handleClean = async () => {
    if (!accountId) return alert("Select an account first");

    const list = output.split(/\r?\n/).filter(Boolean);
    setLoading("cleaning...");
    setCount(0);

    try {
      const res = await apiService.cleanContacts(accountId, list);
      const cleaned = res.cleaned || [];
      setOutput(cleaned.join("\n"));
      setCount(cleaned.length);
    } catch (err) {
      console.error("Clean failed:", err);
    } finally {
      setLoading("");
    }
  };

  /* ============================================================
     VALIDATE CONTACTS + AUTO-SAVE
     ============================================================ */
  const handleValidate = async () => {
    if (!accountId) return alert("Select an account first");

    const list = output.split(/\r?\n/).filter(Boolean);
    setLoading("validating...");
    setCount(0);

    const folderName =
      folders.find(f => f.id === folderId)?.name || "All Folders";

    try {
      const res = await apiService.validateContacts(
        accountId,
        list,
        folderId,
        folderName
      );

      const valid = res.valid || [];
      setOutput(valid.join("\n"));
      setCount(valid.length);

    } catch (err) {
      console.error("Validation failed:", err);

    } finally {
      setLoading("");
    }
  };

  /* ============================================================
     UI
     ============================================================ */
  return (
    <Card className="p-4">
      <CardHeader>
        <CardTitle>📇 Contacts Extractor</CardTitle>
      </CardHeader>

      <CardContent>

        {/* ACCOUNT SELECTOR */}
        <div className="mb-4">
          <label className="font-medium">Select Account:</label>
          <select
            className="border p-2 w-full rounded mt-1"
            value={accountId}
            onChange={e => {
              setAccountId(e.target.value);
              setOutput("");
              setCount(0);
            }}
          >
            <option value="">-- Select --</option>
            {accounts.map(acc => (
              <option key={acc.client_id} value={acc.client_id}>
                {acc.email}
              </option>
            ))}
          </select>
        </div>

        {/* REFRESH TOKEN */}
        {selectedAcc && (
          <Button
            className="mb-4"
            onClick={async () => {
              try {
                await apiService.refreshToken(selectedAcc.client_id);
                alert("Token refreshed!");
                await loadFolders();
              } catch {
                alert("Failed to refresh token");
              }
            }}
          >
            🔄 Refresh Token
          </Button>
        )}

        {/* FOLDERS */}
        {folders.length > 0 && (
          <div className="mb-4">
            <label className="font-medium">Select Folder:</label>
            <select
              className="border p-2 w-full rounded mt-1"
              value={folderId}
              onChange={e => setFolderId(e.target.value)}
            >
              <option value="all">📁 All Folders</option>
              {folders.map(f => (
                <option key={f.id} value={f.id}>
                  {f.name} {typeof f.total === "number" ? `(${f.total})` : ""}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* STREAMING TOGGLE */}
        <div className="mb-4 flex items-center gap-3">
          <input
            type="checkbox"
            checked={streaming}
            onChange={e => setStreaming(e.target.checked)}
          />
          <label className="font-medium">Enable Streaming Mode</label>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex flex-wrap gap-2 mb-4">
          <Button onClick={handleExtract} disabled={!!loading}>
            {loading === "extracting..." ? "Extracting..." : "Extract"}
          </Button>

          <Button
            onClick={() => {
              setOutput("");
              setCount(0);
              handleExtract();
            }}
            disabled={!!loading}
          >
            Re-Extract
          </Button>

          <Button onClick={handleClean} disabled={!!loading}>
            {loading === "cleaning..." ? "Cleaning..." : "Clean"}
          </Button>

          <Button onClick={handleValidate} disabled={!!loading}>
            {loading === "validating..." ? "Validating..." : "Validate"}
          </Button>
        </div>

        {/* TEXT OUTPUT */}
        <textarea
          className="w-full h-72 border p-2 rounded font-mono text-sm"
          value={output}
          onChange={e => setOutput(e.target.value)}
        />

        <p className="text-green-600 font-medium mt-2">
          Total: {count}
        </p>

        {loading && <p className="text-blue-500 mt-2">{loading}</p>}
      </CardContent>
    </Card>
  );
}
