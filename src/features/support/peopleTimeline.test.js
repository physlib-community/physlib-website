import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { peopleLanes, peopleSvg } from "./peopleTimeline.js";
import { readPlan, inOrder } from "./projectPlans.js";

const plan = (title, offset, team, workPackages) => ({ title, slug: title.toLowerCase(), offset, months: 12, team, workPackages });
const plans = [
  plan("One", 0, [{ role: "A", share: 0.5 }, { role: "B", share: 1 }], [
    { title: "First", start: 1, end: 12, people: ["A", "B"] },
    { title: "Second", start: 7, end: 12, people: ["A"] },
  ]),
  plan("Two", 6, [{ role: "A", share: 0.5 }], [{ title: "Third", start: 1, end: 3, people: ["A"] }, { title: "Fourth", start: 4, end: 12, people: ["A"] }]),
];
const real = () => inOrder(JSON.parse(readFileSync(new URL("../../data/Projects.json", import.meta.url), "utf8"))).map(readPlan);

test("work that follows on shares a row, work that overlaps does not, and a later project is moved along", () => {
  const work = (title, start, end) => ({ title, shortTitle: undefined, start, end });
  assert.deepEqual(peopleLanes(plans), [
    { role: "A", lanes: [
      { project: 0, title: "One", share: 0.5, start: 1, end: 12, rows: [[work("First", 1, 12)], [work("Second", 7, 12)]] },
      { project: 1, title: "Two", share: 0.5, start: 7, end: 18, rows: [[work("Third", 7, 9), work("Fourth", 10, 18)]] },
    ] },
    { role: "B", lanes: [{ project: 0, title: "One", share: 1, start: 1, end: 12, rows: [[work("First", 1, 12)]] }] },
  ]);
});

test("every bar is drawn inside the chart, and has a label at the widths the page uses", () => {
  const count = peopleLanes(real()).flatMap((person) => person.lanes.flatMap((lane) => lane.rows.flat())).length;
  for (const width of [330, 760, 1200]) {
    const svg = peopleSvg(real(), { width });
    const bars = svg.split('<g class="work">').slice(1);
    assert.equal(bars.length, count);
    for (const bar of bars) assert.match(bar.slice(0, bar.indexOf("</g>")), /<text /, bar.slice(0, 120));
    for (const [, at, length] of svg.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)) assert.ok(Number(at) + Number(length) <= width);
  }
});

test("in the real plans, everyone has work in every month of each project they are on", () => {
  for (const { role, lanes } of peopleLanes(real())) {
    for (const lane of lanes) {
      for (let month = lane.start; month <= lane.end; month++) assert.ok(lane.rows.flat().some((work) => work.start <= month && month <= work.end), `${role}, ${lane.title}, month ${month}`);
    }
  }
});
