// `render.mjs --check`: run `npx hyperframes check --json` on every project.
import { spawnSync } from "node:child_process";
import { join } from "node:path";

/** Returns the number of projects with lint errors; prints every finding. */
export function checkProjects(root, projects) {
  let bad = 0;
  for (const project of projects) {
    const res = spawnSync("npx", ["hyperframes", "check", join(root, "motion", project), "--json"], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 1 << 26,
    });
    let doc;
    try {
      doc = JSON.parse(res.stdout);
    } catch {
      console.log(`${project}: unreadable check output\n${(res.stdout + res.stderr).slice(0, 1200)}`);
      bad += 1;
      continue;
    }
    const findings = collect(doc);
    const errors = findings.filter((f) => f.severity === "error");
    console.log(`${project}: ${errors.length} error(s), ${findings.length - errors.length} warning(s)`);
    for (const f of findings) console.log(`  ${f.severity} ${f.code}: ${String(f.message).slice(0, 160)}`);
    if (errors.length || res.status !== 0) bad += 1;
  }
  return bad;
}

function collect(doc) {
  const out = [];
  const visit = (v) => {
    if (Array.isArray(v)) return v.forEach(visit);
    if (!v || typeof v !== "object") return;
    if (typeof v.severity === "string" && (v.code || v.rule)) {
      out.push({ severity: v.severity, code: v.code ?? v.rule, message: v.message ?? "" });
      return;
    }
    Object.values(v).forEach(visit);
  };
  visit(doc);
  return out;
}
