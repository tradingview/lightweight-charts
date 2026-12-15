# HLC area series

A [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
for high-low-close data. It draws the high, low and close as three lines and
fills the band between them in two colors: one from high to close, another
from close to low. It reads like a candlestick's range without the visual
weight of individual candles.

Use it to show a value together with its range over time. Examples are a
daily close between its high and low, a forecast with its confidence band, the
minimum, average and maximum of a metric, or a mid price between bid and ask.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-hlc-area-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-hlc-area-series": "https://unpkg.com/@tradingview/lwc-plugin-hlc-area-series/dist/hlc-area-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart } from 'lightweight-charts';
import { createHLCAreaSeries } from '@tradingview/lwc-plugin-hlc-area-series';

const chart = createChart(document.getElementById('container'));
const series = createHLCAreaSeries(chart, {
    highLineColor: '#089981',
    lowLineColor: '#F23645',
    closeLineColor: '#787B86',
});

series.setData([
    { time: '2024-04-22', high: 104.2, low: 98.7, close: 101.3 },
    { time: '2024-04-23', high: 105.0, low: 100.1, close: 104.6 },
    { time: '2024-04-24', high: 106.8, low: 103.2, close: 103.9 },
]);
```

Each data point is `{ time, high, low, close }`. A point missing any of the
three values is whitespace; see [Gaps in the data](#gaps-in-the-data).

The price line and the last value label follow `close`. To change options at
runtime, call `series.applyOptions({ ... })`.

### Gaps in the data

A point missing any of `high`, `low` and `close` is whitespace. The lines and
fills break at a run of whitespace instead of bridging it. A point whose price
falls off the scale is skipped rather than turned into a NaN coordinate.

Gaps work only with `createHLCAreaSeries`. It keeps whitespace passed through
`setData` and `update`, including historical corrections, and timestamps of
other series do not break the area. The low-level `HLCAreaSeries` view is
still exported, but without the helper's gap check it draws continuously,
because the chart does not pass whitespace to custom renderers.

Under time scale conflation, the area is drawn from buckets of several bars.
A whitespace run narrower than one bucket cannot be shown at that bar spacing.
It is absorbed into the bucket rather than breaking the area at every bar.
Zoom in past the conflation threshold to see the gap again.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `priceLineVisible`, `lastValueVisible`, `priceFormat` and
`autoscaleInfoProvider`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `highLineColor` | `string` | `'#049981'` | Color of the high line. |
| `lowLineColor` | `string` | `'#F23645'` | Color of the low line. |
| `closeLineColor` | `string` | `'#878993'` | Color of the close line. |
| `highAreaColor` | `string` | `'rgba(4, 153, 129, 0.2)'` | Fill between the high and close lines. |
| `lowAreaColor` | `string` | `'rgba(242, 54, 69, 0.2)'` | Fill between the close and low lines. |
| `highLineWidth` | `LineWidth` | `2` | Width of the high line, in CSS pixels, `1` to `4`. |
| `lowLineWidth` | `LineWidth` | `2` | Width of the low line, in CSS pixels, `1` to `4`. |
| `closeLineWidth` | `LineWidth` | `2` | Width of the close line, in CSS pixels, `1` to `4`. |
| `highLineStyle` | `LineStyle` | `LineStyle.Solid` | Dash pattern of the high line. |
| `lowLineStyle` | `LineStyle` | `LineStyle.Solid` | Dash pattern of the low line. |
| `closeLineStyle` | `LineStyle` | `LineStyle.Solid` | Dash pattern of the close line. |
| `highLineVisible` | `boolean` | `true` | Whether the high line is drawn. |
| `lowLineVisible` | `boolean` | `true` | Whether the low line is drawn. |
| `closeLineVisible` | `boolean` | `true` | Whether the close line is drawn. |
| `areaVisible` | `boolean` | `true` | Whether both fills are drawn. |
| `lineType` | `'simple' \| 'step'` | `'simple'` | How lines and fills join the points. `'step'` matches `LineType.WithSteps`. |
| `highAreaTopColor` | `string` | `''` | Top stop of a gradient for the high-close band. Used only with `highAreaBottomColor`. |
| `highAreaBottomColor` | `string` | `''` | Bottom stop of the high-close band gradient. Used only with `highAreaTopColor`. |
| `lowAreaTopColor` | `string` | `''` | Top stop of a gradient for the close-low band. Used only with `lowAreaBottomColor`. |
| `lowAreaBottomColor` | `string` | `''` | Bottom stop of the close-low band gradient. Used only with `lowAreaTopColor`. |
| `hoverPointRadius` | `number` | `4` | Radius of the dots drawn on the high, low and close of the hovered bar, in CSS pixels. `0` turns them off. |
| `areaTopColor` | `string` | none | **Deprecated.** Alias of `highAreaColor`. Wins when both are set. |
| `areaBottomColor` | `string` | none | **Deprecated.** Alias of `lowAreaColor`. Wins when both are set. |

A band gets a gradient only when both stops of its pair are set. Until then it
uses the flat `highAreaColor` or `lowAreaColor`. The gradient runs down the
whole pane, like the built-in Area series' `topColor` and `bottomColor`
without `relativeGradient`.

## Notes

- **Autoscale.** The price scale covers the full range from `low` to `high`,
  so the band is never clipped.
- **Edges.** The lines and fills continue past the first and last visible
  points, so they reach the edges of the pane while panning.
- **Hiding lines.** Line widths follow the library's `LineWidth` type, which
  has no `0`. To hide a line, use `highLineVisible`, `lowLineVisible` or
  `closeLineVisible`. To hide both fills, use `areaVisible`.
- **Hit testing** (`lightweight-charts` 5.2 and later). The series reports the
  bar under the cursor through `hitTest` and highlights its three values.
- **Conflation** (5.1 and later). Conflated points are merged as the highest
  high, the lowest low and the last close.
