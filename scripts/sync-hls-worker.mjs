import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "node_modules", "hls.js", "dist", "hls.worker.js");
const targetDir = join(root, "public", "vendor");
const target = join(targetDir, "hls.worker.js");

if (!existsSync(source)) {
  console.warn("[hls-worker] hls.js no está instalado; se omite la copia del worker.");
  process.exit(0);
}

mkdirSync(targetDir, { recursive: true });
copyFileSync(source, target);

const version = JSON.parse(
  readFileSync(join(root, "node_modules", "hls.js", "package.json"), "utf8"),
).version;

console.log(`[hls-worker] worker de hls.js ${version} sincronizado en public/vendor/hls.worker.js`);
