"use strict";

const W = 495;
const H = 200;
const MONO = "ui-monospace,'Fragment Mono','JetBrains Mono','DejaVu Sans Mono',Menlo,Consolas,monospace";
const SANS = "'Bricolage Grotesque','Helvetica Neue',Arial,sans-serif";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Corta texto longo com reticências (mono ≈ 0,6 do tamanho da fonte por caractere). */
const clip = (s, max) => (s.length > max ? s.slice(0, max - 1) + "…" : s);

/** 1234 -> "1,2 mil"; 12345 -> "12 mil"; 2_500_000 -> "2,5 mi". Mantém o número curto o bastante para a coluna. */
function compact(n) {
  n = Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  if (n < 10000) return String(n);
  if (n < 1e6) return `${trim(n / 1e3)} mil`;
  return `${trim(n / 1e6)} mi`;
}
const trim = (x) => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10).toString().replace(".", ",");

const open = (label) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">` +
  `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="#1B1919" stroke="#2E2B2B"/>`;

const eyebrow = (t) =>
  `<text x="32" y="44" font-family="${MONO}" font-size="14" letter-spacing="0.8" fill="#FF4D57">${esc(t)}</text>`;

function statsCard(s) {
  const items = [
    ["repositórios", s.repos],
    ["estrelas", s.stars],
    ["commits em 12m", s.commits],
    ["pull requests", s.prs],
    ["issues", s.issues],
    ["contribuições", s.contributions],
  ];
  const out = [open("Estatísticas do GitHub"), eyebrow("/ ESTATÍSTICAS")];
  items.forEach(([label, val], i) => {
    const x = 32 + (i % 3) * 148;
    const y = 100 + Math.floor(i / 3) * 56;
    out.push(
      `<text x="${x}" y="${y}" font-family="${SANS}" font-size="32" font-weight="700" letter-spacing="-0.6" fill="#EDEAE6">${esc(compact(val))}</text>`,
      `<text x="${x}" y="${y + 20}" font-family="${MONO}" font-size="11" fill="#B5B0AA">${esc(label)}</text>`
    );
  });
  out.push("</svg>");
  return out.join("");
}

function langsCard(s) {
  const out = [open("Linguagens mais usadas"), eyebrow("/ LINGUAGENS")];
  if (!s.langs.length) {
    out.push(
      `<text x="32" y="104" font-family="${MONO}" font-size="13" fill="#B5B0AA">sem código público para analisar ainda</text></svg>`
    );
    return out.join("");
  }
  const bw = W - 64;
  out.push(`<clipPath id="bar"><rect x="32" y="62" width="${bw}" height="8" rx="4"/></clipPath><g clip-path="url(#bar)">`);
  const sum = s.langs.reduce((a, l) => a + l.share, 0) || 1;
  let x = 32;
  for (const l of s.langs) {
    const w = (bw * l.share) / sum;
    out.push(`<rect x="${x.toFixed(1)}" y="62" width="${w.toFixed(1)}" height="8" fill="${esc(l.color)}"/>`);
    x += w;
  }
  out.push("</g>");
  s.langs.forEach((l, i) => {
    const cx = 32 + (i % 2) * 215;
    const cy = 106 + Math.floor(i / 2) * 28;
    out.push(
      `<circle cx="${cx + 5}" cy="${cy - 4}" r="5" fill="${esc(l.color)}"/>`,
      `<text x="${cx + 18}" y="${cy}" font-family="${MONO}" font-size="12" fill="#EDEAE6">${esc(clip(l.name, 15))}` +
        `<tspan fill="#B5B0AA"> ${(l.share * 100).toFixed(1).replace(".", ",")}%</tspan></text>`
    );
  });
  out.push("</svg>");
  return out.join("");
}

/** Cartão exibido quando algo falha: a imagem nunca fica quebrada no README. */
function errorCard(title, message) {
  return (
    open(title) +
    eyebrow("/ INDISPONÍVEL") +
    `<text x="32" y="100" font-family="${MONO}" font-size="13" fill="#EDEAE6">${esc(clip(message, 52))}</text>` +
    `<text x="32" y="124" font-family="${MONO}" font-size="12" fill="#B5B0AA">tentando de novo em alguns minutos_</text></svg>`
  );
}

module.exports = { statsCard, langsCard, errorCard, compact, clip, esc };
