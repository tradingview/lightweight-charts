/* eslint-disable @typescript-eslint/no-floating-promises */
import { strictEqual } from 'node:assert/strict';
import { describe, it } from 'node:test';

import { IChartApiBase } from '../../src/api/ichart-api';
import { PaneApi } from '../../src/api/pane-api';
import { IChartWidgetBase } from '../../src/gui/chart-widget';
import { ICustomSeriesPaneView } from '../../src/model/icustom-series';
import { Pane } from '../../src/model/pane';
import { lineSeries } from '../../src/model/series/line-series';

describe('PaneApi series creation', () => {
	// The pane index is always the last argument of both chart methods.
	const requestedPaneIndexes: unknown[] = [];
	const record = (...args: unknown[]) => requestedPaneIndexes.push(args[2]);
	const chartMethods = { addSeries: record, addCustomSeries: record };
	const widgetMethods = { model: () => ({ getPaneIndex: () => 1 }) };
	const chartApi = chartMethods as unknown as IChartApiBase<number>;
	const chartWidget = widgetMethods as unknown as IChartWidgetBase;
	const paneApi = new PaneApi<number>(chartWidget, () => { throw new Error('unused'); }, null as unknown as Pane, chartApi);

	it('adds built-in and custom series to its own pane', () => {
		paneApi.addSeries(lineSeries);
		paneApi.addCustomSeries(null as unknown as ICustomSeriesPaneView<number>);

		strictEqual(requestedPaneIndexes[0], 1);
		strictEqual(requestedPaneIndexes[1], 1);
	});
});
