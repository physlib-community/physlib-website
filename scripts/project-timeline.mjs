// Draws project plans on one timeline, as an SVG that stands on its own:
//   node scripts/project-timeline.mjs [--work | --people] [--width 900] [--out timeline.svg] [plan.yaml or folder ...]
// It takes any number of plans, of any length; a folder gives every plan in it. With none
// named, it draws those in pipeline/data/projects. A plan that says `start: "Month 7"` is
// drawn from month 7. --work adds a row for each work package. --people draws what each
// person works on instead, from the plans' teams. The drawings themselves are
// projectTimeline.js and peopleTimeline.js in src/features/support.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { loadPlans } from "./load-plans.mjs";
import { readPlan, inOrder } from "../src/features/support/projectPlans.js";
import { projectRow, workRows, timelineSvg } from "../src/features/support/projectTimeline.js";
import { peopleSvg } from "../src/features/support/peopleTimeline.js";

const root = resolve(import.meta.dirname, "..");
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { work: { type: "boolean" }, people: { type: "boolean" }, width: { type: "string", default: "900" }, out: { type: "string", default: "timeline.svg" } },
});
const width = Number(values.width);
if (!(width >= 240)) throw new Error("--width is a number of pixels, at least 240");

const inFolder = (path) => readdirSync(path).filter((file) => /\.ya?ml$/.test(file)).sort().map((file) => resolve(path, file));
const paths = positionals.length > 0 ? positionals : [resolve(root, "pipeline", "data", "projects")];
const plans = inOrder(loadPlans(paths.flatMap((path) => (statSync(path).isDirectory() ? inFolder(path) : [path])))).map(readPlan);
if (plans.length === 0) throw new Error("No project plans found");
if (values.people && plans.every((plan) => plan.team.length === 0)) throw new Error("None of these plans has a team");

const rows = plans.flatMap((plan, i) => [{ ...projectRow(plan, i), href: undefined }, ...(values.work ? workRows(plan).map((row) => ({ ...row, level: 1 })) : [])]);
// Away from the site there are no tokens, so each is replaced by its value.
const css = readFileSync(resolve(root, "src", "styles", "tokens.css"), "utf8");
const token = (name) => css.match(new RegExp(`${name}:\\s*(.+?);`))[1].replaceAll('"', "'");
const drawing = values.people ? peopleSvg(plans, { width }) : timelineSvg(rows, { width, label: "Project timeline" });
const svg = drawing.replace(/var\((--[\w-]+)\)/g, (_, name) => token(name));
writeFileSync(values.out, `${svg}\n`);
console.log(`Drew ${plans.length} project${plans.length === 1 ? "" : "s"} in ${values.out}`);
