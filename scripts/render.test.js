const test = require("node:test");
const assert = require("node:assert");
const { statsCard, langsCard, errorCard, compact, clip } = require("./lib/render");
const { summarize, fetchUser } = require("./lib/github");

test("compact encurta números grandes", () => {
  assert.equal(compact(356), "356");
  assert.equal(compact(12345), "12 mil");
  assert.equal(compact(2500000), "2,5 mi");
  assert.equal(compact(NaN), "0");
});

test("clip corta nomes longos", () => {
  assert.equal(clip("Jupyter Notebook", 15), "Jupyter Notebo…");
  assert.equal(clip("Go", 15), "Go");
});

test("summarize tolera dados nulos", () => {
  const s = summarize({ repositories: { totalCount: 0, nodes: [null, { languages: null }] } });
  assert.equal(s.commits, 0);
  assert.deepEqual(s.langs, []);
});

test("sem linguagens mostra estado vazio, e nome malicioso é escapado", () => {
  assert.match(langsCard({ langs: [] }), /sem código público/);
  const svg = langsCard({ langs: [{ name: '<script>"x"', color: "#fff", share: 1 }] });
  assert.ok(!svg.includes("<script>"));
});

test("errorCard é svg válido e escapa mensagem", () => {
  assert.ok(errorCard("t", "<b>").includes("&lt;b&gt;"));
});

test("fetchUser traduz falhas em mensagens seguras", async () => {
  const mk = (status, body) => async () => ({ status, ok: status < 400, json: async () => body });
  await assert.rejects(fetchUser("u", "t", { fetchImpl: mk(401, {}) }), /token inválido/);
  await assert.rejects(fetchUser("u", "t", { fetchImpl: mk(403, {}) }), /limite/);
  await assert.rejects(fetchUser("u", "t", { fetchImpl: mk(200, { data: { user: null } }) }), /não encontrado/);
  await assert.rejects(fetchUser("u", "t", { fetchImpl: async () => { throw new Error("x"); } }), /sem conexão/);
  await assert.rejects(fetchUser("u", ""), /token ausente/);
});

test("statsCard renderiza valores", () => {
  const svg = statsCard({ repos: 32, stars: 2, commits: 349, prs: 12, issues: 0, contributions: 356 });
  assert.match(svg, />349</);
});
