// Draws a timeline as SVG text: a row for each thing that takes time, with a bar for the
// months it runs and a diamond at each milestone. It works for any number of rows, of any
// length and starting in any month, so the same drawing serves all the projects together,
// one project's work packages, and a file made by scripts/project-timeline.mjs. Colours
// and typefaces are the tokens of src/styles/tokens.css.
//
// A row is { title, start, end, note, colour, milestones: [{ month, title }], href, level }.
// Everything but the title may be left out: a row with no `start` has no bar, a `note` (who
// does the work, say) goes under the bar, one with an `href` is a link, `colour` is the token its
// bar is drawn in, and `level: 1` sets a row in under the one above it.

// The projects' colours, in the order the projects are shown. They were chosen to be told
// apart by people with colour blindness too, which more of them would not be, so any
// further projects are grey and known by their names.
const colours = ["--cherenkov", "--h-alpha", "--physlib-alpha", "--success"];
export const colourOf = (i) => colours[i] ?? "--quiet";

// A project as one row, from readPlan and its place in the list. Month 1 of the timeline is month 1 of the programme
// the projects belong to.
export function projectRow(plan, i = 0) {
  return {
    title: plan.title,
    href: `#plan-${plan.slug}`,
    colour: colourOf(i),
    start: plan.offset + 1,
    end: plan.offset + plan.months,
    milestones: plan.checkpoints.map((m) => ({ month: plan.offset + m.month, title: m.title })),
  };
}

// A project's work packages, a row each, with who does them. The spaces inside a role are
// ones a line does not break at.
export const workRows = (plan) => plan.workPackages.map((wp) => ({ title: wp.title, start: plan.offset + wp.start, end: plan.offset + wp.end, note: wp.people.map((role) => role.replaceAll(" ", "\u00a0")).join(", ") }));

export const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const round = (n) => Math.round(n * 10) / 10;
export const FONT = 14;
// About how wide a character is, to break lines without measuring them.
const CHARACTER = FONT * 0.54;
export const SMALL = 12 / FONT;

// The text in at most `most` lines of `width`, with "…" where it had to be cut.
export function wrap(text, width, most = 2) {
  const fits = Math.max(4, Math.floor(width / CHARACTER));
  const lines = [""];
  for (const word of String(text).split(/[ \n]+/)) {
    const line = lines.at(-1);
    if (!line) lines[lines.length - 1] = word;
    else if (line.length + 1 + word.length <= fits) lines[lines.length - 1] = `${line} ${word}`;
    else lines.push(word);
  }
  const kept = lines.slice(0, most);
  if (lines.length > most) kept[most - 1] += "…";
  return kept.map((line) => (line.length > fits ? `${line.slice(0, fits - 1).replace(/…$/, "")}…` : line));
}

// The months the grid is drawn at, and what each stretch is called. Up to a year and a
// half is marked every three months, longer in years, and very long in several years.
export function ticks(months, chartWidth) {
  if (months <= 18) return Array.from({ length: Math.ceil(months / 3) }, (_, i) => ({ at: i * 3, label: chartWidth < 420 ? `${i * 3 + 1}` : `Month ${i * 3 + 1}` }));
  const years = Math.ceil(months / 12);
  const step = Math.ceil(years / Math.max(1, Math.floor(chartWidth / 48)));
  return Array.from({ length: Math.ceil(years / step) }, (_, i) => ({ at: i * step * 12, label: `Year ${i * step + 1}` }));
}

// The lines and names of those stretches, from `top` down to `bottom`. `x` gives the place
// of a month.
export function monthGrid(months, x, chartWidth, top, bottom) {
  return ticks(months, chartWidth).map(({ at, label }) => `<line x1="${x(at)}" x2="${x(at)}" y1="${top}" y2="${bottom}" style="stroke:var(--line)"/><text x="${x(at) + 5}" y="${top - 8}" style="fill:var(--muted)">${label}</text>`).join("");
}

// What a row says, for a tooltip and for a screen reader.
function describe(row) {
  const when = row.start == null ? "" : row.start === row.end ? `month ${row.start}` : `months ${row.start} to ${row.end}`;
  const milestones = (row.milestones ?? []).map((m) => `${m.title} (month ${m.month})`).join(", ");
  return [`${row.title}${when && `: ${when}`}`, row.note, milestones && `Milestones: ${milestones}`].filter(Boolean).join(". ");
}

// Below `stackBelow` wide, a row's name goes above its bar instead of to the left of it.
// `guides` are months to draw a dashed line at, down every row. `ground` is the colour the
// timeline sits on, which keeps the lines clear of the month numbers.
export function timelineSvg(rows, { width = 760, label = "Timeline", guides = [], ground = "--white", stackBelow = 560 } = {}) {
  const stacked = width < stackBelow;
  const left = stacked ? 0 : Math.min(230, width * 0.3);
  const names = stacked ? width : left - 20;
  const right = width - 12;
  const months = Math.max(1, ...rows.flatMap((row) => [row.end ?? 1, ...(row.milestones ?? []).map((m) => m.month)]), ...guides);
  const x = (month) => round(left + (month / months) * (right - left));
  const text = (at, y, content, more = "") => `<text x="${round(at)}" y="${round(y)}" ${more}>${escape(content)}</text>`;
  const top = 26;
  const nameHeight = stacked ? 24 : 0;
  const barHeight = 40;

  let y = top;
  const drawn = rows.map((row) => {
    const milestones = [...(row.milestones ?? [])].sort((a, b) => a.month - b.month);
    const indent = (row.level ?? 0) * 14;
    const lines = wrap(row.title, names - indent, stacked ? 1 : 2);
    const note = row.note ? wrap(row.note, (right - left) / SMALL) : [];
    // Month numbers go under the bar and a note under those, so a row that has them is taller.
    const numbers = milestones.length > 0 ? 16 : 0;
    const height = nameHeight + barHeight + numbers + note.length * 15;
    const middle = y + nameHeight + barHeight / 2;
    const size = row.level ? 7 : 11;
    const nameStyle = `style="fill:var(${row.href ? "--accent" : "--ink"});font-weight:${!row.level && milestones.length > 0 ? 500 : 400}"`;
    const parts = lines.map((line, i) => text(indent, stacked ? y + 22 : middle + 5 + (i - (lines.length - 1) / 2) * 17, line, nameStyle));
    if (row.start != null) parts.push(`<rect class="bar" x="${x(row.start - 1)}" y="${middle - size / 2}" width="${round(x(row.end) - x(row.start - 1))}" height="${size}" rx="${size / 2}" style="fill:var(${row.colour ?? "--blue-soft"})${row.colour ? ";fill-opacity:0.35" : ""}"/>`);
    // A note starts with its bar, or as far before it as it must to fit.
    const noteWidth = Math.max(0, ...note.map((line) => line.length)) * CHARACTER * SMALL;
    const noteAt = Math.max(left, Math.min(x((row.start ?? 1) - 1), right - noteWidth));
    note.forEach((line, i) => parts.push(text(noteAt, middle + 22 + numbers + i * 15, line, `style="fill:var(--muted);font-size:12px;stroke:var(${ground});stroke-width:5;paint-order:stroke"`)));
    // A number is left out where it would run into the one before it. The tooltips have them all.
    let clear = -Infinity;
    for (const m of milestones) {
      const at = x(m.month);
      parts.push(`<g><title>${escape(`Month ${m.month}: ${m.title}`)}</title><circle cx="${at}" cy="${middle}" r="13" style="fill:transparent"/><path d="M${at} ${middle - 7}l7 7-7 7-7-7z" style="fill:var(--cherenkov);stroke:var(--white);stroke-width:1.5"/></g>`);
      const half = (String(m.month).length * CHARACTER) / 2;
      if (at - half < clear) continue;
      parts.push(text(at, middle + 24, m.month, `class="month" text-anchor="middle" style="fill:var(--muted);font-size:12px;stroke:var(${ground});stroke-width:5;paint-order:stroke"`));
      clear = at + half + 4;
    }
    const inside = `<title>${escape(describe(row))}</title><rect x="0" y="${y}" width="${width}" height="${height}" style="fill:transparent"/>${parts.join("")}`;
    y += height;
    return row.href ? `<a href="${escape(row.href)}" aria-label="${escape(describe(row))}">${inside}</a>` : `<g>${inside}</g>`;
  });

  const line = (at, style) => `<line x1="${at}" x2="${at}" y1="${top - 4}" y2="${y}" style="${style}"/>`;
  const grid = monthGrid(months, x, right - left, top - 4, y);
  const dashes = guides.map((month) => line(x(month), "stroke:var(--quiet);stroke-dasharray:3 3"));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${y + 6}" width="${width}" height="${y + 6}" role="group" aria-label="${escape(label)}" style="font:400 ${FONT}px var(--sans)">${grid}${dashes.join("")}${drawn.join("")}</svg>`;
}
