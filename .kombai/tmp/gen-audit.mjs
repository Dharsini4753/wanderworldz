import fs from "node:fs";
import path from "node:path";

const root = "C:/Users/dhars/Desktop/wanderworldz";
const src = fs.readFileSync(path.join(root, "src/data/travel.ts"), "utf8");

const wm = (p, w = 1280) =>
  `https://thumb.wikimedia.org/wikipedia/commons/thumb/${p}/${w}px-${p.split("/").pop()}`;
const u = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const rows = [];
const re =
  /\{ id: "([^"]+)", name: "([^"]+)", country: "([^"]+)", category: "([^"]+)".*?image: (?:wm|u)\("([^"]+)"(?:, (\d+))?\)|image: destinationImagePath\("([^"]+)"\)/g;

// simple line-by-line parse keeps names with the right image
for (const line of src.split("\n")) {
  const id = line.match(/\{ id: "([^"]+)"/)?.[1];
  if (!id) continue;
  const name = line.match(/name: "([^"]+)"/)?.[1] ?? "";
  const country = line.match(/country: "([^"]+)"/)?.[1] ?? "";
  const wmArg = line.match(/image: wm\("([^"]+)"/)?.[1];
  const uArg = line.match(/image: u\("([^"]+)"/)?.[1];
  const localArg = line.match(/image: destinationImagePath\("([^"]+)"\)/)?.[1];
  const image = localArg
    ? `/wanderworldz/images/destinations/${localArg}`
    : wmArg
      ? wm(wmArg)
      : uArg
        ? u(uArg)
        : "";
  rows.push({ id, name, country, image });
}

const cells = rows
  .map(
    (r, i) => `
    <figure class="cell">
      <img src="${r.image}" alt="" loading="lazy" />
      <figcaption><b>${i + 1}. ${r.name}</b><span>${r.id} · ${r.country}</span></figcaption>
    </figure>`,
  )
  .join("\n");

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<style>
  body { margin:0; padding:16px; background:#f6f6f7; font:13px/1.3 Inter, Arial, sans-serif; }
  .grid { display:grid; grid-template-columns:repeat(6, 1fr); gap:12px; }
  .cell { margin:0; background:#fff; border-radius:8px; overflow:hidden; }
  .cell img { display:block; width:100%; height:120px; object-fit:cover; background:#ddd; }
  figcaption { padding:5px 6px 7px; display:flex; flex-direction:column; }
  figcaption b { font-size:11px; }
  figcaption span { color:#666; font-size:10px; }
</style></head>
<body><div class="grid">${cells}</div></body></html>`;

fs.writeFileSync(path.join(root, "public/photo-audit.html"), html);
console.log("destinations:", rows.length);
for (const r of rows) console.log(`${r.id}\t${r.name}\t${r.image}`);
