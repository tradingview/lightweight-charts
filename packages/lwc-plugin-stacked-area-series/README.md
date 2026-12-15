# Stacked area series

A [custom series](https://tradingview.github.io/lightweight-charts/docs/plugins/custom_series)
that stacks several values per time point into cumulative bands. Each value is
an area on top of the previous one, with a line along its upper edge. The top
edge of the stack shows the total.

Use it to show composition over time, when both the parts and the whole
matter. Examples are portfolio allocation, revenue by segment, traffic by
source or volume by venue.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-stacked-area-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-stacked-area-series": "https://unpkg.com/@tradingview/lwc-plugin-stacked-area-series/dist/stacked-area-series.standalone.js"
  }
}
</script>
```

## Usage

```js
import { createChart } from 'lightweight-charts';
import { createStackedAreaSeries } from '@tradingview/lwc-plugin-stacked-area-series';

const chart = createChart(document.getElementById('container'), {
    rightPriceScale: { scaleMargins: { top: 0.05, bottom: 0.05 } },
});
const series = createStackedAreaSeries(chart, {
    colors: [
        { line: '#2962FF', area: 'rgba(41, 98, 255, 0.2)' },
        { line: '#F23645', area: 'rgba(242, 54, 69, 0.2)' },
        { line: '#FF9800', area: 'rgba(255, 152, 0, 0.2)' },
    ],
    lineWidth: 2,
});

series.setData([
    { time: '2024-04-22', values: [12, 8, 5] },
    { time: '2024-04-23', values: [14, 7, 6] },
    { time: '2024-04-24', values: [11, 9, 4] },
]);
```

Each data point is `{ time, values: number[] }`:

- The array order is the stacking order. `values[0]` is the bottom band.
- Points can have different numbers of values. A shorter point is padded with
  zeros, so its missing bands collapse onto the band below.
- A point with an empty or missing `values` array is whitespace; see
  [Gaps in the data](#gaps-in-the-data).

Values are stacked from `base`, `0` by default. A positive value continues
away from the base. A negative value comes back toward the base and past it.
So each band is a single ribbon between two lines and never folds over itself.

The price line and the last value label follow the stack total. To change
options at runtime, call `series.applyOptions({ ... })`.

### Per-point colors

A point can override the colors of its own bands. The override applies to the
piece of the band that starts at that point.

```js
series.setData([
    { time: '2024-04-22', values: [12, 8, 5] },
    {
        time: '2024-04-23',
        values: [14, 7, 6],
        colors: [{ line: '#000000', area: 'rgba(0, 0, 0, 0.2)' }],
    },
]);
```

The point's `colors` is a `StackedAreaPointColor[]`: `line`, `area` and
`areaBottom` for each band at this point. Anything missing falls back to the
series color.

### Gaps in the data

A point with an empty or missing `values` array is whitespace. `gapHandling`
decides what the bands do there. With `'break'`, the default, they stop at the
gap and start again after it. With `'bridge'`, they are drawn straight across
it.

Gaps work only with `createStackedAreaSeries`. It keeps whitespace passed
through `setData` and `update`, including historical corrections, and
timestamps of other series do not break the area. The low-level
`StackedAreaSeries` view is still exported, but without the helper's gap check
it draws continuously, because the chart does not pass whitespace to custom
renderers.

Under time scale conflation, the area is drawn from buckets of several bars.
A whitespace run narrower than one bucket cannot be shown at that bar spacing.
It is absorbed into the bucket rather than breaking the area at every bar.
Zoom in past the conflation threshold to see the gap again.

### Creating the series

Use `createStackedAreaSeries` rather than the `StackedAreaSeries` class, so
that autoscaling follows `percent` and `base` and gaps are kept.

Autoscaling by `percent` and `base` needs the current options at the moment
the library asks for the plot values. Only `createStackedAreaSeries` can
provide them. A bare `new StackedAreaSeries()` added with
`chart.addCustomSeries` autoscales from the raw `values`, measured from zero.
For `percent` or a nonzero `base`, it needs its own `autoscaleInfoProvider`.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `priceLineVisible`, `lastValueVisible`, `priceFormat` and
`autoscaleInfoProvider`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `colors` | `StackedAreaColor[]` | five preset pairs (blue, red, orange, purple, teal) | Appearance of each band, in stacking order. Repeats if there are more values than entries. An empty array falls back to the default. In the default pairs, the area is the line color at 20% opacity. |
| `lineWidth` | `LineWidth` | `2` | Width of the band lines, in CSS pixels, `1` to `4`. |
| `lineStyle` | `LineStyle` | `LineStyle.Solid` | Style of the band lines. |
| `lineVisible` | `boolean` | `true` | Whether the band lines are drawn. |
| `areaVisible` | `boolean` | `true` | Whether the bands are filled. |
| `base` | `number` | `0` | Price the bands are stacked from. |
| `lineType` | `'simple' \| 'step' \| 'curved'` | `'simple'` | How the points of a band are joined: straight lines, a step that holds a value until the next point, or a smooth curve. |
| `gapHandling` | `'break' \| 'bridge'` | `'break'` | What the bands do at a whitespace gap. See [Gaps in the data](#gaps-in-the-data). |
| `percent` | `boolean` | `false` | Whether to scale each point's bands to a total of 100 in absolute terms, for a 100% stacked chart. |

Each `colors` entry is a `StackedAreaColor`. It can also override the
series-wide line options for its band:

| Field | Type | Description |
| --- | --- | --- |
| `line` | `string` | Color of the line along the top of the band. |
| `area` | `string` | Fill color of the band, or the top of its gradient when `areaBottom` is set. |
| `areaBottom` | `string` (optional) | Bottom color of the band's gradient. |
| `lineWidth` | `LineWidth` (optional) | Width of this band's line. |
| `lineStyle` | `LineStyle` (optional) | Style of this band's line. |
| `lineVisible` | `boolean` (optional) | Whether this band's line is drawn. |
| `areaVisible` | `boolean` (optional) | Whether this band is filled. |

## Notes

- **Autoscale.** The price scale covers the whole run of the stack, not only
  its total, so a point with negative values stays fully in view. The
  outermost line sits exactly on the edge of the range. For some space around
  it, add small `scaleMargins` to the price scale, as in the example above.
- **Percent and base.** Autoscaling follows `percent` and `base`. A 100% stack
  scales from `base` to `base + 100`, not to the raw totals. Changing either
  option rescales the series.
- **Hit testing** (`lightweight-charts` 5.2 and later). The series reports the
  hovered band through `hitTest`. The `objectId` is the index of the band.
  While a band is hovered, the other bands are dimmed.
- **Conflation** (5.1 and later). Conflated points are merged by summing each
  band. Older versions call neither `hitTest` nor `conflationReducer`.
