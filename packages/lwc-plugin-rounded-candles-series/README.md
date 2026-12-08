# Rounded candles series

A [custom candlestick series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
with rounded candle bodies. It takes the same open-high-low-close data as the
built-in candlestick series. The corner radius adapts to the bar spacing:
sharp when zoomed out, soft when zoomed in.

Use it instead of the built-in candlesticks wherever a softer style fits,
such as dashboards, embedded widgets or marketing pages.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-rounded-candles-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-rounded-candles-series": "https://unpkg.com/@tradingview/lwc-plugin-rounded-candles-series/dist/rounded-candles-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart } from 'lightweight-charts';
import { RoundedCandleSeries } from '@tradingview/lwc-plugin-rounded-candles-series';

const chart = createChart(document.getElementById('container'));
const series = chart.addCustomSeries(new RoundedCandleSeries(), {
    upColor: '#089981',
    downColor: '#F23645',
    wickUpColor: '#089981',
    wickDownColor: '#F23645',
});

series.setData([
    { time: '2024-04-22', open: 100.2, high: 104.6, low: 99.1, close: 103.8 },
    { time: '2024-04-23', open: 103.8, high: 105.0, low: 101.4, close: 102.0 },
    { time: '2024-04-24', open: 102.0, high: 106.1, low: 101.7, close: 105.4 },
]);
```

Each data point is `{ time, open, high, low, close }`, as in the built-in
candlestick series:

- A point missing any of the four values is whitespace and leaves a gap.
- A point can also have `color`, `borderColor` and `wickColor`. They override
  the matching options for that candle only, as in the built-in series.

To change options at runtime, call `series.applyOptions({ ... })`. For
example, set a constant `radius` to keep the same rounding at every zoom
level:

```js
series.applyOptions({ radius: 6 });
```

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `priceLineVisible`, `lastValueVisible`, `priceFormat` and
`autoscaleInfoProvider`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `upColor` | `string` | `'#26a69a'` | Body color of rising candles. |
| `downColor` | `string` | `'#ef5350'` | Body color of falling candles. |
| `borderVisible` | `boolean` | `true` | Whether a border is drawn around the body. |
| `borderUpColor` | `string` | `'#26a69a'` | Border color of rising candles. |
| `borderDownColor` | `string` | `'#ef5350'` | Border color of falling candles. |
| `borderColor` | `string` | none | Border color of all candles. While not empty, wins over `borderUpColor` and `borderDownColor`. `''` brings them back. |
| `wickVisible` | `boolean` | `true` | Whether wicks are drawn. |
| `wickUpColor` | `string` | `'#26a69a'` | Wick color of rising candles. |
| `wickDownColor` | `string` | `'#ef5350'` | Wick color of falling candles. |
| `wickColor` | `string` | none | Wick color of all candles. While not empty, wins over `wickUpColor` and `wickDownColor`. `''` brings them back. |
| `wickLineCap` | `'butt' \| 'round'` | `'butt'` | Shape of the two wick ends. |
| `radius` | `number \| ((barSpacing: number) => number)` | `bs => bs < 4 ? 0 : bs / 3` | Body corner radius, in CSS pixels, or a function of the bar spacing. `0` for square candles. |
| `upDownMode` | `'openClose' \| 'previousClose'` | `'openClose'` | How a candle is decided to be rising.<br><br>`'openClose'`: `open <= close`, as in the built-in candlestick series.<br><br>`'previousClose'`: its close is compared with the previous candle's close, and the first candle is rising. This was the plugin's behavior while it was an example. |
| `hoverDimOpacity` | `number` | `1` | Opacity of the other candles while one is hovered. `1` for no change. |

## Notes

- **Shared colors.** This series reads `borderColor` and `wickColor` at draw
  time, so clearing them brings the up and down pair back. The built-in
  candlestick series copies them into the pair once, in `applyOptions`, so
  there clearing them does not revert the pair.
- **Wicks.** Wicks are drawn above and below the body, not as one bar behind
  it. A translucent body does not show its own wick through it.
- **Hit testing** (`lightweight-charts` 5.2 and later). The series reports the
  candle under the cursor through `hitTest`.
- **Conflation** (5.1 and later). Conflated candles take the first open, the
  last close, and the extremes of both.
- **Browser support.** Rounded corners use
  `CanvasRenderingContext2D.roundRect`, which every browser the library
  supports provides.
