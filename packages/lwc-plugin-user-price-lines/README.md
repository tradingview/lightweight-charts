# User price lines

A [series primitive](https://tradingview.github.io/lightweight-charts/docs/plugins/series-primitives)
that lets the user add price lines to a series. When the pointer comes near
the right edge of the pane, a small plus button follows it up and down.
Clicking the button adds a price line at that price.

Use it for levels the user marks by hand: support and resistance, entry and
exit prices, or the price an alert should fire at.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-user-price-lines
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-user-price-lines": "https://unpkg.com/@tradingview/lwc-plugin-user-price-lines/dist/user-price-lines.standalone.js"
  }
}
</script>
```

## Usage

Attach the plugin to the series the lines belong to. The button shows near the
right edge of that series' pane, wherever the series has a price. A click on
it adds a price line to the series at the price under the pointer:

```js
import { createChart, LineSeries } from 'lightweight-charts';
import { UserPriceLines } from '@tradingview/lwc-plugin-user-price-lines';

const chart = createChart(document.getElementById('container'));
const series = chart.addSeries(LineSeries);
series.setData([
    { time: '2024-04-22', value: 101.2 },
    { time: '2024-04-23', value: 102.8 },
    { time: '2024-04-24', value: 100.9 },
]);

const lines = new UserPriceLines({ lineColor: '#F23645', maxLines: 3 });
series.attachPrimitive(lines);

// Lines can be added and removed from code as well.
const line = lines.addLine(102.5);
lines.lineAdded().subscribe(added => console.log('added', added.options().price));
lines.lineRemoved().subscribe(removed => console.log('removed', removed.options().price));
lines.removeLine(line);
lines.removeAll();
```

### Methods

- `addLine(price)` adds a line with the line options and returns its
  `IPriceLine`, as a click on the button does. At `maxLines`, the oldest line
  is removed first. It throws unless the plugin is attached to a series that
  is on a chart.
- `removeLine(line)` removes a line the plugin added and returns `true`. For a
  line it did not add, or one already removed, it does nothing and returns
  `false`.
- `removeAll()` removes every line the plugin added.
- `lines()` lists the lines the plugin added that are still on the series,
  oldest first. A line removed with `series.removePriceLine` is left out.
- `lineAdded()` and `lineRemoved()` fire with each line the plugin adds and
  removes. The plugin removes lines on `removeLine` and `removeAll`, to stay
  within `maxLines`, and when it is detached.

### Detaching

`series.detachPrimitive(lines)` stops the plugin listening to the pointer,
removes the lines it added and restores the crosshair mode.

Attaching the plugin to another series while it is attached moves it there.
It is detached from the first series, which removes its lines there.

`chart.removeSeries` takes the lines away with the series. The plugin lets go
of the chart on the next pointer event.

### Crosshair mode

The button follows the pointer, so while attached the plugin sets the chart's
crosshair to `CrosshairMode.Normal`. In the `Magnet` modes, the crosshair
would jump between the series' values instead. On detach, the plugin restores
the chart's previous mode. If something changed the mode from `Normal` in the
meantime, the plugin leaves it as it is. Pass `setCrosshairMode: false` to
leave the crosshair mode alone.

### Several instances

Within a pane, only the instance attached last shows its button and adds
lines. A click never adds a line to two series at once. When that instance is
detached, the one attached before it takes over.

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `lineColor` | `string` | `'#000000'` | Color of the price lines the plugin adds. |
| `lineWidth` | `LineWidth` | `1` | Width of the price lines, in CSS pixels. |
| `lineStyle` | `LineStyle` | `LineStyle.Dashed` | Style of the price lines. |
| `axisLabelVisible` | `boolean` | `true` | Whether the price lines show their price on the price scale. |
| `buttonColor` | `string` | `''` | Background of the add button. Empty uses the crosshair's horizontal label background. |
| `hoverColor` | `string` | `'#777777'` | Background of the add button under the pointer. |
| `maxLines` | `number` | `Infinity` | The most lines the plugin keeps. Adding one more removes the oldest. |
| `setCrosshairMode` | `boolean` | `true` | Whether the plugin sets the crosshair to `Normal` mode while attached. |

`maxLines` is rounded down and is at least `1`. A value that is not a number
means no limit.

Change the options with `lines.applyOptions({ ... })`. `lines.options()`
returns them all. The line options apply to lines added afterwards. Lowering
`maxLines` removes the oldest lines over the new limit.

## Notes

- **Hit testing.** The button is reported to the chart's hit test. The cursor
  becomes a pointer over it, and pointer events report `ADD_BUTTON_ID` as the
  hovered object (`param.hoveredObjectId`).
- **Pointer only.** The button only comes up for the pointer. A crosshair
  placed with `chart.setCrosshairPosition`, as in synced charts, never shows
  it.
- **Touch.** A tap on a touch screen moves no crosshair. No button is shown,
  and a tap at the edge adds nothing. After a long press brings the button
  up, only a tap on the button adds a line.
- **Drags.** The chart reports no click after a drag, so a drag that starts
  on the button adds nothing.
- **Button position.** The button always sits at the right edge of the pane,
  where the pointer leaves the pane for the right price scale.
- **Not in this release.** Clicking a line to remove it, placing the button by
  the left price scale, and rounding prices to the series' price step.

## Migrating from plugin-examples

In the `plugin-examples` collection, the plugin was created with
`new UserPriceLines(chart, series, options)` and taken off with `remove()`.
Both still work and are deprecated. Pass only the options, attach the plugin
with `series.attachPrimitive` and detach it with `series.detachPrimitive`.
`remove()` now removes the lines the plugin added, as detaching does. It does
not throw once the chart or the series is gone.

Renamed options:

- `color`, the color of the lines, is now `lineColor`.
- `limitToOne`, which was never read, is now `maxLines`. `maxLines: 1` keeps
  one line.

The lines can now be removed. The plugin no longer adds lines for clicks in
other panes or for two instances at once.
