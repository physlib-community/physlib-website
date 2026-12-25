// Writes src/data/Projects.json from the project plans, one YAML file per project:
//   node scripts/import-projects.mjs [folder laid out like pipeline/]
// import-data.mjs runs it too. The plans are in file-name order (see load-plans.mjs).
import { writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { loadPlans } from "./load-plans.mjs";

const root = resolve(import.meta.dirname, "..");
const source = resolve(process.argv[2] ?? resolve(root, "pipeline"), "data", "projects");
const plans = loadPlans(readdirSync(source).filter((file) => /\.ya?ml$/.test(file)).sort().map((file) => resolve(source, file)));
writeFileSync(resolve(root, "src", "data", "Projects.json"), JSON.stringify(plans, null, 2) + "\n");
console.log("Imported " + plans.length + " project plans into src/data/Projects.json");
