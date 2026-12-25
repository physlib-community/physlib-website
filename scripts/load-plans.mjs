// Reads project plans from their YAML files. Each plan is kept as written, with a `slug`
// made from its file name; an empty file is left out.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import yaml from "js-yaml";

export const loadPlans = (files) => files
  .map((file) => ({ slug: basename(file).replace(/\.ya?ml$/, "").toLowerCase(), ...yaml.load(readFileSync(file, "utf8")) }))
  .filter((plan) => plan.project);
