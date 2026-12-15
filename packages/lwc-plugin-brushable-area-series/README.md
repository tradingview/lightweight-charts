# Brushable area series

An area [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
that can style parts of the data differently. You set a base style for the
whole series and any number of *brush ranges*. A brush range is a span of data
points with its own line and fill colors.

The series only draws the styles. To let the user select a range by dragging,
attach the optional `BrushableAreaInteraction` primitive or add your own
pointer handling. Give `outsideStyle` a semi-transparent style to keep the
selection vivid and fade the rest.

Use it for range selection on a sparkline or an overview chart. It also fits
highlighting a period, such as a trading session, an event window or a
backtest sample, and comparing segments of one series.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-brushable-area-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-brushable-area-series": "https://unpkg.com/@tradingview/lwc-plugin-brushable-area-series/dist/brushable-area-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart } from 'lightweight-charts';
import { createBrushableAreaSeries } from '@tradingview/lwc-plugin-brushable-area-series';

const chart = createChart(document.getElementById('container'));
const series = createBrushableAreaSeries(chart, {
    lineColor: 'rgb(41, 98, 255)',
    topColor: 'rgba(41, 98, 255, 0.4)',
    bottomColor: 'rgba(41, 98, 255, 0)',
    priceLineVisible: false,
});
series.setData(data); // [{ time, value }, ...]

// Highlight points 40 to 80 in green and fade everything else.
series.applyOptions({
    brushRanges: [
        {
            range: { from: 40, to: 80 },
            style: {
                lineColor: '#089981',
                topColor: 'rgba(8, 153, 129, 0.4)',
                bottomColor: 'rgba(8, 153, 129, 0)',
                lineWidth: 3,
            },
        },
    ],
    outsideStyle: {
        lineColor: 'rgba(41, 98, 255, 0.2)',
        topColor: 'rgba(41, 98, 255, 0.05)',
    },
});

// Clear the selection: the whole series goes back to the base style.
series.applyOptions({ brushRanges: [] });
```

Each data point is `{ time, value }`. A point without a `value` is
whitespace; see [Gaps in the data](#gaps-in-the-data).

A range's `style` and `outsideStyle` are both partial. Any property you leave
out falls back to the base style of the series.

Ranges are in **logical indices** of the time scale. This is the chart's own
index, shared by every series. It is not a time and not a position in the
series' own array. To turn a pointer position into a logical index, call
`chart.timeScale().coordinateToLogical(x)`, where `x` is the pointer's
horizontal position within the plot area.

### Brush selection

`BrushableAreaInteraction` is an optional
[series primitive](https://tradingview.github.io/lightweight-charts/docs/plugins/series-primitives).
It turns a mouse drag, a one-finger drag or a two-finger gesture into a brush
range, so you do not have to write the pointer handling yourself:

```js
import {
    BrushableAreaInteraction,
} from '@tradingview/lwc-plugin-brushable-area-series';

const brush = new BrushableAreaInteraction({
    style: { lineColor: '#089981', topColor: 'rgba(8, 153, 129, 0.4)' },
    outsideStyle: { lineColor: 'rgba(41, 98, 255, 0.2)' },
});
series.attachPrimitive(brush);

brush.activeRange().subscribe(range => {
    // null once the selection is cleared by a click without a drag
    if (range !== null) {
        console.log(range.from, range.to, range.fromTime, range.toTime);
    }
});
```

| Interaction option | Type | Default | Description |
| --- | --- | --- | --- |
| `style` | `Partial<style>` | green | Style of the brushed range. |
| `outsideStyle` | `Partial<style>` | faded blue | Style outside the brushed range. |
| `applyToSeries` | `boolean` | `true` | Set the series' `brushRanges` as the user drags. Set to `false` to only receive `activeRange` events. |
| `minimumRangeWidth` | `number` | `1` | Smallest drag that counts as a range, in logical indices. |

The defaults are exported as `defaultInteractionOptions`.

The range from `activeRange()` has `from` and `to` as logical indices.
`fromTime` and `toTime` are the times of the data points at those indices, or
`null` where the series has no point. `brush.clear()` removes the selection,
and `brush.range()` returns the current one.

The chart's own drag gesture competes with brushing. A chart using this
primitive usually sets `handleScroll: false` and `handleScale: false`.

### Gaps in the data

A point without a `value` is whitespace, and the line breaks at the gap
instead of bridging it. Points whose value is outside the current price scale
also break the line. They are never drawn to an invalid coordinate.

Gaps work only with `createBrushableAreaSeries`. It keeps whitespace passed
through `setData` and `update`, including historical corrections, and
timestamps of other series do not break the area. The low-level
`BrushableAreaSeries` view is still exported, but without the helper's gap
check it draws continuously, because the chart does not pass whitespace to
custom renderers.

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
| `lineColor` | `string` | `'rgb(40,98,255)'` | Base line color. |
| `topColor` | `string` | `'rgba(40,98,255, 0.4)'` | Base fill color at the line, the top of the gradient. |
| `bottomColor` | `string` | `'rgba(40,98,255, 0)'` | Base fill color at `basePrice`, the bottom of the gradient. |
| `lineWidth` | `1 \| 2 \| 3 \| 4` | `2` | Base line width, in CSS pixels. |
| `lineStyle` | `LineStyle` | `LineStyle.Solid` | Base dash pattern of the line. |
| `lineVisible` | `boolean` | `true` | Draw the line. Set to `false` for the fill only. |
| `lineType` | `LineType` | `LineType.Simple` | Line shape between points: straight, stepped or curved. The fill follows it. |
| `relativeGradient` | `boolean` | `false` | Anchor the far end of the gradient to the outermost point in view, not the pane edge. |
| `invertFilledArea` | `boolean` | `false` | Fill above the line, up to the top of the pane, instead of down to `basePrice`. |
| `basePrice` | `number` | `0` | Price the area is filled down to. |
| `brushRanges` | `{ range: { from: number; to: number }; style: Partial<style> }[]` | `[]` | Logical index ranges drawn in their own style. `from` is inclusive, `to` is exclusive. |
| `outsideStyle` | `Partial<style>` | none | Style of points outside every brush range. Used only while a range is set. |

`style` is `{ lineColor, topColor, bottomColor, lineWidth, lineStyle }`. These
are the same five properties as the base style, each one optional. The base
style applies outside brush ranges. To clear the ranges, set `brushRanges` to
an empty array. `relativeGradient` matches the `AreaSeries` option of the same
name.

## Notes

- **Overlapping ranges.** A point inside a brush range is drawn in that
  range's style. If ranges overlap, the **last** matching range wins, so a new
  selection covers the ones it is dragged over.
- **Segments.** Each drawn segment takes the style of its right-hand point.
  Consecutive points with the same style are drawn as one path, so no visible
  joint shows inside a run.
- **Gradient.** The fill is a vertical gradient from `bottomColor` at
  `basePrice` to `topColor` at the pane edge the fill extends towards. With
  `relativeGradient`, `topColor` is at the outermost point in view instead.
  When `basePrice` is outside the visible price range, the fill reaches the
  edge of the pane.
- **Edges.** The line and the fill are drawn one bar past each edge of the
  visible range. So while the chart is panned, they leave the pane instead of
  stopping at the last visible point.
- **Gestures.** The examples turn off chart scrolling and scaling
  (`handleScroll`, `handleScale`) so that dragging brushes instead of panning.
  Decide which gesture your chart should own.
