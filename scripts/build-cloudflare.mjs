import { readdir, mkdir, copyFile, stat, readFile, writeFile } from "node:fs/promises";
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

let logoData="";
try {
 const logoBytes=await readFile(join(root,"brand-logo.jpg"));
 if (logoBytes.length>=100 && logoBytes.length<=2_000_000) {
  let mime="";
  if (logoBytes.subarray(0,4).equals(Buffer.from([137,80,78,71]))) mime="image/png";
  else if (logoBytes.subarray(0,2).equals(Buffer.from([255,216]))) mime="image/jpeg";
  else if (logoBytes.subarray(0,4).toString("ascii")==="RIFF") mime="image/webp";
  if(mime) logoData="data:"+mime+";base64,"+logoBytes.toString("base64");
 }
} catch(error) { console.warn("Logo read failed:",error.message); }
if(!logoData) console.warn("WARNING: brand-logo.jpg is missing, too small, or invalid. Rendering will use a temporary text mark until a real logo is provided.");
await writeFile(join(root,"src","generated-logo.js"),"export const BRAND_LOGO = "+JSON.stringify(logoData)+";\\n");
console.log("Brand logo asset check complete");
