// The pages of the site, as Vite needs them: an HTML file for each to start from, and
// addresses without ".html".
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import pageList from "../src/site/pages.js";

const root = resolve(import.meta.dirname, "..");
const middleware = (name, route) => ({ name, configureServer: (server) => void server.middlewares.use(route), configurePreviewServer: (server) => void server.middlewares.use(route) });

// Each page needs an HTML file for Vite to start from. They are all alike, so none is
// kept in the repository: they are written here, from the list in src/site/pages.js,
// into the folder .pages (which git ignores) whenever the site is built or served.
const shells = resolve(root, ".pages");
const shell = ({ title, file, serif = true }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <meta name="robots" content="noindex" />
    <link rel="icon" href="/favicon.ico" sizes="32x32" />
    <link rel="icon" type="image/svg+xml" href="/icon.svg" media="(prefers-color-scheme: light)" />
    <link rel="icon" type="image/svg+xml" href="/physlib-icon-dark.svg" media="(prefers-color-scheme: dark)" />
    <link rel="preload" href="/fonts/geist-latin.woff2" as="font" type="font/woff2" crossorigin />${serif ? `
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=STIX+Two+Text:ital,wght@0,400;1,400&display=swap" />` : ""}
  </head>
  <body>
    <div id="root"></div>
    <script type="module">
      import { mount } from "/src/site/mount.jsx";
      import Page from "/src/${file}";
      mount(Page);
    </script>
  </body>
</html>
`;

// Writes the HTML files and returns Vite's `build.rollupOptions.input`: one entry a page.
export function writePageShells() {
  rmSync(shells, { recursive: true, force: true });
  mkdirSync(shells);
  for (const page of pageList) writeFileSync(resolve(shells, `${page.address}.html`), shell(page));
  return Object.fromEntries(pageList.map(({ address }) => [address, resolve(shells, `${address}.html`)]));
}

export const hasPage = (address) => pageList.some((page) => page.address === address);

// The address of a page is its name alone: /getting-started, and / for the home page.
// While developing, each is served from its file in .pages; a built site has the files
// at its top level (see liftPages), where a static host finds them by the same rule.
export function cleanUrls() {
  const route = (folder) => (req, res, next) => {
    const [path, query] = req.url.split("?");
    // The page that was at /sponsor is now at /priorities (as in public/_redirects).
    if (path === "/sponsor") {
      res.statusCode = 301;
      res.setHeader("Location", `/priorities${query ? `?${query}` : ""}`);
      return res.end();
    }
    const address = path === "/" ? "index" : path.slice(1).replace(/\.html$/, "");
    if (hasPage(address)) req.url = `${folder}/${address}.html${query ? `?${query}` : ""}`;
    next();
  };
  return { name: "clean-urls", configureServer: (server) => void server.middlewares.use(route("/.pages")), configurePreviewServer: (server) => void server.middlewares.use(route("")) };
}

// Redline mode: every page is also at /redline/<its address>, where it marks how its
// wording differs from physlib.io's (see src/features/redline). /redline itself is the
// home page, and /redline/changes the list of what changed. A page tells that it is in
// the mode from its address alone, so the same HTML serves both.
const redlineName = (address) => address === "redline-changes" ? "changes" : address.replace(/^arena-/, "arena/");
export function redlineUrls() {
  const route = (req, res, next) => {
    const [path, query] = req.url.split("?");
    if (path === "/redline" || path.startsWith("/redline/")) {
      const rest = path.slice("/redline".length).replace(/\/$/, "");
      req.url = (rest === "/changes" ? "/redline-changes" : rest || "/") + (query ? `?${query}` : "");
    }
    next();
  };
  return middleware("redline-urls", route);
}

// Vite writes each page into dist/.pages, after the folder its HTML came from. This
// moves them up to the top of dist, where their addresses say they are.
export function liftPages() {
  return {
    name: "lift-pages",
    apply: "build",
    closeBundle() {
      const built = resolve(root, "dist/.pages");
      if (!existsSync(built)) return;
      for (const file of readdirSync(built)) renameSync(resolve(built, file), resolve(root, "dist", file));
      rmSync(built, { recursive: true });
      // The same pages again under /redline, where they mark their changes (see redlineUrls).
      for (const { address } of pageList) {
        const copy = resolve(root, "dist/redline", `${redlineName(address)}.html`);
        mkdirSync(resolve(copy, ".."), { recursive: true });
        copyFileSync(resolve(root, "dist", `${address}.html`), copy);
      }
    },
  };
}

export { middleware };
