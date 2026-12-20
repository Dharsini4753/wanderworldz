const UA = "WanderWorldPhotoAudit/1.0 (local development)";

const planned = [
  ["faroe", "4/4b/Saksun%2C_Faroe_Islands.jpg", 1280],
  ["iceland", "8/81/View_of_Reykjav%C3%ADk_from_Hallgr%C3%ADmskirkja%2C_20230507_1229_5733.jpg", 1280],
  ["araku-valley", "5/5e/Araku_Valley_coffee_plantations_in_Ananthagiri_hills_in_Andhra_Pradesh_01.jpg", 1280],
  ["munnar(candidate)", "3/38/Munnar_tea_gardens.jpg", 1280],
];

const wm = (p, w) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/${p}/${w}px-${p.split("/").pop()}`;

for (const [id, p, w] of planned) {
  const url = wm(p, w);
  const res = await fetch(url, { headers: { "User-Agent": UA, Range: "bytes=0-256" } }).catch(() => null);
  console.log(`${id}: ${res?.status ?? 0} ${url}`);
}

async function search(query, limit = 10) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search" +
    `&gsrsearch=${encodeURIComponent(`filetype:bitmap ${query}`)}` +
    `&gsrnamespace=6&gsrlimit=${limit}&prop=imageinfo&iiprop=url|size&iiurlwidth=1280`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const json = await res.json();
  const pages = Object.values(json?.query?.pages ?? {});
  return pages
    .map((p) => {
      const info = p.imageinfo?.[0];
      if (!info?.thumburl) return null;
      const m = info.thumburl.match(/\/commons\/thumb\/(.+?)\/(\d+)px-/);
      return m ? { path: m[1], px: Number(m[2]), width: info.width ?? 0, title: p.title } : null;
    })
    .filter(Boolean);
}

for (const q of ["Hallstatt lakeside village Austria", "Hallstatt Salzkammergut"]) {
  const results = await search(q);
  console.log(`\n### ${q} (${results.length})`);
  for (const r of results) {
    console.log(`${r.px}px ${r.width}w  wm("${r.path}")`);
  }
}
