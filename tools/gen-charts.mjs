#!/usr/bin/env node
// Generates self-hosted SVG charts from live GitHub API data.
// Runs in GitHub Actions; commits the SVGs so GitHub renders them natively
// with no third-party image service in the path.
import { writeFileSync, mkdirSync } from 'node:fs';

const USER = process.env.GH_USER || 'Leechuihui';
const TOKEN = process.env.GITHUB_TOKEN;
const OUT = 'assets';
mkdirSync(OUT, { recursive: true });

const gql = async (query) => {
  const r = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!r.ok) throw new Error(`GraphQL ${r.status}: ${await r.text()}`);
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors));
  return j.data;
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const data = await gql(`query {
  user(login: "${USER}") {
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
      totalCount
      nodes { stargazerCount name }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { contributionCount date } }
      }
    }
  }
}`);

const u = data.user;
const stars = u.repositories.nodes.reduce((a, n) => a + n.stargazerCount, 0);
const repos = u.repositories.totalCount;
const followers = u.followers.totalCount;
const contribs = u.contributionsCollection.contributionCalendar.totalContributions;
const weeks = u.contributionsCollection.contributionCalendar.weeks;

console.log(`stars=${stars} repos=${repos} followers=${followers} contributions=${contribs}`);

// ---- stats card ----
const statCard = `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="195" viewBox="0 0 495 195" role="img" aria-label="GitHub stats">
  <rect width="495" height="195" rx="10" fill="#0d1117" stroke="#30363d"/>
  <text x="25" y="35" fill="#c9d1d9" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="18" font-weight="600">${esc(USER)}'s GitHub Stats</text>
  <g font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="14" fill="#c9d1d9">
    <text x="25" y="75">⭐ Total Stars</text><text x="470" y="75" text-anchor="end" font-weight="700" fill="#3fb950">${stars}</text>
    <text x="25" y="105">📦 Public Repos</text><text x="470" y="105" text-anchor="end" font-weight="700" fill="#58a6ff">${repos}</text>
    <text x="25" y="135">👥 Followers</text><text x="470" y="135" text-anchor="end" font-weight="700" fill="#8b5cf6">${followers}</text>
    <text x="25" y="165">📈 Contributions (1y)</text><text x="470" y="165" text-anchor="end" font-weight="700" fill="#f0883e">${contribs}</text>
  </g>
</svg>
`;

// ---- contribution heatmap ----
const CELL = 11, GAP = 3, PAD = 20, TOP = 40;
const cols = weeks.length;
const W = PAD * 2 + cols * (CELL + GAP);
const H = TOP + 7 * (CELL + GAP) + PAD;
const maxC = Math.max(1, ...weeks.flatMap(w => w.contributionDays.map(d => d.contributionCount)));
const shade = (n) => {
  if (n === 0) return '#161b22';
  const t = Math.min(1, n / maxC);
  if (t < 0.25) return '#0e4429';
  if (t < 0.5) return '#006d32';
  if (t < 0.75) return '#26a641';
  return '#39d353';
};
let cells = '';
weeks.forEach((w, x) => {
  w.contributionDays.forEach((d) => {
    const dow = new Date(d.date + 'T00:00:00Z').getUTCDay();
    const cx = PAD + x * (CELL + GAP);
    const cy = TOP + dow * (CELL + GAP);
    cells += `<rect x="${cx}" y="${cy}" width="${CELL}" height="${CELL}" rx="2" fill="${shade(d.contributionCount)}"><title>${d.date}: ${d.contributionCount}</title></rect>`;
  });
});
const heatmap = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Contribution heatmap">
  <rect width="${W}" height="${H}" rx="10" fill="#0d1117" stroke="#30363d"/>
  <text x="${PAD}" y="26" fill="#c9d1d9" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="15" font-weight="600">${contribs} contributions in the last year</text>
  ${cells}
</svg>
`;

writeFileSync(`${OUT}/stats.svg`, statCard);
writeFileSync(`${OUT}/contributions.svg`, heatmap);
console.log(`wrote ${OUT}/stats.svg and ${OUT}/contributions.svg`);
