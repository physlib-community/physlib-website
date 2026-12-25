// Reads a project plan (src/data/Projects.json, made from pipeline/data/projects/*.yaml)
// into what its card on the Project Priorities page shows.

// The order the projects are shown in, which is that of the areas in Sponsor.md's "What
// holds Physlib back". A plan not named here comes after these.
const order = ["physlib-foundations", "physlib-onboarding", "physlib-maintenance", "physlib-user-tools"];
const place = (plan) => (order.includes(plan.slug) ? order.indexOf(plan.slug) : order.length);
export const inOrder = (plans) => [...plans].sort((a, b) => place(a) - place(b));

// The months a deliverable is due in. Plans rarely say, because it follows from the rest:
// a deliverable is due by the first checkpoint that needs it, or else by the end of its
// work package.
function dueMonths(deliverable, end, plan) {
  if (deliverable.due_month != null) return [deliverable.due_month].flat().map(Number);
  const needing = (plan.milestones ?? []).filter((m) => m.requires?.includes(deliverable.id)).map((m) => m.month);
  return [needing.length > 0 ? Math.min(...needing) : end];
}

// A test is a sentence, or { given, when, then }.
const testText = (t) => (t && typeof t === "object" ? `Given ${t.given}, when ${t.when}, then ${t.then}.` : t);

// The month a work package starts in. It gives either `start_month`, or `starts_after`:
// the id of a work package or checkpoint, and it starts the month after that one ends.
function startMonth(wp, plan, seen = []) {
  if (wp.start_month != null || !wp.starts_after) return Number(wp.start_month ?? 1);
  if (seen.includes(wp.id)) throw new Error(`${plan.slug}: ${wp.id} starts after itself`);
  const checkpoint = plan.milestones?.find((m) => m.id === wp.starts_after);
  if (checkpoint) return checkpoint.month + 1;
  const before = plan.work_packages.find((other) => other.id === wp.starts_after);
  if (!before) throw new Error(`${plan.slug}: ${wp.id} starts after ${wp.starts_after}, which is not in the plan`);
  return startMonth(before, plan, [...seen, wp.id]) + Number(before.duration_months ?? 1);
}

// What a checkpoint's decision says to do if the checkpoint is missed. A decision reads
// "Pass: ... Fail: ...", where "Fail" can say on what ("Fail on reviewers:") and can be put
// as a condition ("If the maps are behind:"). Only the missed side is kept, as
//   [{ when: "", text: "..." }] or [{ when: "On reviewers", text: "..." }, ...].
export function ifMissed(decision = "") {
  return decision
    .split(/(?:^|(?<=[.;]\s))(?=(?:Pass|Fail(?: on [^:.]+)?|If [^:.]+):\s)/)
    .map((part) => part.trim().match(/^(Pass|Fail|If)([^:]*):\s+(.+)$/s))
    .filter((match) => match && match[1] !== "Pass")
    .map(([, word, rest, text]) => ({ when: word === "If" ? `If${rest}` : rest.trim().replace(/^on/, "On"), text: text[0].toUpperCase() + text.slice(1) }));
}

// What a project costs, from the inputs in its plan: { low, high, post, events }. Staff cost
// one full-time post for the length of the project, times the posts on the team. An event is
// times x people x (travel + days x per_day), where the last two are for one person.
function readBudget({ slug, budget }, posts) {
  if (!budget) return undefined;
  const number = (value, name) => {
    if (typeof value !== "number" || !(value >= 0)) throw new Error(`${slug}: the budget needs a number for ${name}`);
    return value;
  };
  const events = (budget.events ?? []).map((event) => {
    const { times = 1, people, days, travel, per_day: perDay } = event;
    for (const [name, value] of Object.entries({ times, people, days, travel, per_day: perDay })) number(value, `${name} of ${event.what}`);
    return { what: event.what, times, people, days, travel, perDay, cost: times * people * (travel + days * perDay) };
  });
  const more = events.reduce((sum, event) => sum + event.cost, 0);
  const post = { low: number(budget.post?.low, "post.low"), high: number(budget.post?.high, "post.high") };
  return { post, events, low: posts * post.low + more, high: posts * post.high + more };
}

export function readPlan(plan) {
  const workPackages = (plan.work_packages ?? []).map((wp) => {
    const start = startMonth(wp, plan);
    const end = start + Number(wp.duration_months ?? 1) - 1;
    return {
      id: wp.id,
      title: wp.title,
      shortTitle: wp.short_title,
      lead: wp.lead,
      people: wp.people ?? [wp.lead].filter(Boolean),
      summary: wp.summary,
      start,
      end,
      deliverables: (wp.deliverables ?? []).map((d) => ({ id: d.id, title: d.title, who: d.who, what: d.what, test: testText(d.test), due: dueMonths(d, end, plan) })),
    };
  });
  const posts = (plan.team ?? []).reduce((sum, person) => sum + person.share, 0);
  const deliverables = workPackages.flatMap((wp) => wp.deliverables);
  return {
    slug: plan.slug,
    title: plan.project.title,
    aim: plan.project.aim,
    why: plan.project.why,
    headline: plan.project.headline,
    // How many months into the programme the project starts: 6 for "Month 7", and 0 for
    // "Month 1" or a start that does not name a month.
    offset: Math.max(0, Number(String(plan.project.start ?? "").match(/^month (\d+)$/i)?.[1] ?? 1) - 1),
    team: plan.team ?? [],
    posts,
    budget: readBudget(plan, posts),
    risks: plan.assumptions ?? [],
    // With no duration given, the project ends with its last work package.
    months: Number(plan.project.duration_months ?? Math.max(12, ...workPackages.map((wp) => wp.end))),
    objectives: plan.objectives ?? [],
    workPackages,
    checkpoints: (plan.milestones ?? [])
      .map((m) => ({ id: m.id, title: m.title, month: m.month, test: testText(m.test), missed: ifMissed(m.decision) }))
      .sort((a, b) => a.month - b.month),
    // What each code in the text ("D2.1") is shown as.
    names: Object.fromEntries([...(plan.objectives ?? []).map((o, i) => [o.id, `objective ${i + 1}`]), ...[...workPackages, ...deliverables, ...(plan.milestones ?? [])].map((item) => [item.id, item.title])]),
  };
}

export const monthRange = (start, end) => (start === end ? `Month ${start}` : `Months ${start}–${end}`);

export const postsText = (posts) => `${posts} full-time post${posts === 1 ? "" : "s"}`;

// "$300,000–450,000", or "$90,000" for a single figure. A plan's costs are in US dollars,
// like the rest of the page's.
export const costText = (cost) => (typeof cost === "number" ? `$${cost.toLocaleString("en-US")}` : `$${cost.low.toLocaleString("en-US")}–${cost.high.toLocaleString("en-US")}`);

// How much of a person's time a share of a post is.
const shares = { 1: "Full time", 0.75: "Three quarters of their time", 0.5: "Half of their time", 0.25: "A quarter of their time" };
export const shareText = (share) => shares[share] ?? `${Math.round(share * 100)}% of their time`;

// A text's first sentence, and the rest: only the first is shown at once.
export function splitSentence(text = "") {
  const match = text.match(/^(.+?[.!?])\s+([A-Z].*)$/s);
  return match ? [match[1], match[2]] : [text, ""];
}

// Text cut at each `[NEEDED: ...]` marker, which stands for something not settled yet, and
// at each code from `names`, which refers to another part of the plan:
// "The report (D2.1) [NEEDED: where]" ->
//   [{ text: "The report (" }, { ref: "D2.1" }, { text: ") " }, { needed: true }].
export function splitText(text = "", names = {}) {
  return text
    .split(/(\[NEEDED:[^\]]*\]|\b(?:O|WP|D|M)\d+(?:\.\d+)?\b)/)
    .filter(Boolean)
    .map((part) => (part.startsWith("[NEEDED:") ? { needed: true } : part in names ? { ref: part } : { text: part }));
}
