// Reads a project plan (src/data/Projects.json, made from pipeline/data/projects/*.yaml)
// into what its card on the Project Priorities page shows. A plan's work-package leads,
// checkpoint decisions and assumptions are not shown.

// The months a deliverable is due in: one, several, or none for an ongoing one.
const dueMonths = (due) => (due == null ? [] : [due].flat().map(Number));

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

export function readPlan(plan) {
  const workPackages = (plan.work_packages ?? []).map((wp) => {
    const start = startMonth(wp, plan);
    return {
      id: wp.id,
      title: wp.title,
      summary: wp.summary,
      serves: wp.serves ?? [],
      start,
      end: start + Number(wp.duration_months ?? 1) - 1,
      deliverables: (wp.deliverables ?? []).map((d) => ({ id: d.id, title: d.title, what: d.what, test: d.test, due: dueMonths(d.due_month) })),
    };
  });
  return {
    slug: plan.slug,
    title: plan.project.title,
    aim: plan.project.aim,
    // With no duration given, the project ends with its last work package.
    months: Number(plan.project.duration_months ?? Math.max(12, ...workPackages.map((wp) => wp.end))),
    objectives: plan.objectives ?? [],
    workPackages,
    checkpoints: (plan.milestones ?? [])
      .map((m) => ({ id: m.id, title: m.title, month: m.month, test: m.test, requires: m.requires ?? [] }))
      .sort((a, b) => a.month - b.month),
  };
}

export const monthRange = (start, end) => (start === end ? `Month ${start}` : `Months ${start}–${end}`);

// "Fewer than 5 (rough estimate)" -> ["Fewer than 5", "rough estimate"].
export function splitNote(text = "") {
  const match = text.match(/^(.+?)\s*\(([^()]*)\)\s*$/);
  return match ? [match[1], match[2]] : [text, ""];
}

// Text cut at each `[NEEDED: ...]` marker, which stands for something not settled yet:
// "Published [NEEDED: where]" -> [{ text: "Published " }, { needed: true }].
export function splitNeeded(text = "") {
  return text
    .split(/(\[NEEDED:[^\]]*\])/)
    .filter(Boolean)
    .map((part) => (part.startsWith("[NEEDED:") ? { needed: true } : { text: part }));
}
