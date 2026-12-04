# Accessibility

A drop-in accessibility layer for a Lightweight Charts™ chart. The plugin is
built on
[pane primitives](https://tradingview.github.io/lightweight-charts/docs/plugins/pane-primitives)
and handles the chart's share of several
[WCAG 2.1](https://www.w3.org/TR/WCAG21/) Level A and AA success criteria. It
does not make a page conformant on its own: [WCAG coverage](#wcag-coverage)
lists which criteria it covers and what is left to you.

Canvas-based charts are opaque to assistive technology. This plugin packages
the techniques from the
[accessibility tutorial](https://tradingview.github.io/lightweight-charts/tutorials/a11y/intro).
You get keyboard navigation, screen-reader announcements, and a visible focus
indicator without any manual wiring.

Use the chart-level helper for normal integration. It attaches one primitive
per pane. Each pane gets its own labeled, keyboard-focusable semantic layer.
The plugin handles every series in a pane, so multi-series and multi-pane
charts work out of the box.

## Installation

### npm

Install the package. It requires `lightweight-charts` `^5.0.0` in your
project:

```shell
npm install @tradingview/lwc-plugin-accessibility
```

Then import the plugin and add it to a chart:

```js
import { createChart, LineSeries } from 'lightweight-charts';
import { addAccessibilityPlugin } from '@tradingview/lwc-plugin-accessibility';

const chart = createChart(document.getElementById('chart'));
const series = chart.addSeries(LineSeries);
series.setData(myData);

const accessibility = addAccessibilityPlugin(chart, {
    chartTitle: 'Apple daily close',
});
```

### CDN

The plugin is published as ES modules. Map the library and the plugin to their
CDN builds with an import map:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-accessibility": "https://unpkg.com/@tradingview/lwc-plugin-accessibility/dist/accessibility.standalone.js"
  }
}
</script>
```

The plugin can then be imported by name, exactly as it is under a bundler:

```html
<script type="module">
import { createChart, LineSeries } from 'lightweight-charts';
import { addAccessibilityPlugin } from '@tradingview/lwc-plugin-accessibility';

const chart = createChart(document.getElementById('chart'));
const series = chart.addSeries(LineSeries);
series.setData(myData);

const accessibility = addAccessibilityPlugin(chart, {
    chartTitle: 'Apple daily close',
});
</script>
```

## Usage

Enable the plugin for every current pane with one chart-level call:

```js
import { createChart, LineSeries } from 'lightweight-charts';
import { addAccessibilityPlugin } from '@tradingview/lwc-plugin-accessibility';

const chart = createChart(document.getElementById('chart'));
const series = chart.addSeries(LineSeries);
series.setData(myData);

const accessibility = addAccessibilityPlugin(chart, {
    chartTitle: 'Apple daily close',
});
```

`chartTitle` is optional; without it every pane is announced with
`messages.defaultChartTitle` (*"Interactive financial chart"*), distinguished by
a *"Pane 2 of 2"* suffix. For a multi-pane chart, pass a title resolver instead:

```js
addAccessibilityPlugin(chart, {
    chartTitle: paneIndex => paneIndex === 0 ? 'Price' : 'Volume',
});
```

To turn it off again, detach the controller – the plugin restores the DOM to
the state it found it in:

```js
accessibility.detach();
```

Call `accessibility.refresh()` to attach it again (it re-attaches whatever panes
the chart has at that moment). Detach before `chart.remove()` where you can; the
other order is safe too — `detach()` skips panes that are already gone.

If you need low-level control, you can still attach `AccessibilityPlugin`
directly as a pane primitive. It takes `AccessibilityPaneOptions` and, as a
second constructor argument, the index of the pane you attach it to (only needed
for a pane other than the first):

```js
import { AccessibilityPlugin } from '@tradingview/lwc-plugin-accessibility';

chart.panes()[1].attachPrimitive(
    new AccessibilityPlugin({ chartTitle: 'Volume' }, 1)
);
```

That index is only used to find the pane before the layer exists: the first
time the chart draws the primitive it reports the pane it is really attached to,
and the plugin follows that pane from then on, by identity, through reordering.
An index that does not match the pane you attached to therefore costs nothing
but a frame.

A directly attached primitive keeps its own polite live region and takes a plain
boolean `announceDataUpdates`; the chart-level `dataUpdates` settings only exist
on the helper.

## What it does

- **Semantic layer.** Each pane gets a labeled, keyboard-focusable overlay
  (`role="application"`, `aria-label`, `tabindex="0"`), while the pane's table
  scaffolding is marked presentational and the visual canvases are hidden from
  assistive technology with `aria-hidden`. Focusable chart internals such as the
  attribution link are removed from the tab order and hidden from the
  accessibility tree.
- **Keyboard navigation.** Users traverse every data point with the left/right
  arrows and switch between the series in the pane with the up/down arrows. The
  focused point is always paged into view, so the whole series is reachable by
  keyboard even when only part of it is on screen.
- **ARIA-live announcements.** The focused point, series changes, on-demand
  summaries, the visible range after a zoom, markers on the focused point and
  the active series' price lines are announced through a per-pane assertive live
  region. Background
  data updates go through a single polite live region shared by the whole chart,
  so simultaneous updates in different panes never talk over each other
  (`dataUpdates`, see below).
- **A text alternative.** `T` renders the active series as a real `<table>` over
  the pane, on demand (see below).
- **Visible focus indicator.** The focused pane receives an outline, and an
  optional focus ring is drawn over the active point. The point ring stays
  aligned with the canvas as you scroll or zoom, and `syncCrosshair` moves the
  chart's crosshair with it.
- **Visible shortcuts & high contrast (opt-in).** With `showShortcuts: true`,
  sighted keyboard users get a "Press H" hint on focus and an `H`-toggled
  on-screen list of the controls. `highContrast` (default `'auto'`, following the
  OS) restyles the plugin's own focus ring and overlay, and `onHighContrastChange`
  lets you restyle the chart itself to match — for users who navigate by keyboard
  or need higher contrast but don't use a screen reader.

### Keyboard map

| Key | Action |
| --- | --- |
| `Tab` | Move focus between panes / out of the chart |
| `←` / `→` | Move to the previous / next data point |
| `↑` / `↓` | Switch to the previous / next series in the pane |
| `Page Up` / `Page Down` | Jump by `pageStep` points (default 10): `Page Up` forward in time, `Page Down` back — following the ARIA slider convention that `Page Up` increases the value |
| `Home` / `End` | Jump to the first / last point |
| `+` / `-` | Zoom the chart in / out |
| `Enter` / `Space` | Announce a summary of the active series |
| `T` | Show / hide the data as a table (see below) |
| `Esc` | Close the open panel (table or shortcuts) |
| `H` | Announce the controls, and — when `showShortcuts` is on — show / hide the visible shortcuts panel |

The letter keys are matched by physical key as well as by character, so `H` and
`T` also work on non-Latin keyboard layouts. Remap anything with `keyBindings`:

```js
addAccessibilityPlugin(chart, {
    keyBindings: {
        s: 'summary',   // add a key
        KeyD: 'viewAsTable', // by physical key
        h: null,        // remove a built-in binding
    },
});
```

## WCAG coverage

WCAG conformance applies to a whole page, not to a component. The tables below
map what the plugin does to the WCAG 2.1 Level A and AA success criteria that
apply to a chart. They are not a conformance claim or an audit result. WCAG 2.2
criteria are not covered here.

> [!NOTE]
> Before you ship, test your page with real assistive technology, such as VoiceOver and NVDA.

### Covered

The plugin handles these criteria for the chart. Keep the defaults, or check
the note in the last column.

| Success criterion | What the plugin does | What you are responsible for |
| --- | --- | --- |
| [2.1.1 Keyboard](https://www.w3.org/WAI/WCAG21/Understanding/keyboard) (A) | Every data point of every series is reachable with the keyboard. Zoom, the summary, and the table also have keys. See [Keyboard map](#keyboard-map). | Make your own controls keyboard-operable, for example toolbars, drawing tools, and actions that other plugins attach to clicks or hover. |
| [2.1.2 No Keyboard Trap](https://www.w3.org/WAI/WCAG21/Understanding/no-keyboard-trap) (A) | `Tab` and `Shift+Tab` move focus out of the chart. `Esc` closes the open panel and returns focus to the pane. | Do not bind `Tab` through `keyBindings`. |
| [2.1.4 Character Key Shortcuts](https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts) (A) | Single-character keys (`T`, `H`, `+`, `-`) work only while a pane has focus. You can remap or remove them with `keyBindings`. | — |
| [2.4.3 Focus Order](https://www.w3.org/WAI/WCAG21/Understanding/focus-order) (A) | One tab stop per pane, in pane order. Removes the chart's own focusable elements, such as the attribution link, from the tab order. | Place the chart in a logical position in your page's focus order. |
| [2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG21/Understanding/focus-visible) (AA) | Outlines the focused pane and draws a ring on the active point. | Keep `showFocusIndicator` on, and do not override the outline with your own CSS. |
| [3.1.2 Language of Parts](https://www.w3.org/WAI/WCAG21/Understanding/language-of-parts) (AA) | Sets `lang` on the regions it announces through. The default is the chart's `localization.locale`. | Set `lang` on the page ([3.1.1](https://www.w3.org/WAI/WCAG21/Understanding/language-of-page)). If you translate `messages`, pass the matching `lang`. |
| [3.2.1 On Focus](https://www.w3.org/WAI/WCAG21/Understanding/on-focus) (A) | Focusing a pane does not change the context. `announceOnFocus` is off by default. | — |
| [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG21/Understanding/name-role-value) (A) | Each pane is a focusable element with `role="application"`, `aria-label`, `aria-roledescription`, and `aria-describedby`. | — |
| [4.1.3 Status Messages](https://www.w3.org/WAI/WCAG21/Understanding/status-messages) (AA) | Announces navigation through an assertive live region in each pane. Announces data updates through one polite live region shared by the whole chart. | — |

### Partly covered

The plugin handles part of each criterion, and you handle the rest.

| Success criterion | What the plugin does | What you are responsible for |
| --- | --- | --- |
| [1.1.1 Non-text Content](https://www.w3.org/WAI/WCAG21/Understanding/non-text-content) (A) | Hides the canvases from assistive technology. Gives each pane an accessible name and description. Speaks a summary of the active series (`Enter` / `Space`) and shows the data as a table (`T`). | Pass a `chartTitle` that says what the chart shows. The default, *"Interactive financial chart"*, does not. Give custom series a `valueAccessor`. Describe what the plugin does not read: drawings and other primitives, and markers you do not pass through `markers`. |
| [1.3.1 Info and Relationships](https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships) (A) | The `T` table is a real `<table>` with a caption and column and row headers. | The table holds one series and up to `tableMaxRows` rows (200 by default), scoped by `dataScope`. If users need the full data set, provide it another way, for example as a download. |
| [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum) (AA) | The plugin's own text (the shortcuts hint and panel, and the table) is white on a near-black surface. | The chart's text (axis labels, legends, tooltips) comes from your theme. See [Readability](https://tradingview.github.io/lightweight-charts/tutorials/a11y/readability). |
| [1.4.4 Resize Text](https://www.w3.org/WAI/WCAG21/Understanding/resize-text) (AA) | The plugin's own text is sized in `rem` and scales with the browser font size. | Text drawn on the canvas is sized by `layout.fontSize` and does not scale with the browser. Scale it yourself. |
| [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast) (AA) | Draws the focus outline and focus ring in `focusIndicatorColor` (`#2962FF` by default) with a light halo. With `highContrast`, they get thicker and gain a black-and-white halo. | Check that `focusIndicatorColor` has a 3:1 contrast ratio against your chart background. Series lines, candles, the grid, and scales are styled by your theme. Use `onHighContrastChange` to switch them to a high-contrast theme. |
| [1.4.13 Content on Hover or Focus](https://www.w3.org/WAI/WCAG21/Understanding/content-on-hover-or-focus) (AA) | The *"Press H"* hint (`showShortcuts`) appears while the pane has focus. It stays visible while the pane has focus and does not intercept the pointer. | Users cannot dismiss the hint without moving focus. If it covers data, keep `showShortcuts` off. Tooltips and legends that you build are your responsibility. |
| [2.4.6 Headings and Labels](https://www.w3.org/WAI/WCAG21/Understanding/headings-and-labels) (AA) | Labels each pane with `chartTitle` and each series with its `title`, or with *"Series N"* if it has none. | Give each series a `title`, or pass `seriesLabel`. For multi-pane charts, pass a `chartTitle` resolver so each pane has a distinct name. |

### Not covered

The plugin does not address these criteria. They are your responsibility.

| Success criterion | What the plugin does | What you are responsible for |
| --- | --- | --- |
| [1.4.1 Use of Color](https://www.w3.org/WAI/WCAG21/Understanding/use-of-color) (A) | Announces series by their labels, so screen-reader users do not rely on color. | Make series distinguishable without color, for example with line styles, markers, or a text legend. |
| [1.4.10 Reflow](https://www.w3.org/WAI/WCAG21/Understanding/reflow) (AA) | — | Size the chart to its container, for example with the `autoSize` chart option, and lay out the page so it reflows. |
| [2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG21/Understanding/pause-stop-hide) (A) | Controls only its own announcements of data updates: `dataUpdates` sets which panes speak and how often. Set its `mode` to `'none'` to stop them. | If the chart updates in real time, give users a way to pause the updates. |
| [2.5.1 Pointer Gestures](https://www.w3.org/WAI/WCAG21/Understanding/pointer-gestures) (A) | Adds keyboard zoom, but does not change pointer interactions. | Pinch-to-zoom is a multipoint gesture. Provide a single-pointer alternative, for example zoom buttons. |

## Options

All options are optional and have sensible defaults. `addAccessibilityPlugin`
takes `AccessibilityOptions`, a single `AccessibilityPlugin` takes
`AccessibilityPaneOptions`; the two differ only in the rows marked *chart-level*
below.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `chartTitle` | `string` — *chart-level:* `string \| (paneIndex) => string` | `messages.defaultChartTitle` | Accessible name of the pane region. |
| `showFocusIndicator` | `boolean` | `true` | Draw a visible focus ring on the active point. |
| `focusIndicatorColor` | `string` | `'#2962FF'` | Color of the focus ring. |
| `focusIndicatorSize` | `number` | `14` | Diameter of the focus ring, in CSS pixels. |
| `dataUpdates` | *chart-level only:* `{ mode: 'active' \| 'all' \| 'none'; panes?: (paneIndex) => boolean; debounceMs?: number }` | `{ mode: 'active' }` | Which panes announce data updates, and how they combine (see below). |
| `announceDataUpdates` | *pane-level only:* `boolean` | `true` | Whether this pane announces data updates. Set for you from `dataUpdates`. |
| `updateDebounceMs` | *pane-level only:* `number` | `1000` | Window over which data changes are coalesced before being announced. Use `dataUpdates.debounceMs` at chart level. |
| `updateMaxSeries` | `number` | `3` | Maximum number of changed series listed in one update announcement. |
| `pageStep` | `number` | `10` | Points to jump with `Page Up` / `Page Down`. |
| `zoomStep` | `number` | `0.2` | Fraction the visible range grows / shrinks per `+` / `-` keypress. |
| `minZoomSpan` | `number` | `2` | Smallest visible span, in bars, that zooming in will produce. |
| `dataScope` | `'all' \| 'visible'` | `'visible'` | Whether the on-demand summary and data-update announcements describe the visible range or the full data set (see below). |
| `priceFormatter` | `(value: number) => string` | chart `localization.priceFormatter`, else the active series price formatter | Formats values for announcements. |
| `timeFormatter` | `(time: Time) => string` | chart `localization.timeFormatter`, else a locale-aware date | Formats times for announcements (uses the chart's `localization.locale`). |
| `timeFormat` | `'auto' \| 'date' \| 'dateTime' \| 'seconds' \| 'time'` | `'auto'` | How much of a time the built-in formatter speaks. `'auto'` follows the chart's `timeScale.timeVisible` / `secondsVisible`, so intraday bars are distinguishable. Ignored when a `timeFormatter` is set. |
| `valueAccessor` | `(point, series) => number \| undefined` | `value`, else `close` | Reads the announced value out of a data point — needed for custom series (see below). |
| `rangeAccessor` | `(point, series) => { high, low, open?, close? } \| undefined` | the point's own `high` / `low` | Reads a point's high / low band, so a custom series is announced like an OHLC one. |
| `seriesLabel` | `(series, index) => string` | series `title`, else `Series N` | Accessible label for each series. |
| `keyBindings` | `Record<string, AccessibilityCommand \| null>` | — | Key → command overrides, merged onto the built-in map. The key is a `KeyboardEvent.key` or `.code`; `null` removes a binding. |
| `announceOnFocus` | `boolean` | `false` | Announce the visible range when the pane receives focus (an assertive message can interrupt the accessible name, hence off by default). |
| `focusOnPointerDown` | `boolean` | `false` | Move the keyboard focus into the pane when the user presses a pointer on it. |
| `syncCrosshair` | `boolean` | `false` | Move the chart's crosshair to the focused point (`chart.setCrosshairPosition`). |
| `tableMaxRows` | `number` | `200` | Maximum number of rows rendered by the `T` table; the cap is spoken with the caption. |
| `markers` | `(series) => readonly SeriesMarker<Time>[]` | — | The markers of a series, announced with the point they sit on. The library does not expose a series' markers, so pass the array you gave `createSeriesMarkers`. |
| `announcePriceLines` | `boolean` | `true` | Append the active series' `priceLines()` to the `Enter` / `Space` summary. |
| `onAnnounce` | `(message: string) => void` | — | Called with every string this pane announces — for captions, a transcript, or a test. |
| `onFocusChange` | `(event: AccessibilityFocusEvent) => void` | — | Called whenever the active point or series changes, with the pane, series, point and value. |
| `onSonify` | `(note: SonificationNote) => void` | — | Called for every focused point with the data a sonification needs. `createToneSonifier()` is a ready-made handler (see below). |
| `describeChart` | `(context: DescribeChartContext) => string` | built-in summary | Generates the `Enter` / `Space` summary. The context carries `points` (already narrowed to `dataScope`), `series`, `label` and `scope`. |
| `messages` | `PartialAccessibilityMessages` | English `defaultMessages` | Overrides for the announced text — translate some or all of it (see Localization). |
| `lang` | `string` | chart `localization.locale` | BCP-47 `lang` set on the announced regions so screen readers use the right voice. |
| `showShortcuts` | `boolean` | `false` | Show a visible keyboard-shortcuts overlay (focus hint + `H`-toggled panel) for sighted keyboard users (see below). |
| `highContrast` | `boolean \| 'auto'` | `'auto'` | High-contrast styling for the plugin's own focus ring / outline / overlay. `'auto'` follows the OS `prefers-contrast` / `forced-colors`; pass a boolean to drive it from your own setting. |
| `onHighContrastChange` | `(enabled: boolean) => void` | — | Called when the resolved high-contrast state changes (and once on attach), so you can restyle the chart's own series / grid / font to match. |

Options can be changed at runtime. Use the controller's
`accessibility.applyOptions({ ... })` for chart-level changes (`chartTitle`,
`dataUpdates`, `messages`, `lang`, `highContrast`, …): it updates every pane
**and** the shared update region together. A single primitive also has its own
`plugin.applyOptions({ ... })` for per-pane tweaks (e.g. `dataScope`), but that
does not reach the chart-level shared update region — use the controller for
`dataUpdates` / `messages` / `lang`.

### Scoping announcements to the visible range

Keyboard navigation always covers the whole series – the arrow keys page the
chart so every point is reachable regardless of this setting. `dataScope` only
controls what the *summaries* describe.

By default (`dataScope: 'visible'`) the on-demand summary (`Enter` / `Space`) and
the background data-update announcements describe only the points within the
current visible range – for example *"65 data points in view"*. This is the
recommended setting for charts with large data sets because it keeps those
summaries focused on what the user is currently inspecting. The update
announcement's *"Latest"* value is the one exception: it always reports the
series' newest bar – the bar the update actually changed – even when that bar
is outside the visible range.

Use `dataScope: 'all'` when you want the summary and update announcements to
describe the full data set, even if only part of the history is visible.

Per-point announcements always report the absolute position (*"Point 247 of
500"*) so the user knows where they are in the whole series.

### Announcing data updates

When a chart streams live data, several panes can update in the same tick. Each
pane keeps its own assertive region for navigation, but all *data-update*
announcements go through **one** polite region shared by the whole chart, so the
updates never talk over each other.

`dataUpdates` (on `addAccessibilityPlugin`) chooses which panes speak:

```js
addAccessibilityPlugin(chart, {
    dataUpdates: { mode: 'active', debounceMs: 1500 },
});
```

- `mode: 'active'` (the default): only the **last-focused** pane announces (pane 0
  until you focus one). Navigating the volume pane, for example, makes its updates
  the ones you hear; otherwise you hear the main pane.
- `mode: 'all'`: every pane announces; simultaneous updates are combined into a
  single message in pane order (*"Chart data updated. 3 series changed. …"*).
- `mode: 'none'`: no update announcements.
- `panes: (paneIndex) => boolean`: restricts announcements to the panes the
  predicate accepts, on top of `mode`.
- `debounceMs`: how long changes are coalesced before being announced (default
  `1000`). A live feed can tick far faster than a screen reader can speak.

Switch this at runtime through the controller —
`accessibility.applyOptions({ dataUpdates: { mode: 'all' } })` — which
reconfigures the shared region's mode; a per-pane `plugin.applyOptions` cannot
change it.

A directly-attached `AccessibilityPlugin` (without the helper) takes a plain
boolean `announceDataUpdates` with its own `updateDebounceMs`, and uses its own
polite region.

## View as table

Pressing `T` renders the active series into a real `<table>` over the pane —
the text alternative WCAG asks for, and the most requested way to read a chart
without navigating it point by point. The rows follow `dataScope`, are capped at
`tableMaxRows` (the cap is announced), and use OHLC columns whenever the points
carry a high / low band. `Esc` (or `T` again) closes it. The table is built only
while it is open, so a 50,000-bar series costs nothing until it is asked for.
Its column headers and caption come from the `messages` bundle
(`tableColumns`, `tableCaption`, `tableTruncated`, `tableClose`).

## Custom series

A custom series' data shape is only known to its author, so the plugin cannot
guess where the value is. Without help every point of a custom series announces
*"no value"* and the focus ring has nowhere to go. Point the plugin at the right
field:

```js
addAccessibilityPlugin(chart, {
    valueAccessor: point => (point.high + point.low) / 2,
    // Optional: announce it like an OHLC series and report true extremes.
    rangeAccessor: point => ({ high: point.high, low: point.low }),
});
```

Both are called for every series in the pane; return `undefined` to fall back to
the built-in extraction (`value`, then `close`), so a chart mixing built-in and
custom series needs only the custom branch.

## Following along: crosshair, captions and sound

- `syncCrosshair: true` moves the chart's crosshair with the keyboard, so a
  sighted user can follow a screen-reader user point by point.
- `onAnnounce` receives every string this pane speaks, in order — mirror it into
  captions, a transcript, or an assertion in a test.
- `onFocusChange` reports the pane, series, point index and value whenever the
  focus moves, for your own status bar or analytics.
- `onSonify` receives each focused point with its position in the series' value
  range. `createToneSonifier()` is a ready-made handler that plays a short tone
  whose pitch follows the value, so holding `→` plays the series:

```js
import { addAccessibilityPlugin, createToneSonifier } from '@tradingview/lwc-plugin-accessibility';

const sonifier = createToneSonifier();
addAccessibilityPlugin(chart, { onSonify: sonifier });
// sonifier.dispose() releases the AudioContext.
```

The `AudioContext` is created on the first note (after a key press, so the
browser's autoplay policy is satisfied) and reused afterwards.

## Localization

Out of the box the announcements are English, but **numbers and dates follow the
chart's locale** and **every spoken string is translatable**.

**Numbers and dates** come from the chart's
[`localization`](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/LocalizationOptions):
dates use `localization.locale`, the summary's percentage uses it via
`Intl.NumberFormat`, and if you set `localization.priceFormatter` /
`localization.timeFormatter` the announcements use those too. So a chart you have
already localized (see the
[Custom locale](https://tradingview.github.io/lightweight-charts/tutorials/demos/custom-locale)
and [Price format](https://tradingview.github.io/lightweight-charts/tutorials/customization/price-format)
tutorials) gets localized announcements for free. You can still override per
plugin with `priceFormatter` / `timeFormatter`.

**Strings** are supplied through the `messages` bundle. Every announced sentence
is a formatter function (so a translation controls word order and pluralization);
atomic words are plain strings. Pass a partial override — anything you leave out
stays English:

```js
import { addAccessibilityPlugin } from '@tradingview/lwc-plugin-accessibility';

addAccessibilityPlugin(chart, {
    chartTitle: 'Gráfico de precios',
    lang: 'es',
    messages: {
        ohlc: { close: 'cierre' }, // only some keys — the rest stay English
        point: ({ position, total, time, label, values }) =>
            `${label} ${values}, ${time}. Punto ${position} de ${total}.`,
        help: ({ multiSeries }) =>
            `Controles de teclado. Las flechas izquierda y derecha se mueven entre los puntos de datos. ${multiSeries ? 'Las flechas arriba y abajo cambian de serie. ' : ''}Intro o Espacio lee un resumen de la serie.`,
    },
});
```

`lang` sets the BCP-47 `lang` attribute on the announced regions so a screen
reader pronounces them with the right voice; it defaults to
`localization.locale`. `messages`/`lang` are uniform across panes. To switch
language at runtime, call `accessibility.applyOptions({ messages, lang })` on the
controller — it updates every pane and the shared update region together.

A complete Spanish bundle ships with the package as `esMessages`, both as a
ready-made translation and as a template for your own:

```js
import { addAccessibilityPlugin, esMessages } from '@tradingview/lwc-plugin-accessibility';

addAccessibilityPlugin(chart, { messages: esMessages, lang: 'es' });
```

`defaultMessages` is the English bundle. It is **frozen and read-only** — write a
translation by passing your own entries through `messages` (they are merged onto
`defaultMessages`), never by mutating it. `paneLabel` receives `paneIndex` and
`paneCount` alongside the title, so a translation can keep multi-pane titles
distinguishable, and `defaultChartTitle` is the fallback used when `chartTitle`
is unset.

The precedence for the overridable pieces:

- **value:** `priceFormatter` → chart `localization.priceFormatter` → series formatter
- **time:** `timeFormatter` → chart `localization.timeFormatter` → locale-aware date
- **summary:** `describeChart` (full override) → `messages.summary`
- **strings:** your `messages` entry → English `defaultMessages`

## Visible shortcuts and high contrast

These help users who navigate by keyboard, or need higher contrast, but don't use
a screen reader.

**Shortcuts overlay** — set `showShortcuts: true`. While the pane is focused a
small *"Press H for keyboard shortcuts"* hint is shown; `H` toggles an on-screen
panel listing the controls. It is `aria-hidden` (screen-reader
users already get the spoken `H` help) and its text comes from the `messages`
bundle (`shortcutsHint`, `shortcutsTitle`, `shortcuts`), so it localizes with the
rest. The overlay text is sized in `rem`, so it scales with the page/browser font.

**High contrast** — `highContrast` (`boolean | 'auto'`, default `'auto'`) controls
the plugin's *own* visuals (focus ring, focus outline, the overlay). `'auto'`
follows the OS `prefers-contrast` / `forced-colors` and updates live; to wire it
to your own app setting, pass a boolean and keep it in step with
`accessibility.applyOptions({ highContrast })`.

The plugin deliberately does **not** restyle the chart's series, grid or font —
that's the chart theme's job (see the
[Readability](https://tradingview.github.io/lightweight-charts/tutorials/a11y/readability)
tutorial). Instead it calls `onHighContrastChange(enabled)` whenever the state
changes (and once on attach) so you can apply your own high-contrast chart theme
in one place:

```js
addAccessibilityPlugin(chart, {
    showShortcuts: true,
    onHighContrastChange: enabled => {
        chart.applyOptions({ layout: { textColor: enabled ? '#000' : '#222' } });
        series.applyOptions({ lineWidth: enabled ? 4 : 2 });
    },
});
```

The example wires both of these up (the "Enable high contrast" and "Large font"
buttons).

## Performance

The plugin uses an **active-point-only** strategy: it never mirrors every data
point into the DOM. Regardless of whether a series holds 500 or 50,000 bars each
pane adds only a small fixed set of nodes (a semantic overlay, a visually-hidden
description, an assertive live region, a focus ring and — when `showShortcuts` is
on — the shortcuts hint and panel), plus one polite live region shared across the
whole chart for data-update announcements.

Data stays in sync through one `subscribeDataChanged` listener per series.
Scrolling and zooming reposition the focus ring with coordinate lookups; they
do not copy series data. Data-change events invalidate a shared snapshot because
they do not distinguish a tail tick from a historical correction or `pop()`.

An unfocused pane reads data only when its debounced announcement is prepared.
With update announcements disabled, it defers the read until keyboard focus
returns. Focused navigation refreshes immediately after a data change and shares
that snapshot with announcement statistics. Each refresh is proportional to the
series length; visible-point counts use binary searches within the snapshot, so
whitespace and gaps supplied by other series do not inflate the count.

## CSS class hooks

Every element the plugin injects carries a stable class name, so you can restyle
the layer from your own stylesheet. These names are part of the public API and
will not change without a major version:

| Class | Element |
| --- | --- |
| `lw-chart-a11y-layer` | The focusable semantic overlay per pane (`role="application"`). |
| `lw-chart-a11y-description` | Visually hidden pane description (`aria-describedby` target). |
| `lw-chart-a11y-live-region` | Per-pane assertive region for navigation announcements. |
| `lw-chart-a11y-status-region` | Per-pane polite region, only present on a directly attached primitive. |
| `lw-chart-a11y-shared-status-region` | The single chart-level polite region created by `addAccessibilityPlugin`. |
| `lw-chart-a11y-focus-ring` | The visible focus ring drawn over the active point. |
| `lw-chart-a11y-shortcuts-hint` | The "Press H" hint (`showShortcuts`). |
| `lw-chart-a11y-shortcuts-panel` | The `H`-toggled shortcuts panel (`showShortcuts`). |
| `lw-chart-a11y-data-table` | The `T`-toggled table panel. |

The plugin sets its own geometry and colors inline, so an inline style wins over
a plain rule — use `!important`, or restyle through the options where one exists
(`focusIndicatorColor`, `focusIndicatorSize`, `highContrast`).

## Notes & limitations

- Built-in series work out of the box: OHLC series announce their open / high /
  low / close, value series announce their value. A **custom series** needs
  `valueAccessor` (and optionally `rangeAccessor`), because only its author knows
  where its value lives.
- Series **and panes** added or removed at runtime are picked up automatically:
  the controller reconciles its layers with `chart.panes()` on the next redraw
  and attaches or detaches only the difference, so the focus of the panes that
  were already there is never disturbed. `controller.refresh()` forces that check
  immediately and is rarely needed.
- The library forces `direction: ltr` on the chart element, so the plugin reads
  the writing direction from the element you created the chart in: on a
  right-to-left page its panels sit on the leading (right) side.
- Series in a pane do not need to share timestamps. Navigation is aligned by
  *time* on the chart's shared time scale: switching series with the up / down
  arrows keeps the focused time (the nearest point in the new series is
  selected and paged into view), and the visible-range scoping follows each
  series' own data.
- The plugin provides the semantic layer and keyboard model. Visual contrast and
  font-scaling (covered in the
  [Readability](https://tradingview.github.io/lightweight-charts/tutorials/a11y/readability)
  part of the tutorial) remain the responsibility of your chart theme.
- The API is typed for a `Time`-based chart (`IChartApi`), not the generic
  `IChartApiBase<HorzScaleItem>`. The announcements format UTC timestamps and
  business days and the navigation maps points through the `Time` scale, so every
  internal path assumes `Time`; a custom horizontal scale is not supported.
- Always validate with real assistive technology (VoiceOver, NVDA) as part of
  your own accessibility testing before shipping.
