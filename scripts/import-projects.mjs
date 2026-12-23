// Writes src/data/Projects.json from the project plans, one YAML file per project:
//   node scripts/import-projects.mjs [folder laid out like pipeline/]
// import-data.mjs runs it too. The plans are kept as written, in file-name order, each
// with a `slug` made from its file name; an empty file is left out.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import yaml from "js-yaml";

const root = resolve(import.meta.dirname, "..");
const source = resolve(process.argv[2] ?? resolve(root, "pipeline"), "data", "projects");
const plans = readdirSync(source)
  .filter((file) => /\.ya?ml$/.test(file))
  .sort()
  .map((file) => ({ slug: file.replace(/\.ya?ml$/, "").toLowerCase(), ...yaml.load(readFileSync(resolve(source, file), "utf8")) }))
  .filter((plan) => plan.project);
writeFileSync(resolve(root, "src", "data", "Projects.json"), `${JSON.stringify(plans, null, 2)}\n`);
console.log(`Imported ${plans.length} project plans into src/data/Projects.json`);
