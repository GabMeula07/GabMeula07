"use strict";

const QUERY = `
query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar { totalContributions }
    }
    repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100, orderBy: {field: PUSHED_AT, direction: DESC}) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

class GitHubError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** Busca os dados do usuário. Lança GitHubError com mensagem curta e segura para exibir. */
async function fetchUser(login, token, { timeoutMs = 8000, fetchImpl = fetch } = {}) {
  if (!token) throw new GitHubError("token ausente", 500);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetchImpl("https://api.github.com/graphql", {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        Authorization: `bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "profile-stats",
      },
      body: JSON.stringify({ query: QUERY, variables: { login } }),
    });
  } catch (e) {
    throw new GitHubError(e.name === "AbortError" ? "GitHub demorou a responder" : "sem conexão com o GitHub", 504);
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401) throw new GitHubError("token inválido ou expirado", 401);
  if (res.status === 403 || res.status === 429) throw new GitHubError("limite de requisições do GitHub", 429);
  if (!res.ok) throw new GitHubError(`GitHub respondeu ${res.status}`, 502);

  let json;
  try {
    json = await res.json();
  } catch {
    throw new GitHubError("resposta inválida do GitHub", 502);
  }
  if (json.errors && json.errors.length) {
    const t = json.errors[0].type;
    throw new GitHubError(t === "RATE_LIMITED" ? "limite de requisições do GitHub" : "erro na consulta ao GitHub", 502);
  }
  if (!json.data || !json.data.user) throw new GitHubError("usuário não encontrado", 404);
  return json.data.user;
}

/** Normaliza o retorno da API em números e lista de linguagens (tolera campos nulos). */
function summarize(user, { hide = [] } = {}) {
  const repos = (user.repositories && user.repositories.nodes) || [];
  const cc = user.contributionsCollection || {};
  const cal = cc.contributionCalendar || {};
  const hidden = new Set(hide.map((s) => s.toLowerCase()));

  const bytes = new Map();
  const colors = new Map();
  for (const r of repos) {
    const edges = (r && r.languages && r.languages.edges) || [];
    for (const e of edges) {
      if (!e || !e.node || hidden.has(e.node.name.toLowerCase())) continue;
      bytes.set(e.node.name, (bytes.get(e.node.name) || 0) + (e.size || 0));
      colors.set(e.node.name, e.node.color || "#B5B0AA");
    }
  }
  const total = [...bytes.values()].reduce((a, b) => a + b, 0);
  const langs = [...bytes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, size]) => ({ name, color: colors.get(name), share: total ? size / total : 0 }));

  return {
    repos: (user.repositories && user.repositories.totalCount) || 0,
    stars: repos.reduce((s, r) => s + ((r && r.stargazerCount) || 0), 0),
    commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
    prs: (user.pullRequests && user.pullRequests.totalCount) || 0,
    issues: (user.issues && user.issues.totalCount) || 0,
    contributions: cal.totalContributions || 0,
    langs,
  };
}

module.exports = { fetchUser, summarize, GitHubError };
