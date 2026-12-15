# Background shade series

A [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
that shades the full height of the pane behind each bar. The shade is a mix of
two colors, set by where the bar's value sits between a low and a high value.
The background follows an indicator, and the price series stays readable on
top of it.

Use it to show a regime or a reading behind the price: an oscillator, the
share of up days, volatility, a sentiment score, or a session's volume
relative to normal.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-background-shade-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-background-shade-series": "https://unpkg.com/@tradingview/lwc-plugin-background-shade-series/dist/background-shade-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart, LineSeries } from 'lightweight-charts';
import { createBackgroundShadeSeries } from '@tradingview/lwc-plugin-background-shade-series';

const chart = createChart(document.getElementById('container'));
const line = chart.addSeries(LineSeries);
line.setData([
    { time: '2024-04-22', value: 101.2 },
    { time: '2024-04-23', value: 102.8 },
    { time: '2024-04-24', value: 100.9 },
    { time: '2024-04-25', value: 101.7 },
]);

const shade = createBackgroundShadeSeries(chart, {
    lowColor: '#F23645',
    highColor: '#089981',
    lowValue: 0,
    highValue: 100,
    opacity: 0.25,
});
shade.setData([
    { time: '2024-04-22', value: 35 },
    { time: '2024-04-23', value: 120 },
    { time: '2024-04-24' },
    { time: '2024-04-25', value: 50, color: '#131722' },
]);
```

Each data point is `{ time, value, color? }`:

- A value of `lowValue` gets `lowColor`, and a value of `highValue` gets
  `highColor`. A value in between gets a mix of the two. Values beyond the
  range get the color of the nearer end.
- `lowValue` may be the larger of the two. If `lowValue` equals `highValue`,
  the shading is a two-color threshold: values below it get `lowColor`, and
  the rest get `highColor`.
- A point without a finite `value`, including `null` and `NaN`, is
  whitespace. Its slot stays unshaded.
- `color` shades that bar with that color, whatever its value. If the canvas
  does not accept the color, it is ignored and the bar is shaded from its
  value.

The series is a background only. It shades the full height of its pane, has
no price line or last value label, and never changes any autoscale range. It
still draws when it is the only series in the chart. To change options at
runtime, call `shade.applyOptions({ ... })`.

### Creating the series

`createBackgroundShadeSeries(chart, options?, paneIndex?)` moves the series
behind every other series in its pane. Prefer it to
`chart.addCustomSeries(new BackgroundShadeSeries(), options)`.

`createBackgroundShadeSeries` adds the series and calls
`series.setSeriesOrder(0)`. The series then reads as a background whatever
order the series are added in. `setSeriesOrder` arrived in
`lightweight-charts` 5.0.6. On older versions the series keeps the order it
was added in, so add it before the others.

If you move the series to another pane with `series.moveToPane`, it goes on
top of that pane's series, as any series does. Call `series.setSeriesOrder(0)`
again afterwards.

The `BackgroundShadeSeries` class is still exported for
`chart.addCustomSeries(new BackgroundShadeSeries(), options)`. A series added
this way gets the same options, including its own price scale. But it is
drawn in the order it was added: if added after the main series, an opaque
shade covers it. Add it first, or call `series.setSeriesOrder(0)`.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon).

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `lowColor` | `string` | `'rgb(50, 50, 255)'` | Shade at `lowValue` and beyond it. |
| `highColor` | `string` | `'rgb(255, 50, 50)'` | Shade at `highValue` and beyond it. |
| `lowValue` | `number` | `0` | Value shaded with `lowColor`. |
| `highValue` | `number` | `100` | Value shaded with `highColor`. |
| `opacity` | `number` | `0.8` | Opacity of the whole shading, from `0` to `1`. Applies on top of any alpha in the colors. |

`lowColor` and `highColor` can be hex, `rgb()`, `rgba()`, `hsl()` or named
colors. They are mixed with premultiplied alpha, as in CSS gradients, so a
transparent end, including `'transparent'`, fades the other color out. A color
that cannot be parsed, or one in another color space such as `oklch()`, falls
back to the default for that end.

The standard `color` option is not drawn and is empty by default. A point
whose `color` equals it is shaded from its value.

Some standard options have other defaults here. `priceLineVisible` and
`lastValueVisible` default to `false`, since the series has no value on the
price scale. `priceScaleId` defaults to `'background-shade'`.

## Notes

- **Price scale.** The series sits on its own overlay price scale,
  `'background-shade'`, with nothing drawn on it. So it never sets the number
  format of the price axis. If you set `priceScaleId` to `'right'` or
  `'left'`, the shade is on a visible scale. As the bottom series, it then
  sets that scale's number format. It still never changes the scale's range.
- **Hover.** The series is never reported as hovered, so it does not get in
  the way of the series on top of it.
- **Drawing.** Each bar is shaded across one bar spacing centered on it, in
  whole device pixels, so slots never leave a thin gap or overlap at any zoom
  level or device pixel ratio. Time points that only other series have stay
  unshaded: daily values over hourly candles shade one slot a day. Only the
  bars on screen are drawn, with shades precomputed
  in 256 steps between the two end colors when the colors change.
- **Conflation** (`lightweight-charts` 5.1 and later). A conflated bar's column
  is as wide as the slots it stands for, centered where the chart places the
  bar, and keeps the later of the two values it merges.
- **Panes.** The shading covers its own pane only. To shade another pane, add
  a second series to it with the `paneIndex` argument.
