// The site's map: where things are, and what the navigation and footer list.
import pages from "./pages.js";

export const site = {
  name: "Physlib",
  origin: "https://physlib.io",
  github: "https://github.com/leanprover-community/physlib",
  websiteRepo: "https://github.com/physlib-community/physlib-web-demo",
  zulip: "https://leanprover.zulipchat.com/#narrow/channel/479953-physlib",
  semanticSearch: "https://physlibsearch.net",
  contributions: "https://contributions.physlib.io",
  docs: "/docs/index.html",
};

// The Lab's projects, each with a site of its own. This one list gives both the blocks on
// the Lab page and the links under Lab in the menu and footer, so the two always agree.
export const labProjects = [
  { id: "frontier", label: "Frontier", href: "https://frontier.physlib.io" },
  { id: "arena", label: "Arena", href: "https://arena.physlib.io" },
];

// The pages written here are listed in pages.js. Pages of physlib.io that have not been
// brought over yet still link to physlib.io.
const written = new Set(pages.map((page) => page.address));

// The address to use for a page of the site, given as "/address" (with an optional
// "#part" or "?query"). Use this for every link to a page.
export function to(path) {
  // The start of a new API map is a view of the API Maps page here, not a page of its own.
  if (/^\/api-(maps|tracker)\/new\b/.test(path)) path = path.replace(/^\/api-(maps|tracker)\/new\??/, "/api-maps?new=1&").replace(/&$/, "");
  const address = path.replace(/^\//, "").split(/[#?]/)[0];
  if (!address) return path;
  return written.has(address) ? path : `${site.origin}${path}`;
}

// The attributes of a link that opens in a new tab, to spread onto the <a>.
export const newTab = { target: "_blank", rel: "noopener noreferrer" };

// The menus, in the order the audiences arrive: people learning the library, people using it,
// people working on it, people following it, then the Lab's experiments, and last
// the project itself and its funding.
// A section either lists `items`, or `groups` of items shown under their own headings.
export const navSections = [
  {
    label: "Learn",
    items: [
      { label: "Getting Started", href: to("/getting-started") },
      { label: "Writing Results", href: to("/writing-results") },
      { label: "Resources", href: to("/useful-resources") },
      { label: "FAQ", href: to("/faq") },
    ],
  },
  {
    // Keep the API reference and topic maps together after the whole-library view.
    // The names are short: the menu need not say Physlib each time.
    label: "Explore",
    items: [
      { label: "Search", href: to("/search") },
      { label: "Globe", href: to("/globe") },
      { label: "API Docs", href: site.docs },
      { label: "API Maps", href: to("/api-maps") },
      { label: "Graphs", href: to("/dependencies") },
      { label: "References", href: to("/references") },
    ],
  },
  {
    label: "Contribute",
    groups: [
      {
        label: "How to",
        items: [
          { label: "Overview", href: to("/get-involved") },
          { label: "GitHub", href: to("/gh-guide") },
          { label: "Documentation", href: to("/documentation-guide") },
          { label: "AI Resources", href: to("/ai-resources") },
          { label: "Zulip", href: site.zulip, external: true },
        ],
      },
      {
        label: "Open work",
        items: [
          { label: "Tasks", href: to("/tasks") },
          { label: "Projects", href: to("/project-ideas") },
          { label: "PR Queue", href: to("/pr-tracker") },
        ],
      },
    ],
  },
  {
    // What has happened lately, apart from the pages that describe the project.
    label: "News",
    items: [
      { label: "Monthly", href: to("/monthly-updates") },
    ],
  },
  {
    // Experimental community projects, kept apart from the library.
    // One link for each block on the Lab page, going to the same place (see labProjects).
    label: "Lab",
    items: [
      { label: "Overview", href: to("/lab") },
      ...labProjects.map(({ label, href }) => ({ label, href, external: true })),
    ],
  },
  {
    label: "About",
    items: [
      { label: "Overview", href: to("/about") },
      { label: "Team", href: to("/team") },
      { label: "Feedback", href: to("/feedback") },
    ],
  },
  {
    label: "Support",
    items: [
      { label: "Priorities", href: to("/priorities") },
      { label: "Sponsors", href: to("/sponsors") },
    ],
  },
];

// Every item of a section, grouped or not, in the order it is shown.
export const itemsOf = (section) => section.items ?? section.groups.flatMap((group) => group.items);

// Project links beside the name in the footer. PhyslibSearch and Feedback are in the
// menus now, so they are not repeated here.
export const footerLinks = [
  { label: "GitHub", href: site.github, external: true },
  { label: "Website Source", href: site.websiteRepo, external: true },
];
