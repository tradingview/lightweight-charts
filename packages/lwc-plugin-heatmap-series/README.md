# Heatmap series

A [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
that draws a column of cells for each time point. Each cell covers a price
range and is colored by an amount.

Use it to show how something is spread over prices through time. Examples are
the size resting at each level of an order book, the volume traded at each
price, the density of a forecast, or any value bucketed by price.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-heatmap-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-heatmap-series": "https://unpkg.com/@tradingview/lwc-plugin-heatmap-series/dist/heatmap-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart } from 'lightweight-charts';
import { createColorScale, createHeatmapSeries } from '@tradingview/lwc-plugin-heatmap-series';

const chart = createChart(document.getElementById('container'));
const series = createHeatmapSeries(chart, {
    cellShader: createColorScale({ stops: ['rgba(41, 98, 255, 0.1)', '#2962FF', '#F23645'] }),
    cellGap: 1,
});

series.setData([
    {
        time: '2024-04-22',
        cells: [
            { low: 100, high: 101, amount: 20 },
            { low: 101, high: 102, amount: 80 },
        ],
    },
    {
        time: '2024-04-23',
        cells: [
            { low: 100, high: 101, amount: 60 },
            { low: 101, high: 102, amount: 40 },
        ],
    },
    { time: '2024-04-24' },
]);
```

Each data point is `{ time, cells }`, and each cell is `{ low, high, amount }`:

- A cell is drawn from `low` to `high` across the point's whole slot. Its color
  is what `cellShader(amount, range)` returns.
- `low` and `high` can come in either order. The cells of a column can come in
  any order.
- Cells should not overlap. Cells of the same color are filled together, so
  where two overlap, their colors decide which one shows, not their order.
- A cell is skipped if it is `null`, as a JSON feed may send, or if its `low`,
  `high` or `amount` is not a finite number.
- A point with no cell to draw is whitespace. This includes a missing or
  `null` `cells`.

The series autoscales to the lowest and highest cell edge of the points on
screen. The price line and the last value label are off by default. They show
the middle between a column's lowest and highest edge. To change options at
runtime, call `series.applyOptions({ ... })`.

### Colors

The shader gets the cell's amount and the range of the amounts in view,
`{ min, max }`. The range is the lowest and highest amount among the cells of
the points on screen. A shader can spread its colors over this range instead
of a fixed maximum, so the colors keep their spread as the chart scrolls.

`createColorScale({ stops, domain?, steps? })` builds a shader from a list of
colors:

```js
const shader = createColorScale({
    // Spread evenly from the low end to the high end.
    stops: ['rgba(41, 98, 255, 0.1)', '#2962FF', '#F7A600', '#F23645'],
    // The amounts that take the first and the last stop. Without it, the
    // range of the amounts in view.
    domain: [0, 100],
    // How many colors the scale holds, 2 to 1024. Defaults to 32.
    steps: 16,
});
```

- **Stops.** A stop can be any CSS color the canvas accepts. Stops are mixed
  with premultiplied alpha, as in CSS gradients. A stop the canvas cannot
  parse is left out, and so is one in a color space other than sRGB, such as
  `oklch()`. Without a DOM, as in server-side rendering, only `#rrggbb`,
  `rgb()` and `rgba()` stops can be read.
- **Domain.** An amount outside the domain takes the color at that end. A
  domain with the high end first reverses the scale. A domain whose ends are
  not both finite numbers is ignored.
- **Steps.** The colors are computed once, so the shader builds no color
  strings while drawing. Fewer steps mean more cells share a fill.

You can also write your own shader:

```js
series.applyOptions({
    cellShader: (amount, range) => (amount > (range.min + range.max) / 2 ? '#F23645' : '#2962FF'),
});
```

It is called for every cell on screen on every paint, so keep it cheap.
Return a limited set of colors: cells are filled together, once per color per
paint. A cell whose color the canvas cannot parse is not drawn.

### Creating the series

`createHeatmapSeries(chart, options?, paneIndex?)` returns the standard series
API, typed with the plugin's data and options. Prefer it to
`chart.addCustomSeries(new HeatmapSeries(), options)`.

The `HeatmapSeries` class is still exported for
`chart.addCustomSeries(new HeatmapSeries(), options)`. The helper's options
type keeps `cellShader` a function, in `createHeatmapSeries` and in
`applyOptions`, so an inline shader gets typed parameters. With
`chart.addCustomSeries`, the library's `DeepPartial` turns a function option
into an object type.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `priceFormat` and `autoscaleInfoProvider`. Here `lastValueVisible` and
`priceLineVisible` default to `false`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `cellShader` | `(amount: number, range: { min: number; max: number }) => string` | green, from faint at `0` to opaque at `100` | Returns a cell's fill color. A value that is not a function falls back to the default. |
| `cellGap` | `number` | `1` | Space between neighboring cells and columns, in CSS pixels. `0` for none. |
| `cellBorderWidth` | `number` | `0` | Width of the border inside each cell's edge, in CSS pixels. `0` for none. |
| `cellBorderColor` | `string` | `'rgba(255, 255, 255, 1)'` | Color of the cell border. A color the canvas cannot parse draws no border. |

Gaps and borders follow these rules:

- The gap is left out along a side where the cell is at most three times as
  long. The border is left out along a side where the cell, less the gap, is
  at most three times as long.
- Both are rounded to whole device pixels along each axis. Whether a cell is
  long enough for them is decided before its edges are rounded, so cells of
  one size all get them or all go without.
- A negative width counts as `0`. A width that is not a number counts as the
  default.

## Notes

- **Cell edges.** Cells whose price edges meet share a pixel edge, and so do
  neighboring columns. With `cellGap: 0`, they leave no thin gap and do not
  overlap, at any zoom level and device pixel ratio.
- **Rendering.** Only the points on screen are drawn, and of their cells only
  those on the pane. A cell whose two edges round to the same device pixel is
  not drawn. This can happen to a cell under a pixel tall.
- **Conflation.** The series has no `conflationReducer`, so the chart never
  merges its points. Zoomed out to a bar spacing under a device pixel, every
  column is still computed. Columns that round to no width are skipped.
- **Hit testing** (`lightweight-charts` 5.2 and later). The series reports the
  cell under the pointer. The pointer must be in the column's slot and within
  the series' `hitTestTolerance` above or below the cell, 3 px by default. The
  crosshair's `hoveredInfo.objectId` is `'cell-<index>'`, the index into that
  point's `cells`. Read the cell from the point in `param.seriesData`.
  Elsewhere between a column's lowest and highest edge, holes included, the
  chart reports the series as hovered without an `objectId`. Check `objectId`
  before you read a cell. Hovering does not change how the series is drawn.
- **Hovered series on top** (5.2 and later). By default the chart draws the
  hovered series above the others. A heatmap is hovered anywhere over the span
  of its columns, so it then covers a price series drawn on top of it. To keep
  the other series on top, create the chart with `hoveredSeriesOnTop: false`.
- **Migrating from plugin-examples.** The `plugin-examples` collection spelled
  the types `HeatMapSeries`, `HeatMapData`, `HeatMapSeriesOptions` and
  `HeatMapCellShader`. The package spells them `HeatmapSeries`, `HeatmapData`,
  `HeatmapSeriesOptions` and `HeatmapCellShader`. `HeatmapCell` is unchanged.
