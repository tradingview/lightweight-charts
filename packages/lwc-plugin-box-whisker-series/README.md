# Box and whisker series

A [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
that draws a box plot per time point. The box runs from the first to the third
quartile and is split at the median. Whiskers run out to the `min` and `max`
you give, and each outlier you list beyond them is drawn as a dot. You decide
where the whiskers end, for example at 1.5 times the interquartile range or at
the 5th and 95th percentiles. The values past them are the outliers.

Use it to show how a distribution changes over time rather than a single
value: intraday price distribution per day, latency percentiles per hour,
or the spread of forecasts per period.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-box-whisker-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-box-whisker-series": "https://unpkg.com/@tradingview/lwc-plugin-box-whisker-series/dist/box-whisker-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart } from 'lightweight-charts';
import { createBoxWhiskerSeries } from '@tradingview/lwc-plugin-box-whisker-series';

const chart = createChart(document.getElementById('container'));
const series = createBoxWhiskerSeries(chart, {
    whiskerColor: '#131722',
    lowerBoxColor: '#90BFF9',
    upperBoxColor: '#2962FF',
    medianColor: '#FFFFFF',
    outlierColor: '#F23645',
});

series.setData([
    { time: '2024-04-22', min: 55, q1: 70, median: 80, q3: 85, max: 95 },
    { time: '2024-04-23', min: 50, q1: 70, median: 78, q3: 83, max: 90, outliers: [40, 100] },
    { time: '2024-04-24' },
    { time: '2024-04-25', min: 58, q1: 68, median: 75, q3: 85, max: 90, upperBoxColor: '#F23645' },
]);
```

Each data point is `{ time, min, q1, median, q3, max, outliers? }`:

- The whiskers run from `min` to `q1` and from `q3` to `max`. The box runs
  from `q1` to `q3` and is split at the `median` into a lower and an upper
  half.
- `outliers` holds the values beyond the whiskers, each drawn as a dot. `null`
  means none. An outlier that is not a finite number is not drawn.
- A point without five finite numbers, for example with a missing or `null`
  one, is whitespace. It keeps its place on the time scale, is not drawn, and
  takes no part in the price scale.
- `whiskerColor`, `lowerBoxColor`, `upperBoxColor`, `medianColor` and
  `outlierColor` on a point override the series options of the same names for
  that point.

Autoscale covers the lowest and the highest of the five numbers and the
outliers. So every dot is in view, and a point whose numbers are out of order
still fits on the scale.

The price line and the last value label follow the median of the last point.
To change options at runtime, call `series.applyOptions({ ... })`.

### Creating the series

`createBoxWhiskerSeries(chart, options?, paneIndex?)` returns the standard
series API, typed `BoxWhiskerSeriesApi`. It adds a `BoxWhiskerSeries` with
`chart.addCustomSeries`. The class is also exported for
`chart.addCustomSeries(new BoxWhiskerSeries(), options)`. No option changes
the plot values, so both ways behave the same.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `priceLineVisible`, `lastValueVisible`, `priceFormat` and
`autoscaleInfoProvider`. The standard `color` option is not used for the box
plots. It colors the price line.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `whiskerColor` | `string` | `'rgba(106, 27, 154, 1)'` | Whiskers and their end caps. |
| `lowerBoxColor` | `string` | `'rgba(103, 58, 183, 1)'` | Lower half of the box, from `q1` to the median. |
| `upperBoxColor` | `string` | `'rgba(233, 30, 99, 1)'` | Upper half of the box, from the median to `q3`. |
| `medianColor` | `string` | `'rgba(106, 27, 154, 1)'` | Median line across the box. |
| `outlierColor` | `string` | `'rgba(149, 152, 161, 1)'` | Outlier dots. |

## Notes

- **Sizes.** The box is as wide as a candlestick body at the same bar spacing.
  Every part is centered on the whisker line in whole device pixels, the way
  the built-in candlestick centers its body on the wick. The median line spans
  the slot. Each whisker cap is as wide as a candlestick body at half the bar
  spacing. Outlier dots shrink with the box down to a 1.5 px radius, so they
  stay visible when the chart is zoomed out.
- **Rendering.** Only the points on screen are drawn. The series is never
  conflated: with `timeScale.enableConflation` on, every point is still drawn.
- **Hit testing** (`lightweight-charts` 5.2 and later). The series reports the
  part under the pointer within its `hitTestTolerance`, 3 px by default. The
  crosshair event's `hoveredInfo.objectId` is `'box-<point>'`,
  `'median-<point>'`, `'whisker-<point>'` or `'outlier-<point>-<index>'`.
  Here `<point>` is the point's position in `series.data()`, and `<index>` is
  the index into its `outliers`. The median line is drawn over the box and is
  reported on its own row of pixels. An outlier dot counts as a point, and the
  box and the lines as ranges. So a candle body under the pointer wins over a
  whisker that is only near it. Elsewhere between a point's lowest and highest
  value, the chart reports the series as hovered without an `objectId`, so
  check `objectId` before reading it. Older versions of the library do not
  call `hitTest`.
- **Migrating from plugin-examples.** In the `plugin-examples` collection this
  series was `WhiskerBoxSeries`. It took a `quartiles` array instead of the
  five named numbers, and `lowerQuartileFill` and `upperQuartileFill` for the
  box colors. The package was never published under those names, so it does
  not keep them.
