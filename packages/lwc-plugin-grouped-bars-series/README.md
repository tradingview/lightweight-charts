# Grouped bars series

A [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
that draws several values per time point as columns side by side, one group
of columns per point.

Use it to compare a few quantities period by period, when a stack would hide
the smaller ones: revenue by region per quarter, buy and sell volume per day,
or a forecast next to the actual value.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-grouped-bars-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-grouped-bars-series": "https://unpkg.com/@tradingview/lwc-plugin-grouped-bars-series/dist/grouped-bars-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart } from 'lightweight-charts';
import { createGroupedBarsSeries } from '@tradingview/lwc-plugin-grouped-bars-series';

const chart = createChart(document.getElementById('container'), {
    timeScale: { barSpacing: 18, minBarSpacing: 6 },
});
const series = createGroupedBarsSeries(chart, {
    colors: ['#2962FF', '#F23645', '#FF9800'],
    widthPercent: 80,
});

series.setData([
    { time: '2024-04-22', values: [12, 8, 5] },
    { time: '2024-04-23', values: [14, -7, 6] },
    { time: '2024-04-24' },
    { time: '2024-04-25', values: [11, 9, 4], colors: [undefined, '#131722'] },
]);
```

Each data point is
`{ time, values: (number | null)[], colors?: (string | undefined)[] }`:

- The array order is the column order: `values[0]` is the leftmost column of
  the group.
- Columns grow from `base`, `0` by default. They go up for values above it and
  down for values below it.
- Some values leave their column empty: `null`, a number that is not finite,
  and a value equal to `base`, which would draw a column of no height. Such
  values stay out of the autoscale range, and the other columns keep their
  places. Use `null` for a missing value from JSON, which has no `NaN`.
- A point with an empty or missing `values` array is whitespace. It keeps its
  place on the time scale and draws nothing. So does a point none of whose
  values draws a column.
- `colors` overrides the `colors` series option for this point's columns
  only. A missing or `undefined` entry keeps the series color for that column.

Every group is split into as many columns as the longest point has values, so
a column has the same width in every group. A point with fewer values leaves
its last columns empty.

The price line and the last value label follow the last value of the last
point that draws a column. To change options at runtime, call
`series.applyOptions({ ... })`.

### Creating the series

`createGroupedBarsSeries(chart, options?, paneIndex?)` returns the standard
series API, typed with the plugin's data and options. Prefer it to
`chart.addCustomSeries(new GroupedBarsSeries(), options)`.

`createGroupedBarsSeries` passes `base` to the series before the first
`setData`. This keeps the base line in the autoscale range from the start, and
lets `series.applyOptions({ base })` rescale the series without setting the
data again. For this, the helper keeps a shallow copy of the data. It counts
the columns once per data change: after a streamed `update()`, it recounts
them over all the points once, on the next redraw.

The `GroupedBarsSeries` class is still exported for
`chart.addCustomSeries(new GroupedBarsSeries(), options)`. A series added this
way gets its options only at the first render. The data set before then is
read as if `base` were `0` until you set the data again. For example, values
around 100 with `base: 50` are stretched down to 0, and a value of `0`, equal
to that assumed base, draws nothing. Such a series also counts the columns
over all its points on every redraw: after a scroll, a zoom or a data change.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `priceLineVisible`, `lastValueVisible`, `priceFormat` and
`autoscaleInfoProvider`. The standard `color` option is not used for the
columns. It colors the price line and the last value label.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `colors` | `string[]` | `['#2962FF', '#E1575A', '#F28E2C', 'rgb(164, 89, 209)', 'rgb(27, 156, 133)']` | Fill color of each column, in the order of `values`. |
| `base` | `number` | `0` | Price the columns start from. Always within the autoscale range. |
| `columnWidthMode` | `'percent' \| 'histogram'` | `'percent'` | How wide a group is: set by `widthPercent`, or as wide as the built-in histogram's columns. |
| `widthPercent` | `number` | `80` | Share of the bar spacing each group fills in `percent` mode, from `0` to `100`. |

If there are more values than colors, the colors repeat. An empty `colors`
array falls back to the default. A point's own `colors` field overrides this
option for that point; see the data format under [Usage](#usage).

In `histogram` mode, a group fills the whole bar spacing but a one pixel gap.
In `percent` mode, the rest of the bar spacing is the gap between neighboring
groups. At `widthPercent: 100` the groups touch, or are a device pixel apart
where the bar spacing covers a fractional number of device pixels.

## Notes

- **Column widths.** In `percent` mode every group is the same whole number of
  device pixels wide. In `histogram` mode groups can differ by a pixel, as the
  built-in histogram's columns do, to keep the gap between them even. Each
  group's width is split among its columns. They leave no thin gap, do not
  overlap and differ by at most one pixel, as long as every column gets at
  least one device pixel.
- **Zooming out.** To keep at least one device pixel per column, set
  `timeScale.minBarSpacing`. Below that, every column still gets a pixel and
  columns share pixels. The tallest are drawn first, so the shorter ones stay
  visible.
- **Rendering.** Only the points on screen are drawn. The series is never
  conflated: with `timeScale.enableConflation` on, every point is still drawn.
- **Hit testing** (`lightweight-charts` 5.2 and later). The series reports the
  column nearest the pointer within its `hitTestTolerance`, 3 px by default.
  The crosshair event's `hoveredInfo.objectId` is `'column-<point>-<index>'`.
  Here `<point>` is the point's position in `series.data()`, and `<index>` is
  the column's index in its `values`. The nearest column can belong to the
  next point, so read the point from `<point>`, not from the crosshair's time.
  Elsewhere between a point's lowest and highest value or the base, the chart
  reports the series as hovered without an `objectId`. Older versions of the
  library do not call `hitTest`.
