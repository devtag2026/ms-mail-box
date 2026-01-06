const fetch = require("node-fetch");

/* ============================================================
   Build Microsoft Graph API client
   ============================================================ */
function graphClient(acc) {
  return {
    async get(url) {
      const res = await fetch(`https://graph.microsoft.com/v1.0${url}`, {
        headers: {
          Authorization: `Bearer ${acc.access_token}`,
          "Content-Type": "application/json"
        },
      });

      if (!res.ok) {
        const text = await res.text();
        console.error("GRAPH ERROR:", text);
        throw new Error("Graph API error");
      }

      return res.json();
    }
  };
}

/* ============================================================
   Normalize email address
   ============================================================ */
function cleanEmail(str) {
  if (!str) return null;

  let email = str.trim().toLowerCase();

  if (email.includes("<")) {
    email = email.substring(email.indexOf("<") + 1, email.indexOf(">"));
  }

  email = email.replace(/"/g, "");
  if (!email.includes("@")) return null;

  return email;
}

/* ============================================================
   Extract all participants from message
   ============================================================ */
function extractFromMessage(msg) {
  const found = new Set();

  const collect = (item) => {
    if (!item || !item.emailAddress || !item.emailAddress.address) return;
    const cleaned = cleanEmail(item.emailAddress.address);
    if (cleaned) found.add(cleaned);
  };

  if (msg.from) collect(msg.from);
  if (msg.sender) collect(msg.sender);

  if (Array.isArray(msg.toRecipients)) msg.toRecipients.forEach(collect);
  if (Array.isArray(msg.ccRecipients)) msg.ccRecipients.forEach(collect);
  if (Array.isArray(msg.bccRecipients)) msg.bccRecipients.forEach(collect);
  if (Array.isArray(msg.replyTo)) msg.replyTo.forEach(collect);

  return found;
}

/* ============================================================
   ⭐ List all folders + message count
   ============================================================ */
async function listFolders(acc) {
  const client = graphClient(acc);

  const res = await client.get(`/me/mailFolders?$top=200`);

  const folders = [];

  for (const f of res.value) {
    let total = 0;

    try {
      const meta = await client.get(
        `/me/mailFolders/${f.id}?$select=totalItemCount`
      );
      total = meta.totalItemCount || 0;
    } catch {
      total = 0;
    }

    folders.push({
      id: f.id,
      name: f.displayName,
      total
    });
  }

  return folders;
}

/* ============================================================
   ⭐ Extract emails from one folder
   ============================================================ */
async function extractFromFolder(acc, folderId, push) {
  const client = graphClient(acc);

  let url =
    `/me/mailFolders/${folderId}/messages?` +
    `$top=50&$select=from,sender,toRecipients,ccRecipients,bccRecipients,replyTo`;

  const all = new Set();

  while (url) {
    const page = await client.get(url);

    for (const msg of page.value) {
      const emails = extractFromMessage(msg);

      emails.forEach(e => {
        if (!all.has(e)) {
          all.add(e);
          if (push) push(e); // STREAM OUT (SSE)
        }
      });
    }

    url = page["@odata.nextLink"]
      ? page["@odata.nextLink"].replace("https://graph.microsoft.com/v1.0", "")
      : null;
  }

  return Array.from(all);
}

/* ============================================================
   ⭐ Streaming ALL folders (except junk/deleted/archive)
   ============================================================ */
async function streamFolderEmails(acc, folderId, push) {
  if (folderId !== "all") {
    return extractFromFolder(acc, folderId, push);
  }

  const folders = await listFolders(acc);
  const skip = ["junkemail", "deleteditems", "archive"];

  const all = new Set();

  for (const f of folders) {
    const nm = f.name.toLowerCase().replace(/\s+/g, "");
    if (skip.includes(nm)) continue;

    await extractFromFolder(acc, f.id, email => {
      if (!all.has(email)) {
        all.add(email);
        if (push) push(email);
      }
    });
  }

  return Array.from(all);
}

/* ============================================================
   Legacy compatibility function
   ============================================================ */
async function extractEmails(acc) {
  const results = [];
  await streamFolderEmails(acc, "all", email => results.push(email));
  return results;
}

module.exports = {
  listFolders,
  extractFromFolder,
  streamFolderEmails,
  extractEmails
};
