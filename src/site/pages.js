// Every page of the site: its address, the title on its browser tab, and what draws it.
// To add a page, write its component and add a line here.
//   address  where it is served: "about" is /about (and "index" is the home page)
//   title    the whole title of the tab
//   file     the component that draws it, from src/
// The HTML file each page needs is written from this list when the site is built or
// served (see build/pages.js); none is kept in the repository.
export default [
  { address: "index", title: "Physlib: digitalizing physics in Lean 4", file: "features/home/HomePage.jsx" },
  { address: "about", title: "About · Physlib", file: "features/about/AboutPage.jsx" },
  { address: "ai-guidelines", title: "AI Guidelines · Physlib", file: "features/ai-resources/AiGuidelinesPage.jsx" },
  { address: "ai-resources", title: "AI Resources · Physlib", file: "features/ai-resources/AiResourcesPage.jsx" },
  { address: "api-maps", title: "API Maps · Physlib", file: "features/api-maps/ApiMapsPage.jsx" },
  { address: "api-tracker", title: "The Physlib Globe · Physlib", file: "features/api-maps/ApiTrackerPage.jsx" },
  { address: "dependencies", title: "Dependency Graphs · Physlib", file: "features/dependencies/DependenciesPage.jsx" },
  { address: "docs-header", title: "Physlib navigation", file: "site/DocsHeaderPage.jsx" },
  { address: "documentation-guide", title: "Documentation Guide · Physlib", file: "features/guides/DocumentationGuidePage.jsx" },
  { address: "documentation-tracker", title: "Documentation Tracker · Physlib", file: "features/tasks/DocumentationTrackerPage.jsx" },
  { address: "faq", title: "Contributor FAQ · Physlib", file: "features/guides/FaqPage.jsx" },
  { address: "feedback", title: "Feedback · Physlib", file: "features/feedback/FeedbackPage.jsx" },
  { address: "get-involved", title: "Ways to Contribute · Physlib", file: "features/guides/GetInvolvedPage.jsx" },
  { address: "getting-started", title: "Getting Started · Physlib", file: "features/guides/GettingStartedPage.jsx" },
  { address: "gh-guide", title: "GitHub Guide · Physlib", file: "features/guides/GhGuidePage.jsx" },
  { address: "globe", title: "The Physlib Globe", file: "features/globe/GlobePage.jsx" },
  { address: "lab", title: "Lab · Physlib", file: "features/lab/LabPage.jsx" },
  { address: "maintainers", title: "Maintainers · Physlib", file: "features/team/MaintainersPage.jsx" },
  { address: "monthly-updates", title: "Monthly Updates · Physlib", file: "features/news/MonthlyUpdatesPage.jsx" },
  { address: "news", title: "News · Physlib", file: "features/news/NewsPage.jsx" },
  { address: "physlib-ai-tools", title: "Physlib AI Tools · Physlib", file: "features/ai-resources/PhyslibAiToolsPage.jsx" },
  { address: "pr-tracker", title: "PR Queue · Physlib", file: "features/pr-tracker/PrTrackerPage.jsx" },
  { address: "priorities", title: "Project Priorities · Physlib", file: "features/support/PrioritiesPage.jsx" },
  { address: "project-ideas", title: "Project Ideas · Physlib", file: "features/project-ideas/ProjectIdeasPage.jsx" },
  { address: "redline-changes", title: "Redline · Physlib", file: "features/redline/RedlinePage.jsx" },
  { address: "references", title: "References · Physlib", file: "features/references/ReferencesPage.jsx" },
  { address: "search", title: "Search · Physlib", file: "features/search/SearchPage.jsx" },
  { address: "sponsors", title: "Sponsors · Physlib", file: "features/support/SponsorsPage.jsx" },
  { address: "tasks", title: "Find a Task · Physlib", file: "features/tasks/TasksPage.jsx" },
  { address: "team", title: "Team · Physlib", file: "features/team/TeamPage.jsx" },
  { address: "todo", title: "TODO List · Physlib", file: "features/tasks/TodoPage.jsx" },
  { address: "useful-resources", title: "Useful Resources · Physlib", file: "features/guides/UsefulResourcesPage.jsx" },
  { address: "writing-results", title: "Writing Results · Physlib", file: "features/guides/WritingResultsPage.jsx" },
  { address: "404", title: "Page not found · Physlib web demo", file: "site/NotFoundPage.jsx" },
];
