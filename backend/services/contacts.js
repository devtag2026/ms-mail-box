import fs from "fs-extra";
import path from "path";
import { getAllContacts, searchEmails, isInternal } from "./graph.js";
import { getGraphClient } from "./graph.js";

const STORAGE = "/mnt/data/ms-sender";
const CONTACTS_DIR = path.join(STORAGE, "contacts");

await fs.ensureDir(CONTACTS_DIR);

/* =====================================================
   MAIN EXTRACTION FUNCTION
===================================================== */

export async function extractContacts(email, filter = "all") {
  const baseDir = path.join(CONTACTS_DIR, email);
  await fs.ensureDir(baseDir);

  const officeFile = path.join(baseDir, "office.json");
  const externalFile = path.join(baseDir, "nonoffice.json");

  const all = new Set();

  /* =====================================================
       1. Contacts from /me/contacts
  ====================================================== */
  const contacts = await getAllContacts(email);

  for (const c of contacts) {
    if (c.emailAddresses) {
      c.emailAddresses.forEach((addr) => {
        if (addr.address) all.add(addr.address.toLowerCase());
      });
    }
  }

  /* =====================================================
       2. Extract contacts from mailbox
  ====================================================== */

  const graph = await getGraphClient(email);
  const messages = await graph.api("/me/messages").top(50).get();

  if (messages.value) {
    for (const msg of messages.value) {
      if (msg.from?.emailAddress?.address)
        all.add(msg.from.emailAddress.address.toLowerCase());

      if (msg.toRecipients)
        msg.toRecipients.forEach((r) =>
          all.add(r.emailAddress.address.toLowerCase())
        );

      if (msg.ccRecipients)
        msg.ccRecipients.forEach((r) =>
          all.add(r.emailAddress.address.toLowerCase())
        );
    }
  }

  /* =====================================================
       3. Deduplicate + Split
  ====================================================== */

  const office = [];
  const external = [];

  for (const a of Array.from(all)) {
    if (isInternal(a)) office.push(a);
    else external.push(a);
  }

  /* Save both */
  await fs.writeJson(officeFile, office, { spaces: 2 });
  await fs.writeJson(externalFile, external, { spaces: 2 });

  /* Filter result */
  let result;
  if (filter === "internal") result = office;
  else if (filter === "external") result = external;
  else result = { office, external };

  return {
    email,
    total: all.size,
    office: office.length,
    external: external.length,
    data: result,
  };
}
