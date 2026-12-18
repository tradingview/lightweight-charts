/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

import { chartOptionsDefaults } from '../../src/api/options/chart-options-defaults';
import { seriesOptionsDefaults } from '../../src/api/options/series-options-defaults';
import { ChartModel, IChartModelBase } from '../../src/model/chart-model';
import { Coordinate } from '../../src/model/coordinate';
import { CandlestickData } from '../../src/model/data-consumer';
import { DataLayer, DataUpdateResponse, SeriesChanges } from '../../src/model/data-layer';
import { HorzScaleBehaviorTime } from '../../src/model/horz-scale-behavior-time/horz-scale-behavior-time';
import { Time, UTCTimestamp } from '../../src/model/horz-scale-behavior-time/types';
import { ISeries } from '../../src/model/iseries';
import { Series } from '../../src/model/series';
import { SeriesOptionsMap, SeriesType } from '../../src/model/series-options';
import { candlestickSeries } from '../../src/model/series/candlestick-series';
import { SeriesCandlesticksPaneView } from '../../src/model/series/candlesticks-pane-view';

function createCandlestickData(startTimestamp: number, count: number): CandlestickData<Time>[] {
	const data: CandlestickData<Time>[] = [];
	for (let i = 0; i < count; ++i) {
		const base = 100 + i;
		data.push({
			time: (startTimestamp + i * 60) as UTCTimestamp,
			open: base,
			high: base + 5,
			low: base - 5,
			close: base + 2,
		});
	}
	return data;
}

function applyUpdate(model: ChartModel<Time>, update: DataUpdateResponse): void {
	for (const series of update.series.keys()) {
		series.invalidatePaneViewData();
	}
	model.updateTimeScale(
		update.timeScale.baseIndex,
		update.timeScale.points,
		update.timeScale.firstChangedPointIndex
	);
	update.series.forEach((value: SeriesChanges, series: Series<SeriesType>) => {
		series.setData(value.data, value.info);
	});
	model.timeScale().recalculateIndicesWithData();
	model.recalculateAllPanes();
}

describe('SeriesBarColorer during setData with active crosshair', () => {
	it('does not throw when setData compacts time scale while crosshair is over a conflated candlestick series', () => {
		const originalWindow = (globalThis as { window?: unknown }).window;
		(globalThis as { window?: unknown }).window = { devicePixelRatio: 1 };
		try {
			const behavior = new HorzScaleBehaviorTime();
			const options = chartOptionsDefaults<Time>();
			options.timeScale = {
				...options.timeScale,
				enableConflation: true,
				conflationThresholdFactor: 2,
				minBarSpacing: 0.1,
				barSpacing: 0.25,
				fixLeftEdge: true,
				fixRightEdge: true,
			};

			const model = new ChartModel<Time>(() => {}, options, behavior);
			const pane = model.panes()[0];
			pane.setHeight(300);
			model.timeScale().setWidth(100);

			const dataLayer = new DataLayer<Time>(behavior);
			const seriesOptions: SeriesOptionsMap['Candlestick'] = {
				...seriesOptionsDefaults,
				...candlestickSeries.defaultOptions,
			};
			const createPaneView = (s: ISeries<'Candlestick'>, m: IChartModelBase): SeriesCandlesticksPaneView => new SeriesCandlesticksPaneView(s, m);
			const series = new Series(model, candlestickSeries.type, seriesOptions, createPaneView, undefined);
			const otherSeries = new Series(model, candlestickSeries.type, seriesOptions, createPaneView, undefined);
			model.addSeriesToPane(series, 0);
			model.addSeriesToPane(otherSeries, 0);

			// Populate initial dataset on both series.
			const initialData = createCandlestickData(1000, 400);
			applyUpdate(model, dataLayer.setSeriesData(series, initialData));
			applyUpdate(model, dataLayer.setSeriesData(otherSeries, initialData));

			// Replace first series with shorter dataset (indexes 100..399 while otherSeries keeps 0..399).
			const compactedData = initialData.slice(100);
			applyUpdate(model, dataLayer.setSeriesData(series, compactedData));

			// Position the crosshair over the candlestick series so conflation + pane view caches are built at indexes 100..399.
			expect(series.isConflationEnabled()).to.equal(true);
			model.setAndSaveCurrentPosition(50 as Coordinate, 150 as Coordinate, null, pane);

			// Replacing otherSeries with compactedData compacts logical indexes from 100..399 to 0..299.
			expect(() => {
				applyUpdate(model, dataLayer.setSeriesData(otherSeries, compactedData));
			}).not.to.throw();
		} finally {
			if (originalWindow === undefined) {
				delete (globalThis as { window?: unknown }).window;
			} else {
				(globalThis as { window?: unknown }).window = originalWindow;
			}
		}
	});
});
