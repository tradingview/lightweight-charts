# Vertical line

A [series primitive](https://tradingview.github.io/lightweight-charts/docs/plugins/series-primitives)
that draws a full-height vertical line at a given time, with an optional label
on the time axis. Attach the line to a series. It then follows that series'
time scale as the user scrolls and zooms.

Use it to mark a moment that matters on your chart:

- An event, such as earnings, a news release or a dividend date.
- A trade, such as entry and exit points, with a label like `Buy` or `Sell`.
- A boundary, such as a session open or close, the start of a backtest, or
  the current bar.

Each line is a separate primitive. Place as many as you need on the same
series, each with its own color, width and label.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-vertical-line
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-vertical-line": "https://unpkg.com/@tradingview/lwc-plugin-vertical-line/dist/vertical-line.standalone.js"
  }
}
</script>
```

## Usage

Create a line for a time that exists in your series data, then attach it to
that series:

```js
import { createChart, LineSeries } from 'lightweight-charts';
import { VerticalLine } from '@tradingview/lwc-plugin-vertical-line';

const chart = createChart(document.getElementById('container'));
const series = chart.addSeries(LineSeries);
series.setData(data);

const earningsLine = new VerticalLine('2024-04-25', {
    color: '#2962FF',
    width: 2,
    showLabel: true,
    labelText: 'Earnings',
    labelBackgroundColor: '#2962FF',
    labelTextColor: '#FFFFFF',
});
series.attachPrimitive(earningsLine);
```

To remove a line, detach it from the series:

```js
series.detachPrimitive(earningsLine);
```

The `time` argument accepts any
[`Time`](https://tradingview.github.io/lightweight-charts/docs/api/type-aliases/Time)
value the chart supports: a business day string, a `BusinessDay` object or a
UTC timestamp. Use the same format as your series data.

To change a line after creating it, call `applyOptions` and `setTime`:

```js
earningsLine.applyOptions({ color: '#F23645', labelText: 'Moved' });
earningsLine.setTime('2024-05-02');
```

## Options

Pass the options as the second constructor argument. The defaults are
exported as `defaultOptions`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `color` | `string` | `'green'` | Line color. |
| `width` | `number` | `3` | Line width, in CSS pixels. |
| `lineStyle` | `LineStyle` | `LineStyle.Solid` | Dash pattern of the line. |
| `lineVisible` | `boolean` | `true` | Draw the line. `false` leaves only the time-axis label. |
| `showLabel` | `boolean` | `false` | Show a label at the line's position on the time axis. |
| `tickVisible` | `boolean` | `true` | Draw the tick mark of the time-axis label. |
| `labelText` | `string` | `''` | Text of the time-axis label. Overrides `labelFormatter` when set. |
| `labelFormatter` | `(time) => string` | time-axis format | Builds the label text from the line's time while `labelText` is empty. |
| `labelBackgroundColor` | `string` | `'green'` | Label background color. |
| `labelTextColor` | `string` | `'white'` | Label text color. |
| `zOrder` | `'bottom' \| 'normal' \| 'top'` | `'normal'` | Layer the line is drawn in. |
| `snap` | `'exact' \| 'nearest'` | `'exact'` | `'exact'` draws only at a bar's time. `'nearest'` uses the closest bar. |
| `draggable` | `boolean` | `false` | Lets the user drag the line along the time scale. |
| `hitTestTolerance` | `number` | `4` | Distance from the line, in CSS pixels, that still counts as a hit. |
| `id` | `string` | `'vertical-line'` | Reported as `externalId` for a hit on this line. |
| `badge` | `Partial<VerticalLineBadgeOptions> & { text }` | none | Text badge drawn on the line. Omit it for no badge. |

The default `labelFormatter` formats the time the way the chart's own time
axis does.

### Badge

A badge is a short caption drawn on the line itself. Use it for text that
should stay next to the line rather than on the time axis:

```js
series.attachPrimitive(new VerticalLine('2024-04-25', {
    badge: { text: 'Earnings', backgroundColor: '#2962FF' },
}));
```

| Badge option | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | `''` | Badge text. An empty string hides the badge. |
| `color` | `string` | `'white'` | Text color. |
| `backgroundColor` | `string` | `'green'` | Background color. |
| `borderColor` | `string` | none | Border color. Omit it for no border. |
| `borderWidth` | `number` | `0` | Border width, in CSS pixels. |
| `borderRadius` | `number` | `4` | Corner radius of the background, in CSS pixels. |
| `font` | `string` | system sans-serif, 12px | CSS `font` shorthand. |
| `padding` | `number` | `4` | Space between the text and the edge of the background. |
| `margin` | `number` | `4` | Distance from the line and from the pane edge. |
| `verticalAlign` | `'top' \| 'middle' \| 'bottom'` | `'top'` | Where along the line the badge sits. |
| `horizontalAlign` | `'left' \| 'right'` | `'right'` | Side of the line the badge sits on. |

The badge defaults are exported as `defaultBadgeOptions`.

### Dragging

With `draggable: true`, the user can move the line along the time scale with
the pointer. `timeChanged()` reports every new time:

```js
const line = new VerticalLine('2024-04-25', { draggable: true });
series.attachPrimitive(line);
line.timeChanged().subscribe(time => console.log(time));
```

During a drag, the chart's own scroll and scale handling is suspended, so the
chart does not pan under the pointer. Only one line per chart holds that
suspension at a time. Where two draggable lines overlap, the one attached
first takes the gesture and the other ignores it. This way the chart's options
are restored exactly once.

Ownership is tracked per loaded copy of this module. Two bundles of the plugin
on the same page each track their own owner. If you attach overlapping
draggable lines, load the plugin once per page.

## Notes

- **Snapping.** With the default `snap: 'exact'`, the line is drawn only when
  its time is a bar of the chart's time scale. A time between bars or outside
  the data draws nothing, and its time-axis label is hidden too. Use
  `snap: 'nearest'` to place the line on the closest bar.
- **Several panes.** The line spans the full height of its series' pane. To
  mark a time across several panes, attach a line to a series in each pane.
- **Time-axis label.** The chart's time axis renders the label. It uses the
  axis font and is hidden with the axis when `timeScale.visible` is `false`.
- **Deprecated names.** `VertLine` and `VertLineOptions` are still exported as
  deprecated aliases of `VerticalLine` and `VerticalLineOptions`. The old
  `new VertLine(chart, series, time, options)` constructor form still works,
  and the chart and series arguments are ignored. Both will be removed in a
  future major version.
