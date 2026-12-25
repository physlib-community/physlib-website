import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseSponsorPitch, splitBlocks, localiseLinks } from "./sponsorPitch.js";

const source = `# A title

The opening, with a [link](#priorities).

## First part

Text with a note.[^b] And another.[^a] The first again.[^b] An unknown one.[^zzz]

<!-- growth-charts -->

After the charts.

## Costs & what they buy

Last.

[^a]: Note A, with a [link](https://example.org).
[^b]: Note B.
[^unused]: Never referred to.
`;

test("the text is split into a title, an opening and its sections", () => {
  const pitch = parseSponsorPitch(source);
  assert.equal(pitch.title, "A title");
  assert.equal(pitch.intro, "The opening, with a [link](#priorities).");
  assert.deepEqual(pitch.sections.map((s) => [s.id, s.heading]), [["first-part", "First part"], ["costs-what-they-buy", "Costs & what they buy"]]);
  assert.equal(pitch.sections[1].body, "Last.");
});

test("footnotes are numbered across the page in order of first use", () => {
  const pitch = parseSponsorPitch(source);
  assert.deepEqual(pitch.footnotes, [
    { label: "b", number: 1, text: "Note B." },
    { label: "a", number: 2, text: "Note A, with a [link](https://example.org)." },
  ]);
  const body = pitch.sections[0].body;
  assert.equal(body.match(/href="#footnote-b" aria-label="Footnote 1">1</g).length, 2);
  assert.match(body, /href="#footnote-a" aria-label="Footnote 2">2</);
  assert.match(body, /\[\^zzz\]/, "a reference with no definition is left as written");
  assert.doesNotMatch(pitch.sections[1].body, /\[\^/, "the definitions are taken out of the text");
});

test("a section is cut at its block markers", () => {
  const [first] = parseSponsorPitch(source).sections;
  const parts = splitBlocks(first.body);
  assert.deepEqual(parts.map((p) => p.block ?? "text"), ["text", "growth-charts", "text"]);
  assert.equal(parts[2].text.trim(), "After the charts.");
  assert.deepEqual(splitBlocks("<!-- downstream-cards -->"), [{ block: "downstream-cards" }]);
});

test("links to the site's pages are localised and links elsewhere open a new tab", () => {
  const to = (path) => `https://physlib.io${path}`;
  const html = '<a href="/team#maintainers">a</a> <a href="https://example.org/x">b</a> <a href="#priorities">c</a> <a href="mailto:x@y.z">d</a>';
  assert.equal(
    localiseLinks(html, to),
    '<a href="https://physlib.io/team#maintainers">a</a> <a href="https://example.org/x" target="_blank" rel="noopener noreferrer">b</a> <a href="#priorities">c</a> <a href="mailto:x@y.z">d</a>',
  );
});

test("the real Sponsor.md keeps the anchors other pages link to", () => {
  const pitch = parseSponsorPitch(readFileSync(new URL("../../data/Sponsor.md", import.meta.url), "utf8"));
  assert.equal(pitch.title, "Project Priorities");
  const ids = pitch.sections.map((s) => s.id);
  for (const id of ["funding-priorities-and-estimated-costs", "where-physlib-is-today", "what-holds-physlib-back"]) assert.ok(ids.includes(id), id);
  assert.equal(pitch.footnotes.length, 6);
  assert.deepEqual(pitch.footnotes.map((n) => n.number), [1, 2, 3, 4, 5, 6]);
  assert.ok(pitch.footnotes.every((n) => n.text), "every footnote referred to has its text");
  const blocks = pitch.sections.flatMap((s) => splitBlocks(s.body)).filter((p) => p.block).map((p) => p.block);
  assert.deepEqual(blocks, ["growth-charts", "downstream-cards", "project-plans"]);
});
