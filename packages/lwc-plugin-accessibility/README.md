# Accessibility

An accessibility layer for a Lightweight Charts™ chart, built on
[pane primitives](https://tradingview.github.io/lightweight-charts/docs/plugins/pane-primitives).
Canvas charts are opaque to assistive technology. The plugin packages the
techniques from the
[accessibility tutorial](https://tradingview.github.io/lightweight-charts/tutorials/a11y/intro)
and gives you:

- keyboard navigation through every data point of every series;
- screen-reader announcements through ARIA live regions;
- the data as a table, on demand, as a text alternative;
- a visible focus indicator;
- optional visible shortcuts and high-contrast styling for sighted keyboard users.

The plugin handles the chart's share of several
[WCAG 2.1](https://www.w3.org/TR/WCAG21/) Level A and AA success criteria. It
does not make a page conformant on its own: [WCAG coverage](#wcag-coverage)
lists which criteria it covers and what is left to you.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-accessibility
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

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

## Usage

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

`addAccessibilityPlugin` attaches one primitive to each pane. Each pane gets
its own labeled, keyboard-focusable layer that covers every series in it, so
multi-series and multi-pane charts need no extra setup.

Without `chartTitle`, every pane is announced as `messages.defaultChartTitle`
(*"Interactive financial chart"*) with a *"Pane 2 of 2"* suffix. For a
multi-pane chart, pass a title resolver:

```js
addAccessibilityPlugin(chart, {
    chartTitle: paneIndex => paneIndex === 0 ? 'Price' : 'Volume',
});
```

To turn the plugin off, call `accessibility.detach()`. It restores the DOM to
the state it found. To attach it again, call `accessibility.refresh()`: it
attaches to the panes the chart has at that moment. Detach before
`chart.remove()` where you can. The other order is safe too, because `detach()`
skips panes that are already gone.

To attach a single pane primitive yourself, see
[Attaching the primitive directly](#attaching-the-primitive-directly).

### Keyboard map

| Key | Action |
| --- | --- |
| `Tab` | Move focus between panes or out of the chart. |
| `←` / `→` | Move to the previous or next data point. |
| `↑` / `↓` | Switch to the previous or next series in the pane. |
| `Page Up` / `Page Down` | Jump by `pageStep` points (10 by default). `Page Up` goes forward in time. |
| `Home` / `End` | Jump to the first or last point. |
| `+` / `-` | Zoom the chart in or out. |
| `Enter` / `Space` | Announce a summary of the active series. |
| `T` | Show or hide the data as a [table](#view-as-table). |
| `Esc` | Close the open panel (table or shortcuts). |
| `H` | Announce the controls. With `showShortcuts` on, also show or hide the shortcuts panel. |

`Page Up` moves forward in time because of the ARIA slider convention:
`Page Up` increases the value. The focused point is always paged into view, so
the whole series is reachable even when only part of it is on screen.

Letter keys match by physical key as well as by character, so `H` and `T` also
work on non-Latin keyboard layouts. To remap keys, pass `keyBindings`. A key
is a `KeyboardEvent.key` or `.code` value, and `null` removes a binding:

```js
addAccessibilityPlugin(chart, {
    keyBindings: {
        s: 'summary',   // add a key
        KeyD: 'viewAsTable', // by physical key
        h: null,        // remove a built-in binding
    },
});
```

## Options

`addAccessibilityPlugin` takes `AccessibilityOptions`. A directly attached
`AccessibilityPlugin` takes `AccessibilityPaneOptions`. The two differ only in
the rows marked *chart-level* or *pane-level*.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `chartTitle` | `string`; *chart-level:* `string \| (paneIndex) => string` | `messages.defaultChartTitle` | Accessible name of the pane region. |
| `showFocusIndicator` | `boolean` | `true` | Draw a focus ring on the active point. |
| `focusIndicatorColor` | `string` | `'#2962FF'` | Focus ring color. |
| `focusIndicatorSize` | `number` | `14` | Focus ring diameter, in CSS pixels. |
| `dataUpdates` | *chart-level only:* `{ mode: 'active' \| 'all' \| 'none'; panes?: (paneIndex) => boolean; debounceMs?: number }` | `{ mode: 'active' }` | Which panes announce [data updates](#data-updates). |
| `announceDataUpdates` | *pane-level only:* `boolean` | `true` | Whether this pane announces data updates. Set for you from `dataUpdates`. |
| `updateDebounceMs` | *pane-level only:* `number` | `1000` | How long data changes are coalesced before an announcement. At chart level, use `dataUpdates.debounceMs`. |
| `updateMaxSeries` | `number` | `3` | Most changed series listed in one update announcement. |
| `pageStep` | `number` | `10` | Points to jump with `Page Up` / `Page Down`. |
| `zoomStep` | `number` | `0.2` | Fraction the visible range grows or shrinks per `+` / `-` press. |
| `minZoomSpan` | `number` | `2` | Smallest visible span, in bars, that zooming in produces. |
| `dataScope` | `'all' \| 'visible'` | `'visible'` | Range the summary and update announcements describe. See [Visible range](#visible-range). |
| `priceFormatter` | `(value: number) => string` | chart `localization.priceFormatter`, else the active series price formatter | Formats announced values. |
| `timeFormatter` | `(time: Time) => string` | chart `localization.timeFormatter`, else a locale-aware date | Formats announced times. Uses the chart's `localization.locale`. |
| `timeFormat` | `'auto' \| 'date' \| 'dateTime' \| 'seconds' \| 'time'` | `'auto'` | How much of a time the built-in formatter speaks. Ignored when `timeFormatter` is set. |
| `valueAccessor` | `(point, series) => number \| undefined` | `value`, else `close` | Reads the announced value from a data point. Needed for [custom series](#custom-series). |
| `rangeAccessor` | `(point, series) => { high, low, open?, close? } \| undefined` | the point's own `high` / `low` | Reads a point's high / low band, so a custom series is announced like an OHLC one. |
| `seriesLabel` | `(series, index) => string` | series `title`, else `Series N` | Accessible label of each series. |
| `keyBindings` | `Record<string, AccessibilityCommand \| null>` | none | Key to command overrides, merged onto the built-in map. |
| `announceOnFocus` | `boolean` | `false` | Announce the visible range when the pane receives focus. |
| `focusOnPointerDown` | `boolean` | `false` | Move keyboard focus into the pane on pointer down. |
| `syncCrosshair` | `boolean` | `false` | Move the chart's crosshair to the focused point. |
| `tableMaxRows` | `number` | `200` | Most rows in the `T` table. The cap is spoken with the caption. |
| `markers` | `(series) => readonly SeriesMarker<Time>[]` | none | Markers of a series, announced with the point they sit on. |
| `announcePriceLines` | `boolean` | `true` | Add the active series' `priceLines()` to the `Enter` / `Space` summary. |
| `onAnnounce` | `(message: string) => void` | none | Called with every string this pane announces. |
| `onFocusChange` | `(event: AccessibilityFocusEvent) => void` | none | Called when the active point or series changes. |
| `onSonify` | `(note: SonificationNote) => void` | none | Called for every focused point with the data a sonification needs. |
| `describeChart` | `(context: DescribeChartContext) => string` | built-in summary | Generates the `Enter` / `Space` summary. |
| `messages` | `PartialAccessibilityMessages` | English `defaultMessages` | Overrides for the announced text. See [Localization](#localization). |
| `lang` | `string` | chart `localization.locale` | BCP-47 `lang` set on the announced regions. |
| `showShortcuts` | `boolean` | `false` | Show the [shortcuts overlay](#visible-shortcuts-and-high-contrast) for sighted keyboard users. |
| `highContrast` | `boolean \| 'auto'` | `'auto'` | High-contrast styling of the plugin's own visuals. `'auto'` follows the OS. |
| `onHighContrastChange` | `(enabled: boolean) => void` | none | Called when the high-contrast state changes, and once on attach. |

`timeFormat: 'auto'` follows the chart's `timeScale.timeVisible` and
`secondsVisible`, so intraday bars are distinguishable. `announceOnFocus` is
off by default because an assertive message can interrupt the accessible name.
For `markers`, pass the array you gave `createSeriesMarkers`: the library does
not expose a series' markers. The `describeChart` context has `points` (already
narrowed to `dataScope`), `series`, `label` and `scope`.

To change options at runtime, call `accessibility.applyOptions({ ... })` on the
controller. It updates every pane **and** the shared update region together, so
use it for chart-level options such as `chartTitle`, `dataUpdates`, `messages`,
`lang` and `highContrast`. A single primitive also has its own
`plugin.applyOptions({ ... })` for per-pane changes, such as `dataScope`. It
does not reach the shared update region, so it cannot change `dataUpdates`,
`messages` or `lang` there.

## WCAG coverage

WCAG conformance applies to a whole page, not to a component. The tables below
map what the plugin does to the WCAG 2.1 Level A and AA success criteria that
apply to a chart. They are not a conformance claim or an audit result. They do
not cover WCAG 2.2 criteria.

> [!NOTE]
> Before you ship, test your page with real assistive technology, such as VoiceOver and NVDA.

### Covered

The plugin handles these criteria for the chart. Keep the defaults, or check
the last column.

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
| [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast) (AA) | Draws the focus outline and focus ring in `focusIndicatorColor` (`#2962FF` by default) with a light halo. With `highContrast`, they get thicker and gain a black-and-white halo. | Check that `focusIndicatorColor` has a 3:1 contrast ratio against your chart background. Your theme styles series lines, candles, the grid, and scales. Use `onHighContrastChange` to switch them to a high-contrast theme. |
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

## Announcements

Each pane has an assertive live region. It announces the focused point, series
changes, the on-demand summary, the visible range after a zoom, markers on the
focused point, and the active series' price lines. Per-point announcements
always give the absolute position, such as *"Point 247 of 500"*, so users know
where they are in the whole series.

### Data updates

When a chart streams live data, several panes can update in the same tick. All
data-update announcements go through **one** polite live region shared by the
whole chart, so they never talk over each other. `dataUpdates` on
`addAccessibilityPlugin` chooses which panes speak:

```js
addAccessibilityPlugin(chart, {
    dataUpdates: { mode: 'active', debounceMs: 1500 },
});
```

- `mode: 'active'` (default): only the **last-focused** pane announces. Until
  you focus a pane, that is pane 0. For example, after you navigate the volume
  pane, you hear its updates.
- `mode: 'all'`: every pane announces. Updates that arrive together are
  combined into one message in pane order (*"Chart data updated. 3 series
  changed. …"*).
- `mode: 'none'`: no update announcements.
- `panes: (paneIndex) => boolean`: on top of `mode`, only the panes the
  predicate accepts announce.
- `debounceMs`: how long changes are coalesced before an announcement (default
  `1000`). A live feed can tick far faster than a screen reader can speak.

### Visible range

`dataScope` controls only what the summaries describe. Keyboard navigation
always covers the whole series.

With the default `dataScope: 'visible'`, the `Enter` / `Space` summary and the
data-update announcements describe only the points in the visible range, for
example *"65 data points in view"*. Whitespace and gaps from other series do
not count as points. One exception: the update's *"Latest"* value always
reports the series' newest bar, the one the update changed, even when it is
outside the visible range.

Set `dataScope: 'all'` to describe the full data set, even when only part of
it is visible.

## View as table

Press `T` to render the active series as a real `<table>` over the pane, a
text alternative to reading the chart point by point.

- The rows follow `dataScope` and are capped at `tableMaxRows`. The cap is
  announced.
- The table uses OHLC columns whenever the points have a high / low band.
- `Esc` or `T` closes it.
- The table is built only while it is open, so a 50,000-bar series costs
  nothing until you ask for it.
- Its column headers and caption come from the `messages` bundle:
  `tableColumns`, `tableCaption`, `tableTruncated` and `tableClose`.

## Custom series

Built-in series need no setup. OHLC series announce their open, high, low and
close, and value series announce their value.

Only the author of a custom series knows its data shape, so the plugin cannot
find the value. Without help, every point announces *"no value"* and the focus
ring has nowhere to go. Point the plugin at the right field:

```js
addAccessibilityPlugin(chart, {
    valueAccessor: point => (point.high + point.low) / 2,
    // Optional: announce it like an OHLC series and report true extremes.
    rangeAccessor: point => ({ high: point.high, low: point.low }),
});
```

Both accessors are called for every series in the pane. Return `undefined` to
fall back to the built-in extraction (`value`, then `close`). A chart that
mixes built-in and custom series then needs only the custom branch.

## Crosshair, captions and sound

- `syncCrosshair: true` moves the chart's crosshair with the keyboard focus
  (`chart.setCrosshairPosition`), so a sighted user can follow a screen-reader user point by point.
- `onAnnounce` receives every string this pane speaks, in order. Use it for
  captions, a transcript, or an assertion in a test.
- `onFocusChange` reports the pane, series, point index and value whenever the
  focus moves, for your own status bar or analytics.
- `onSonify` receives each focused point with its position in the series'
  value range.

`createToneSonifier()` is a ready-made `onSonify` handler. It plays a short
tone whose pitch follows the value, so holding `→` plays the series:

```js
import { addAccessibilityPlugin, createToneSonifier } from '@tradingview/lwc-plugin-accessibility';

const sonifier = createToneSonifier();
addAccessibilityPlugin(chart, { onSonify: sonifier });
// sonifier.dispose() releases the AudioContext.
```

The `AudioContext` is created on the first note and then reused. The first
note follows a key press, which satisfies the browser's autoplay policy.

## Visible shortcuts and high contrast

These features help users who navigate by keyboard or need higher contrast but
do not use a screen reader.

**Shortcuts overlay.** Set `showShortcuts: true`. While the pane has focus, it
shows a small *"Press H for keyboard shortcuts"* hint, and `H` toggles a panel
that lists the controls. The overlay is `aria-hidden`, because screen-reader
users already hear the `H` help. Its text comes from the `messages` bundle
(`shortcutsHint`, `shortcutsTitle`, `shortcuts`), so it is localized with the
rest.

**High contrast.** `highContrast` controls the plugin's *own* visuals: the
focus ring, the focus outline and the overlay. The default, `'auto'`, follows
the OS `prefers-contrast` and `forced-colors` settings and updates live. To
drive it from your own app setting, pass a boolean and update it with
`accessibility.applyOptions({ highContrast })`.

The plugin does **not** restyle the chart's series, grid or font. Instead, it
calls `onHighContrastChange(enabled)` when the state changes, and once on
attach. Apply your own high-contrast theme there; see the
[Readability](https://tradingview.github.io/lightweight-charts/tutorials/a11y/readability)
tutorial:

```js
addAccessibilityPlugin(chart, {
    showShortcuts: true,
    onHighContrastChange: enabled => {
        chart.applyOptions({ layout: { textColor: enabled ? '#000' : '#222' } });
        series.applyOptions({ lineWidth: enabled ? 4 : 2 });
    },
});
```

The plugin's example page shows both features (the "Enable high contrast" and
"Large font" buttons).

## Localization

Announcements are in English by default. Numbers and dates follow the chart's
locale, and every spoken string can be translated.

**Numbers and dates** come from the chart's
[`localization`](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/LocalizationOptions)
options. Dates and the summary's percentage (through `Intl.NumberFormat`) use
`localization.locale`. Announcements also use `localization.priceFormatter`
and `localization.timeFormatter` if you set them. A chart you have already
localized therefore gets localized announcements. See the [Custom locale](https://tradingview.github.io/lightweight-charts/tutorials/demos/custom-locale)
and [Price format](https://tradingview.github.io/lightweight-charts/tutorials/customization/price-format)
tutorials. To override this for the plugin only, set `priceFormatter` or
`timeFormatter`.

**Strings** come from the `messages` bundle. Every announced sentence is a
formatter function, so a translation controls word order and pluralization.
Single words are plain strings. Pass only the entries you want to change; the
rest stay English:

```js
import { addAccessibilityPlugin } from '@tradingview/lwc-plugin-accessibility';

addAccessibilityPlugin(chart, {
    chartTitle: 'Gráfico de precios',
    lang: 'es',
    messages: {
        ohlc: { close: 'cierre' },
        point: ({ position, total, time, label, values }) =>
            `${label} ${values}, ${time}. Punto ${position} de ${total}.`,
        help: ({ multiSeries }) =>
            `Flechas: puntos de datos.${multiSeries ? ' Arriba y abajo: series.' : ''}`,
    },
});
```

`lang` sets the BCP-47 `lang` attribute on the announced regions, so a screen
reader uses the right voice. It defaults to `localization.locale`. `messages`
and `lang` are the same for all panes.

The package ships a complete Spanish bundle, `esMessages`. Use it as is or as a
template for your own translation:

```js
import { addAccessibilityPlugin, esMessages } from '@tradingview/lwc-plugin-accessibility';

addAccessibilityPlugin(chart, { messages: esMessages, lang: 'es' });
```

`defaultMessages` is the English bundle. It is **frozen and read-only**: pass
your entries through `messages`, which merges them onto `defaultMessages`. Do
not mutate it. `paneLabel` receives `paneIndex` and `paneCount` along with the
title, so a translation can keep multi-pane titles distinct.
`defaultChartTitle` is used when `chartTitle` is not set. The `Enter` /
`Space` summary comes from `describeChart` if you set it, otherwise from
`messages.summary`.

## Notes

- **Semantic layer.** Beyond what [WCAG coverage](#wcag-coverage) lists, the
  overlay has `tabindex="0"`, the pane's table scaffolding is marked
  presentational, and the canvases get `aria-hidden`. The attribution link and
  other focusable chart internals are also hidden from the accessibility tree.
  The focus ring stays aligned with the canvas as you scroll or zoom.
- **Panes and series added later.** Series and panes added or removed at
  runtime are picked up on the next redraw. The controller compares its layers
  with `chart.panes()` and attaches or detaches only the difference, so focus
  in the other panes is kept. `accessibility.refresh()` runs this check at
  once; you rarely need it.
- **Series with different timestamps.** Series in a pane do not need to share
  timestamps. Navigation follows *time* on the chart's shared time scale. When
  you switch series with `↑` / `↓`, the focused time is kept: the nearest point
  in the new series is selected and paged into view. Visible-range scoping
  follows each series' own data.
- **Right-to-left pages.** The library forces `direction: ltr` on the chart
  element. The plugin reads the writing direction from the element you created
  the chart in, so on a right-to-left page its panels sit on the leading
  (right) side.
- **Time scale only.** The API is typed for a `Time`-based chart
  (`IChartApi`), not the generic `IChartApiBase<HorzScaleItem>`. Announcements
  format UTC timestamps and business days, and navigation maps points through
  the `Time` scale. A custom horizontal scale is not supported.

## Attaching the primitive directly

For low-level control, attach `AccessibilityPlugin` as a pane primitive
yourself. It takes `AccessibilityPaneOptions` and, as a second argument, the
index of the pane you attach it to. You need the index only for a pane other
than the first:

```js
import { AccessibilityPlugin } from '@tradingview/lwc-plugin-accessibility';

chart.panes()[1].attachPrimitive(
    new AccessibilityPlugin({ chartTitle: 'Volume' }, 1)
);
```

The index is used only to find the pane before the layer exists. The first
time the chart draws the primitive, it reports the pane it is really attached
to. From then on, the plugin follows that pane by identity, also when panes are
reordered. A wrong index therefore costs only one frame.

A directly attached primitive announces data updates through its own polite
live region, set with `announceDataUpdates` and `updateDebounceMs` instead of
`dataUpdates`.

## CSS class hooks

Every element the plugin adds has a stable class name, so you can restyle it
from your own stylesheet. These names are part of the public API and change
only in a major version.

| Class | Element |
| --- | --- |
| `lw-chart-a11y-layer` | Focusable semantic overlay of a pane (`role="application"`). |
| `lw-chart-a11y-description` | Visually hidden pane description (`aria-describedby` target). |
| `lw-chart-a11y-live-region` | Assertive region of a pane, for navigation announcements. |
| `lw-chart-a11y-status-region` | Polite region of a pane. Only on a directly attached primitive. |
| `lw-chart-a11y-shared-status-region` | The one chart-level polite region created by `addAccessibilityPlugin`. |
| `lw-chart-a11y-focus-ring` | Focus ring over the active point. |
| `lw-chart-a11y-shortcuts-hint` | The "Press H" hint (`showShortcuts`). |
| `lw-chart-a11y-shortcuts-panel` | The `H`-toggled shortcuts panel (`showShortcuts`). |
| `lw-chart-a11y-data-table` | The `T`-toggled table panel. |

The plugin sets its own geometry and colors inline, and an inline style wins
over a plain rule. Use `!important`, or use the matching option where one
exists: `focusIndicatorColor`, `focusIndicatorSize` or `highContrast`.

## Performance

The plugin puts only the active point into the DOM, never every data point.
Whether a series has 500 or 50,000 bars, each pane adds a fixed set of nodes:
the overlay, the hidden description, the assertive live region, the focus ring
and, with `showShortcuts`, the hint and panel. The chart adds one shared polite
region.

Scrolling and zooming move the focus ring without copying series data. After a
data change, the focused pane rereads the series right away. Other panes
reread it only to prepare an update announcement or, with announcements off,
when keyboard focus returns. Each reread takes time proportional to the series
length.
