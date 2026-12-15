# Anchored text

A single line of text anchored to an edge, a corner or the center of a pane.
It comes as a
[series primitive](https://tradingview.github.io/lightweight-charts/docs/plugins/series-primitives)
(`AnchoredText`) and as a
[pane primitive](https://tradingview.github.io/lightweight-charts/docs/plugins/pane-primitives)
(`AnchoredTextPane`). The text keeps its place while the chart scrolls and
zooms, inset from the pane edges by a margin you choose. You can change the
text, anchor, margins, font, color, layer and visibility after attaching it.

Use it for a chart title, a symbol or interval label, a data-source credit, or
a "preview" or "draft" stamp.

> **Lightweight Charts™ 5 also ships a built-in text watermark.**
> [`createTextWatermark(pane, options)`](https://tradingview.github.io/lightweight-charts/docs/api/functions/createTextWatermark)
> is a pane primitive that draws one or more lines of text, centered by
> default and scaled down to fit the pane. If that is all you need, use it.
> Use this package for text tied to a series rather than a pane, or for what
> the built-in does not offer: margins from the pane edge, a CSS `font`
> shorthand, `zOrder` and `setText`.

## Installation

### npm

The plugin requires `lightweight-charts@^5.0.0`.

```shell
npm install @tradingview/lwc-plugin-anchored-text
```

### CDN

The plugin is an ES module. Map it and the library to their CDN builds with an
import map, then import them by name as in the [usage](#usage) example:

```html
<script type="importmap">
{
  "imports": {
    "lightweight-charts": "https://unpkg.com/lightweight-charts@^5/dist/lightweight-charts.standalone.production.mjs",
    "@tradingview/lwc-plugin-anchored-text": "https://unpkg.com/@tradingview/lwc-plugin-anchored-text/dist/anchored-text.standalone.js"
  }
}
</script>
```

## Usage

### On a series

Attach the text to the series whose pane it should sit in:

```js
import { createChart, LineSeries } from 'lightweight-charts';
import { AnchoredText } from '@tradingview/lwc-plugin-anchored-text';

const chart = createChart(document.getElementById('container'));
const series = chart.addSeries(LineSeries);
series.setData(data);

const title = new AnchoredText({
    text: 'BTC/USD · 1D',
    horzAlign: 'right',
    vertAlign: 'top',
    font: 'bold 16px sans-serif',
    color: '#2962FF',
});
series.attachPrimitive(title);
```

To remove the text, detach it from the series:

```js
series.detachPrimitive(title);
```

The series primitive lives in that series' pane and is removed together with
the series.

### On a pane

`AnchoredTextPane` takes the same options and needs no series. Use it when the
text should stay put while series are added and removed:

```js
import { AnchoredTextPane } from '@tradingview/lwc-plugin-anchored-text';

const title = new AnchoredTextPane({ text: 'Volume', vertAlign: 'bottom' });
chart.panes()[1].attachPrimitive(title);
```

To remove the text, detach it from the pane:

```js
chart.panes()[1].detachPrimitive(title);
```

### Changing the text

Both classes have the same methods:

```js
title.applyOptions({ horzAlign: 'center', color: '#787B86' });
title.setText('ETH/USD · 1D'); // same as applyOptions({ text })
title.options(); // the current options, with the defaults filled in
```

`applyOptions` changes only the options you pass. An option you leave out,
or pass as `undefined`, keeps its value. The exception is `lineHeight`: passing
`lineHeight: undefined` goes back to measuring the height from the font.

## Options

Pass the options to the constructor. The type is `AnchoredTextOptions`, and
the defaults are exported as `defaultOptions`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | `''` | The line of text. An empty string draws nothing. |
| `horzAlign` | `'left' \| 'center' \| 'right'` | `'left'` | Side of the pane the text is anchored to, or centered. |
| `vertAlign` | `'top' \| 'center' \| 'bottom'` | `'top'` | Edge of the pane the text is anchored to, or centered. |
| `horzMargin` | `number` | `20` | Distance from the left or right pane edge, in CSS pixels. |
| `vertMargin` | `number` | `10` | Distance from the top or bottom pane edge, in CSS pixels. |
| `font` | `string` | `bold 14px` system sans-serif | CSS `font` shorthand. |
| `lineHeight` | `number` | measured | Text height, in CSS pixels. Measured from the font when not set. |
| `color` | `string` | `'#131722'` | Text color. |
| `visible` | `boolean` | `true` | Whether the text is drawn. |
| `zOrder` | `'bottom' \| 'normal' \| 'top'` | `'normal'` | Layer the text is drawn in. See [Notes](#notes). |

## Notes

- **Alignment and margins.** The text sits against the anchored edge of its
  pane, `horzMargin` and `vertMargin` away from it. A centered axis ignores
  its margin.
- **Line height.** With a `lineHeight`, the baseline sits at the bottom of that
  height, as in the `plugin-examples` version. Without one, the height is that
  of the font, so it does not change with the text. The baseline then sits at
  the font's ascent.
- **Layers.** `'normal'` draws the text with the series, under the crosshair.
  `'top'` puts it over everything in the pane, the crosshair included.
  `'bottom'` puts it behind the series.
- **No wrapping.** The text is drawn on one line, as given. It is neither
  wrapped nor scaled. Text wider than the pane is clipped at the pane edge.
  The built-in `createTextWatermark` scales its text down to fit.
- **Pane only.** The text appears only in its own pane. It never covers the
  price scales or the time scale. A visible left price scale or a second pane
  does not move it.
- **Sharp text.** Sizes are in CSS pixels. The text is drawn in the media
  coordinate space, so it stays sharp at any device pixel ratio.
- **Legacy `'middle'`.** `horzAlign` and `vertAlign` still accept `'middle'`,
  the spelling from the `plugin-examples` collection, and read it as
  `'center'`. It will be removed in a future major version.
