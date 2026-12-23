import test from "node:test";
import assert from "node:assert/strict";
import { timelineSvg, projectRow, workRows, ticks, wrap } from "./projectTimeline.js";

const bars = (svg) => [...svg.matchAll(/class="bar" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
const diamonds = (svg) => [...svg.matchAll(/<path d="M([\d.]+) /g)].map((m) => Number(m[1]));
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.5, `${a} is not near ${b}`);

test("projects of different lengths and starts share one scale", () => {
  const svg = timelineSvg([{ title: "Long", start: 1, end: 48 }, { title: "Late", start: 25, end: 36, milestones: [{ month: 36, title: "Done" }] }], { width: 1000 });
  const [long, late] = bars(svg);
  near(late[1], long[1] / 4);
  near(late[0], long[0] + long[1] / 2);
  near(diamonds(svg)[0], late[0] + late[1]);
});

test("it draws any number of projects, inside its width, at any width", () => {
  for (const count of [0, 1, 40]) {
    for (const width of [320, 760, 1200]) {
      const rows = Array.from({ length: count }, (_, i) => ({ title: `Project ${i} with quite a long name to fit in`, start: i + 1, end: i + 30, milestones: [{ month: i + 30, title: "End" }] }));
      const svg = timelineSvg(rows, { width });
      assert.equal(bars(svg).length, count);
      for (const [start, length] of bars(svg)) assert.ok(start >= 0 && start + length <= width);
    }
  }
});

test("month numbers that would overlap are left out, but every milestone is drawn and named", () => {
  const milestones = [10, 11, 60].map((month) => ({ month, title: `M${month}` }));
  const svg = timelineSvg([{ title: "Busy", start: 1, end: 60, milestones }], { width: 600 });
  assert.equal(diamonds(svg).length, 3);
  assert.deepEqual([...svg.matchAll(/class="month"[^>]*>(\d+)</g)].map((m) => Number(m[1])), [10, 60]);
  for (const m of milestones) assert.ok(svg.includes(`Month ${m.month}: ${m.title}`));
});

test("a title is escaped, and only a row with an address is a link", () => {
  const svg = timelineSvg([{ title: 'A <b> & "c"', start: 1, end: 2 }]);
  assert.ok(!svg.includes("<b>") && !svg.includes("<a "));
  assert.ok(timelineSvg([{ title: "A", href: "#plan-a", start: 1, end: 2 }]).includes('<a href="#plan-a"'));
});

test("a plan that starts later has its rows moved along", () => {
  const plan = { title: "P", slug: "p", offset: 6, months: 12, checkpoints: [{ month: 12, title: "End" }], workPackages: [{ title: "W", start: 1, end: 3, people: ["A 1", "B"] }] };
  assert.deepEqual(projectRow(plan), { title: "P", href: "#plan-p", colour: "--cherenkov", start: 7, end: 18, milestones: [{ month: 18, title: "End" }] });
  assert.deepEqual(workRows(plan), [{ title: "W", start: 7, end: 9, note: "A\u00a01, B" }]);
});

test("the grid and the names fit the space there is", () => {
  assert.deepEqual(ticks(12, 600).map((t) => t.label), ["Month 1", "Month 4", "Month 7", "Month 10"]);
  assert.deepEqual(ticks(36, 600).map((t) => t.at), [0, 12, 24]);
  assert.ok(ticks(600, 300).length <= 7);
  assert.deepEqual(wrap("Physlib foundations", 400), ["Physlib foundations"]);
  const cut = wrap("one two three four five six seven", 60);
  assert.equal(cut.length, 2);
  assert.ok(cut[1].endsWith("…"));
});
