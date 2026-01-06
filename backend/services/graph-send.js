// services/graph-send.js
const fetch = require("node-fetch");

/* ============================================================
   Build Graph client for sending mail
   ============================================================ */
function graphClient(accessToken) {
  return {
    async post(url, body) {
      const res = await fetch(`https://graph.microsoft.com/v1.0${url}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const text = await res.text();
        console.error("GRAPH SEND ERROR:", text);
        throw new Error("Graph sendMail failed");
      }
      return true;
    }
  };
}

/* ============================================================
   ⭐ SEND EMAIL USING GRAPH (HTML SUPPORT)
   ============================================================ */
async function sendMail(accessToken, mailbox, toEmail, subject, htmlBody) {
  const client = graphClient(accessToken);

  const payload = {
    message: {
      subject,
      body: {
        contentType: "HTML",     // 🔥 was Text
        content: htmlBody
      },
      toRecipients: [
        {
          emailAddress: { address: toEmail }
        }
      ],
      from: {
        emailAddress: {
          address: mailbox.email
        }
      }
    },
    saveToSentItems: "true"
  };

  return client.post(`/me/sendMail`, payload);
}

module.exports = { sendMail };
