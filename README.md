# physlib-web-demo

A prototype of a new website for [Physlib](https://physlib.io), the library of formalized
physics in Lean 4. It is a demonstration, not the official Physlib site.

It is a React site (plain JSX) built with Vite, with a stylesheet per feature on shared design tokens, pnpm,
`node --test` for unit tests and Playwright for browser tests.

## Layout

- `src/features/<feature>`: everything one part of the site needs, side by side: its
  pages (`*Page.jsx`), the components and logic only it uses, its stylesheet and its unit
  tests (`*.test.js`). For example `src/features/api-maps` or `src/features/tasks`.
- `src/site`: what every page shares: the navigation bar, footer and page frame
  (`PageShell`), `site.js` (addresses, the menus and the `to()` link helper) and
  `pages.js`, the list of every page.
- `src/ui`: small pieces used by many features: `prose.jsx`, `Guide.jsx`, `ButtonIcon.jsx`.
- `src/styles`: the stylesheets every page loads. `tokens.css` holds the design tokens
  (see below), `base.css` the resets, `site.css` the navigation, footer and prose, and
  `bands.css` the full-width band layout of the home, About and Team pages.
- `src/data`: content imported from the Physlib website, bundled into the pages that use
  it. `public/data` holds the two large files the Globe fetches instead.
- `public`: files served as they are (fonts, images, data).
- `build`: the Vite plugins behind `vite.config.js`: page HTML and clean addresses
  (`pages.js`), the API documentation (`docs.js`). `arena.js` is not in use (see Deployment).
- `functions`: what runs on the host (see Deployment).
- `tests/e2e`: the browser tests. `scripts`: the data import. `integrations`: the feedback
  form's upload script.

A file that holds a component is named for it (`TodoItem.jsx`); any other module is in
camelCase (`findTasks.js`); a stylesheet is named for its page (`pr-tracker.css`).

## Development

```sh
pnpm install
pnpm refresh-data   # optional: the newest generated data, from the data branch
pnpm dev
```

Open <http://localhost:5173>.

```sh
pnpm build        # production build in dist/
pnpm test:unit    # the *.test.js files beside the code they test
pnpm exec playwright install chromium firefox webkit   # once
pnpm test:e2e
```

## Adding a page

Write the component in the feature it belongs to (or a new folder under `src/features`)
and add a line for it to `src/site/pages.js`:

```js
{ address: "getting-started", title: "Getting Started · Physlib", file: "features/guides/GettingStartedPage.jsx" },
```

There are no HTML files to write: the one each page needs is made from that list when
the site is built or served.

A content page is a `PageShell` (navigation, title, footer) around content built from
the pieces in `src/ui/prose.jsx`: `Prose` for running text, `Section`, `ButtonLink`,
`CodeBlock`, `Note`, `LinkList` and `Markdown`. `src/features/guides/FaqPage.jsx` is the
pattern to copy.

Link to other pages with `to("/address")` from `src/site/site.js`. It gives the local
address when the page exists here and the physlib.io address when it has not been
brought over yet, so links never break while pages are being moved across.

## Design tokens

`src/styles/tokens.css` defines the values every stylesheet draws on, as CSS variables:

- colour: surfaces and text (`--paper`, `--ink`, `--muted`, `--line`, `--slate`, ...),
  the blues, the status colours (`--success`, `--warning`, `--danger`) and translucent
  washes (`--wash-1` to `--wash-3`)
- type: the three faces, text sizes `--text-2xs` to `--text-2xl`, heading sizes
  `--title-xs` to `--title-xl`, weights and letter spacing
  Headings that name something (a page, section, sub-heading, card, person) use the
  serif through the `--font-title-*` tokens, at regular weight; smaller labels and rows
  use the sans.
- shape: corners `--radius-sm` to `--radius-xl`, `--radius-pill`; shadows `--shadow-sm`
  to `--shadow-lg`
- motion (`--fast`, `--slow`, `--ease-out`) and spacing (`--space-1` to `--space-9`)

A page's stylesheet uses these rather than writing a new colour, size or radius. A
value that is truly particular to one feature is declared once, as a variable at the
top of that feature's stylesheet, with a comment saying what it is for.

## Content and data

The content data (news, maintainers, sponsors, references, monthly updates and so on) is in
`src/data` as JSON. The hand-written part is edited in `pipeline/data`; the rest is generated
from the Physlib library by the workflows described in `pipeline/README.md`. `pnpm
refresh-data` brings both in (it runs `scripts/import-data.mjs`, which can also import any
folder laid out like `pipeline/`: `pnpm import-data <folder>`).

## Redline

Every page is also served under `/redline` (`/redline` is the home page, `/redline/about`
the About page, and so on). There a page marks how its wording differs from the same page
of physlib.io, and its links stay under `/redline`. `/redline/changes` lists the pages
that differ. Its data is `src/data/redline.json`; to make it again, with the site
running (`pnpm dev`):

```sh
pnpm redline http://localhost:5173
```

## Deployment

**physlib-web**, a Hetzner Cloud server in Helsinki, serves physlib.io: Caddy serves the
built site and the API docs, and a small Node service answers the JSON API. Everything it
serves is built by this repository's workflows from leanprover-community/physlib.

- **The site** (`deploy.yml`): on every push to `main`, whenever new data is saved, and by
  hand from the Actions tab. It takes the generated data from the `data` branch
  (`scripts/refresh-data.sh`), tests, builds and uploads. If the new data fails the tests
  (say, Physlib renamed a module a premade view names), it deploys with the data committed
  here instead and marks the run with a warning. The server switches to the new version at
  once and keeps the last five.
- **The API** (`server/api.mjs`): `/api/tasks` and `/api/api-map`, which the Physlib Arena
  reads. `deploy.yml` uploads it and restarts it.
- **The API documentation** (`docs.yml`, daily): builds `/docs` with doc-gen4, gives it the
  site's frame (`scripts/style-docs.cjs`) and uploads it, with `/InformalGraph.html` and
  `/Stats.html`. It also saves the Lean TODO list to the `data` branch.
- **The data** (`data.yml` daily, `monthly.yml` monthly): the API maps, the Globe, growth,
  references, the import graph and the monthly updates, saved to the `data` branch. See
  `pipeline/README.md`; the hand-written content is in `pipeline/data`.

`src/data`, `public/data`, `public/monthly-updates` and `public/my_graph.dot` hold a copy of
that data for working locally; `pnpm refresh-data` updates them from the `data` branch and
redraws the dependency overviews in `public/graph-assets` (`scripts/build-overviews.mjs`).

The workflows need the repository secrets `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` and
`DEPLOY_HOST`. The deploy key can only run the server's receive command
(`/usr/local/bin/physlib-web-receive`), which unpacks an upload and switches to it.
`functions/` is what Cloudflare Pages ran for `/docs` before; the server does not use it.

The Physlib Arena is to have a site of its own (arena.physlib.io), so its pages are no
longer served here. Their code is still in `src/features/arena` and `build/arena.js`,
unused, until it is moved to PhyslibFrontier-meta.

## License

The code is under the Apache License 2.0 (see `LICENSE`), as Physlib is. The Geist typeface is under the SIL Open
Font License (`public/fonts/OFL.txt`), and the libraries in `public/graph-assets` keep
their own licenses.
