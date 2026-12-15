# Lollipop series

A [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
that draws each value as a dot on a stem. The stem runs up or down from a base
line, `0` by default.

Use it instead of a histogram for values that swing around a reference, such
as daily returns, net flows or the difference from a target. The dot marks the
value, and the stem shows how far it is from the base.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-lollipop-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-lollipop-series": "https://unpkg.com/@tradingview/lwc-plugin-lollipop-series/dist/lollipop-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart } from 'lightweight-charts';
import { createLollipopSeries } from '@tradingview/lwc-plugin-lollipop-series';

const chart = createChart(document.getElementById('container'));
const series = createLollipopSeries(chart, {
    base: 0,
    lineWidth: 2,
    markerSize: 8,
});

series.setData([
    { time: '2024-04-22', value: 4.2 },
    { time: '2024-04-23', value: -1.8, color: '#F23645' },
    { time: '2024-04-24' },
    { time: '2024-04-25', value: 2.6 },
]);
```

Each data point is `{ time, value, color? }`:

- `color` overrides the series `color` for that point's stem and dot.
- A point without a finite `value`, including `null`, is whitespace. It keeps
  its place on the time scale and draws nothing.

The price line and the last value label follow the last value. To change
options at runtime, call `series.applyOptions({ ... })`.

### Creating the series

`createLollipopSeries(chart, options?, paneIndex?)` returns the standard series
API, typed with the plugin's data and options. Prefer it to
`chart.addCustomSeries(new LollipopSeries(), options)`.

`createLollipopSeries` passes `base` to the series before the first `setData`.
This keeps the base line in the autoscale range from the start, and lets
`series.applyOptions({ base })` rescale the series without setting the data
again. For this, the helper keeps a shallow copy of the data. Streaming updates
stay incremental.

The `LollipopSeries` class is still exported for
`chart.addCustomSeries(new LollipopSeries(), options)`. A series added this way
gets its options only at the first render, so the data set before then is
scaled as if `base` were `0`. For example, values around 100 with `base: 100`
are stretched down to 0 until you set the data again.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `color`, `priceLineVisible`, `lastValueVisible`, `priceFormat` and
`autoscaleInfoProvider`. The `color` option colors the stems, the dots and the
price line.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `base` | `number` | `0` | Price the stems start from. Always within the autoscale range. |
| `lineWidth` | `number` | `2` | Stem width, in CSS pixels. |
| `markerSize` | `number` | `8` | Dot diameter, in CSS pixels. At most `20`. `0` hides the dots. |

## Notes

- **Zooming out.** Stems and dots shrink with the bar spacing. A stem is at
  most half the bar spacing wide and at least one device pixel. A dot is at
  most as wide as the bar spacing, so neighboring dots can touch but do not
  overlap the next stem. At a bar spacing of one device pixel, the stems fill
  every pixel. To keep lollipops from getting that small, set
  `timeScale.minBarSpacing`.
- **Autoscale.** Autoscale covers the values and the base, but not the dots.
  A dot at the highest or lowest value sticks out by its radius. The 20 px
  limit on `markerSize` keeps it within the default price scale margins in a
  pane at least 100 px tall.
- **Rendering.** Only the points on screen are drawn. The series is never
  conflated: with `timeScale.enableConflation` on, every point is still drawn.
- **Hit testing** (`lightweight-charts` 5.2 and later). The series reports the
  lollipop under the pointer within its `hitTestTolerance`, 3 px by default.
  The crosshair event's `hoveredInfo.objectId` is `bar-<index>`, where
  `<index>` is the point's position in `series.data()`. The dot counts as a
  point and the stem as a range, like a column, so a candle body under the
  pointer wins over a stem that is only near it. Elsewhere between the base
  and the value, the chart reports the series as hovered without an
  `objectId`. Older versions of the library do not call `hitTest`.
