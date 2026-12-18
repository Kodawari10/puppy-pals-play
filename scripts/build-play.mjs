// Copy the playable Puppy Pals site into dist/ using relative paths only.
// No dependencies. Excludes tests, screenshots, dev scripts and other tooling.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const SKIP_JS = new Set(["test.js", "test-zoom.js", "shot.js", "sheet.js", "export-svgs.js", "make-icons.js"]);
const SKIP_HTML = new Set(["sheet.html"]);
const ASSET_DIRS = ["icons", "images", "fonts"];

function copyFile(rel) {
  const dest = join(dist, rel);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(join(root, rel), dest);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const copied = [];
for (const name of readdirSync(root)) {
  const abs = join(root, name);
  if (!statSync(abs).isFile()) continue;
  const ext = extname(name);
  if (ext === ".html" && !SKIP_HTML.has(name)) copyFile(name);
  else if (ext === ".css") copyFile(name);
  else if (ext === ".js" && !SKIP_JS.has(name)) copyFile(name);
  else if (name === "manifest.webmanifest" || name === "sw.js") copyFile(name);
  else continue;
  copied.push(name);
}
for (const dir of ASSET_DIRS) {
  const abs = join(root, dir);
  try {
    if (!statSync(abs).isDirectory()) continue;
  } catch (e) { continue; }
  cpSync(abs, join(dist, dir), { recursive: true });
  copied.push(dir + "/");
}

const textExt = new Set([".html", ".css", ".js", ".webmanifest"]);
function walk(dir, rel) {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name);
    const child = rel ? rel + "/" + name : name;
    if (statSync(abs).isDirectory()) { walk(abs, child); continue; }
    if (!textExt.has(extname(name))) continue;
    const text = readFileSync(abs, "utf8");
    if (/(?:src|href)\s*=\s*["']\//.test(text)) throw new Error(child + " has a root-absolute asset path");
  }
}
walk(dist, "");

if (!copied.includes("index.html") || !copied.includes("sw.js") || !copied.includes("walk.js")) {
  throw new Error("dist is missing runtime files: " + copied.join(", "));
}
console.log("build:play wrote dist/ (" + copied.length + " entries)");
for (const name of copied) console.log("  " + name);
