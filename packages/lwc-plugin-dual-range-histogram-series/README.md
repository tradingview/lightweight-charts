# Dual range histogram series

A [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
that draws columns above and below a zero line. At each time point it can show
up to two nested columns in each direction: an outer range in a lighter color
and an inner range in a darker color.

By default the columns are sized in pixels, not in price units. The series has
a fixed height: the largest value gets the full height, and the other columns
are scaled to it. This makes the series a compact overlay. It sits on the zero
line of another series' price scale and does not disturb that scale. To read
the values as prices and autoscale like any other series, set
`scaleMode: 'price'`.

Use it to show paired values around a center line. For example: buy and sell
volume with an inner share of "aggressive" orders, bid and ask depth, or
inflows and outflows with a highlighted component. Any positive and negative
pair with a nested subset fits.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-dual-range-histogram-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-dual-range-histogram-series": "https://unpkg.com/@tradingview/lwc-plugin-dual-range-histogram-series/dist/dual-range-histogram-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart, BaselineSeries } from 'lightweight-charts';
import { createDualRangeHistogramSeries } from '@tradingview/lwc-plugin-dual-range-histogram-series';

const chart = createChart(document.getElementById('container'), {
    timeScale: { barSpacing: 21, minBarSpacing: 4 },
});

const histogram = createDualRangeHistogramSeries(chart, {
    priceLineVisible: false,
    lastValueVisible: false,
});
histogram.setData([
    { time: '2024-04-22', values: [120, 45, -80, -30] },
    { time: '2024-04-23', values: [90, 60, -110, -20] },
    { time: '2024-04-24', values: [140, 35, -60, -40] },
]);

// A main series sharing the price scale; the histogram sits on its zero line.
const baseline = chart.addSeries(BaselineSeries, {
    baseValue: { type: 'price', price: 0 },
});
baseline.setData(mainData);
```

Each data point is `{ time, values: number[], colors? }`:

- `values` is `[upOuter, upInner, downOuter, downInner]`. The styling options
  use the same names for the columns. Positive values draw upward, negative
  values downward.
- A point may carry more than four values. The four columns then repeat, so
  `values[4]` is styled as `upOuter` again.
- An empty or missing `values` array makes the point whitespace.
- A `colors` entry overrides the series color for the column at the same
  position. An `undefined` entry keeps the series color.

Colors and corner radii are set per column:

```js
histogram.applyOptions({
    colors: {
        upOuter: '#BBDEFB',
        upInner: '#1565C0',
        downOuter: '#FFE0B2',
        downInner: '#EF6C00',
    },
    borderRadius: { upOuter: 8, upInner: 4, downOuter: 8, downInner: 4 },
    borderColor: '#131722',
    borderWidth: 1,
});
```

To change options at runtime, call `histogram.applyOptions({ ... })`.

### Keeping the histogram in view

In the default `pixels` scale mode, the histogram is `maxHeight` pixels tall
and centered on `baseValue`. It does not report its values to the price scale,
so it never distorts the scaling of the main series. But if the base line is
close to the top or bottom of the pane, the columns are clipped.
`keepPixelSeriesInView` reserves room by setting the price scale's margins. It
keeps them correct while the chart is resized:

```js
import { keepPixelSeriesInView } from '@tradingview/lwc-plugin-dual-range-histogram-series';

const stop = keepPixelSeriesInView(chart, histogram);
// … later, before removing the chart:
stop();
```

The helper follows the series' current pane, including pane resizing and
moves. It uses a sizing primitive attached to the series. Call `stop()` before
removing the chart. Calling `stop()` more than once is safe.

To reserve room for a height other than the series' own `maxHeight`, pass it
as the third argument.

### Scale modes

With `scaleMode: 'price'`, the values are prices measured from `baseValue`.
The price scale autoscales the columns like any other series. `maxHeight` and
`normalize` are then ignored, and no margins need reserving.

In `pixels` mode, `normalize` sets what the heights are scaled against:

- `'visible'`, the default: the columns rescale as you pan.
- `'all'`: relative heights stay the same across the whole data set.
- A number: the value that fills half of `maxHeight`.

### Creating the series

`createDualRangeHistogramSeries(chart, options?, paneIndex?)` returns the
standard series API, typed with the plugin's data and options. Prefer it to
`chart.addCustomSeries(new DualRangeHistogramSeries(), options)`.

`createDualRangeHistogramSeries` passes the scaling options to the series
before the first `setData`. When they change through `series.applyOptions`,
it rebuilds the plot values. This keeps autoscaling, last value labels and
crosshair values consistent with `scaleMode` and `baseValue`. For this, the
helper keeps a shallow copy of the data, including whitespace. It re-ingests
the data only when a scaling option changes. Streaming updates stay incremental.

The low-level `DualRangeHistogramSeries` pane view is still exported for
integrations that pass their own options getter to its constructor. Passing
the scaling options only to
`chart.addCustomSeries(new DualRangeHistogramSeries(), options)` cannot make
them available before the data is ingested on `lightweight-charts` 5.0. Use
the helper instead.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `priceLineVisible`, `lastValueVisible`, `priceFormat` and
`autoscaleInfoProvider`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `colors` | `{ upOuter, upInner, downOuter, downInner }` of `string` | `{ upOuter: '#ACE5DC', upInner: '#42BDA8', downOuter: '#FCCACD', downInner: '#F77C80' }` | Fill color of each column. |
| `borderRadius` | `{ upOuter, upInner, downOuter, downInner }` of `number` | `{ upOuter: 2, upInner: 0, downOuter: 2, downInner: 0 }` | Corner radius of each column's outer end, in CSS pixels. |
| `borderColor` | `string \| null` | `null` | Border color of the columns. `null` for no border. |
| `borderWidth` | `number` | `1` | Border width, in CSS pixels. Drawn only when `borderColor` is set. |
| `maxHeight` | `number` | `130` | Total height of the histogram, in CSS pixels. `pixels` mode only. |
| `scaleMode` | `'pixels' \| 'price'` | `'pixels'` | Column heights in fixed pixels or in prices from `baseValue`. See [Scale modes](#scale-modes). |
| `normalize` | `'visible' \| 'all' \| number` | `'visible'` | What heights are scaled against in `pixels` mode. See [Scale modes](#scale-modes). |
| `gap` | `number` | `0` | Gap between the upward and the downward half, in CSS pixels. |
| `widthPercent` | `number` | `100` | Column width as a percentage of the bar spacing, from `0` to `100`. |
| `baseValue` | `number` | `0` | Price the columns are centered on. |
| `highlightHovered` | `boolean` | `false` | On hover, fade every point except the one under the cursor. |

A per-point `colors` entry overrides `colors`. With `maxHeight`, the largest
value reaches half of it above or below the base line. `highlightHovered`
needs `lightweight-charts` 5.2 or later and has no effect before it.

## Notes

- **Column order.** Columns are matched to `colors` and `borderRadius` by
  their **position** in `values`, not by their sign. A negative value in the
  `upOuter` slot points downward but is still drawn in the `upOuter` color.
- **Nesting.** Columns of the same point share one width and position. Values
  are drawn in array order, so later (inner) values paint over earlier (outer)
  ones. For the nested look, keep inner values smaller than outer ones.
- **Pixel grid.** Column widths follow the same pixel grid as the built-in
  histogram series. The alignment is not carried across a gap of whitespace.
- **Skipped values.** Values that are not finite are skipped. Nothing is drawn
  when there is no value to scale the columns against, for example in an
  all-zero data set.
- **Library versions.** Lightweight Charts™ 5.2 and later calls `hitTest`,
  which reports the hovered point through the crosshair as `bar-<index>`.
  5.1 and later calls `conflationReducer`. Older versions never call them.
