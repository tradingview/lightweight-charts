# Session highlighting

A [series primitive](https://tradingview.github.io/lightweight-charts/docs/plugins/series-primitives)
that shades the background behind each bar of a series. You give it a function
from a bar's time to a color. Every bar of the attached series then gets a
full-height column in that color, as wide as the bar. The columns follow the
series as the chart scrolls and zooms.

Use it to show where one trading session ends and the next begins, to tint
pre-market and after-hours bars, to mark weekends or holidays, or to shade any
other time-based condition behind the data.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-session-highlighting
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-session-highlighting": "https://unpkg.com/@tradingview/lwc-plugin-session-highlighting/dist/session-highlighting.standalone.js"
  }
}
</script>
```

## Usage

The first constructor argument is the highlighter: a function that receives a
bar's time and returns a CSS color. Return an empty string for a bar that
should not be shaded. The time comes in the form your data uses, so for
business-day data check for an object:

```js
import { createChart, CandlestickSeries, isBusinessDay } from 'lightweight-charts';
import { SessionHighlighting } from '@tradingview/lwc-plugin-session-highlighting';

const chart = createChart(document.getElementById('container'));
const series = chart.addSeries(CandlestickSeries);
series.setData(data);

function toDate(time) {
    if (isBusinessDay(time)) {
        return new Date(Date.UTC(time.year, time.month - 1, time.day));
    }
    return typeof time === 'number' ? new Date(time * 1000) : new Date(time);
}

const highlighter = time => {
    const hour = toDate(time).getUTCHours();
    if (hour < 9 || hour >= 16) {
        return 'rgba(120, 123, 134, 0.15)'; // outside the main session
    }
    return '';
};

const highlighting = new SessionHighlighting(highlighter);
series.attachPrimitive(highlighting);
```

To remove the shading, detach it from the series:

```js
series.detachPrimitive(highlighting);
```

By default the shading is drawn behind the grid and the series. Use
translucent colors to let them show through.

### When the highlighter is called

- Once per bar when the series data is set, so it can do real work per call.
- Once for the last bar when `series.update()` appends or replaces it.
- Never for bars removed by `series.pop()`.

Keep the highlighter a function of the time alone. A historical update,
`series.update(bar, true)`, calls it for the last bar rather than for the bar
it changed. An update that turns a bar into whitespace, or whitespace into a
bar, calls it again for every bar.

### Changing the shading

```js
highlighting.applyOptions({ zOrder: 'top', visible: false });
highlighting.setHighlighter(time => '#F0F3FA'); // recolors every bar
highlighting.options(); // the current options, with the defaults filled in
```

`applyOptions` changes only the options you pass. An option you leave out,
or pass as `undefined`, keeps its value.

## Options

Pass the options as the second constructor argument. The type is
`SessionHighlightingOptions`, and the defaults are exported as
`defaultOptions`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `visible` | `boolean` | `true` | Whether the shading is drawn. |
| `zOrder` | `'bottom' \| 'normal' \| 'top'` | `'bottom'` | Layer the shading is drawn in. `'bottom'` is behind the grid and the series. |

## Notes

- **Column width.** Each column is exactly one bar wide, taken from the time
  scale's bar spacing. Neighboring columns leave no thin gap and do not
  overlap, at any zoom level or device pixel ratio.
- **Bars only.** Only bars of the attached series are shaded. Whitespace items
  and gaps in the data get no column, even where another series has a bar at
  that time.
- **Pane only.** The shading appears only in the series' pane, never under the
  price scales or the time scale. To shade a second pane, attach another
  `SessionHighlighting` to a series in that pane.
- **Performance.** Only the bars on screen are drawn, so the cost of a paint
  depends on the chart width, not on the length of the history. An
  incremental `series.update()` or `series.pop()` reads the series data once
  to find what changed. That cost grows with the number of bars.
