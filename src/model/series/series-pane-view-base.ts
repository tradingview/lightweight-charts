import { IPaneRenderer } from '../../renderers/ipane-renderer';
import { IUpdatablePaneView, UpdateType } from '../../views/pane/iupdatable-pane-view';

import { IChartModelBase } from '../chart-model';
import { InternalHitTestCandidate } from '../internal-hit-test';
import { ISeries } from '../iseries';
import { PriceScale } from '../price-scale';
import { SeriesType } from '../series-options';
import { SeriesItemsIndexesRange, TimedValue, TimePointIndex, visibleTimedValues } from '../time-data';
import { ITimeScale } from '../time-scale';

export abstract class SeriesPaneViewBase<TSeriesType extends SeriesType, ItemType extends TimedValue, TRenderer extends IPaneRenderer> implements IUpdatablePaneView {
	protected readonly _series: ISeries<TSeriesType>;
	protected readonly _model: IChartModelBase;
	protected _invalidated: boolean = true;
	protected _dataInvalidated: boolean = true;
	protected _optionsInvalidated: boolean = true;
	protected _items: ItemType[] = [];
	protected _itemsVisibleRange: SeriesItemsIndexesRange | null = null;
	protected readonly abstract _renderer: TRenderer;
	private readonly _extendedVisibleRange: boolean;
	private _lastConflationKey: number = -1;
	private _itemsRows: readonly unknown[] = [];

	public constructor(series: ISeries<TSeriesType>, model: IChartModelBase, extendedVisibleRange: boolean) {
		this._series = series;
		this._model = model;
		this._extendedVisibleRange = extendedVisibleRange;
	}

	public update(updateType?: UpdateType): void {
		this._invalidated = true;
		if (updateType === 'data') {
			this._dataInvalidated = true;
		}
		if (updateType === 'options') {
			this._optionsInvalidated = true;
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

	protected abstract _fillRawPoints(): void;

	/**
	 * Builds one raw item per row, reusing the item that was built for the same row last time.
	 *
	 * A real-time update replaces or appends only the last row, and the data layer creates a new
	 * row object for every changed bar, so all other rows are the same objects as before. Building
	 * their items again made every `series.update()` cost as much as the whole history.
	 *
	 * Row indexes are updated in place when time points are inserted (see `assignIndexToPointData`),
	 * so an item is only reused while its time still matches the row's index. The rows array is
	 * copied because the data layer pushes to and replaces the last element of the same array.
	 */
	protected _buildItems<TRow extends { readonly index: TimePointIndex }>(rows: readonly TRow[], createItem: (row: TRow) => ItemType): ItemType[] {
		const previousRows = this._itemsRows;
		const previousItems = this._items;
		const canReuse = previousItems.length === previousRows.length;

		const items = new Array<ItemType>(rows.length);
		for (let i = 0; i < rows.length; i++) {
			const row = rows[i];
			const previousItem = canReuse && previousRows[i] === row ? previousItems[i] : undefined;
			items[i] = previousItem !== undefined && previousItem.time === row.index ? previousItem : createItem(row);
		}

		this._itemsRows = rows.slice();
		return items;
	}
	protected _hitTestImpl(x: number, y: number): InternalHitTestCandidate | null {
		return null;
	}

	protected _updateOptions(): void {
		this._items = this._items.map((item: ItemType) => ({
			...item,
			...this._series.barColorer().barStyle(item.time),
		}));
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
			this._dataInvalidated = true;
			this._lastConflationKey = currentConflationKey;
		}

		if (this._dataInvalidated) {
			this._fillRawPoints();
			this._dataInvalidated = false;
		}

		if (this._optionsInvalidated) {
			this._updateOptions();
			this._optionsInvalidated = false;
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
