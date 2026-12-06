// Gera images/stats.svg e images/langs.svg a partir da API do GitHub.
// Uso: GITHUB_TOKEN=... node scripts/generate.js [usuario] [--hide=css,html]
"use strict";
const fs = require("fs");
const path = require("path");
const { fetchUser, summarize } = require("./lib/github");
const { statsCard, langsCard } = require("./lib/render");

const args = process.argv.slice(2);
const user = args.find((a) => !a.startsWith("--")) || "GabMeula07";
const hideArg = args.find((a) => a.startsWith("--hide="));
const hide = hideArg ? hideArg.slice(7).split(",").map((s) => s.trim()).filter(Boolean) : [];

(async () => {
  const data = summarize(await fetchUser(user, process.env.GITHUB_TOKEN), { hide });
  const out = path.join(__dirname, "..", "images");
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "stats.svg"), statsCard(data));
  fs.writeFileSync(path.join(out, "langs.svg"), langsCard(data));
  console.log("ok", { ...data, langs: data.langs.map((l) => l.name) });
})().catch((e) => {
  // Falha: não sobrescreve os SVGs anteriores e derruba o job para ficar visível.
  console.error("erro:", e.message);
  process.exit(1);
});
