import { readdir, mkdir, copyFile, stat } from "node:fs/promises";
import { join, extname } from "node:path";

const root = process.cwd();
const output = join(root, "dist");
const allowed = new Set([".html", ".css", ".js", ".mjs", ".json", ".webmanifest", ".xml", ".txt", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".ico", ".avif", ".woff", ".woff2", ".ttf", ".otf", ".pdf", ".webm", ".mp4"]);
const excluded = new Set([".git", ".github", ".netlify", ".wrangler", "node_modules", "dist", "netlify", "scripts", "src", "functions", "api", "tests", "test", "coverage", ".env", ".dev.vars"]);
const rootFiles = new Set(["index.html", "robots.txt", "sitemap.xml", "manifest.webmanifest", "ads.txt", "favicon.ico", "_headers"]);
let copied = 0;

async function copyPublic(dir = root, relative = "") {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (excluded.has(entry.name) || entry.name.startsWith(".") || entry.name === "_redirects") continue;
    const rel = join(relative, entry.name);
    const source = join(dir, entry.name);
    if (entry.isDirectory()) {
      await copyPublic(source, rel);
    } else if (entry.isFile() && (allowed.has(extname(entry.name).toLowerCase()) || rootFiles.has(entry.name))) {
      if (relative === "" && (entry.name === "package.json" || entry.name === "package-lock.json" || entry.name === "bun.lock" || entry.name === "wrangler.jsonc")) continue;
      const dest = join(output, rel);
      await mkdir(join(output, relative), { recursive: true });
      await copyFile(source, dest);
      copied++;
    }
  }
}
await mkdir(output, { recursive: true });
await copyPublic();
if (copied === 0) throw new Error("No public assets copied");
console.log(`Cloudflare public build: copied ${copied} assets to dist`);
