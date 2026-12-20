import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";

const root = "C:/Users/dhars/Desktop/wanderworldz";
const src = fs.readFileSync(path.join(root, "src/data/travel.ts"), "utf8");

const wm = (p, w = 1280) =>
  `https://thumb.wikimedia.org/wikipedia/commons/thumb/${p}/${w}px-${p.split("/").pop()}`;
const wmCorrect = (p, w = 1280) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${p}/${w}px-${p.split("/").pop()}`;
const u = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const entries = [];
const lineRe = /\{ id: "([^"]+)".*?image: (wm|u)\("([^"]+)"(?:, (\d+))?\)/g;
let m;
while ((m = lineRe.exec(src))) {
  const [, id, kind, arg, width] = m;
  entries.push({ id, kind, arg, width: width ? Number(width) : undefined });
}

async function check(url) {
  try {
    const res = await fetch(url, { method: "GET", headers: { Range: "bytes=0-1024" } });
    return { status: res.status, type: res.headers.get("content-type") || "" };
  } catch (e) {
    return { status: 0, type: String(e.message || e) };
  }
}

const results = await Promise.all(
  entries.map(async (e) => {
    const current = e.kind === "wm" ? wm(e.arg, e.width) : u(e.arg, e.width);
    const fixed = e.kind === "wm" ? wmCorrect(e.arg, e.width) : current;
    const [a, b] = await Promise.all([check(current), e.kind === "wm" ? check(fixed) : Promise.resolve(null)]);
    return { ...e, currentStatus: a.status, currentType: a.type, fixedStatus: b ? b.status : "n/a" };
  }),
);

console.log("=== REMOTE URL STATUS (current / upload.wikimedia fix) ===");
for (const r of results) {
  const flag = r.currentStatus !== 200 ? "BROKEN" : "ok";
  console.log(
    [flag.padEnd(6), r.kind, r.id.padEnd(24), String(r.currentStatus).padEnd(4), String(r.fixedStatus).padEnd(5), r.currentType.slice(0, 30)].join(" | "),
  );
}

// duplicate detection on local images
const dir = path.join(root, "public/images/destinations");
const hashes = new Map();
for (const f of fs.readdirSync(dir)) {
  const h = crypto.createHash("sha1").update(fs.readFileSync(path.join(dir, f))).digest("hex").slice(0, 12);
  hashes.set(f, h);
}
const byHash = {};
for (const [f, h] of hashes) (byHash[h] ||= []).push(f);
console.log("\n=== DUPLICATE LOCAL IMAGES ===");
const dupes = Object.entries(byHash).filter(([, files]) => files.length > 1);
console.log(dupes.length ? JSON.stringify(dupes, null, 2) : "none");

// duplicate remote args
const argCount = {};
for (const e of entries) (argCount[e.arg] ||= []).push(e.id);
console.log("\n=== DUPLICATE REMOTE PHOTO ARGS ===");
const rdupes = Object.entries(argCount).filter(([, ids]) => ids.length > 1);
console.log(rdupes.length ? JSON.stringify(rdupes, null, 2) : "none");
console.log("\ntotal entries parsed:", entries.length);
