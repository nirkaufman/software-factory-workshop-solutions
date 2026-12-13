const express = require("express");
const crypto = require("crypto");

const app = express();
app.use(express.json());

const links = new Map(); // code -> { url, createdAt }

app.post("/links", (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: "url is required" });
  const code = crypto.randomBytes(4).toString("hex");
  links.set(code, { url, createdAt: new Date().toISOString() });
  res.status(201).json({ code, url });
});

app.get("/:code", (req, res) => {
  const link = links.get(req.params.code);
  if (!link) return res.status(404).send("Not found");
  res.redirect(link.url);
});

const PORT = process.env.PORT || 3200;
app.listen(PORT, () => console.log(`snipshort listening on ${PORT}`));
