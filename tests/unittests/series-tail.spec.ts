/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

import { IChartModelBase } from '../../src/model/chart-model';
import { DataLayer, DataUpdateResponse } from '../../src/model/data-layer';
import { HorzScaleBehaviorTime } from '../../src/model/horz-scale-behavior-time/horz-scale-behavior-time';
import { Time } from '../../src/model/horz-scale-behavior-time/types';
import { PlotRow, PlotRowValueIndex } from '../../src/model/plot-data';
import { PlotList } from '../../src/model/plot-list';
import { Series } from '../../src/model/series';
import { SeriesType } from '../../src/model/series-options';
import { SeriesLinePaneView } from '../../src/model/series/line-pane-view';
import { TimePointIndex } from '../../src/model/time-data';
import { LineStrokeItem } from '../../src/renderers/line-renderer';

class LineView extends SeriesLinePaneView {
	public items(): readonly LineStrokeItem[] {
		this.renderer();
		return this._items.slice();
	}
}

function point(time: number, value: number = time): { time: Time; value: number } {
	return { time: time as Time, value };
}

// Exercise DataLayer and the real pane invalidation path. An empty price scale stops
// rendering after item creation, before we would need canvas or coordinate mocks.
function fixture(times: number[] = [1, 2, 3]): {
	layer: DataLayer<Time>;
	line: Series<'Line'>;
	plots: PlotList;
	view: LineView;
	state: { visible: boolean; enableConflation: boolean; color: string };
	styled: number[];
	apply: (response: DataUpdateResponse) => void;
	update: (time: number, value?: number, historical?: boolean) => void;
	before: readonly LineStrokeItem[];
} {
	const layer = new DataLayer(new HorzScaleBehaviorTime());
	const plots = new PlotList();
	const styled: number[] = [];
	const state = { visible: true, enableConflation: false, color: 'red' };
	const model = {
		timeScale: () => ({ isEmpty: () => false, options: () => state, conflationFactor: () => 2 }),
	} as unknown as IChartModelBase;
	const line = {
		seriesType: () => 'Line',
		bars: () => plots,
		conflatedBars: () => state.enableConflation ? {
			// A coarser series with one representative for each pair of rows.
			rows: () => plots.rows().filter((row: PlotRow, i: number) => i % 2 === 1),
		} : plots,
		isConflationEnabled: () => false,
		customSeriesPlotValuesBuilder: () => undefined,
		customSeriesWhitespaceCheck: () => undefined,
		visible: () => state.visible,
		priceScale: () => ({ isEmpty: () => true }),
		barColorer: () => ({
			barStyle(index: number): { lineColor: string } {
				styled.push(index);
				return { lineColor: state.color };
			},
		}),
	} as unknown as Series<'Line'>;
	const view = new LineView(line, model);
	const apply = (response: DataUpdateResponse): void => {
		const change = response.series.get(line as Series<SeriesType>);
		if (change !== undefined) {
			plots.setData(change.data, change.info?.firstChangedRow);
			view.update('data', change.info?.firstChangedRow);
		}
	};
	const update = (time: number, value: number = time, historical: boolean = false): void =>
		apply(layer.updateSeriesData(line, point(time, value), historical));
	apply(layer.setSeriesData(line, times.map((t: number) => point(t))));
	const before = view.items();
	styled.length = 0;
	return { layer, line, plots, view, state, styled, apply, update, before };
}

describe('Series tail updates', () => {
	it('does not visit the unchanged prefix for a replacement or append', () => {
		const { plots, update, before, view, styled } = fixture();
		// Counting allocations alone would miss a scan that only reuses objects.
		const rows = plots.rows();
		const middle = rows[1];
		let reads = 0;
		Object.defineProperty(rows, 1, { get: () => { ++reads; return middle; } });
		update(3, 10);
		const replaced = view.items();
		expect(replaced[1]).to.equal(before[1]);
		expect(replaced[2].price).to.equal(10);
		update(4);
		const appended = view.items();
		expect(appended[2]).to.equal(replaced[2]);
		expect(appended[3].price).to.equal(4);
		expect(styled).to.deep.equal([2, 3]);
		expect(reads).to.equal(0);
		expect(plots.indices()).to.deep.equal([0, 1, 2, 3]);
	});

	it('keeps the earliest pending change over a hidden batch', () => {
		const { update, view, state, styled } = fixture();
		state.visible = false;
		update(3, 30);
		expect(view.renderer()).to.equal(null);
		update(4);
		update(4, 40);
		update(5, 50);
		state.visible = true;
		expect(view.items().map((item: LineStrokeItem) => item.price)).to.deep.equal([1, 2, 30, 40, 50]);
		expect(styled).to.deep.equal([2, 3, 4]);
	});

	it('uses plot rows rather than time slots across whitespace and removal', () => {
		const { layer, line, plots, view, apply, update } = fixture();
		apply(layer.updateSeriesData(line, { time: 3 as Time }, false));
		expect(view.items()).to.have.length(2);
		expect(plots.indices()).to.deep.equal([0, 1]);
		apply(layer.updateSeriesData(line, { time: 4 as Time }, false));
		update(4, 40);
		expect(view.items().map((item: LineStrokeItem) => item.time)).to.deep.equal([0, 1, 3]);
		expect(plots.indices()).to.deep.equal([0, 1, 3]);
	});

	it('starts at the dense insertion point for a historical change across gaps', () => {
		const { layer, line, plots, view, styled, update, apply, before } = fixture([1, 3, 5, 7]);
		apply(layer.updateSeriesData(line, { time: 3 as Time }, true));
		update(5, 50, true);
		update(7, 70);
		const shortened = view.items();
		expect(shortened[0]).to.equal(before[0]);
		expect(shortened.map((item: LineStrokeItem) => item.price)).to.deep.equal([1, 50, 70]);
		expect(plots.indices()).to.deep.equal([0, 2, 3]);
		expect(styled).to.deep.equal([2, 3]);

		styled.length = 0;
		update(3, 30, true);
		expect(view.items().map((item: LineStrokeItem) => item.price)).to.deep.equal([1, 30, 50, 70]);
		expect(plots.indices()).to.deep.equal([0, 1, 2, 3]);
		expect(styled).not.to.include(0);
	});

	it('preserves pending resets, historical corrections and changed options', () => {
		const { layer, line, view, state, update, apply } = fixture();
		apply(layer.setSeriesData(line, [point(1, 10), point(2), point(3)]));
		update(3, 31);
		expect(view.items().map((item: LineStrokeItem) => item.price)).to.deep.equal([10, 2, 31]);
		update(2, 20, true);
		update(3, 32);
		expect(view.items().map((item: LineStrokeItem) => item.price)).to.deep.equal([10, 20, 32]);
		state.color = 'blue';
		view.update('options');
		update(3, 33);
		expect(view.items().map((item: LineStrokeItem) => item.lineColor)).to.deep.equal(['blue', 'blue', 'blue']);
	});

	it('keeps sibling items at the right edge but rebuilds after a time insertion', () => {
		const { layer, line, view, plots, styled, apply } = fixture([1, 3, 5]);
		const sibling = { ...line } as unknown as Series<'Line'>;
		apply(layer.updateSeriesData(sibling, point(2), false));
		expect(view.items().map((item: LineStrokeItem) => item.time)).to.deep.equal([0, 2, 3]);
		expect(plots.indices()).to.deep.equal([0, 2, 3]);
		styled.length = 0;
		apply(layer.updateSeriesData(sibling, point(6), false));
		expect(view.items().map((item: LineStrokeItem) => item.time)).to.deep.equal([0, 2, 3]);
		expect(styled).to.deep.equal([]);
	});

	it('keeps indices and painted values in sync across a mixed stream', () => {
		const { layer, line, view, plots, apply, update } = fixture([]);
		const check = (): void => {
			const items = view.items();
			expect(items.length).to.equal(plots.size());
			expect(plots.indices().length).to.equal(plots.size());
			plots.rows().forEach((row: PlotRow, i: number) => {
				expect(items[i].time).to.equal(row.index);
				expect(items[i].price).to.equal(row.value[PlotRowValueIndex.Close]);
				expect(plots.indices()[i]).to.equal(row.index);
			});
		};
		// Vary the operations between paints, including after a pop or a gap.
		for (let i = 1; i <= 250; i++) {
			update(i);
			if (i % 3 === 0) {
				update(i, -i);
			}
			if (i % 5 === 0) {
				apply(layer.updateSeriesData(line, { time: i as Time }, false));
			}
			if (i % 7 === 0) {
				update(1, i + 1, true);
			}
			if (i % 11 === 0) {
				apply(layer.popSeriesData(line, 2)[1]);
			}
			if (i % 13 === 0) {
				check();
			}
		}
		check();
		apply(layer.setSeriesData(line, []));
		check();
		update(300);
		check();
	});

	it('clears cached ranges and search results when the tail changes', () => {
		const { plots, update } = fixture(Array.from({ length: 60 }, (unused: unknown, i: number) => i + 1));
		const last = 59 as TimePointIndex;
		const range = () => plots.minMaxOnRangeCached(0 as TimePointIndex, last, [PlotRowValueIndex.Close]);
		expect(range()).to.deep.equal({ min: 1, max: 60 });
		expect(plots.search(last)?.value[3]).to.equal(60);
		update(60, -1);
		expect(range()).to.deep.equal({ min: -1, max: 59 });
		expect(plots.search(last)?.value[3]).to.equal(-1);
	});

	it('never applies a plot row offset to conflated items', () => {
		const { view, state, update } = fixture([1, 2, 3, 4]);
		state.enableConflation = true;
		view.update();
		expect(view.items().map((item: LineStrokeItem) => item.price)).to.deep.equal([2, 4]);
		update(4, 40);
		expect(view.items().map((item: LineStrokeItem) => item.price)).to.deep.equal([2, 40]);
		state.enableConflation = false;
		update(4, 41);
		expect(view.items().map((item: LineStrokeItem) => item.price)).to.deep.equal([1, 2, 3, 41]);
	});
});
