// Gate: compositions use Kinetic tokens only. Any hex colour or numeric
// rgb()/rgba() literal under motion/ outside kinetic.css is a failure.
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
const RGB = /rgba?\(\s*\d/g;
const EXT = /\.(html|js|css|mjs)$/;

export function scanHex(root, allowed) {
  const hits = [];
  walk(root, (file) => {
    if (file === allowed || !EXT.test(file)) return;
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((text, i) => {
      for (const re of [HEX, RGB]) {
        for (const m of text.matchAll(re)) hits.push(`${relative(root, file)}:${i + 1} ${m[0]}`);
      }
    });
  });
  return hits;
}

const SKIP = new Set(["node_modules", ".hyperframes", "renders"]);

function walk(dir, visit) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const st = lstatSync(p);
    // project assets/_shared are symlinks to motion/_shared, which is scanned once directly
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) walk(p, visit);
    else visit(p);
  }
}
