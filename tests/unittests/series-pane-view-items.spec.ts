/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { beforeEach, describe, it } from 'node:test';

import { IChartModelBase } from '../../src/model/chart-model';
import { DataLayer } from '../../src/model/data-layer';
import { HorzScaleBehaviorTime } from '../../src/model/horz-scale-behavior-time/horz-scale-behavior-time';
import { Time } from '../../src/model/horz-scale-behavior-time/types';
import { ISeries } from '../../src/model/iseries';
import { PlotList } from '../../src/model/plot-list';
import { Series } from '../../src/model/series';
import { SeriesType } from '../../src/model/series-options';
import { SeriesCandlesticksPaneView } from '../../src/model/series/candlesticks-pane-view';
import { SeriesLinePaneView } from '../../src/model/series/line-pane-view';
import { TimedValue } from '../../src/model/time-data';

interface ItemsAccess {
	// eslint-disable-next-line @typescript-eslint/naming-convention
	_items: TimedValue[];
	// eslint-disable-next-line @typescript-eslint/naming-convention
	_fillRawPoints(): void;
}

function createSeries<T extends SeriesType>(seriesType: T): { series: Series<T>; data: PlotList } {
	const data = new PlotList();
	const series = {
		bars: () => data,
		conflatedBars: () => data,
		seriesType: () => seriesType,
		customSeriesPlotValuesBuilder: () => {},
		customSeriesWhitespaceCheck: () => {},
		isConflationEnabled: () => false,
		barColorer: () => ({ barStyle: () => ({ barColor: '#000', lineColor: '#000', barBorderColor: '#000', barWickColor: '#000' }) }),
	} as unknown as Series<T>;
	return { series, data };
}

function items(view: unknown): TimedValue[] {
	const access = view as ItemsAccess;
	access._fillRawPoints();
	return access._items;
}

const model = {} as unknown as IChartModelBase;

describe('Series pane view raw items', () => {
	let dataLayer: DataLayer<Time>;

	beforeEach(() => {
		dataLayer = new DataLayer(new HorzScaleBehaviorTime());
	});

	function apply<T extends SeriesType>(series: Series<T>, data: PlotList, response: ReturnType<DataLayer<Time>['setSeriesData']>): void {
		const changes = response.series.get(series as Series<SeriesType>);
		if (changes !== undefined) {
			data.setData(changes.data);
		}
	}

	it('reuses the items of unchanged rows after updating the last bar', () => {
		const { series, data } = createSeries('Line');
		const view = new SeriesLinePaneView(series as unknown as ISeries<'Line'>, model);

		apply(series, data, dataLayer.setSeriesData(series, [1, 2, 3, 4].map((t: number) => ({ time: t as Time, value: t }))));
		const before = items(view).slice();

		apply(series, data, dataLayer.updateSeriesData(series, { time: 4 as Time, value: 10 }, false));
		const after = items(view);

		expect(after.length).to.equal(4);
		expect(after.slice(0, 3)).to.have.ordered.members(before.slice(0, 3));
		expect(after[3]).to.not.equal(before[3]);
		expect((after[3] as unknown as { price: number }).price).to.equal(10);
	});

	it('reuses the items of unchanged rows after appending a bar', () => {
		const { series, data } = createSeries('Candlestick');
		const view = new SeriesCandlesticksPaneView(series as unknown as ISeries<'Candlestick'>, model);
		const bar = (t: number) => ({ time: t as Time, open: t, high: t + 1, low: t - 1, close: t });

		apply(series, data, dataLayer.setSeriesData(series, [1, 2, 3].map(bar)));
		const before = items(view).slice();

		apply(series, data, dataLayer.updateSeriesData(series, bar(4), false));
		const after = items(view);

		expect(after.length).to.equal(4);
		expect(after.slice(0, 3)).to.have.ordered.members(before);
		expect(after[3].time).to.equal(3);
		expect((after[3] as unknown as { close: number }).close).to.equal(4);
	});

	it('rebuilds items whose row index changed in place', () => {
		const { series, data } = createSeries('Line');
		const other = createSeries('Line');
		const view = new SeriesLinePaneView(series as unknown as ISeries<'Line'>, model);

		apply(series, data, dataLayer.setSeriesData(series, [10, 20, 30].map((t: number) => ({ time: t as Time, value: t }))));
		const before = items(view).slice();
		expect(before.map((item: TimedValue) => item.time)).to.deep.equal([0, 1, 2]);

		// Another series adds a time point before the last bar. The data layer moves the
		// index of the last row in place (the row object stays the same).
		const response = dataLayer.setSeriesData(other.series, [{ time: 25 as Time, value: 1 }]);
		apply(series, data, response);
		const after = items(view);

		expect(after.map((item: TimedValue) => item.time)).to.deep.equal([0, 1, 3]);
		expect(after[0]).to.equal(before[0]);
		expect(after[1]).to.equal(before[1]);
		expect(after[2]).to.not.equal(before[2]);
	});

	it('rebuilds every item after setData', () => {
		const { series, data } = createSeries('Line');
		const view = new SeriesLinePaneView(series as unknown as ISeries<'Line'>, model);

		apply(series, data, dataLayer.setSeriesData(series, [1, 2, 3].map((t: number) => ({ time: t as Time, value: t }))));
		const before = items(view).slice();

		apply(series, data, dataLayer.setSeriesData(series, [1, 2, 3].map((t: number) => ({ time: t as Time, value: t }))));
		const after = items(view);

		for (let i = 0; i < after.length; i++) {
			expect(after[i]).to.not.equal(before[i]);
		}
	});
});
