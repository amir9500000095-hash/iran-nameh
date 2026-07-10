/**
 * IRAN NAMEH — automation/fetch-news.js
 * ----------------------------------------------------------------------
 * Runs standalone (no MongoDB, no Express) — designed to be triggered by
 * the GitHub Actions workflow in .github/workflows/update-news.yml.
 *
 * What it does:
 *   1. Reads the RSS feed list from ../backend/config/sources.js
 *   2. Fetches every feed, sanitizes the text, and takes the newest items
 *   3. Writes everything to ../frontend/assets/data/live-news.json
 *
 * The Action then commits that JSON file back to the repo, so once the
 * site is hosted (e.g. GitHub Pages), frontend/assets/js/modules/news-loader.js
 * can `fetch()` this file and show real, auto-updating headlines on top of
 * the built-in demo data. Over file:// (double-clicking index.html) the
 * fetch silently fails and the demo data is shown instead — by design.
 */
const fs = require("fs");
const path = require("path");
const Parser = require("rss-parser");
const sanitizeHtml = require("sanitize-html");

const { rssSources } = require("../backend/config/sources");

const parser = new Parser({ timeout: 15000 });
const OUTPUT_PATH = path.join(__dirname, "..", "frontend", "assets", "data", "live-news.json");
const MAX_PER_FEED = 15;
const MAX_TOTAL = 300;

function clean(html) {
  return sanitizeHtml(html || "", { allowedTags: [], allowedAttributes: {} }).trim();
}

async function fetchOne(source) {
  try {
    const feed = await parser.parseURL(source.url);
    const items = (feed.items || []).slice(0, MAX_PER_FEED).map((item) => ({
      title: clean(item.title),
      excerpt: clean(item.contentSnippet || item.content || item.summary || "").slice(0, 280),
      link: item.link || item.guid || "",
      source: source.name,
      category: source.category,
      publishedAt: item.isoDate || new Date().toISOString(),
    })).filter((it) => it.title && it.link);
    console.log(`[fetch-news] ${source.name}: ${items.length} مورد`);
    return items;
  } catch (err) {
    console.error(`[fetch-news] خطا در ${source.name}: ${err.message}`);
    return [];
  }
}

async function main() {
  const results = await Promise.all(rssSources.map(fetchOne));
  const all = results.flat()
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
    .slice(0, MAX_TOTAL);

  const payload = {
    generatedAt: new Date().toISOString(),
    count: all.length,
    items: all,
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2), "utf-8");
  console.log(`[fetch-news] ${all.length} خبر در ${OUTPUT_PATH} ذخیره شد.`);
}

main().catch((err) => {
  console.error("[fetch-news] خطای مرگبار:", err);
  process.exit(1);
});
