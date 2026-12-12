// Récupère l'actualité bière dans le Pas-de-Calais via les flux RSS
// Google Actualités, déduplique et écrit data/news.json.
// Aucune dépendance : Node >= 18 suffit (fetch intégré).

import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const QUERIES = [
  'bière "Pas-de-Calais"',
  'brasserie "Pas-de-Calais"',
  "bière Arras",
  "brasserie Arras",
  'microbrasserie "Pas-de-Calais"',
  '"fête de la bière" "Pas-de-Calais"',
  "bière Lens OR Béthune OR Calais OR Boulogne-sur-Mer",
  'brasserie artisanale "Hauts-de-France"',
];

const CATEGORY_RULES = [
  ["festival", /fête|festival|salon|foire|événement|concert/i],
  ["bar", /bar à bières|bar |pub |cave à bières|taproom/i],
  ["brasserie", /brasserie|brasseur|microbrasserie|houblon|brassage/i],
];

function categorize(title) {
  for (const [name, re] of CATEGORY_RULES) {
    if (re.test(title)) return name;
  }
  return "autre";
}

function decodeEntities(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .trim();
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decodeEntities(m[1]) : "";
}

async function fetchQuery(q) {
  const url =
    "https://news.google.com/rss/search?q=" +
    encodeURIComponent(q) +
    "&hl=fr&gl=FR&ceid=FR:fr";
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (biere-pas-de-calais tracker)" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} pour « ${q} »`);
  const xml = await res.text();
  const items = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = m[1];
    let title = tag(block, "title");
    const link = tag(block, "link");
    const pubDate = tag(block, "pubDate");
    const source = tag(block, "source");
    // Google suffixe le titre par " - Source" : on le retire si redondant.
    if (source && title.endsWith(` - ${source}`)) {
      title = title.slice(0, -(source.length + 3)).trim();
    }
    if (!title || !link) continue;
    items.push({
      title,
      link,
      source: source || "Source inconnue",
      date: pubDate ? new Date(pubDate).toISOString() : null,
      category: categorize(title),
    });
  }
  return items;
}

const seen = new Map();
for (const q of QUERIES) {
  try {
    const items = await fetchQuery(q);
    console.log(`« ${q} » : ${items.length} articles`);
    for (const item of items) {
      const key = item.title.toLowerCase().replace(/\s+/g, " ");
      if (!seen.has(key)) seen.set(key, item);
    }
  } catch (err) {
    console.error(`Échec « ${q} » : ${err.message}`);
  }
}

const RELEVANCE = /bière|brasser|houblon|pinte|brassicole|craft beer|bar à bières/i;

const articles = [...seen.values()]
  .filter((a) => a.date && RELEVANCE.test(a.title))
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 200);

const out = {
  generatedAt: new Date().toISOString(),
  count: articles.length,
  articles,
};

const outPath = fileURLToPath(new URL("../data/news.json", import.meta.url));
await mkdir(dirname(outPath), { recursive: true });
await writeFile(outPath, JSON.stringify(out, null, 2) + "\n");
console.log(`Écrit ${articles.length} articles dans data/news.json`);
