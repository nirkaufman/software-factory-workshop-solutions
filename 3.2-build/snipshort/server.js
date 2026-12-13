const express = require("express");
const crypto = require("crypto");

const DAY_MS = 24 * 60 * 60 * 1000;

// ADR 0002: expired from the expiry instant onward; null never expires.
function isExpired(link, now) {
  if (link.expiresAt == null) return false;
  return now.getTime() >= new Date(link.expiresAt).getTime();
}

function createApp({
  now = () => new Date(),
  generateCode = () => crypto.randomBytes(4).toString("hex"),
} = {}) {
  const app = express();
  app.use(express.json());

  const links = new Map(); // code -> { url, createdAt, expiresAt }
  app.locals.links = links;

  app.post("/links", (req, res) => {
    const { url, ttlDays } = req.body;
    if (!url) return res.status(400).json({ error: "url is required" });
    // ADR 0004: missing/null means no expiry; otherwise an integer 1..365, never coerced.
    const hasTtl = ttlDays !== undefined && ttlDays !== null;
    if (hasTtl && !(Number.isInteger(ttlDays) && ttlDays >= 1 && ttlDays <= 365)) {
      return res.status(400).json({ error: "ttlDays must be an integer from 1 to 365" });
    }
    let code;
    do code = generateCode();
    while (links.has(code));
    const createdAt = now();
    // ADR 0001: store the absolute instant only, never the TTL.
    const expiresAt = hasTtl ? new Date(createdAt.getTime() + ttlDays * DAY_MS).toISOString() : null;
    links.set(code, { url, createdAt: createdAt.toISOString(), expiresAt });
    res.status(201).json({ code, url });
  });

  app.get("/:code", (req, res) => {
    const link = links.get(req.params.code);
    if (!link) return res.status(404).send("Not found");
    if (isExpired(link, now())) return res.sendStatus(410);
    res.redirect(link.url);
  });

  return app;
}

module.exports = { createApp, isExpired };

if (require.main === module) {
  const PORT = process.env.PORT || 3200;
  createApp().listen(PORT, () => console.log(`snipshort listening on ${PORT}`));
}
