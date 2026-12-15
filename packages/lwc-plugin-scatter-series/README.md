# Scatter series

A scatter and bubble chart for Lightweight Charts™. Points sit on a numeric X
axis in named groups, each with its own color and marker shape. A data value
can size the points, and lines can connect them.

Use it to compare two measures when time is not the horizontal axis: trades by
maximum adverse excursion and result, bonds by maturity and yield sized by
issue, or sectors on a relative rotation graph with their recent path as a
tail. The plugin draws the chart content only. Titles,
legends and tooltips stay with your page; the series tells it which point is
hovered and where.

## Installation

### npm

The plugin requires `lightweight-charts@^5.2.0`.

```shell
npm install @tradingview/lwc-plugin-scatter-series
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-scatter-series": "https://unpkg.com/@tradingview/lwc-plugin-scatter-series/dist/scatter-series.standalone.js"
  }
}
</script>
```

## Usage

`createScatterChart(container, options?)` creates a chart with a numeric X
axis. `createScatterSeries(chart, options?, paneIndex?)` adds the series,
which holds every group. To carry fields of your own, give the series their
type:

```ts
import { createScatterChart, createScatterSeries, type ScatterPoint } from '@tradingview/lwc-plugin-scatter-series';

interface Bond extends ScatterPoint {
    title: string;
}

const chart = createScatterChart(document.getElementById('container')!, { autoSize: true });
const series = createScatterSeries<Bond>(chart, {
    groups: [
        { id: 'aaa', name: 'AAA-AA', color: '#089981' },
        { id: 'hy', name: 'High yield', color: '#FF9800' },
    ],
    xRange: { min: 0, max: 30 },
    xFormatter: (x: number) => `${x}Y`,
    priceFormat: { type: 'custom', minMove: 0.01, formatter: (y: number) => `${y.toFixed(2)}%` },
    baselines: [{ axis: 'y', value: 0 }],
});

series.setData([
    { id: 'PEMX1', x: 4.5, y: 3.2, group: 'aaa', sizeValue: 120, title: 'PEMX1' },
    { id: 'PEMX3', x: 21.7, y: 9.4, group: 'hy', sizeValue: 75, title: 'PEMX3' },
]);
```

| Point field | Type | Description |
| --- | --- | --- |
| `x`, `y` | `number` | **Required.** Position, in X axis and price scale units. |
| `id` | `string` | Reported as the `objectId` when hovered. Defaults to the index. |
| `group` | `string` | The point's [group](#groups). |
| `sizeValue` | `number` | Value mapped to the size. See [Dynamic size](#dynamic-size). |
| `size` | `number` | Size in CSS pixels, stroke included. Overrides `sizeValue`. |
| `color`, `opacity`, `shape`, `strokeColor`, `strokeWidth`, `hollow` | as in the options | Overrides of the group's style. See [Point styles](#point-styles). |

A point is drawn only when `x` and `y` are finite and `x` is within the X
range. Keep `id` unique. Points need no order and may share an X value. The
hover API hands back any other field with the point.

Change options with `series.applyOptions({ ... })` and replace the points with
`series.setData(points)`. Both apply on the next frame. The package's type
declarations document every option and method. For internals, see
[X axis details](#x-axis-details) and [The scatter chart](#the-scatter-chart).

### Groups

A group is a named set of points sharing a style: what users call a "series"
of a scatter chart. Declare groups in `groups`, in drawing order. A group that
points name but `groups` omits is drawn after them.

| Field | Default | Description |
| --- | --- | --- |
| `id` | none | **Required.** Identifier points refer to. |
| `name` | `id` | Display name, for your legend. |
| `color` | the `palette` entry | Fill color. |
| `opacity`, `shape`, `pointSize`, `strokeColor`, `strokeWidth`, `hollow` | the series option | Style of the group's points. |
| `visible` | `true` | Whether the group is drawn, hovered and autoscaled. |
| `lineVisible` | `false` | Connects the group's points in data order, as a tail. |
| `lineWidth`, `lineColor`, `lineStyle` | `1`, the group color, solid | The connecting line. |

With `lineVisible`, the group's `opacity` defaults to `1`. The line is cut at
the plot edge. To switch one group without passing every group again, call
`series.setGroupVisible(id, visible)`. A hidden group still counts for the
automatic X range and size domain, so hiding it moves neither.

### Point styles

A point's style beats its group's, which beats the series options. Its size is
its `size`, else its mapped `sizeValue`, else the `pointSize` of its group,
else of the series.

Every point has a thin ring to show where points overlap: `strokeWidth` wide,
at most a quarter of the point's size. A `hollow` point has no fill and an
outline at least 1 px wide. By default the ring takes the chart's background,
following theme changes, or the point's own color when it is hollow.

Only `strokeColor` also takes `null`, on a group or a point. Left out, the
color comes from the group, then the series. `null` asks for the automatic
color even when the group or the series sets one.

```js
series.applyOptions({
    strokeColor: '#131722',
    groups: [
        { id: 'aaa', hollow: true, strokeWidth: 2, strokeColor: null }, // outlined in its own color
        { id: 'bbb', strokeWidth: 2 }, // ringed in #131722
    ],
});
```

### Dynamic size

`sizeValue` is mapped onto `sizeRange`: `sizeDomain.min` to the smallest size,
`sizeDomain.max` to the largest, and values beyond the domain to its ends. An
open end of the domain comes from the points of every group, hidden ones
included. If every value is the same, the points take the middle of the range.
If every value lies past the one given end, the domain is that end alone: the
points get the smallest size below a given `min`, the largest above a given
`max`. `sizeScale: 'area'` grows the area rather than the diameter, which is
what the eye compares in a bubble chart.

```js
series.applyOptions({ sizeRange: { min: 5, max: 50 }, sizeDomain: { min: 0, max: null }, sizeScale: 'area' });
```

Every size, stroke included, is clamped to `pointSizeLimits`
(`defaultOptions.pointSizeLimits`). Each end of the limits must be within 1 to
500 px. For a bubble size legend, `series.sizeMapping()` returns the mapping as
drawn: `domain`, `range`, `scale` and `sizeFor(value)`.

### Baselines and border

`baselines` are reference lines under the points: `{ axis: 'y', value: 0 }` is
horizontal at a Y value, `axis: 'x'` vertical at an X value. Each takes an
optional `color`, `width` and `style`. The price scale and the automatic X
range include them. `plotBorder` draws an accent border inside the plot edges,
on the sides you choose: `{ visible: true, top: false, right: false }`.

### Axes

`series.xDomain()` returns the X range in use. The ends of the range sit on
the plot edges, so a bubble there is cut in half; `xMargins` keeps room for
it. For dates, pass timestamps and format them:

```js
series.applyOptions({
    xFormatter: x => new Date(x).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
    xMargins: 12,
});
series.setData(trades.map(trade => ({ id: trade.id, x: trade.closedAt, y: trade.pnl }))); // epoch milliseconds
```

The Y axis is the series' price scale. Format it with `priceFormat`. With
`yRange`, an open end autoscales with room for the largest point. Ends in the
wrong order are swapped, as in `xRange`. `PriceScaleMode.Logarithmic` and
`invertScale` work, and the points, hit tests and `pointById` follow them. The
percentage and indexed-to-100 modes mean nothing here; the series warns once
when either is set. For the scale on the left, give the chart
`leftPriceScale: { visible: true }` and `rightPriceScale: { visible: false }`,
and the series `priceScaleId: 'left'`.

### Tooltips and legends

A tooltip needs one subscription, `subscribeHoveredPointChange(handler)`. The
hovered point is the one under the pointer, else the one set with
`setHoveredPoint`. The handler runs after the chart paints, at most once a
frame, whenever anything about the point changes: another point, new data or
options, a resize, a rescaled axis. It gets `null` when no point is hovered,
including after the series is removed.

```js
const tooltip = document.getElementById('tooltip'); // absolutely positioned in the chart container

series.subscribeHoveredPointChange(info => {
    if (info === null) {
        tooltip.style.display = 'none';
        return;
    }
    // Pane coordinates: the plot starts after the left price scale, if it is shown.
    const left = chart.priceScale('left').width() + info.x;
    tooltip.textContent = `${info.point.title}: ${info.point.x}, ${info.point.y}`;
    tooltip.style.display = 'block';
    tooltip.style.transform = `translate(${left}px, ${info.y - info.radius}px) translate(-50%, -100%)`;
});
```

The handler gets what `series.pointById(objectId)` returns: your `point`, its
`index` and `groupId`, its center `x` and `y` in pane coordinates (CSS pixels
from the plot's top-left corner), its `radius` as drawn, and its resolved
style. To highlight a point from outside the chart, such as a table row, call
`series.setHoveredPoint(objectId)`; pass `null` to clear it.

The chart's crosshair and click events also carry the hovered `objectId` in
`param.hoveredInfo`, with `hoveredInfo.series === series.series()`. Prefer the
subscription: these events fire on pointer moves and when the series lays out
the X axis again, and never report a point set with `setHoveredPoint`.

For a legend, `series.groups()` returns the groups as drawn, with palette
color, shape, ring and `pointCount` resolved:

```js
function renderLegend() {
    legend.replaceChildren(...series.groups().map(group => {
        const item = document.createElement('button');
        item.textContent = `${group.name} (${group.pointCount})`;
        item.style.cssText = `color: ${group.color}; opacity: ${group.visible ? 1 : 0.4}`;
        item.onclick = () => { series.setGroupVisible(group.id, !group.visible); renderLegend(); };
        return item;
    }));
}
renderLegend();
```

Of overlapping points, the topmost is hovered. Over no point, the pointer
hovers one within `hitTestTolerance` pixels. The hovered point is drawn on top
and can grow and get a ring; see the `hovered*` options.

## Options

These options add to the standard
[series options](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/SeriesOptionsCommon),
such as `priceFormat`, `priceScaleId`, `visible` and `autoscaleInfoProvider`.

| Option | Default | Description |
| --- | --- | --- |
| `color` | `'#2962FF'` | Fill color of points with no group, and of groups when `palette` is empty. |
| `opacity` | `0.65` | Opacity of the points, `0` to `1`. |
| `pointSize` | `9` | Point size in CSS pixels, stroke included. |
| `pointSizeLimits` | `{ min: 5, max: 50 }` | Smallest and largest size of any point. |
| `shape` | `'circle'` | `'circle'`, `'square'`, `'diamond'`, `'triangleUp'` or `'triangleDown'`. |
| `strokeColor`, `strokeWidth` | `null`, `1` | Ring around every point: color (`null`: automatic) and width in CSS pixels (`0`: none). |
| `hollow` | `false` | Draws points as open markers. |
| `palette` | `DEFAULT_SCATTER_PALETTE` | Colors of groups that set none, in group order. Ten by default. |
| `groups` | `[]` | The [groups](#groups), in drawing order. |
| `sizeRange` | `{ min: 5, max: 25 }` | Sizes `sizeValue` is mapped onto, in CSS pixels. |
| `sizeDomain` | `{ min: null, max: null }` | Values mapped to the ends of `sizeRange`. `null`: from the data. |
| `sizeScale` | `'linear'` | `'linear'` grows the diameter, `'area'` the area. |
| `xRange` | `{ min: null, max: null }` | The X axis range. `null`: from the data. |
| `xMargins` | `0` | Room between each end of the X range and the plot edge, in CSS pixels. |
| `xFormatter` | `null` | Formats the X labels. `null` prints the number. |
| `yRange` | `{ min: null, max: null }` | Pins the ends of the Y axis. `null` autoscales. |
| `baselines` | `[]` | Reference lines under the points. |
| `plotBorder` | see below | Accent border along the edges of the plot. |
| `hoveredOpacity` | `1` | Opacity of the hovered point, drawn on top. |
| `hoveredSizeIncrease` | `0` | Pixels added to the size of the hovered point. |
| `hoveredRingWidth`, `hoveredRingGap`, `hoveredRingColor` | `0`, `1`, `null` | Ring around the hovered point: width (`0`: none), distance and color (`null`: the point's). |
| `hitTestTolerance` | `3` | How many pixels outside a point the pointer may be and still hover it. |

`plotBorder` takes `visible`, `color`, `width`, `style`, `top`, `right`,
`bottom` and `left`. By default it is hidden (`visible: false`), `'#9598A1'`,
1 px, solid, on every side.

`applyOptions` merges nested objects, but replaces `groups`, `baselines`,
`palette` and `xFormatter` whole. `null` sets an option back to its default:
an end of a range to automatic, or (from JavaScript) a whole option. An
`applyOptions` or `setData` call that throws, for example because
`xFormatter` throws, changes nothing. Set `visible` through the scatter series.
Keep the price line and last value label off: the underlying values are X axis
slots.

## API

`createScatterSeries` returns a `ScatterSeriesApi`:

| Method | Description |
| --- | --- |
| `setData(points)` / `data()` | Replaces / reads the points. The array is copied, the points are not. |
| `applyOptions(options)` / `options()` | Changes / reads (a copy of) the options. |
| `series()` | The underlying custom series, for its price scale and Y conversions. |
| `groups()` | The groups as drawn, resolved, with their point counts, for a legend. |
| `setGroupVisible(groupId, visible)` | Shows or hides a group, keeping its color and the X axis. |
| `xDomain()` / `fitXDomain()` | The X axis range in use and its tick step / fits it to the plot again. |
| `xToCoordinate(x)` / `coordinateToX(coordinate)` | Converts an X value to a horizontal pane coordinate as the points are drawn, and back. Returns `null` if it can't. |
| `sizeMapping()` | How `sizeValue` maps to sizes, or `null` when no point uses it. |
| `pointById(objectId)` / `hitTest(x, y)` | Where a point is drawn / the point at a pane coordinate, or `null`. |
| `hoveredPoint()` / `setHoveredPoint(objectId \| null)` | Reads / sets the hovered point. |
| `subscribeHoveredPointChange(handler)` / `unsubscribeHoveredPointChange(handler)` | Follows the hovered point: which point, and where it is drawn. |
| `remove()` | Removes the series and gives the chart back the options the series manages. Safe to call twice, or after `chart.remove()`. |

## Notes

- **Version.** Requires `lightweight-charts` 5.2 or later, for the custom
  series hit test and the `hoveredInfo` of chart events.
- **One series per chart.** A scatter series holds every group. Creating a
  second one throws until the first is removed. Other series on a scatter
  chart are not supported: their time points break the even spacing of the X
  axis. Use `baselines`, a group's `lineVisible`, or a
  [primitive](#draw-your-own-overlays) instead.
- **Removing.** Use `series.remove()`. A series taken off with
  `chart.removeSeries(series.series())` releases itself after the next chart
  event or API call. After `chart.remove()`, the API returns `null`.
- **The underlying series.** `series.series()` serves the price scale and Y
  conversions, not data or scatter options. Its data is the slot grid of the X
  axis. Its `options().hitTestTolerance` is `-Infinity`, which turns off the
  chart's hit test of the slots; the scatter tolerance is in
  `series.options()`.
- **Package copies.** A chart and a series from different copies of the
  package, such as the standalone build and the main entry point, do not mix:
  `createScatterSeries` throws.

## X axis details

- **Automatic range.** An open end of `xRange` comes from every point,
  rounded outwards to a nice tick: 1, 2 or 5 × 10ⁿ, about ten intervals
  across. Axis slots are a tenth or a twentieth of a tick apart. A given end
  off this grid moves outwards to it.
- **Labels.** Evenly spaced nice values, thinned out on narrow charts so none
  overlap.
- **Margins and fixed edges.** A fixed edge leaves no room for `xMargins`.
  While `xMargins` is above 0, the series frees the chart's fixed edges, and
  fixes them again when the margins return to 0 or the series is removed. An
  edge you fix meanwhile stays fixed. An edge you free meanwhile looks the
  same as one the series freed, so free it again once the margins are 0.
- **Dates.** Ticks are nice numbers of the unit, not calendar boundaries. Next
  to large offsets such as epoch milliseconds, the slots stay coarse enough to
  be distinct numbers.
- **Limits.** Points with X beyond ±1e300 are not drawn, and the series warns
  once. A span below 1e-98 is widened, with a warning.
- **Tiny spans.** Data spanning a few floating-point steps of its magnitude,
  such as `[1e15, 1e15 + 1]`, gets very few slots, since finer ones would not
  be distinct numbers. The chart keeps neighboring slots at most half the plot
  width apart (its default `timeScale.maxBarSpacing`), so such data spans
  about half the plot.

## The scatter chart

`createScatterChart` is `createChartEx` with a numeric horizontal scale
behavior (`ScatterHorzScaleBehavior`) and the defaults below
(`scatterChartDefaults`). The options you pass override them.

- **Scrolling and zooming off**, flag by flag, so that the X axis spans its
  range edge to edge: `handleScroll`'s `mouseWheel`, `pressedMouseMove`,
  `horzTouchDrag` and `vertTouchDrag`, and `handleScale`'s `mouseWheel`,
  `pinch`, and `axisPressedMouseMove` and `axisDoubleClickReset` for both axes.
- **Crosshair hidden**: `crosshair.mode: CrosshairMode.Hidden`. Hover and the
  crosshair events keep working.
- **Grid and borders**: dotted grid lines, and no time or price scale borders.
- **Time scale**: `allowBoldLabels: false`, `uniformDistribution: true`,
  `lockVisibleTimeRangeOnResize: true`, `shiftVisibleRangeOnNewBar: false`,
  `rightOffset: 0`, `minBarSpacing: 0.001`, `fixLeftEdge: true` and
  `fixRightEdge: true`.
- **Price scales**: `scaleMargins` of 0.05 at the top and the bottom, on both
  price scales. The series adds room for its largest point.

`scatterChartDefaults` is frozen. A `handleScroll` or `handleScale` object you
pass switches on only the flags it sets; `true` switches them all on. To build
the chart yourself, give `createChartEx` both type arguments, which it cannot
infer:

```ts
createChartEx<number, ScatterHorzScaleBehavior>(container, new ScatterHorzScaleBehavior(), scatterChartDefaults)
```

The series manages the chart's `timeScale.tickMarkMaxCharacterLength` and
gives the chart its own value back on `remove()`. A crosshair you show
(`CrosshairMode.Normal`) snaps its vertical line to the slots of the X axis,
not to the points. Its magnet modes snap to the extremes of a slot.

### Scrolling and zooming

With scrolling or zooming on (`handleScroll`, `handleScale`):

- The series keeps the user's zoom through data refreshes, option changes and
  resizes, and labels the part of the axis in view.
- A new X range is fitted again, as `series.fitXDomain()` does.
- Zoomed out to the span of the fit or further, the user is back at the fit,
  wherever the range sat. A pan at that zoom springs back to it, as does the
  chart's double-click reset of the time axis.
- Keep the fixed edges: they keep the user within the X range. Only at a fixed
  edge does the chart move an end label inside the plot. At a free edge it
  centers the label on its value, so the series keeps that end of the range
  far enough inside. To let the user pan past the range, set `xMargins`.
- Zoom from code with `chart.timeScale().setVisibleLogicalRange(...)`. A zoom
  set through the `timeScale.barSpacing` and `rightOffset` options looks like
  the double-click reset, so the series fits the range again.

## Draw your own overlays

For anything else, such as a shaded region, a band or an annotation, attach a
[series primitive](https://tradingview.github.io/lightweight-charts/docs/plugins/series-primitives)
to `series.series()`. Place it with `series.xToCoordinate(x)` and
`series.series().priceToCoordinate(y)` in its `updateAllViews`, which the
chart calls before every paint. This one shades rectangles given in data units
under the grid and the points, such as the quadrants of a relative rotation
graph:

```ts
import type { IPrimitivePaneView, ISeriesPrimitive } from 'lightweight-charts';
import type { ScatterSeriesApi } from '@tradingview/lwc-plugin-scatter-series';

/** A rectangle in data units. An open end (`null`) runs to the edge of the pane. */
interface ShadedRegion {
    xMin: number | null;
    xMax: number | null;
    yMin: number | null;
    yMax: number | null;
    color: string;
}

function regionShading(scatter: ScatterSeriesApi, regions: readonly ShadedRegion[]): ISeriesPrimitive<number> {
    let boxes: { left: number; right: number; top: number; bottom: number; color: string }[] = [];
    const view: IPrimitivePaneView = {
        zOrder: () => 'bottom',
        renderer: () => ({
            // Whole device pixels within the pane, so that the edges stay sharp.
            draw: target => target.useBitmapCoordinateSpace(({ context, bitmapSize, horizontalPixelRatio: h, verticalPixelRatio: v }) => {
                for (const box of boxes) {
                    const left = Math.max(0, Math.round(box.left * h));
                    const right = Math.min(bitmapSize.width, Math.round(box.right * h));
                    const top = Math.max(0, Math.round(box.top * v));
                    const bottom = Math.min(bitmapSize.height, Math.round(box.bottom * v));
                    if (right > left && bottom > top) {
                        context.fillStyle = box.color;
                        context.fillRect(left, top, right - left, bottom - top);
                    }
                }
            }),
        }),
    };
    return {
        attached: ({ requestUpdate }) => requestUpdate(), // attaching does not repaint the chart
        paneViews: () => [view],
        updateAllViews: () => {
            const series = scatter.series();
            boxes = [];
            if (!series.options().visible) {
                return; // the chart draws the primitives of a hidden series too
            }
            // An open Y end runs to the top of the pane, or to the bottom of an inverted scale.
            const up = series.priceScale().options().invertScale ? Infinity : -Infinity;
            const x = (value: number | null, open: number) => (value === null ? open : scatter.xToCoordinate(value));
            const y = (value: number | null, open: number) => (value === null ? open : series.priceToCoordinate(value));
            for (const region of regions) {
                const left = x(region.xMin, -Infinity);
                const right = x(region.xMax, Infinity);
                const low = y(region.yMin, -up);
                const high = y(region.yMax, up);
                if (left !== null && right !== null && low !== null && high !== null) {
                    boxes.push({ left, right, top: Math.min(low, high), bottom: Math.max(low, high), color: region.color });
                }
            }
        },
    };
}

series.series().attachPrimitive(regionShading(series, [
    { xMin: 100, xMax: null, yMin: 100, yMax: null, color: 'rgba(8, 153, 129, 0.1)' }, // leading
    { xMin: 100, xMax: null, yMin: null, yMax: 100, color: 'rgba(251, 192, 45, 0.12)' }, // weakening
    { xMin: null, xMax: 100, yMin: null, yMax: 100, color: 'rgba(242, 54, 69, 0.08)' }, // lagging
    { xMin: null, xMax: 100, yMin: 100, yMax: null, color: 'rgba(41, 98, 255, 0.08)' }, // improving
]));
```
