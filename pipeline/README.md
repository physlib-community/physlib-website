# Data pipeline

The data behind the site that is made from [leanprover-community/physlib](https://github.com/leanprover-community/physlib)
rather than written by hand: the API maps, the Globe, growth, references, the import graph,
the Lean TODO list and the monthly updates. The workflows in `.github/workflows` run these
generators on a schedule and save what they make to the repository's **`data` branch**
(`main` only takes pull requests). `deploy.yml` lays that branch over this folder and imports
it into the site (`scripts/refresh-data.sh`); run `pnpm refresh-data` to do the same locally.

- `data/` here holds the **hand-written content**: `APIs.yml`, `Downstream.yml`,
  `Maintainers.yml`, `News.yml`, `Sponsor.md` and `Sponsors.yml`, and the project plans in
  `projects/`. Edit these; the site takes them in on its next build. To bring in the project
  plans alone, run `node scripts/import-projects.mjs`. To draw any plans on one timeline, as
  an SVG for a document or a slide, run `node scripts/project-timeline.mjs [--work | --people]
  [--width 900] [--out timeline.svg] <plan.yaml or folder ...>`; `--work` adds a row for
  each work package, and `--people` draws what each person works on instead.
- `scripts/` holds the **generators**. Each reads a bare clone of physlib, which it keeps in
  `.cache/physlib.git` (ignored by git), and writes into `data/` or `public/` beside it.

| Generator | Writes | Workflow |
|---|---|---|
| `generate-api-map.js` | `data/APIMap.json` | `data.yml`, daily |
| `build-roadmap-native-folders.mjs`, `build-roadmap-native-declarations.py`, `build-roadmap-native-contributors.py` | `data/RoadmapNativeFolders.json`, `data/RoadmapNativeDeclarations.json`, `public/roadmap-view/native-contributors.json` (the Globe) | `data.yml`, daily |
| `generate-growth.js` | `data/Growth.json` | `data.yml`, daily |
| `generate-references.js` | `data/References.json` | `data.yml`, daily |
| `generate-import-graph.js` | `public/my_graph.dot` | `data.yml`, daily |
| `generate-monthly-updates.js` | `data/monthly-updates/*.json`, `public/monthly-updates/*.pdf` | `monthly.yml`, the 1st of each month |
| `lake exe TODO_to_yml` (in physlib) | `data/TODO.yml` | `docs.yml`, daily, with the API docs |

To run a generator by hand, put the `data` branch's files in place first, as the workflows do:

```sh
git fetch origin data && git archive origin/data data public | tar -x -C pipeline
cd pipeline && node scripts/generate-api-map.js
```

These generators come from kernel-science/physlib-website (`web2/scripts`, Apache License
2.0), where they ran for the previous physlib.io, and were brought here unchanged at
73c407ee392e8bdba5331651df71c035cfa26ae7. `package.json` here marks the `.js` files as
CommonJS, which this repository's own code is not.
