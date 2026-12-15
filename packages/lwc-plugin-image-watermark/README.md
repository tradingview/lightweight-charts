# Image watermark

An image drawn behind the chart content. It comes as a
[series primitive](https://tradingview.github.io/lightweight-charts/docs/plugins/series-primitives)
(`ImageWatermark`) and as a
[pane primitive](https://tradingview.github.io/lightweight-charts/docs/plugins/pane-primitives)
(`ImageWatermarkPane`). The image is centered in the pane by default, or
anchored to a corner. It is scaled to fit, to fill, or not at all. You can
change the position, size limits, padding, opacity and visibility after
attaching it.

Use it to brand a chart with a logo, or to mark a chart as a preview or draft,
without touching the chart's own rendering.

> **Lightweight Charts™ 5 also ships a built-in image watermark.**
> [`createImageWatermark(pane, url, options)`](https://tradingview.github.io/lightweight-charts/docs/api/functions/createImageWatermark)
> is a pane primitive that centers an image and scales it to fit. If that is
> all you need, use it. Use this package for a watermark tied to a series
> rather than a pane, or for what the built-in does not offer: corner and
> fractional positions, `objectFit`, `crossOrigin`, `visible`, `zOrder`,
> `applyOptions` and `setImage`, and an `onError` callback.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-image-watermark
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-image-watermark": "https://unpkg.com/@tradingview/lwc-plugin-image-watermark/dist/image-watermark.standalone.js"
  }
}
</script>
```

## Usage

### Behind a series

Create the watermark with the image URL, then attach it to the series it
should follow:

```js
import { createChart, LineSeries } from 'lightweight-charts';
import { ImageWatermark } from '@tradingview/lwc-plugin-image-watermark';

const chart = createChart(document.getElementById('container'));
const series = chart.addSeries(LineSeries);
series.setData(data);

const watermark = new ImageWatermark('/logo.svg', {
    maxHeight: 400,
    maxWidth: 400,
    padding: 50,
    alpha: 0.4,
});
series.attachPrimitive(watermark);
```

To remove the watermark, detach it from the series:

```js
series.detachPrimitive(watermark);
```

The series primitive lives in that series' pane and is removed together with
the series.

### Behind a pane

`ImageWatermarkPane` takes the same image URL and options, and needs no
series. Use it when the watermark should stay put while series are added and
removed:

```js
import { ImageWatermarkPane } from '@tradingview/lwc-plugin-image-watermark';

const watermark = new ImageWatermarkPane('/logo.svg', { alpha: 0.4 });
chart.panes()[0].attachPrimitive(watermark);
```

To remove the watermark, detach it from the pane:

```js
chart.panes()[0].detachPrimitive(watermark);
```

### Changing the watermark

Both classes have the same methods:

```js
watermark.applyOptions({ position: 'bottom-right', alpha: 0.2 });
watermark.setImage('/other-logo.svg'); // same as applyOptions({ imageUrl })
watermark.options(); // the current options, with the defaults filled in
```

`applyOptions` changes only the options you pass. An option you leave out,
or pass as `undefined`, keeps its value.

### Image loading

- The image loads when the primitive is attached. Nothing is drawn until it
  has decoded.
- A new image from `setImage` or `applyOptions` replaces the current one once
  it has decoded, so the watermark does not blink out in between.
- Any URL the browser can load into an `<img>` element works, including SVG
  and data URLs.
- Decoded images are cached by URL. Detaching and attaching a watermark again,
  or using the same image twice, never loads it again.

## Options

Pass the options as the second constructor argument. The type is
`ImageWatermarkPluginOptions`, and the defaults are exported as
`defaultOptions`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `imageUrl` | `string` | `''` | Image URL. The first constructor argument sets it too. |
| `position` | `WatermarkPosition` | `'center'` | Where the image sits in the pane. See [Position and size](#position-and-size). |
| `objectFit` | `WatermarkObjectFit` | `'contain'` | How the image is scaled: `'contain'`, `'cover'` or `'none'`. |
| `maxWidth` | `number` | pane width | Maximum width of the drawing area, in CSS pixels. |
| `maxHeight` | `number` | pane height | Maximum height of the drawing area, in CSS pixels. |
| `padding` | `number` | `0` | Minimum distance from the drawing area to the pane edges, in CSS pixels. |
| `alpha` | `number` | `1` | Opacity, from `0` (invisible) to `1` (opaque). |
| `visible` | `boolean` | `true` | Whether the watermark is drawn. |
| `zOrder` | `'bottom' \| 'normal' \| 'top'` | `'bottom'` | Layer the watermark is drawn in. `'bottom'` is behind the grid and the series. |
| `crossOrigin` | `'anonymous' \| 'use-credentials'` | none | `crossOrigin` attribute of the underlying `<img>` element. |
| `onError` | `(error, imageUrl) => void` | none | Called when the image cannot be loaded. |

### Position and size

The drawing area is the pane inset by `padding` and limited to `maxWidth` and
`maxHeight`. `position` places that area within the pane, and the image
within that area. It is one of:

- A named anchor: `'center'`, `'top-left'`, `'top-right'`, `'bottom-left'` or
  `'bottom-right'`.
- `{ x, y }`, fractions of the free space from `0` to `1`. `{ x: 0, y: 0 }` is
  the top-left corner, `{ x: 1, y: 1 }` the bottom-right one, and
  `{ x: 0.5, y: 0 }` the middle of the top edge. Values outside `0` to `1` are
  clamped.

`objectFit` sets the scale:

- `'contain'` scales the image up or down to fit, keeping its aspect ratio.
  To never enlarge it, set `maxWidth` and `maxHeight` to its natural size.
- `'cover'` scales it to fill the drawing area and crops the overflow.
- `'none'` draws it at its natural size.

Nothing is drawn outside the drawing area, so `padding` always holds.

## Notes

- **Layers.** By default the grid, the series and other primitives all appear
  on top of the watermark. Only the pane background is below it. Pass
  `zOrder: 'top'` to draw it over everything.
- **Pane only.** The image appears only in its own pane. It never covers the
  price scales or the time scale. A visible left price scale or a second pane
  does not move it.
- **Load errors.** A watermark whose image cannot be loaded draws nothing and
  throws nothing. The plugin logs nothing either. Pass `onError` to be told
  about it.
- **Screenshots.** The image can come from any origin. An image served without
  CORS headers marks the canvas as "tainted", and
  [`takeScreenshot`](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/IChartApi#takescreenshot)
  fails on a tainted canvas. To export the chart as an image, serve the
  watermark image with CORS headers and set `crossOrigin: 'anonymous'`.
- **Deprecated type name.** `ImageWatermarkOptions` is still exported as a
  deprecated alias of `ImageWatermarkPluginOptions`. The type was renamed
  because the library exports its own `ImageWatermarkOptions` for the
  built-in `createImageWatermark`. The alias will be removed in a future major
  version.
