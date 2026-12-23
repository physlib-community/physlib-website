// The project plans on the Project Priorities page: a timeline of all of them, one card
// each, and below them what each person would work on. A closed card says what the project is for, why it matters, its main target, and
// what it needs. Opened, it is a summary of a screen or two: the objectives with their
// targets, the work packages as rows, the milestones, the team and the risks. How an
// objective is measured, what a work package delivers and what happens if a milestone is
// missed open in place. Every word of a plan comes from its YAML file (see
// projectPlans.js). Each card has an address of its own, "#plan-<slug>", which opens it.
// Styled by project-plans.css.
import { createContext, useContext, useEffect, useState } from "react";
import { readPlan, inOrder, monthRange, splitSentence, splitText, postsText, costText, shareText } from "./projectPlans.js";
import { projectRow, workRows, timelineSvg } from "./projectTimeline.js";
import { peopleSvg } from "./peopleTimeline.js";
import "./project-plans.css";

const PlanContext = createContext(null);
const anchor = (plan, id) => `plan-${plan.slug}-${id.toLowerCase().replace(".", "-")}`;

// Goes to a card or a part of one, opening it and whatever it is folded inside.
function open(id, block = "center") {
  const target = document.getElementById(id);
  if (!target) return false;
  for (let el = target; el; el = el.parentElement) if (el.tagName === "DETAILS") el.open = true;
  target.scrollIntoView({ block });
  return true;
}

// For a link to a part of a plan, or a timeline full of them.
function follow(event) {
  const id = event.target.closest('a[href^="#plan-"]')?.getAttribute("href").slice(1);
  if (id && open(id, event.currentTarget.dataset.block)) event.preventDefault();
}

// Plan text. What is not settled yet is marked, and a code such as "D2.1" is
// replaced by the name of the part it stands for, as a link to it.
function Text({ children }) {
  const plan = useContext(PlanContext);
  return splitText(children, plan.names).map((part, i) => {
    if (part.needed) return <span key={i} className="plan-needed">to be confirmed</span>;
    if (part.ref) return <a key={i} href={`#${anchor(plan, part.ref)}`} onClick={follow}>{plan.names[part.ref]}</a>;
    return part.text;
  });
}

function Chevron() {
  return <svg className="plan-chevron" viewBox="0 0 12 12" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>;
}

// The term a funder looks for, with the question it answers beside it.
function Part({ term, question, children }) {
  return (
    <section>
      <h5>{term} <span>{question}</span></h5>
      {children}
    </section>
  );
}

function Objective({ objective }) {
  const plan = useContext(PlanContext);
  const [statement, statementMore] = splitSentence(objective.statement);
  const [target, targetMore] = splitSentence(objective.target);
  const [now, nowMore] = splitSentence(objective.baseline);
  const details = [["What is counted", objective.indicator], ["The target", targetMore], ["Where it stands now", nowMore], ["How anyone can check", objective.verification]].filter(([, text]) => text);
  return (
    <li id={anchor(plan, objective.id)}>
      <p className="plan-item"><Text>{statement}</Text></p>
      {statementMore && <p><Text>{statementMore}</Text></p>}
      <dl className="plan-figures">
        <div><dt>Now</dt><dd><Text>{now}</Text></dd></div>
        <div><dt>Target</dt><dd><Text>{target}</Text></dd></div>
      </dl>
      {details.length > 0 && (
        <details className="plan-more">
          <summary>How this is measured<Chevron /></summary>
          <dl>{details.map(([label, text]) => <div key={label}><dt>{label}</dt><dd><Text>{text}</Text></dd></div>)}</dl>
        </details>
      )}
    </li>
  );
}

// A chart, drawn for a wide window and for a phone; the stylesheet shows one of them.
function Chart({ draw }) {
  return [["wide", 760], ["narrow", 330]].map(([name, width]) => (
    <div key={name} className={`plan-timeline plan-timeline-${name}`} onClick={follow} data-block="start" dangerouslySetInnerHTML={{ __html: draw(width) }} />
  ));
}

const Timeline = ({ rows, ...options }) => <Chart draw={(width) => timelineSvg(rows, { width, ...options })} />;

// One row, which opens to what the work delivers.
function WorkPackage({ wp }) {
  const plan = useContext(PlanContext);
  const [summary, summaryMore] = splitSentence(wp.summary);
  const made = wp.deliverables.length;
  return (
    <li id={anchor(plan, wp.id)}>
      <details>
        <summary>
          <span className="plan-row-head"><span className="plan-item">{wp.title}</span><span className="plan-meta">{monthRange(wp.start, wp.end)}</span></span>
          <span className="plan-text"><Text>{summary}</Text></span>
          <span className="plan-open">{made} deliverable{made === 1 ? "" : "s"}<Chevron /></span>
        </summary>
        <div className="plan-inside">
          {summaryMore && <p><Text>{summaryMore}</Text></p>}
          {wp.people.length > 0 && <p className="plan-meta"><b>Who:</b> {wp.people.map((role) => (role === wp.lead && wp.people.length > 1 ? `${role} (lead)` : role)).join(", ")}</p>}
          <ul>
            {wp.deliverables.map((d) => (
              <li key={d.id} id={anchor(plan, d.id)}>
                <p className="plan-row-head"><span className="plan-item">{d.title}</span><span className="plan-meta">{d.due.length > 1 ? `Months ${d.due.join(", ")}` : `By month ${d.due[0]}`}{d.who && ` · ${d.who}`}</span></p>
                <p><Text>{d.what}</Text></p>
                {d.test && <p className="plan-meta"><b>Done when:</b> <Text>{d.test}</Text></p>}
              </li>
            ))}
          </ul>
        </div>
      </details>
    </li>
  );
}

function Milestone({ milestone }) {
  const plan = useContext(PlanContext);
  return (
    <li id={anchor(plan, milestone.id)}>
      <p className="plan-month">Month <b>{milestone.month}</b></p>
      <div>
        <p className="plan-item">{milestone.title}</p>
        <p><Text>{milestone.test}</Text></p>
        {milestone.missed.length > 0 && (
          <details className="plan-more">
            <summary>If we miss this<Chevron /></summary>
            <dl>{milestone.missed.map(({ when, text }) => <div key={when}>{when && <dt>{when}</dt>}<dd><Text>{text}</Text></dd></div>)}</dl>
          </details>
        )}
      </div>
    </li>
  );
}

// What the plan relies on, and what happens if it turns out not to hold.
function Risk({ risk }) {
  const plan = useContext(PlanContext);
  return (
    <li id={anchor(plan, risk.id)}>
      <details>
        <summary>
          <span className="plan-text"><Text>{risk.statement}</Text></span>
          <span className="plan-open">If this is not the case<Chevron /></span>
        </summary>
        <dl className="plan-inside">
          <div><dt>What would happen</dt><dd><Text>{risk.if_false}</Text></dd></div>
          <div><dt>What we would do</dt><dd><Text>{risk.fallback}</Text></dd></div>
        </dl>
      </details>
    </li>
  );
}

// A project's cost, and how it is worked out, which opens in place: a line for each person,
// then one for each event with the numbers that make up its cost. A phone shows an event's
// numbers as a line of text, with the word in `data-unit` after each.
function Costs({ plan }) {
  const { post, events, ...total } = plan.budget;
  const repeats = events.some((event) => event.times > 1);
  // How many columns there are between a line's name and its cost.
  const between = events.length === 0 ? 1 : repeats ? 5 : 4;
  return (
    <>
      <p className="plan-cost"><b className="plan-item">{costText(total)}</b> for {postsText(plan.posts)} over {plan.months} months{events.length > 0 && ", and events"}.</p>
      <details className="plan-more">
        <summary>How the cost is worked out<Chevron /></summary>
        <p className="plan-meta">A full-time post over {plan.months} months costs {costText(post)}.</p>
        <table className="plan-costs" aria-label="How the cost is worked out">
          <tbody>
            <tr className="plan-costs-head"><th scope="col">Person</th><th scope="col" colSpan={between} className="plan-costs-note">Time on this project</th><th scope="col">Cost</th></tr>
            {plan.team.map(({ role, share }) => (
              <tr key={role}><th scope="row">{role}</th><td colSpan={between} className="plan-costs-note">{shareText(share)}</td><td>{costText({ low: share * post.low, high: share * post.high })}</td></tr>
            ))}
          </tbody>
          {events.length > 0 && (
            <tbody>
              <tr className="plan-costs-head">
                <th scope="col">Event</th>{repeats && <th scope="col">Times held</th>}<th scope="col">People</th><th scope="col">Days</th><th scope="col">Travel each</th><th scope="col">Each per day</th><th scope="col">Cost</th>
              </tr>
              {events.map((event) => (
                <tr key={event.what}>
                  <th scope="row">{event.what}</th>
                  {repeats && <td data-unit={event.times === 1 ? "time" : "times"}>{event.times}</td>}
                  <td data-unit="people">{event.people}</td>
                  <td data-unit={event.days === 1 ? "day" : "days"}>{event.days}</td>
                  <td data-unit="travel each">{costText(event.travel)}</td>
                  <td data-unit="each per day">{costText(event.perDay)}</td>
                  <td>{costText(event.cost)}</td>
                </tr>
              ))}
            </tbody>
          )}
          <tfoot><tr><th scope="row">Total</th><td colSpan={between} /><td>{costText(total)}</td></tr></tfoot>
        </table>
      </details>
    </>
  );
}

// Copies the address that opens this card. Where the browser refuses, the address is put in
// its address bar instead.
function CopyLink({ id }) {
  const [said, setSaid] = useState("");
  const say = (text) => {
    setSaid(text);
    setTimeout(() => setSaid(""), 2500);
  };
  const copy = async () => {
    const url = `${location.origin}${location.pathname}#${id}`;
    try {
      await navigator.clipboard.writeText(url);
      say("Link copied");
    } catch {
      history.replaceState(null, "", url);
      say("The link is in the address bar");
    }
  };
  return <button type="button" className="plan-copy" onClick={copy}><span aria-live="polite">{said || "Copy link to this project"}</span></button>;
}

function Plan({ plan }) {
  const id = `plan-${plan.slug}`;
  const needs = [`${plan.months} months`, plan.posts > 0 && postsText(plan.posts), plan.budget && costText(plan.budget)].filter(Boolean);
  const points = [["Why this matters", plan.why], ["Main target", plan.headline]].filter(([, text]) => text);
  return (
    <PlanContext.Provider value={plan}>
      <details className="plan" id={id}>
        <summary>
          <span className="plan-meta plan-kind"><b>Project</b>{needs.map((need) => <span key={need}>{need}</span>)}</span>
          <span className="plan-title">{plan.title}</span>
          <span className="plan-text"><Text>{plan.aim}</Text></span>
          {points.length > 0 && <span className="plan-points">{points.map(([label, text]) => <span key={label}><span className="plan-meta">{label}</span><span>{text}</span></span>)}</span>}
          <Chevron />
        </summary>
        <div className="plan-body">
          <Part term="Objectives" question="What will change">
            <ul className="plan-objectives">{plan.objectives.map((o) => <Objective key={o.id} objective={o} />)}</ul>
          </Part>
          <Part term="Work packages" question="What we will do">
            <Timeline label={`When the work of ${plan.title} happens, and who does it`} rows={[...workRows({ ...plan, offset: 0 }), { title: "Milestones", milestones: plan.checkpoints }]} guides={plan.checkpoints.map((m) => m.month)} />
            <ul className="plan-work">{plan.workPackages.map((wp) => <WorkPackage key={wp.id} wp={wp} />)}</ul>
          </Part>
          <Part term="Milestones" question="How we will know it is on track">
            <ol className="plan-milestones">{plan.checkpoints.map((m) => <Milestone key={m.id} milestone={m} />)}</ol>
          </Part>
          {plan.team.length > 0 && (
            <Part term="Team and cost" question="Who does the work">
              <dl className="plan-team">{plan.team.map(({ role, share, does }) => <div key={role}><dt>{role}</dt><dd>{does}</dd><dd className="plan-meta">{shareText(share)}</dd></div>)}</dl>
              {plan.budget && <Costs plan={plan} />}
            </Part>
          )}
          {plan.risks.length > 0 && (
            <Part term="Risks" question="What the plan relies on">
              <ul className="plan-work">{plan.risks.map((risk) => <Risk key={risk.id} risk={risk} />)}</ul>
            </Part>
          )}
          <CopyLink id={id} />
        </div>
      </details>
    </PlanContext.Provider>
  );
}

// The whole team's work, over every project. It is set on the page and not in a card, since
// it is not a project of its own.
function People({ plans }) {
  if (plans.every((plan) => plan.team.length === 0)) return null;
  return (
    <details className="plan-people" id="plan-people">
      <summary><h5>What each person works on</h5><span className="plan-open">Across all the projects<Chevron /></span></summary>
      <p>How the team would share the work, if all the projects go ahead. The thicker a colour, the more of that person&apos;s time the project takes.</p>
      <Chart draw={(width) => peopleSvg(plans, { width })} />
    </details>
  );
}

export default function ProjectPlans({ plans }) {
  const read = inOrder(plans).map(readPlan);
  // The page's address can name a card, or a part of one, when it loads and as it changes.
  useEffect(() => {
    const arrive = () => location.hash.startsWith("#plan-") && open(location.hash.slice(1), "start");
    arrive();
    window.addEventListener("hashchange", arrive);
    return () => window.removeEventListener("hashchange", arrive);
  }, []);
  return (
    <div className="plans">
      <figure className="plan-overview">
        <h5>When each project runs</h5>
        <Timeline ground="--paper" rows={read.map(projectRow)} label="When each project runs, with its milestones" />
        <figcaption>Each diamond is a milestone, with its month below it. Choose a project to open its plan.</figcaption>
      </figure>
      {read.map((plan) => <Plan key={plan.slug} plan={plan} />)}
      <People plans={read} />
    </div>
  );
}
