# Stacked bars series

A [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
that stacks several values per time point into one column. Each value is a
segment on top of the previous one. The column height shows the total, and the
segments show its composition.

Use it to show composition over time in discrete periods, when a bar reads
better than an area. Examples are volume by venue, revenue by product line or
trades by side.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-stacked-bars-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-stacked-bars-series": "https://unpkg.com/@tradingview/lwc-plugin-stacked-bars-series/dist/stacked-bars-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart } from 'lightweight-charts';
import { createStackedBarsSeries } from '@tradingview/lwc-plugin-stacked-bars-series';

const chart = createChart(document.getElementById('container'), {
    timeScale: { minBarSpacing: 3 },
});
const series = createStackedBarsSeries(chart, {
    colors: ['#2962FF', '#F23645', '#FF9800'],
});

series.setData([
    { time: '2024-04-22', values: [12, 8, 5] },
    { time: '2024-04-23', values: [14, 7, 6] },
    { time: '2024-04-24', values: [11, 9, 4] },
]);
```

Each data point is
`{ time, values: number[], colors?: (string | undefined)[] }`:

- The array order is the stacking order. `values[0]` is the bottom segment.
- A value that is not finite is skipped. The segments above it do not shift.
- A point with an empty or missing `values` array is whitespace.

Values are stacked from `base`, `0` by default. A positive value continues
away from the base. A negative value comes back toward the base and past it.
So a point with mixed signs stays contiguous and its segments never overlap.

The price line and the last value label follow the column total. To change
options at runtime, call `series.applyOptions({ ... })`.

### Per-point colors

A point's `colors` field overrides the `colors` series option for this
point's segments only. A missing or `undefined` entry falls back to the series
color for that segment.

```js
series.setData([
    { time: '2024-04-22', values: [12, 8, 5] },
    { time: '2024-04-23', values: [14, 7, 6], colors: ['#000000', undefined, '#BBBBBB'] },
]);
```

### Creating the series

`createStackedBarsSeries(chart, options?, paneIndex?)` returns the standard
series API, typed with the plugin's data and options. Prefer it to
`chart.addCustomSeries(new StackedBarsSeries(), options)`.

`createStackedBarsSeries` passes the options that affect scaling (`base`,
`percent` and `stackOrder`) to the series before the first `setData`. When you
change them through `series.applyOptions`, the helper rebuilds the plot
values. This keeps autoscaling, last value labels and crosshair values
consistent. For this, the helper keeps a shallow copy of the data, whitespace
included, and sets it again only when a scaling option changes. Streaming
updates stay incremental.

The low-level `StackedBarsSeries` pane view is still exported for
integrations that pass their own options getter to its constructor. If you
pass scaling options only to
`chart.addCustomSeries(new StackedBarsSeries(), options)`, the series does not
get them before the data is set on `lightweight-charts` 5.0.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `priceLineVisible`, `lastValueVisible`, `priceFormat` and
`autoscaleInfoProvider`. The standard `color` option does not color the
segments. It colors the price line.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `colors` | `string[]` | `['#2962FF', '#E1575A', '#F28E2C', 'rgb(164, 89, 209)', 'rgb(27, 156, 133)']` | Fill color of each segment, in stacking order. Repeats if there are more values than colors. An empty array falls back to the default. |
| `base` | `number` | `0` | Price the columns are stacked from. |
| `columnWidthMode` | `'histogram' \| 'percent'` | `'histogram'` | `'histogram'`: as wide as the bar spacing allows, with a one pixel gap, as the built-in histogram.<br><br>`'percent'`: uses `widthPercent`. |
| `widthPercent` | `number` | `80` | Column width as a percentage of the bar spacing, `0` to `100`. Used only in `'percent'` mode. |
| `segmentBorderColor` | `string` | `'#FFFFFF'` | Color of the border inside each segment's edge. |
| `segmentBorderWidth` | `number` | `0` | Segment border width, in pixels. `0` for no border. |
| `radius` | `number` | `0` | Corner radius of the two ends of a column, in pixels. |
| `stackOrder` | `'normal' \| 'reverse'` | `'normal'` | `'normal'` puts `values[0]` closest to the base.<br><br>`'reverse'` puts the last value there.<br><br>Colors stay with their value. |
| `percent` | `boolean` | `false` | Whether to scale each point's segments to a total of 100 in absolute terms, for a 100% stacked chart. |

A point's own `colors` field overrides the `colors` option for that point; see
[Per-point colors](#per-point-colors).

## Notes

- **Zooming out.** By default, the column width follows the bar spacing, with
  a small gap between columns. To keep columns from collapsing when the user
  zooms out, set `timeScale.minBarSpacing`, as in the example above. Or switch
  to `columnWidthMode: 'percent'` for a fixed share of the slot.
- **Autoscale.** The price scale covers the whole run of the stack, not only
  its total, so a column with negative values stays fully in view. The helper
  measures the same ordered, normalized and offset bands that are drawn. So
  `percent`, a nonzero `base` and `stackOrder: 'reverse'` autoscale without a
  custom range provider.
- **Hit testing** (`lightweight-charts` 5.2 and later). The series reports the
  hovered segment through `hitTest`. The `objectId` is the index of the value
  within the point. While a segment is hovered, the other segments are dimmed.
- **Conflation** (5.1 and later). Conflated points are merged by summing each
  band. Older versions call neither `hitTest` nor `conflationReducer`.
