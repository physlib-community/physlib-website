// The project plans on the Project Priorities page, one card each. A closed card shows the
// project's title, aim and size; opening it shows the whole plan. Every word of a plan comes
// from its YAML file (see projectPlans.js). Styled by project-plans.css.
import { readPlan, monthRange, splitNote, splitNeeded } from "./projectPlans.js";
import "./project-plans.css";

const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function Text({ children }) {
  return splitNeeded(children).map((part, i) => (part.needed ? <span key={i} className="plan-needed">to be confirmed</span> : part.text));
}

function Measure({ kind, label, text }) {
  const [main, note] = splitNote(text);
  return (
    <div className={`plan-${kind}`}>
      <dt>{label}</dt>
      <dd><Text>{main}</Text>{note && <small><Text>{note}</Text></small>}</dd>
    </div>
  );
}

function Objective({ objective }) {
  return (
    <li>
      <p className="plan-line"><span className="plan-id">{objective.id}</span><strong><Text>{objective.statement}</Text></strong></p>
      <dl>
        <Measure kind="now" label="Now" text={objective.baseline} />
        <Measure kind="goal" label="Goal" text={objective.target} />
      </dl>
      {objective.indicator && <p className="plan-small"><b>Measured by:</b> <Text>{objective.indicator}</Text></p>}
      {objective.verification && <p className="plan-small"><b>Checked by:</b> <Text>{objective.verification}</Text></p>}
    </li>
  );
}

// The work packages as bars over the project's months, with a mark where a deliverable is
// due and a dashed line at each checkpoint.
function Timeline({ plan }) {
  const at = (month) => `${(month / plan.months) * 100}%`;
  const years = Array.from({ length: Math.ceil(plan.months / 12) }, (_, i) => i);
  const anyDue = plan.workPackages.some((wp) => wp.deliverables.some((d) => d.due.length > 0));
  return (
    <>
      <div className="plan-timeline" role="img" aria-label={`Timeline: ${plan.workPackages.map((wp) => `${wp.title}, ${monthRange(wp.start, wp.end).toLowerCase()}`).join("; ")}`}>
        <div className="plan-years">{years.map((y) => <span key={y} style={{ left: at(y * 12) }}>Year {y + 1}</span>)}</div>
        <div className="plan-names">{plan.workPackages.map((wp) => <p key={wp.id} title={wp.title}><span className="plan-id">{wp.id}</span>{wp.title}</p>)}</div>
        <div className="plan-chart">
          {years.filter((y) => y % 2 === 0).map((y) => <span key={y} className="plan-band" style={{ left: at(y * 12), width: at(Math.min(12, plan.months - y * 12)) }} />)}
          {plan.checkpoints.map((m) => <span key={m.id} className="plan-rule" style={{ left: at(m.month - 0.5) }} />)}
          {plan.workPackages.map((wp) => (
            <div key={wp.id} className="plan-row">
              <span className="plan-bar" style={{ left: at(wp.start - 1), width: at(wp.end - wp.start + 1) }} />
              {wp.deliverables.flatMap((d) => d.due.map((month) => <span key={`${d.id}-${month}`} className="plan-due" style={{ left: at(month - 0.5) }} title={`${d.id} ${d.title}, month ${month}`} />))}
            </div>
          ))}
        </div>
        <div className="plan-tags">{plan.checkpoints.map((m) => <span key={m.id} style={{ left: at(m.month - 0.5) }} title={`${m.title}, month ${m.month}`}>{m.id}</span>)}</div>
      </div>
      <p className="plan-key" aria-hidden="true">
        <span><i className="plan-bar" />Work package</span>
        {anyDue && <span><i className="plan-due" />Deliverable due</span>}
        {plan.checkpoints.length > 0 && <span><i className="plan-rule" />Checkpoint</span>}
      </p>
    </>
  );
}

function WorkPackage({ wp }) {
  return (
    <li>
      <p className="plan-line">
        <span className="plan-id">{wp.id}</span>
        <strong><Text>{wp.title}</Text></strong>
        <span className="plan-when">{monthRange(wp.start, wp.end)}{wp.serves.length > 0 && ` · Serves ${wp.serves.join(", ")}`}</span>
      </p>
      <p><Text>{wp.summary}</Text></p>
      <ul className="plan-deliverables">
        {wp.deliverables.map((d) => (
          <li key={d.id}>
            <p className="plan-line">
              <span className="plan-id">{d.id}</span>
              <strong><Text>{d.title}</Text></strong>
              <span className="plan-when">{d.due.length > 0 ? d.due.map((month) => `Month ${month}`).join(", ") : "Ongoing"}</span>
            </p>
            <p><Text>{d.what}</Text></p>
            {d.test && <p className="plan-small"><b>Done when:</b> <Text>{d.test}</Text></p>}
          </li>
        ))}
      </ul>
    </li>
  );
}

function Plan({ plan }) {
  const deliverables = plan.workPackages.reduce((sum, wp) => sum + wp.deliverables.length, 0);
  return (
    <details className="plan" id={`plan-${plan.slug}`}>
      <summary>
        <span className="plan-title">{plan.title}</span>
        <span className="plan-aim"><Text>{plan.aim}</Text></span>
        <span className="plan-size">{count(plan.months, "month")} · {count(plan.workPackages.length, "work package")} · {count(deliverables, "deliverable")}</span>
        <svg viewBox="0 0 12 12" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
      </summary>
      <div className="plan-body">
        {plan.objectives.length > 0 && (
          <section>
            <h5>What will change</h5>
            <ul className="plan-objectives">{plan.objectives.map((o) => <Objective key={o.id} objective={o} />)}</ul>
          </section>
        )}
        {plan.workPackages.length > 0 && (
          <>
            <section><h5>Timeline</h5><Timeline plan={plan} /></section>
            <section>
              <h5>What we will do</h5>
              <ul className="plan-packages">{plan.workPackages.map((wp) => <WorkPackage key={wp.id} wp={wp} />)}</ul>
            </section>
          </>
        )}
        {plan.checkpoints.length > 0 && (
          <section>
            <h5>Checkpoints</h5>
            <ol className="plan-packages">
              {plan.checkpoints.map((m) => (
                <li key={m.id}>
                  <p className="plan-line"><span className="plan-id">{m.id}</span><strong><Text>{m.title}</Text></strong><span className="plan-when">Month {m.month}</span></p>
                  <p><Text>{m.test}</Text></p>
                  {m.requires.length > 0 && <p className="plan-small"><b>Needs:</b> {m.requires.join(", ")}</p>}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </details>
  );
}

export default function ProjectPlans({ plans }) {
  return <div className="plans">{plans.map((plan) => <Plan key={plan.slug} plan={readPlan(plan)} />)}</div>;
}
