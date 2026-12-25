import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readPlan, inOrder, monthRange, splitSentence, splitText, ifMissed, postsText, costText, shareText } from "./projectPlans.js";

const plan = {
  slug: "example",
  project: { title: "Example", aim: "An aim.", duration_months: 36 },
  work_packages: [
    { id: "WP3", title: "Third", starts_after: "M1", duration_months: 18 },
    { id: "WP2", title: "Second", starts_after: "WP1", duration_months: 12 },
    { id: "WP1", title: "First", start_month: 1, duration_months: 6, deliverables: [{ id: "D1", title: "One", due_month: 6 }, { id: "D2", title: "Two", due_month: [3, 6] }, { id: "D3", title: "Three" }, { id: "D4", title: "Four" }] },
  ],
  milestones: [{ id: "M2", title: "Late", month: 30 }, { id: "M1", title: "Early", month: 4, requires: ["D4"] }],
};

test("a work package starts after the work package or checkpoint it names", () => {
  assert.deepEqual(readPlan(plan).workPackages.map((wp) => [wp.id, wp.start, wp.end]), [["WP3", 5, 22], ["WP2", 7, 18], ["WP1", 1, 6]]);
});

test("a work package that names itself or something missing is an error", () => {
  const starting = (after) => ({ ...plan, work_packages: [{ id: "WP1", title: "A", starts_after: after }] });
  assert.throws(() => readPlan(starting("WP1")), /after itself/);
  assert.throws(() => readPlan(starting("WP9")), /not in the plan/);
});

test("a deliverable is due when it says, or by the first checkpoint that needs it, or by the end of its work", () => {
  const read = readPlan(plan);
  assert.deepEqual(read.workPackages[2].deliverables.map((d) => d.due), [[6], [3, 6], [6], [4]]);
  assert.deepEqual(read.checkpoints.map((m) => m.id), ["M1", "M2"]);
});

test("each code has the name it is shown as", () => {
  const { names } = readPlan({ ...plan, objectives: [{ id: "O1", statement: "A change." }] });
  assert.deepEqual([names.O1, names.WP2, names.D1, names.M1], ["objective 1", "Second", "One", "Early"]);
});

test("text helpers", () => {
  assert.equal(monthRange(1, 6), "Months 1–6");
  assert.equal(monthRange(6, 6), "Month 6");
  assert.deepEqual(splitSentence("0% on day one. For scale, 46 maps."), ["0% on day one.", "For scale, 46 maps."]);
  assert.deepEqual(splitSentence("Triple by month 36."), ["Triple by month 36.", ""]);
  assert.deepEqual(splitText("The report (D2.1) [NEEDED: where]", { "D2.1": "Report" }), [{ text: "The report (" }, { ref: "D2.1" }, { text: ") " }, { needed: true }]);
  assert.deepEqual(splitText("Not in the plan: D9"), [{ text: "Not in the plan: " }, { text: "D9" }]);
  assert.deepEqual(inOrder([{ slug: "new" }, { slug: "physlib-maintenance" }, { slug: "physlib-foundations" }]).map((p) => p.slug), ["physlib-foundations", "physlib-maintenance", "new"]);
});

test("a missed checkpoint says what happens next", () => {
  assert.deepEqual(ifMissed("Pass: carry on. Fail: stop, and say why."), [{ when: "", text: "Stop, and say why." }]);
  assert.deepEqual(ifMissed("Pass: carry on. Fail on reviewers: pair them up; then ask. Fail on design talk: invite people."), [{ when: "On reviewers", text: "Pair them up; then ask." }, { when: "On design talk", text: "Invite people." }]);
  assert.deepEqual(ifMissed("Pass: carry on. If the maps are behind: map less."), [{ when: "If the maps are behind", text: "Map less." }]);
  assert.deepEqual([ifMissed(), ifMissed("Carry on.")], [[], []]);
});

test("a plan's team, cost and start", () => {
  const read = readPlan({ ...plan, project: { ...plan.project, start: "Month 7" }, team: [{ role: "A", share: 1 }, { role: "B", share: 0.25 }] });
  assert.deepEqual([read.posts, read.offset, readPlan(plan).posts, readPlan(plan).offset], [1.25, 6, 0, 0]);
  assert.deepEqual([postsText(1), postsText(1.25)], ["1 full-time post", "1.25 full-time posts"]);
  assert.equal(costText({ low: 300000, high: 1450000 }), "$300,000–1,450,000");
  assert.equal(costText(90000), "$90,000");
  assert.deepEqual([shareText(0.5), shareText(0.4)], ["Half of their time", "40% of their time"]);
});

test("a cost is worked out from its inputs", () => {
  const event = { what: "Class", times: 3, people: 10, days: 2, travel: 100, per_day: 50 };
  const costed = (budget) => readPlan({ ...plan, team: [{ role: "A", share: 0.5 }], budget }).budget;
  const { low, high, events } = costed({ post: { low: 1000, high: 2000 }, events: [event, { ...event, times: undefined }] });
  assert.deepEqual([events.map((each) => each.cost), low, high], [[6000, 2000], 8500, 9000]);
  assert.equal(readPlan(plan).budget, undefined);
  assert.throws(() => costed({ post: { low: 1, high: 2 }, events: [{ ...event, travel: undefined }] }), /travel of Class/);
  assert.throws(() => costed({}), /post.low/);
});

test("the projects share the six posts the page asks for, and cost what it says", () => {
  const plans = JSON.parse(readFileSync(new URL("../../data/Projects.json", import.meta.url), "utf8")).map(readPlan);
  const people = {};
  for (const { role, share } of plans.flatMap((p) => p.team)) people[role] = (people[role] ?? 0) + share;
  assert.equal(Object.keys(people).length, 6);
  for (const [role, share] of Object.entries(people)) assert.equal(share, 1, role);
  // Sponsor.md gives the total, rounded, and what each event costs once.
  const page = readFileSync(new URL("../../data/Sponsor.md", import.meta.url), "utf8");
  const total = (end) => (plans.reduce((sum, p) => sum + p.budget[end], 0) / 1e6).toFixed(1);
  assert.ok(page.includes(`$${total("low")}M–${total("high")}M`), `the page should say $${total("low")}M–${total("high")}M`);
  for (const event of plans.flatMap((p) => p.budget.events)) assert.ok(page.includes(`| ${costText(event.cost / event.times)} |`), `${event.what}: ${costText(event.cost / event.times)}`);
  // A work package's people are on its project's team, and include its lead and whoever is
  // responsible for each deliverable. Everyone on the team has some of the work.
  for (const p of plans) {
    const team = p.team.map((person) => person.role);
    for (const wp of p.workPackages) {
      assert.deepEqual(wp.people.filter((role) => !team.includes(role)), [], `${p.slug} ${wp.id}`);
      for (const role of [wp.lead, ...wp.deliverables.map((d) => d.who)]) assert.ok(wp.people.includes(role), `${p.slug} ${wp.id} ${role}`);
    }
    for (const role of team) assert.ok(p.workPackages.some((wp) => wp.people.includes(role)), `${p.slug} ${role} has no work`);
  }
});

test("every project plan can be read, and its work fits inside the project", () => {
  const plans = JSON.parse(readFileSync(new URL("../../data/Projects.json", import.meta.url), "utf8")).map(readPlan);
  assert.ok(plans.length > 0);
  for (const p of plans) {
    assert.ok(p.title && p.aim, p.slug);
    for (const wp of p.workPackages) assert.ok(wp.start >= 1 && wp.end <= p.months, `${p.slug} ${wp.id}`);
    assert.ok(p.why && p.headline, p.slug);
    for (const m of p.checkpoints) assert.ok(m.missed.length > 0, `${p.slug} ${m.id} does not say what happens if it is missed`);
    for (const m of p.checkpoints) assert.ok(m.month >= 1 && m.month <= p.months, `${p.slug} ${m.id}`);
  }
});
