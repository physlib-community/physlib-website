// Draws what each person works on over any number of projects, as SVG text. Each person has
// a band across the months, split into a lane for each project they are on. A lane is as
// thick as the share of a full-time post they give that project, has the project's colour,
// and holds a bar for each of its work packages they are on. It works for any number of
// people and projects. Colours, sizes and the months along the top are those of
// projectTimeline.js.
import { escape, round, wrap, colourOf, monthGrid, FONT, SMALL } from "./projectTimeline.js";
import { shareText } from "./projectPlans.js";

// Everyone on the projects' teams, in the order they first come up:
//   [{ role, lanes: [{ project, title, share, start, end, rows: [[{ title, shortTitle, start, end }]] }] }]
// `project` is the project's place in `plans`. Work that follows on from other work shares
// a row with it, and work that overlaps goes on a row of its own.
export function peopleLanes(plans) {
  const people = new Map();
  plans.forEach((plan, project) => {
    for (const { role, share } of plan.team) {
      const rows = [];
      for (const wp of plan.workPackages.filter((each) => each.people.includes(role)).sort((a, b) => a.start - b.start)) {
        const work = { title: wp.title, shortTitle: wp.shortTitle, start: plan.offset + wp.start, end: plan.offset + wp.end };
        const free = rows.find((row) => row.at(-1).end < work.start);
        if (free) free.push(work);
        else rows.push([work]);
      }
      if (!people.has(role)) people.set(role, []);
      people.get(role).push({ project, title: plan.title, share, start: plan.offset + 1, end: plan.offset + plan.months, rows });
    }
  });
  return [...people].map(([role, lanes]) => ({ role, lanes }));
}

// A bar's label, as lines that fit in it: the title if it can, or else the short title.
// Nothing if neither does. `wrap` allows for wide letters; the small text here runs about a
// tenth narrower.
function labelLines(work, width, height) {
  for (const title of [work.title, work.shortTitle].filter(Boolean)) {
    const lines = wrap(title, (width / SMALL) * 1.1, Infinity);
    if (lines.length * 14 <= height && lines.every((line) => !line.endsWith("…"))) return lines;
  }
  return [];
}

// Below `stackBelow` wide, a person's name goes above their band instead of to the left.
export function peopleSvg(plans, { width = 760, label = "What each person works on", stackBelow = 560 } = {}) {
  const people = peopleLanes(plans);
  const stacked = width < stackBelow;
  const left = stacked ? 0 : 140;
  const right = width - 12;
  // How thick a full-time post is, and the thinnest a bar can be and still hold a label.
  const full = 136;
  const thinnest = 17;
  const months = Math.max(1, ...plans.map((plan) => plan.offset + plan.months));
  const x = (month) => round(left + (month / months) * (right - left));

  // The key: each project's colour and name, on as many lines as it takes.
  let [keyX, keyY] = [0, 14];
  const key = plans.map((plan, i) => {
    const size = 22 + plan.title.length * FONT * 0.54 + 16;
    if (keyX > 0 && keyX + size > width) [keyX, keyY] = [0, keyY + 24];
    const at = keyX;
    keyX += size;
    return `<a href="#plan-${escape(plan.slug)}"><rect x="${at}" y="${keyY - 11}" width="13" height="13" rx="3" style="fill:var(${colourOf(i)})"/><text x="${at + 20}" y="${keyY}" style="fill:var(--ink)">${escape(plan.title)}</text></a>`;
  });

  const top = keyY + 46;
  let y = top;
  const bands = people.map(({ role, lanes }) => {
    const parts = [];
    if (stacked) y += 26;
    const start = y;
    for (const lane of lanes) {
      const fill = `fill:var(${colourOf(lane.project)})`;
      const thick = Math.max(thinnest, (lane.share * full) / Math.max(1, lane.rows.length));
      const height = thick * Math.max(1, lane.rows.length);
      // Two pixels stay clear between one block and the next. Behind the bars, a wash shows
      // the whole of the person's time on the project.
      parts.push(`<rect x="${x(lane.start - 1)}" y="${round(y)}" width="${round(x(lane.end) - x(lane.start - 1) - 2)}" height="${round(height - 2)}" rx="3" style="${fill};fill-opacity:0.08"/>`);
      lane.rows.forEach((row, r) => {
        const at = y + r * thick;
        for (const work of row) {
          const from = x(work.start - 1);
          const length = round(x(work.end) - from - 2);
          const lines = labelLines(work, length - 11, thick - 2);
          const when = work.start === work.end ? `Month ${work.start}` : `Months ${work.start} to ${work.end}`;
          const words = lines.map((line, i) => `<text x="${from + 9}" y="${round(at + (thick - 2) / 2 + 4 + (i - (lines.length - 1) / 2) * 14)}" style="fill:var(--ink);font-size:12px">${escape(line)}</text>`).join("");
          parts.push(`<g class="work"><title>${escape(`${role}, ${lane.title}. ${when}: ${work.title}. ${shareText(lane.share)} goes to this project.`)}</title><rect x="${from}" y="${round(at)}" width="${length}" height="${round(thick - 2)}" rx="3" style="${fill};fill-opacity:0.22"/><rect x="${from}" y="${round(at)}" width="4" height="${round(thick - 2)}" rx="2" style="${fill}"/>${words}</g>`);
        }
      });
      y += height;
    }
    const name = `<text x="0" y="${stacked ? start - 8 : start + 16}" style="fill:var(--ink);font-weight:500">${escape(role)}</text>`;
    y += stacked ? 8 : 16;
    return `<g>${name}${parts.join("")}</g>`;
  });

  const height = y + 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="group" aria-label="${escape(label)}" style="font:400 ${FONT}px var(--sans)">${key.join("")}${monthGrid(months, x, right - left, top - 8, y - (stacked ? 8 : 16))}${bands.join("")}</svg>`;
}
