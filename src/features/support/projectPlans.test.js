import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readPlan, monthRange, splitNote, splitNeeded } from "./projectPlans.js";

const plan = {
  slug: "example",
  project: { title: "Example", aim: "An aim.", duration_months: 36 },
  work_packages: [
    { id: "WP3", title: "Third", starts_after: "M1", duration_months: 18 },
    { id: "WP2", title: "Second", starts_after: "WP1", duration_months: 12 },
    { id: "WP1", title: "First", start_month: 1, duration_months: 6, deliverables: [{ id: "D1", title: "One", due_month: 6 }, { id: "D2", title: "Two", due_month: [3, 6] }, { id: "D3", title: "Three" }] },
  ],
  milestones: [{ id: "M2", title: "Late", month: 30 }, { id: "M1", title: "Early", month: 18 }],
};

test("a work package starts after the work package or checkpoint it names", () => {
  assert.deepEqual(readPlan(plan).workPackages.map((wp) => [wp.id, wp.start, wp.end]), [["WP3", 19, 36], ["WP2", 7, 18], ["WP1", 1, 6]]);
});

test("a work package that names itself or something missing is an error", () => {
  const starting = (after) => ({ ...plan, work_packages: [{ id: "WP1", title: "A", starts_after: after }] });
  assert.throws(() => readPlan(starting("WP1")), /after itself/);
  assert.throws(() => readPlan(starting("WP9")), /not in the plan/);
});

test("deliverables are due in one month, several or none, and checkpoints are in order", () => {
  const read = readPlan(plan);
  assert.deepEqual(read.workPackages[2].deliverables.map((d) => d.due), [[6], [3, 6], []]);
  assert.deepEqual(read.checkpoints.map((m) => m.id), ["M1", "M2"]);
});

test("text helpers", () => {
  assert.equal(monthRange(1, 6), "Months 1–6");
  assert.equal(monthRange(6, 6), "Month 6");
  assert.deepEqual(splitNote("Fewer than 5 (rough estimate)"), ["Fewer than 5", "rough estimate"]);
  assert.deepEqual(splitNote("No note"), ["No note", ""]);
  assert.deepEqual(splitNeeded("Published [NEEDED: where]"), [{ text: "Published " }, { needed: true }]);
});

test("every project plan can be read, and its work fits inside the project", () => {
  const plans = JSON.parse(readFileSync(new URL("../../data/Projects.json", import.meta.url), "utf8")).map(readPlan);
  assert.ok(plans.length > 0);
  for (const p of plans) {
    assert.ok(p.title && p.aim, p.slug);
    for (const wp of p.workPackages) assert.ok(wp.start >= 1 && wp.end <= p.months, `${p.slug} ${wp.id}`);
    for (const m of p.checkpoints) assert.ok(m.month >= 1 && m.month <= p.months, `${p.slug} ${m.id}`);
  }
});
