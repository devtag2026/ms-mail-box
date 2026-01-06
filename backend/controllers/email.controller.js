const Database = require("better-sqlite3");
const axios = require("axios");
const db = new Database("./profiles/accounts.db");

const PAGE_LIMIT = 20;

const getAllEmails = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || PAGE_LIMIT;

  try {
    const accounts = db
      .prepare("SELECT email, access_token FROM accounts")
      .all();
    let allEmails = [];

    for (const account of accounts) {
      try {
        const response = await axios.get(
          `https://graph.microsoft.com/v1.0/me/messages?$top=${limit}`,
          {
            headers: {
              Authorization: `Bearer ${account.access_token}`,
            },
          }
        );

        const emails = response.data.value.map((msg) => ({
          id: msg.id,
          subject: msg.subject,
          isRead: msg.isRead,
          sender: {
            name: msg.sender?.emailAddress?.name,
            email: msg.sender?.emailAddress?.address,
          },
          receivedDateTime: msg.receivedDateTime,
          bodyPreview: msg.bodyPreview,
          body: msg.body?.content,
          hasAttachments: msg.hasAttachments,
          priority: msg.importance,
          accountEmail: account.email,
        }));

        allEmails.push(...emails);
      } catch (err) {
        console.error(
          `Error fetching emails for ${account.email}:`,
          err.message
        );
      }
    }

    // Sort by received time desc
    allEmails.sort(
      (a, b) => new Date(b.receivedDateTime) - new Date(a.receivedDateTime)
    );

    const start = (page - 1) * limit;
    const paginated = allEmails.slice(start, start + limit);

    return res.json({
      emails: paginated,
      totalEmails: allEmails.length,
      totalPages: Math.ceil(allEmails.length / limit),
    });
  } catch (err) {
    console.error("Failed to fetch unified emails:", err);
    return res.status(500).json({ error: "Failed to fetch emails" });
  }
};

module.exports = { getAllEmails };
