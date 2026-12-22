import PageShell from "../../site/PageShell.jsx";
import { Section, LinkList } from "../../ui/prose.jsx";
import { labProjects } from "../../site/site.js";

// The Lab: experimental projects run by members of the community, kept apart from
// Physlib and PhyslibAlpha. To list a project, add it to `labProjects` in site.js (which
// also puts it in the menu and footer) and give it a note here.
// The notes say whom each project is for, in the words Joseph Tooby-Smith gave on Zulip.
const notes = {
  frontier: "Help form the best system (e.g. hooks, AI workflows, review systems) possible to create a library of physics with formalization at its heart at a large scale, with the use of answering questions in physics in a way which satisfies humans.",
  arena: "Use the PhyslibFrontier project to actually answer questions in physics and help guide the autoformalization process to push towards answering those questions.",
};
const projects = labProjects.map(({ id, label, href }) => ({ id, title: label, note: notes[id], href, external: true }));

export default function LabPage() {
  return (
    <PageShell title="Physlib Lab" intro="Experimental projects from the Physlib community.">
      <Section id="projects" title="Projects" intro="The projects listed here are community experiments. They are separate from Physlib and PhyslibAlpha: each is run by its own contributors, and none of them is part of the reviewed library.">
        <LinkList items={projects} />
      </Section>
    </PageShell>
  );
}
