import fs from "node:fs";
import path from "node:path";

const root = "C:/Users/dhars/Desktop/wanderworldz";

const targets = [
  { id: "kerala-backwaters", query: "Alappuzha houseboat backwaters Kerala" },
  { id: "munnar", query: "Munnar tea plantation hills" },
  { id: "varanasi", query: "Varanasi ghats Ganges river" },
  { id: "iceland", query: "Hallgrimskirkja Reykjavik" },
  { id: "faroe", query: "Saksun Faroe Islands village" },
  { id: "hallstatt", query: "Hallstatt Austria lake village" },
  { id: "araku-valley", query: "Araku Valley coffee plantations Andhra" },
  { id: "tawang", query: "Tawang Monastery Arunachal Pradesh" },
  { id: "rann-of-kutch", query: "Rann of Kutch white salt desert" },
  { id: "diu", query: "Diu Fort Portugal India" },
];

const UA = "WanderWorldPhotoAudit/1.0 (local development)";

async function search(query) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search" +
    `&gsrsearch=${encodeURIComponent(`filetype:bitmap ${query}`)}` +
    "&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|size&iiurlwidth=1280";
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) return [];
  const json = await res.json();
  const pages = Object.values(json?.query?.pages ?? {});
  return pages
    .map((p) => {
      const info = p.imageinfo?.[0];
      if (!info?.thumburl) return null;
      const m = info.thumburl.match(/\/commons\/thumb\/(.+?)\/(\d+)px-/);
      if (!m) return null;
      const [, filePath, px] = m;
      if (!/\.(jpe?g)$/i.test(filePath)) return null;
      return {
        title: p.title,
        path: filePath,
        thumb: info.thumburl,
        thumbWidth: Number(px),
        width: info.width ?? 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.width - a.width)
    .slice(0, 6);
}

async function status(url) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Range: "bytes=0-512" } });
    return res.status;
  } catch {
    return 0;
  }
}

const sections = [];
for (const target of targets) {
  const results = await search(target.query);
  const checked = [];
  for (const r of results) {
    const s = await status(r.thumb);
    if (s === 200 || s === 206) checked.push(r);
  }
  console.log(`\n### ${target.id} (${checked.length} usable)`);
  checked.forEach((r, i) => {
    const file = r.path.split("/").pop();
    console.log(`${i + 1}. ${file}`);
    console.log(`   wm("${r.path}")`);
  });
  sections.push({ target, results: checked });
}

const cards = sections
  .map(
    (s) => `
  <h3>${s.target.id}</h3>
  <div class="row">
    ${s.results
      .map(
        (r, i) => `<figure><img src="${r.thumb}" alt="" loading="lazy" />
        <figcaption>${s.target.id} #${i + 1}<br/><span>${decodeURIComponent(r.path.split("/").pop() ?? "").slice(0, 60)}</span></figcaption></figure>`,
      )
      .join("")}
  </div>`,
  )
  .join("\n");

const html = `<!doctype html><html><head><meta charset="utf-8"/><style>
body{margin:0;padding:14px;background:#f5f5f6;font:12px/1.3 Arial,sans-serif}
h3{margin:14px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.08em}
.row{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}
figure{margin:0;background:#fff;border-radius:6px;overflow:hidden}
img{display:block;width:100%;height:110px;object-fit:cover;background:#ddd}
figcaption{padding:4px 5px;font-size:10px;font-weight:700}
figcaption span{font-weight:400;color:#666}
</style></head><body>${cards}</body></html>`;

fs.writeFileSync(path.join(root, "public/photo-candidates.html"), html);
console.log("\nwrote public/photo-candidates.html");
