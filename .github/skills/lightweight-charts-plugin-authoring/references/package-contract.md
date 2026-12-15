# The plugin package contract

What makes a plugin package publishable and catalog-ready. Upstream,
`pnpm plugins:validate` (`scripts/plugins/validate-metadata.mjs`) enforces all
of it and fails CI otherwise; a project scaffolded by `create-lwc-plugin`
already satisfies every item, so this is mostly a list of what not to break.
The catalog on the docs site lists the official packages today; the same
contract is what any plugin would need to be listed.

Upstream only: a package under `packages/` also needs its catalog card
illustration, `website/static/plugin-catalog/assets/previews/<slug>.svg`
(320×180, TradingView palette colors only). The catalog data README,
`website/plugins/plugin-catalogue/README.md`, says how to draw it and which
accent color to pick.

## `package.json`

| Field | Rule | Why |
| --- | --- | --- |
| `name` | starts with `lwc-plugin-` (unscoped), or `@tradingview/lwc-plugin-` for an official package | the unscoped remainder is the catalog's URL segment and the entry file name |
| `version` | valid semver | the release script compares it with npm |
| `description` | non-empty | shown on the catalog card |
| `license` | non-empty SPDX id | shown on the detail page |
| `publishConfig.access` | `"public"` | scoped packages default to restricted |
| `peerDependencies.lightweight-charts` | a valid range, `^5.0.0` unless a 5.1 hook is required | the catalog shows "works with"; consumers install the library themselves |
| `keywords` | includes `lightweight-charts-plugin` | how npm search and the registry find plugins |
| `files` | `dist` (+ `CHANGELOG.md`, `NOTICE` for official) | ship built output only |
| `exports` | `.` and `./standalone`, each with `types` + `default` | the standalone build inlines everything but the library, for CDN import maps |
| `lwcPlugin` | see below | the catalog's curated metadata |
| `repository.directory` | must equal the package's real path in the repo | the "source" link and the catalog read it |

## The `lwcPlugin` block

Validated against `scripts/plugins/lwc-plugin-metadata.schema.json`;
unknown keys are errors.

| Key | Required | Values |
| --- | --- | --- |
| `title` | yes | display name |
| `category` | yes | `custom-series` \| `series-primitive` \| `pane-primitive` |
| `lifecycle` | yes | `current` \| `legacy` \| `deprecated` \| `experimental` |
| `origin` | yes | `official` \| `community` (workspace packages must be `official`) |
| `demo` | yes | package-relative path of the dev demo page; the file must exist |
| `author` | no | display name |
| `preview` | no | package-relative path of the catalog preview page; must exist if declared |
| `previewHeight` | no | integer ≥ 200, CSS px for the preview frame (default 330); only with `preview` |
| `tags` | no | search terms |

## Two pages, not one

- **Demo** (`src/example/index.html` + `example.ts`, `lwcPlugin.demo`): the
  page a developer opens on its own. Put the edge cases here — whitespace
  runs, negatives, every option as a control. `pnpm dev` serves it; upstream,
  `pnpm plugins:build-demos` builds it to `/plugin-demos/<slug>/` on the site.
- **Preview** (`src/example/preview.html` + `preview.ts`, `lwcPlugin.preview`):
  what the catalog frames next to the README, in a frame ~330 px tall. Show
  the plugin at its best: clean data, two or three controls, no explanatory
  text. Official packages build it with the private
  `@tradingview/lwc-plugin-preview-kit` (layout + `mountControls` /
  `addRefreshButton`); a standalone project has no preview by default.

  The preview follows the docs site's light or dark theme and switches live
  when the site theme is toggled. Call `themeChart(chart, onTheme?)` from
  `@tradingview/lwc-plugin-preview-kit/preview-theme` in the same script run
  as `createChart`, before anything awaits; it themes the chart's
  background, text, grid, scales and crosshair labels. Anything the preview
  colors itself — series and plugin options, a price line color, an image —
  is your job: recolor it in `onTheme`, which runs right away and again on
  every switch. Keep a control's current choice in a variable so a theme
  switch reapplies it, and read `previewTheme()` in the control's handler
  (see `rounded-candles-series` or `box-whisker-series`). Before you
  finish, check the built preview in both themes (`?theme=light` and
  `?theme=dark` on its URL): nothing white or light-only left over, and
  every line, dot and label readable on black.

Neither page is the plugin's tests. Keep them free of assertions.

## README shape

The catalog renders the README as the page body (its H1 dropped, since the
page header shows the title), with the Installation subsections lifted into
an npm/CDN tab switcher. Model a new README on
`packages/lwc-plugin-lollipop-series/README.md`
(`https://raw.githubusercontent.com/tradingview/lightweight-charts/master/packages/lwc-plugin-lollipop-series/README.md`):

1. `# <Title>`, then a short paragraph: what the plugin is and when to use it.
2. `## Installation` with exactly `### npm` (the peer range in one sentence,
   then `npm install`) and `### CDN` (the import map). No example code here.
3. `## Usage` with one complete example. The release smoke test compiles the
   first `js`/`ts` block after `### npm`, which is this one. Then the data
   format and anything a caller has to own. A series with a factory says why
   to prefer it to the plain class, which draws continuously (no whitespace
   detection): in `### Gaps in the data` when gaps are the only reason,
   otherwise in `### Creating the series`, last in Usage.
4. `## Options`: a table with one short sentence per cell. Write `none` when
   there is no default, and start the description with `**Required.**` or
   `**Deprecated.**` where it applies. `<br>` is the only HTML the catalog
   renders; use `<br><br>` to put each value of a union on its own line.
5. `## Notes`: a list, each item starting with a bold label.

A larger plugin adds `##` sections for its own features between Options and
Notes, and puts rarely needed reference (internals, advanced setup) after
Notes, as `packages/lwc-plugin-accessibility/README.md`
(`https://raw.githubusercontent.com/tradingview/lightweight-charts/master/packages/lwc-plugin-accessibility/README.md`) does.

Headings become anchors and a table of contents. Keep them plain text: a
heading with inline code or a link gets no id, so links to it break.

## Tests

Official packages carry `tests/unit/*.spec.ts` (run by the repo's `pnpm test`),
`tests/graphics/*.js` (screenshot comparison against the previous build) and
`tests/interactions/*.js` (async `beforeInteractions(container)` that throws on
a wrong outcome). The e2e runners discover them by folder; a package without
a `tests/<suite>` folder is skipped, never failed.

## CHANGELOG

Keep a Changelog format, one `## <version>` per release. For the **first**
release keep it short: a sentence saying it is the first release (and where
it came from), an `### Added` list of what the package provides, and
`### Deprecated` only if it ships a deprecated alias. No `Fixed` or `Changed`
— nothing has been released to fix or change, and entries written as commit
subjects read badly on npm. The release script only checks that an entry for
the current version exists.

## Scripts a package is expected to have

`dev` (Vite on the demo page), `build` (`tsc` for declarations, then the
shared compile producing `dist/<entry>.js` and `dist/<entry>.standalone.js`
plus bundled `.d.ts`), `typecheck`, and `check-package` (`publint --strict`
and `@arethetypeswrong/cli`). Upstream adds `plugins:check-compat` (build every
plugin against the workspace library) and `plugins:smoke` (install the packed
tarball into a fresh Vite project and compile the README snippet).
