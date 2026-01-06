import { useEffect, useState } from "react";
import { apiGet } from "../utils/api";

export default function ContactsPage() {
  const [contacts, setContacts] = useState([]);

  useEffect(() => {
    apiGet("/contacts").then((res) => {
      if (res.success) setContacts(res.contacts);
    });
  }, []);

  return (
    <div>
      <h1>Contacts</h1>

      <ul>
        {contacts.map((c) => (
          <li key={c.id}>
            {c.displayName} — {c.emailAddresses?.[0]?.address}
          </li>
        ))}
      </ul>
    </div>
  );
}
