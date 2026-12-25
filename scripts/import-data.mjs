// Copies the Physlib website's content data into src/data as JSON:
//   pnpm import-data <folder>      (pnpm refresh-data runs it; see pipeline/README.md)
// <folder> is laid out like pipeline/: data/ (the hand-written content and the generated
// data) and public/roadmap-view/native-contributors.json. YAML files are converted; JSON
// and Markdown are copied as they are.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync } from "node:fs";
import { resolve, basename } from "node:path";
import yaml from "js-yaml";
import { buildTree } from "../src/features/globe/libraryTree.js";

const from = process.argv[2];
if (!from) {
  console.error("Usage: pnpm import-data <folder laid out like pipeline/>");
  process.exit(1);
}
const source = resolve(from, "data");
const target = resolve(import.meta.dirname, "..", "src", "data");
mkdirSync(resolve(target, "monthly-updates"), { recursive: true });

// The declarations behind the Globe are large and live in public/data instead. The
// Lean search index is built by the website's own pipeline and is empty in its repo.
const skip = new Set(["RoadmapNativeDeclarations.json", "LeanSearchIndex.json"]);
for (const file of readdirSync(source)) {
  if (skip.has(file)) continue;
  if (/\.ya?ml$/.test(file)) writeFileSync(resolve(target, `${basename(file).replace(/\.ya?ml$/, "")}.json`), `${JSON.stringify(yaml.load(readFileSync(resolve(source, file), "utf8")), null, 2)}\n`);
  else if (/\.(json|md)$/.test(file)) copyFileSync(resolve(source, file), resolve(target, file));
}
for (const file of readdirSync(resolve(source, "monthly-updates"))) {
  if (file.endsWith(".json")) copyFileSync(resolve(source, "monthly-updates", file), resolve(target, "monthly-updates", file));
}
console.log(`Imported ${readdirSync(target).length} items into src/data`);

// The Globe is drawn from the full list of declarations and contributors, which are
// large and so are fetched by the page instead of being bundled.
const publicData = resolve(import.meta.dirname, "..", "public", "data");
copyFileSync(resolve(source, "RoadmapNativeDeclarations.json"), resolve(publicData, "declarations.json"));
copyFileSync(resolve(from, "public", "roadmap-view", "native-contributors.json"), resolve(publicData, "contributors.json"));

// The home page lists the same areas as the Globe. This is a summary of the Globe's
// top level: each area's size, how much of it is in Physlib, and its largest parts.
const tree = buildTree(JSON.parse(readFileSync(resolve(source, "RoadmapNativeDeclarations.json"), "utf8")).files);
const areas = tree.children.map((area) => ({ name: area.name, label: area.label, count: area.count, reviewed: area.reviewed, parts: area.children.slice(0, 4).map((part) => part.label) }));
writeFileSync(resolve(target, "Areas.json"), `${JSON.stringify(areas, null, 2)}\n`);
console.log(`Wrote ${areas.length} areas to src/data/Areas.json`);

// TODO tags are 64-bit numbers, which JSON rounds. Keep the exact tags beside TODO.json.
await import("./import-todo-tags.mjs");

// The project plans on the Project Priorities page.
await import("./import-projects.mjs");
