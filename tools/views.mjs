// 汇总仓库流量（14 天）为 shields endpoint 徽章数据。
// 只读 traffic API：GITHUB_TOKEN 在该仓库内具备 push 权限即可读取。
const OWNER = "Leechuihui";
const REPOS = ["FreeHarbor", "umbra", "HashWizard", "ONSINT", "reverse-skill-pro", "cloud-mail-plus", "Leechuihui"];
const TOKEN = process.env.GITHUB_TOKEN;
if (!TOKEN) {
  console.error("GITHUB_TOKEN missing");
  process.exit(1);
}

async function views(repo) {
  const res = await fetch(`https://api.github.com/repos/${OWNER}/${repo}/traffic/views?per_page=1`, {
    headers: {
      authorization: `Bearer ${TOKEN}`,
      accept: "application/vnd.github+json",
      "user-agent": "views-collector",
    },
  });
  if (!res.ok) throw new Error(`${repo}: HTTP ${res.status}`);
  const data = await res.json();
  return { views: data.count ?? 0, uniques: data.uniques ?? 0 };
}

function badgeFile(label, views, uniques, color) {
  return {
    schemaVersion: 1,
    label,
    message: `${views} views · ${uniques} uniques`,
    color,
  };
}

const fs = await import("node:fs/promises");
let totalViews = 0;
let totalUniques = 0;
const perRepo = {};

for (const repo of REPOS) {
  try {
    const v = await views(repo);
    perRepo[repo] = v;
    totalViews += v.views;
    totalUniques += v.uniques;
  } catch (e) {
    console.warn(String(e.message || e));
  }
}

// 注意：各仓库的 uniques 无法跨库去重，这里按“各库去重访客之和”相加
const merged = { views: totalViews, uniques: totalUniques };

await fs.mkdir("data", { recursive: true });
const write = async (name, obj) => {
  const text = JSON.stringify(obj, null, 2) + "\n";
  let old = "";
  try { old = await fs.readFile(name, "utf8"); } catch {}
  if (old !== text) {
    await fs.writeFile(name, text);
    console.log("updated", name, obj.message);
    return true;
  }
  return false;
};

let changed = false;
changed = (await write("data/views.json", badgeFile("REPO VIEWS · 14D", merged.views, merged.uniques, "673065"))) || changed;
if (perRepo.FreeHarbor) {
  const fh = perRepo.FreeHarbor;
  changed = (await write("data/views-freeharbor.json", badgeFile("FREEHARBOR VIEWS · 14D", fh.views, fh.uniques, "767B23"))) || changed;
}
await fs.writeFile("data/views-detail.json", JSON.stringify({ generatedAt: new Date().toISOString(), perRepo }, null, 2) + "\n");

if (!changed) console.log("no change");
process.exit(0);
