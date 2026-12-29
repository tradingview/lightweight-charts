import { IPaneRenderer } from '../../renderers/ipane-renderer';
import { IUpdatablePaneView, UpdateType } from '../../views/pane/iupdatable-pane-view';

import { IChartModelBase } from '../chart-model';
import { InternalHitTestCandidate } from '../internal-hit-test';
import { ISeries } from '../iseries';
import { PriceScale } from '../price-scale';
import { SeriesType } from '../series-options';
import { SeriesItemsIndexesRange, TimedValue, visibleTimedValues } from '../time-data';
import { ITimeScale } from '../time-scale';

export abstract class SeriesPaneViewBase<TSeriesType extends SeriesType, ItemType extends TimedValue, TRenderer extends IPaneRenderer> implements IUpdatablePaneView {
	protected readonly _series: ISeries<TSeriesType>;
	protected readonly _model: IChartModelBase;
	protected _invalidated: boolean = true;
	protected _items: ItemType[] = [];
	protected _itemsVisibleRange: SeriesItemsIndexesRange | null = null;
	protected readonly abstract _renderer: TRenderer;
	private readonly _extendedVisibleRange: boolean;
	private _lastConflationKey: number = -1;
	private _firstChangedRow: number = 0;

	public constructor(series: ISeries<TSeriesType>, model: IChartModelBase, extendedVisibleRange: boolean) {
		this._series = series;
		this._model = model;
		this._extendedVisibleRange = extendedVisibleRange;
	}

	public update(updateType?: UpdateType, firstChangedRow: number = 0): void {
		this._invalidated = true;
		if (updateType === 'data' || updateType === 'options') {
			// Updates can coalesce before a paint, especially while hidden.
			// Options restyle every point via the same item builder (from row zero).
			// Never let a later tick hide an earlier change or full reset.
			this._firstChangedRow = Math.min(this._firstChangedRow, firstChangedRow);
		}
	}

	public renderer(): IPaneRenderer | null {
		if (!this._series.visible()) {
			return null;
		}

		this._makeValid();

		return this._itemsVisibleRange === null ? null : this._renderer;
	}

	public hitTest(x: number, y: number): InternalHitTestCandidate | null {
		if (!this._series.visible()) {
			return null;
		}

		this._makeValid();
		if (this._itemsVisibleRange === null) {
			return null;
		}

		return this._hitTestImpl(x, y);
	}

	protected abstract _fillRawPoints(from: number): void;

	protected _hitTestImpl(x: number, y: number): InternalHitTestCandidate | null {
		return null;
	}

	protected abstract _convertToCoordinates(priceScale: PriceScale, timeScale: ITimeScale, firstValue: number): void;

	protected _clearVisibleRange(): void {
		this._itemsVisibleRange = null;
	}

	protected abstract _prepareRendererData(): void;

	protected _makeValid(): void {
		// If the conflation setting or factor changed (due to zoom/barSpacing),
		// we must rebuild raw items from series data.
		const timeScale = this._model.timeScale();
		const conflationEnabled = timeScale.options().enableConflation;
		const currentConflationKey = conflationEnabled ? timeScale.conflationFactor() : 0;
		if (currentConflationKey !== this._lastConflationKey) {
			this._firstChangedRow = 0;
			this._lastConflationKey = currentConflationKey;
		}

		if (this._firstChangedRow !== Infinity) {
			// A conflated item may span several input rows.
			this._fillRawPoints(conflationEnabled ? 0 : this._firstChangedRow);
			this._firstChangedRow = Infinity;
		}

		if (this._invalidated) {
			this._makeValidImpl();
			this._invalidated = false;
		}
	}

	private _makeValidImpl(): void {
		const priceScale = this._series.priceScale();
		const timeScale = this._model.timeScale();

		this._clearVisibleRange();

		if (timeScale.isEmpty() || priceScale.isEmpty()) {
			return;
		}

		const visibleBars = timeScale.visibleStrictRange();
		if (visibleBars === null) {
			return;
		}

		if (this._series.bars().size() === 0) {
			return;
		}

		const firstValue = this._series.firstValue();
		if (firstValue === null) {
			return;
		}

		this._itemsVisibleRange = visibleTimedValues(this._items, visibleBars, this._extendedVisibleRange);
		this._convertToCoordinates(priceScale, timeScale, firstValue.value);

		this._prepareRendererData();
	}
}
