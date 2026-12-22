// The About page's content. The wording is physlib.io's own and is kept as it
// was written.
import { newTab, to } from "../../site/site.js";
import ButtonIcon from "../../ui/ButtonIcon.jsx";
import AboutGraphic from "./AboutGraphic.jsx";

const description = "An open-source community project to digitalize results from physics into Lean 4.";

const missionStatement = "Create a library of digitalized physics results in Lean 4 which is useful to the broad physics community.";

// Each aim: a word or two that names it, then the statement itself.
const visionPoints = [
  ["Comprehensive", "Comprehensive repository of fundamental physics definitions, theorems, and calculations."],
  ["Connected", "Interface between experimental data, simulations, and formal theoretical frameworks."],
  ["Documented", "Extensive, physics-focused documentation to support adoption."],
  ["Accessible", "Accessible to physicists at all levels — especially those new to formal methods."],
  ["Intuitive", "An intuitive setup that aligns with how physicists think and work."],
  ["Collaborative", "A large, active team with the potential for high-energy-physics-style collaborations."],
];

const values = [
  {
    title: "Welcoming",
    body: "Contributors of all academic backgrounds and experience levels are valued, supported, and empowered to make meaningful contributions.",
  },
  {
    title: "Open & Transparent",
    body: "Physlib is openly accessible, freely available, and developed with full transparency for the benefit of both the physics and Lean communities, and their downstream users.",
  },
  {
    title: "Accessible & Practical",
    body: "Designed to be intuitive and well-documented, directly useful to physicists regardless of their familiarity with formal methods.",
  },
];

const audiences = [
  {
    title: "Researchers & Students",
    items: [
      "Students in physics, mathematics, or computer science",
      "Research physicists formalizing theoretical results",
      "AI researchers verifying mathematical theorems",
      "Educators creating novel teaching approaches",
    ],
  },
  {
    title: "Companies & Labs",
    items: [
      "Companies leveraging AI for formal reasoning at scale",
      "Labs proving correctness of physical processes",
      "Teams building verified simulation frameworks",
      "Practitioners ensuring theoretical soundness of models",
    ],
  },
];

const impacts = [
  "Make it easier to find and reference existing results across physics.",
  "Enable AI and machine learning to automate discovery of new results.",
  "Check papers and results for mathematical correctness automatically.",
  "Create new avenues through which physics can be taught and explored.",
  "Open new interfaces between theory and computation and simulation.",
  "Build a shared, standardized foundation for the whole physics community.",
];

const paper = { label: "arXiv:2405.08863", href: "https://inspirehep.net/literature/2787050" };

function Aims() {
  return (
    <dl className="about-values">
      {visionPoints.map(([name, point]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{point}</dd>
        </div>
      ))}
    </dl>
  );
}

function Values() {
  return (
    <dl className="about-values">
      {values.map((value) => (
        <div key={value.title}>
          <dt>{value.title}</dt>
          <dd>{value.body}</dd>
        </div>
      ))}
    </dl>
  );
}

function Beneficiaries() {
  return (
    <div className="about-audiences">
      {audiences.map((audience, a) => (
        <div key={a}>
          <h3>{audience.title}</h3>
          <ul>
            {audience.items.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Impacts() {
  return (
    <ul className="about-impacts">
      {impacts.map((impact, i) => <li key={i}><span>{impact}</span></li>)}
    </ul>
  );
}

// The parts of the page, in order, each a band of its own as the home page's
// sections are. Each id is the address physlib.io gives that part.
//   colour  the band's background: white, pale (blue) or deep (blue), from the
//           blues of the home page's libraries diagram
const sections = [
  { id: "mission", label: "Mission", tagline: missionStatement, content: <Aims />, colour: "white" },
  { id: "values", label: "Values", tagline: "Built on principles.", content: <Values />, colour: "pale" },
  { id: "beneficiaries", label: "Beneficiaries", tagline: "For physicists and formal-methods researchers in academia, non-profits, and industry.", content: <Beneficiaries />, colour: "deep" },
  { id: "impact", label: "Impact", tagline: "Why formalize physics?", content: <Impacts />, colour: "white", onward: true },
];

// The other pages under About.
const subpages = [
  { label: "Team", href: to("/team") },
  { label: "Feedback", href: to("/feedback") },
];

// The ways on from the page: a button for each of the other pages under About,
// and under them the paper, as an underlined link because it is a reference and
// not a page of the site. Shown under the introduction and again at the end.
function Onward({ end = false }) {
  return (
    <nav aria-label={end ? "More about Physlib" : "About Physlib"} className={`about-subpages${end ? " about-subpages-end" : ""}`}>
      {subpages.map((page) => (
        <a key={page.href} className="bb-more" href={page.href}>
          {page.label} <ButtonIcon name="arrow" />
        </a>
      ))}
      <a className="about-subpages-paper" href={paper.href} {...newTab}>
        Read the paper {paper.label} <ButtonIcon name="arrow" />
      </a>
    </nav>
  );
}

// The page's opening band and then one band per section, each its own colour.
export default function AboutContent() {
  return (
    <>
      <section className="theme-light about-opening" data-tone="light">
        <div className="wrap">
          <div className="about-opening-grid">
            <header>
              <h1>About Physlib</h1>
              <p className="about-opening-intro">
                {description}
              </p>
              <Onward />
            </header>
          </div>
        </div>
      </section>

      {sections.map((section, index) => (
        <section
          key={section.id}
          id={section.id}
          aria-labelledby={`${section.id}-title`}
          className={`theme-${section.colour === "deep" ? "dark" : "white"} bb-band about-band about-band-${section.colour}`}
          data-tone={section.colour === "deep" ? "dark" : "light"}
        >
          <div className="wrap">
            {/* The heading on the left, and the section's drawing on the right. */}
            <div className="about-head">
              <div className="bb-band-head">
                <h2 id={`${section.id}-title`}>{section.label}</h2>
                <p>{section.tagline}</p>
              </div>
              <AboutGraphic kind={section.id} />
            </div>
            {section.content}
            {section.onward && <Onward end />}
          </div>
        </section>
      ))}
    </>
  );
}
