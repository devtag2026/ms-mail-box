function randomString(len = 10) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function applyPlaceholders(text, ctx) {
  if (!text) return "";

  return text
    .replace(/\$\{recipientEmail\}/g, ctx.recipientEmail)
    .replace(/\$\{recipientDomain\}/g, ctx.recipientDomain)
    .replace(/\$\{recipientDomainPart\}/g, ctx.recipientDomainPart)
    .replace(/\$\{recipientOrg\}/g, ctx.recipientOrg)
    .replace(/\$\{senderOrg\}/g, ctx.senderOrg)
    .replace(/\$\{randomWord\}/g, ctx.randomWord)
    .replace(/\$\{link\}/g, ctx.link)
    .replace(/\$\{randomString:(\d+)\}/g, (_, len) => randomString(Number(len)));
}

module.exports = { applyPlaceholders, randomString };
