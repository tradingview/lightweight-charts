import { IPaneRenderer } from '../../renderers/ipane-renderer';

import { BarPrice } from '../bar';
import { IChartModelBase } from '../chart-model';
import { Coordinate } from '../coordinate';
import { ISeries } from '../iseries';
import { PlotRowValueIndex } from '../plot-data';
import { PricedValue, PriceScale } from '../price-scale';
import { ISeriesBarColorer } from '../series-bar-colorer';
import { SeriesItemsIndexesRange, TimedValue, TimePointIndex } from '../time-data';
import { ITimeScale } from '../time-scale';
import { SeriesPaneViewBase } from './series-pane-view-base';

export abstract class LinePaneViewBase<
	TSeriesType extends 'Line' | 'Area' | 'Baseline' | 'Histogram',
	ItemType extends PricedValue & TimedValue,
	TRenderer extends IPaneRenderer
> extends SeriesPaneViewBase<TSeriesType, ItemType, TRenderer> {
	public constructor(series: ISeries<TSeriesType>, model: IChartModelBase) {
		super(series, model, true);
	}

	protected _convertToCoordinates(priceScale: PriceScale, timeScale: ITimeScale, firstValue: number): void {
		const range = this._coordinatesRange();
		timeScale.indexesToCoordinates(this._items, range);
		priceScale.pointsArrayToCoordinates(this._items, firstValue, range);
	}

	protected abstract _createRawItem(time: TimePointIndex, price: BarPrice, colorer: ISeriesBarColorer<TSeriesType>): ItemType;

	protected _createRawItemBase(time: TimePointIndex, price: BarPrice): PricedValue & TimedValue {
		return {
			time: time,
			price: price,
			x: NaN as Coordinate,
			y: NaN as Coordinate,
		};
	}

	protected _fillRawPoints(from: number): void {
		const colorer = this._series.barColorer();
		const rows = this._series.conflatedBars().rows();
		this._items.length = rows.length;
		for (let i = from; i < rows.length; ++i) {
			const row = rows[i];
			const isConflated = (row.originalDataCount ?? 1) > 1;
			let value: BarPrice;

			if (isConflated) {
				const high = row.value[PlotRowValueIndex.High];
				const low = row.value[PlotRowValueIndex.Low];
				const close = row.value[PlotRowValueIndex.Close];

				const highMove = Math.abs(high - close);
				const lowMove = Math.abs(low - close);

				// in case of conflation we want to show more extreme price to represent the range
				// and we choose the one which is further from the close price
				value = (highMove > lowMove) ? high as BarPrice : low as BarPrice;
			} else {
				value = row.value[PlotRowValueIndex.Close] as BarPrice;
			}

			this._items[i] = this._createRawItem(row.index, value, colorer);
		}
	}

	/**
	 * The items that need coordinates: the visible range plus one more item on each side.
	 * The visible range already includes the item just beyond each edge, so the line runs to the
	 * edges of the pane. A curved line also reads the neighbours of each segment's end points to
	 * compute its control points (see `getControlPoints`), which for the first and the last segment
	 * are one item further out. Without coordinates those neighbours are NaN (or stale from an
	 * earlier paint) and the edge segments are dropped or drawn with the wrong slope.
	 */
	private _coordinatesRange(): SeriesItemsIndexesRange | undefined {
		const visibleRange = this._itemsVisibleRange;
		if (visibleRange === null) {
			return undefined;
		}

		return {
			from: Math.max(0, visibleRange.from - 1),
			to: Math.min(this._items.length, visibleRange.to + 1),
		};
	}
}
