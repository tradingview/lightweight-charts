# API Reference

import ApiCardLinkList from '@site/src/components/ApiCardLinkList';

This section describes the Lightweight Charts™ API. Here you can find how the API is organized and which interfaces and functions to start with.
For the full list of enumerations, interfaces, type aliases, variables, and functions, see [All exports](globals.md).

The API is built around a few main objects:

- A **chart** that you create with a `create*Chart` function. The chart returns the `IChartApi` object that manages everything else.
- **Series** that display your data. Each series is an `ISeriesApi` object.
- **Panes** that split the chart vertically. Each pane is an `IPaneApi` object.
- **Price and time scales** that map data values to coordinates.
- **Plugins** that add custom drawings, series types, markers, and watermarks.

## Chart

A chart is the entry point to the API. Call [`createChart`](functions/createChart.md) to create a standard time-based chart in an HTML element.
The function returns an [`IChartApi`](interfaces/IChartApi.md) object that you use to add series and panes, access scales, subscribe to events, and change chart options.

Lightweight Charts also has other chart types with a different horizontal scale. Refer to [Chart types](../chart-types.mdx) for more information.

<ApiCardLinkList
  items={[
    {
      href: "functions/createChart",
      title: "createChart",
      description: "Create a time-based chart",
    },
    {
      href: "interfaces/IChartApi",
      title: "IChartApi",
      description: "Manage the chart, series, and panes",
    },
    {
      href: "type-aliases/ChartOptions",
      title: "ChartOptions",
      description: "Chart appearance and behavior",
    },
    {
      href: "interfaces/MouseEventParams",
      title: "MouseEventParams",
      description: "Click and crosshair move events",
    },
    {
      href: "functions/createYieldCurveChart",
      title: "createYieldCurveChart",
      description: "Create a yield curve chart",
    },
    {
      href: "functions/createOptionsChart",
      title: "createOptionsChart",
      description: "Create a price-based chart",
    },
    {
      href: "functions/createChartEx",
      title: "createChartEx",
      description: "Create a chart with a custom horizontal scale",
    },
    {
      href: "interfaces/IHorzScaleBehavior",
      title: "IHorzScaleBehavior",
      description: "Implement a custom horizontal scale",
    },
  ]}
/>

## Series

A series displays data on the chart, for example, as candlesticks or a line.
To add a series, call [`addSeries`](interfaces/IChartApi.md#addseries) and pass a series definition, such as `CandlestickSeries` or `LineSeries`.
The method returns an [`ISeriesApi`](interfaces/ISeriesApi.md) object that you use to set and update data, change series options, and create price lines.

Each series type has its own data format and options. Refer to [Series](../series-types.mdx) for more information about the supported types.

<ApiCardLinkList
  items={[
    {
      href: "interfaces/ISeriesApi",
      title: "ISeriesApi",
      description: "Manage series data and options",
    },
    {
      href: "interfaces/SeriesDefinition",
      title: "SeriesDefinition",
      description: "Series type to pass to addSeries",
    },
    {
      href: "interfaces/SeriesDataItemTypeMap",
      title: "SeriesDataItemTypeMap",
      description: "Data formats for each series type",
    },
    {
      href: "interfaces/SeriesOptionsMap",
      title: "SeriesOptionsMap",
      description: "Options for each series type",
    },
    {
      href: "type-aliases/Time",
      title: "Time",
      description: "Supported time formats",
    },
    {
      href: "interfaces/IPriceLine",
      title: "IPriceLine",
      description: "Horizontal line at a given price",
    },
  ]}
/>

## Panes

Panes split the chart into several vertical sections. Each pane has its own price scales, and all panes share one time scale.
To get the chart's panes, call [`panes`](interfaces/IChartApi.md#panes). To move a series to another pane, call [`moveToPane`](interfaces/ISeriesApi.md#movetopane).

Refer to [Panes](../panes.md) for more information.

<ApiCardLinkList
  items={[
    {
      href: "interfaces/IPaneApi",
      title: "IPaneApi",
      description: "Manage a pane and its series",
    },
  ]}
/>

## Price and time scales

The price scale maps price values to vertical coordinates. A chart can have a left, a right, and several overlay price scales.
The time scale maps time values to horizontal coordinates and controls the visible range of the chart.

Refer to [Price scale](../price-scale.md) and [Time scale](../time-scale.md) for more information.

<ApiCardLinkList
  items={[
    {
      href: "interfaces/IPriceScaleApi",
      title: "IPriceScaleApi",
      description: "Manage a price scale",
    },
    {
      href: "interfaces/PriceScaleOptions",
      title: "PriceScaleOptions",
      description: "Price scale appearance and behavior",
    },
    {
      href: "interfaces/ITimeScaleApi",
      title: "ITimeScaleApi",
      description: "Manage the time scale and visible range",
    },
    {
      href: "interfaces/TimeScaleOptions",
      title: "TimeScaleOptions",
      description: "Time scale appearance and behavior",
    },
  ]}
/>

## Plugins

Plugins extend the chart with your own functionality. You can create the following types of plugins:

- **Primitives** draw custom graphics on a series or a pane, for example, trend lines or annotations.
- **Custom series** add a new series type with your own data format and rendering.

Refer to [Plugin development](../plugins/intro.md) for more information.

<ApiCardLinkList
  items={[
    {
      href: "type-aliases/ISeriesPrimitive",
      title: "ISeriesPrimitive",
      description: "Draw on a series",
    },
    {
      href: "type-aliases/IPanePrimitive",
      title: "IPanePrimitive",
      description: "Draw on a pane",
    },
    {
      href: "interfaces/ICustomSeriesPaneView",
      title: "ICustomSeriesPaneView",
      description: "Implement a custom series",
    },
    {
      href: "interfaces/IChartApi#addcustomseries",
      title: "addCustomSeries",
      description: "Add a custom series to the chart",
    },
  ]}
/>

The library also includes built-in plugins for series markers and watermarks.

<ApiCardLinkList
  items={[
    {
      href: "functions/createSeriesMarkers",
      title: "createSeriesMarkers",
      description: "Add markers to a series",
    },
    {
      href: "functions/createUpDownMarkers",
      title: "createUpDownMarkers",
      description: "Show price change markers",
    },
    {
      href: "functions/createTextWatermark",
      title: "createTextWatermark",
      description: "Add a text watermark to a pane",
    },
    {
      href: "functions/createImageWatermark",
      title: "createImageWatermark",
      description: "Add an image watermark to a pane",
    },
  ]}
/>
