import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const page = new URL("../index.html", import.meta.url);
const source = readFileSync(page, "utf8");
const versioned = source.replace(
  /(\.\/assets\/(?:css|js)\/[\w-]+\.(?:css|js))(?:\?v=[\w.-]+)?/g,
  (_, path) => {
    const hash = createHash("sha256").update(readFileSync(new URL(path, page))).digest("hex");
    return path + "?v=" + hash.slice(0, 12);
  },
);

if (source !== versioned) {
  if (process.argv.includes("--check")) {
    console.error("Refresh the asset URLs with node scripts/version-assets.mjs");
    process.exitCode = 1;
  } else {
    writeFileSync(page, versioned);
  }
}
