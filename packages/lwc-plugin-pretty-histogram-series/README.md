# Pretty histogram series

A [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
that draws a histogram with rounded bars. Unlike the built-in histogram
series, it can round the outer corners of each bar, set the bar width as a
share of the bar spacing, color bars by their sign, draw a border and fade the
fill into a second color.

Use it for volume panes, single-value indicators, or any bar chart where the
default square bars look too heavy, such as dashboards and marketing pages.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-pretty-histogram-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-pretty-histogram-series": "https://unpkg.com/@tradingview/lwc-plugin-pretty-histogram-series/dist/pretty-histogram-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart } from 'lightweight-charts';
import { createPrettyHistogramSeries } from '@tradingview/lwc-plugin-pretty-histogram-series';

const chart = createChart(document.getElementById('container'));
const series = createPrettyHistogramSeries(chart, {
    color: '#2962FF',
    widthPercent: 60,
    radius: 6,
});

series.setData([
    { time: '2024-04-22', value: 12.5 },
    { time: '2024-04-23', value: -4.1 },
    { time: '2024-04-24', value: 8.3, color: '#F23645' },
]);
```

Each data point is `{ time, value, color? }`, as in the built-in histogram
series:

- `color` overrides the series colors for that bar.
- A point without a `value` is whitespace.

To change options at runtime, call `series.applyOptions({ ... })`.

### Two-tone bars

Set `upColor` and `downColor` to color each bar by its sign relative to
`base`, as volume panes usually do:

```js
series.applyOptions({
    base: 0,
    upColor: '#089981',
    downColor: '#F23645',
});
```

A per-point `color` still wins over both.

### The base line

Bars grow from `base`, `0` by default. Like the built-in histogram series, the
series always reports the base to the autoscale along with the values. Bars
are never cut off at the edge of the pane, and you need no custom
`autoscaleInfoProvider`.

### Creating the series

`createPrettyHistogramSeries(chart, options?, paneIndex?)` returns the
standard series API, typed with the plugin's data and options. Prefer it to
`chart.addCustomSeries(new PrettyHistogramSeries(), options)`.

`createPrettyHistogramSeries` passes `base`, the option that affects scaling,
to the series before the first `setData`. When you change `base` through
`series.applyOptions`, the helper rebuilds the plot values. This keeps
autoscaling, last value labels and crosshair values consistent. For this, the
helper keeps a shallow copy of the data, whitespace included, and sets it again
only when `base` changes. Streaming updates stay incremental.

The low-level `PrettyHistogramSeries` pane view is still exported for
integrations that pass their own options getter to its constructor. If you
pass `base` only to
`chart.addCustomSeries(new PrettyHistogramSeries(), options)`, the series does
not get it before the data is set on `lightweight-charts` 5.0. Without the
helper, `base` is read when the data is set, so change it before or together
with `setData` if the autoscale must follow it.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `priceLineVisible`, `lastValueVisible`, `priceFormat` and
`autoscaleInfoProvider`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `color` | `string` | `'#D63864'` | Bar fill color when no more specific color applies. |
| `upColor` | `string \| null` | `null` | Fill of bars at or above `base`. `null` falls back to `color`. |
| `downColor` | `string \| null` | `null` | Fill of bars below `base`. `null` falls back to `color`. |
| `base` | `number` | `0` | Price the bars grow from. Always within the autoscale range. |
| `widthPercent` | `number` | `50` | Bar width as a percentage of the bar spacing, `0` to `100`. Ignored in `'histogram'` mode. |
| `widthMode` | `'percent' \| 'histogram'` | `'percent'` | `'percent'` uses `widthPercent`.<br><br>`'histogram'` fills the bar spacing but a one pixel gap, as the built-in histogram does. |
| `minColumnWidth` | `number` | `1` | Minimum bar width, in CSS pixels. |
| `radius` | `number` | `4` | Corner radius of the bar's outer end, in CSS pixels: the top of a positive bar, the bottom of a negative one. At most half the bar width and the bar height. |
| `roundInnerCorners` | `boolean` | `false` | Whether to round the corners at the `base` end too, with the same radius. |
| `borderColor` | `string \| null` | `null` | Bar border color. `null` for no border. |
| `borderWidth` | `number` | `1` | Border width, in CSS pixels. Drawn only when `borderColor` is set. |
| `gradientColor` | `string \| null` | `null` | Color the fill fades into at the bar's outer end. `null` for a flat fill. |
| `highlightHovered` | `boolean` | `false` | Whether to fade every bar but the one under the cursor while the series is hovered. Requires 5.2 or later. |

## Notes

- **Matching the built-in histogram.** In `'histogram'` width mode and at
  `widthPercent: 100`, bar widths match the built-in histogram exactly. They
  use the same pixel grid and the same one-pixel gap, and carry no alignment
  across a whitespace gap.
- **Rendering.** Flat bars without a border are drawn in batches: consecutive
  bars of the same color are filled in one canvas operation. With
  `borderColor`, `gradientColor` or `highlightHovered` set, bars are painted
  one by one.
- **Hit testing** (`lightweight-charts` 5.2 and later). The series reports the
  hovered bar through the crosshair as `bar-<index>`. Older versions do not
  call `hitTest`, and `highlightHovered` has no effect before 5.2.
- **Conflation** (5.1 and later). Conflated points keep the later one, as in
  the built-in histogram series. Older versions do not call
  `conflationReducer`.
