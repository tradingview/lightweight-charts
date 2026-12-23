/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it, mock } from 'node:test';

import { chartOptionsDefaults } from '../../src/api/options/chart-options-defaults';
import { timeScaleOptionsDefaults } from '../../src/api/options/time-scale-options-defaults';
import { ChartModel } from '../../src/model/chart-model';
import { Coordinate } from '../../src/model/coordinate';
import { HorzScaleBehaviorTime } from '../../src/model/horz-scale-behavior-time/horz-scale-behavior-time';
import { Time, UTCTimestamp } from '../../src/model/horz-scale-behavior-time/types';
import { InternalHorzScaleItem } from '../../src/model/ihorz-scale-behavior';
import { ITimeScaleAnimation } from '../../src/model/invalidate-mask';
import { LocalizationOptions } from '../../src/model/localization-options';
import { Logical, TickMarkWeightValue, TimePointIndex, TimeScalePoint } from '../../src/model/time-data';
import { TimeScale } from '../../src/model/time-scale';

function chartModelMock(): ChartModel<Time> {
	// eslint-disable-next-line @typescript-eslint/consistent-type-assertions
	return {
		recalculateAllPanes: () => {},
		lightUpdate: () => {},
	} as ChartModel<Time>;
}

function tsUpdate(to: number): Parameters<TimeScale<Time>['update']> {
	const points: TimeScalePoint[] = [];

	const startIndex = 0;
	for (let i = startIndex; i <= to; ++i) {
		points.push({ time: { timestamp: i as UTCTimestamp } as unknown as InternalHorzScaleItem, timeWeight: 20 as TickMarkWeightValue, originalTime: i as UTCTimestamp });
	}

	return [points, 0];
}

const behavior = new HorzScaleBehaviorTime();

describe('Time scale base time', () => {
	const lastPrice = 99 as TimePointIndex;
	const peer = 105 as TimePointIndex;
	const lastSlot = 110;
	const time = (index: number): InternalHorzScaleItem => behavior.convertHorzItemToInternal(index as UTCTimestamp);

	function createModel(follow: boolean = true): ChartModel<Time> {
		const options = chartOptionsDefaults<Time>();
		options.timeScale = { ...options.timeScale, shiftVisibleRangeOnNewBar: follow, rightOffset: 0 };
		const model = new ChartModel<Time>(() => {}, options, behavior);
		model.timeScale().setWidth(300);
		model.updateTimeScale(lastPrice, ...tsUpdate(lastSlot));
		return model;
	}

	it('leaves trailing blanks alone by default and requires an exact match', () => {
		const model = createModel();
		const scale = model.timeScale();
		expect(scale.baseIndex()).to.equal(lastPrice);
		model.setBaseTime(time(peer + 0.5));
		expect(scale.baseIndex()).to.equal(lastPrice);
		model.setBaseTime(time(peer));
		expect(scale.baseIndex()).to.equal(peer);
		expect(scale.rightOffset()).to.equal(0);
		model.updateTimeScale(lastPrice);
		expect(scale.baseIndex()).to.equal(peer);
		model.updateTimeScale(lastSlot as TimePointIndex);
		expect(scale.baseIndex()).to.equal(lastSlot);
		model.updateTimeScale(lastPrice);
		expect(scale.baseIndex()).to.equal(peer);
		model.setBaseTime(null);
		expect(scale.baseIndex()).to.equal(lastPrice);
	});

	it('resolves the requested time again after an empty axis and a prepend', () => {
		const model = createModel();
		model.updateTimeScale(null, [], 0);
		model.setBaseTime(time(peer));
		expect(model.timeScale().isEmpty()).to.equal(true);
		model.updateTimeScale(lastPrice, ...tsUpdate(lastPrice));
		expect(model.timeScale().baseIndex()).to.equal(lastPrice);
		model.updateTimeScale(lastPrice, ...tsUpdate(lastSlot));
		expect(model.timeScale().baseIndex()).to.equal(peer);
		const [slots] = tsUpdate(lastSlot);
		model.updateTimeScale(lastPrice + 1 as TimePointIndex, [{ ...slots[0], time: time(-1) }, ...slots], 0);
		expect(model.timeScale().baseIndex()).to.equal(peer + 1);
	});

	it('keeps history stationary on attach, move and detach, including at the left limit', () => {
		const model = createModel();
		const scale = model.timeScale();
		for (const offset of [-1, -30, -lastSlot]) {
			scale.setRightOffset(offset);
			const right = scale.baseIndex() + scale.rightOffset();
			for (const anchor of [time(peer), time(lastSlot), time(peer), null]) {
				model.setBaseTime(anchor);
				expect(scale.baseIndex() + scale.rightOffset()).to.equal(right);
			}
		}
	});

	it('honors disabled follow and the default whitespace replacement policy', () => {
		const model = createModel(false);
		model.setBaseTime(time(peer));
		expect(model.timeScale().rightOffset()).to.equal(lastPrice - peer);
		const ordinary = createModel();
		ordinary.updateTimeScale(peer);
		expect(ordinary.timeScale().rightOffset()).to.equal(lastPrice - peer);
	});
});

describe('TimeScale', () => {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const fakeLocalizationOptions: LocalizationOptions<Time> = {} as any;

	it('indexToCoordinate and coordinateToIndex inverse', () => {
		const lastIndex = 499 as TimePointIndex;

		const ts = new TimeScale<Time>(chartModelMock(), { ...timeScaleOptionsDefaults, barSpacing: 1, rightOffset: 0 }, fakeLocalizationOptions, behavior);
		ts.setWidth(500);
		ts.update(...tsUpdate(lastIndex));
		ts.setBaseIndex(lastIndex);

		expect(ts.indexToCoordinate(ts.coordinateToIndex(499.5 as Coordinate))).to.be.equal(499.5 as Coordinate);
	});

	it('all *ToCoordinate functions should return same coordinate for the same index', () => {
		const lastIndex = 499 as TimePointIndex;

		const ts = new TimeScale<Time>(chartModelMock(), { ...timeScaleOptionsDefaults, barSpacing: 1, rightOffset: 0 }, fakeLocalizationOptions, behavior);
		ts.setWidth(500);
		ts.update(...tsUpdate(lastIndex));
		ts.setBaseIndex(lastIndex);

		const index = 1 as TimePointIndex;
		const expectedValue = 0.5 as Coordinate;

		expect(ts.indexToCoordinate(index)).to.be.equal(expectedValue, 'indexToCoordinate');

		{
			const indexes = [{ time: index, x: 0 as Coordinate }];
			ts.indexesToCoordinates(indexes);
			expect(indexes[0].x).to.be.equal(expectedValue, 'indexesToCoordinates');
		}
	});

	it('setLogicalRange should apply the requested range even if there are less visible bars than the minimal visible bars count', () => {
		const ts = new TimeScale<Time>(
			chartModelMock(),
			{ ...timeScaleOptionsDefaults, minBarSpacing: 0, maxBarSpacing: 100000 },
			fakeLocalizationOptions,
			behavior
		);
		ts.setWidth(400);
		ts.update(...tsUpdate(1));
		ts.setBaseIndex(1 as TimePointIndex);

		ts.setLogicalRange({ from: 0.49 as Logical, to: 0.51 as Logical });

		const logicalRange = ts.visibleLogicalRange();
		expect(logicalRange).to.be.not.equal(null);
		expect(logicalRange?.left()).to.be.closeTo(0.49, 1e-6);
		expect(logicalRange?.right()).to.be.closeTo(0.51, 1e-6);
	});

	it('fitContent should still work with a large maxBarSpacing and a few bars', () => {
		const ts = new TimeScale<Time>(
			chartModelMock(),
			{ ...timeScaleOptionsDefaults, minBarSpacing: 0, maxBarSpacing: 100000 },
			fakeLocalizationOptions,
			behavior
		);
		ts.setWidth(400);
		ts.update(...tsUpdate(1));
		ts.setBaseIndex(1 as TimePointIndex);

		ts.fitContent();

		const logicalRange = ts.visibleLogicalRange();
		expect(logicalRange).to.be.not.equal(null);
		expect(logicalRange?.left()).to.be.equal(0);
		expect(logicalRange?.right()).to.be.equal(1);
	});

	describe('timeToIndex', () => {
		it('should return index for time on scale', () => {
			const ts = new TimeScale<Time>(chartModelMock(), timeScaleOptionsDefaults, fakeLocalizationOptions, behavior);

			ts.update(...tsUpdate(2));

			expect(ts.timeToIndex({ timestamp: 0 as UTCTimestamp } as unknown as InternalHorzScaleItem, false)).to.be.equal(0);
			expect(ts.timeToIndex({ timestamp: 1 as UTCTimestamp } as unknown as InternalHorzScaleItem, false)).to.be.equal(1);
			expect(ts.timeToIndex({ timestamp: 2 as UTCTimestamp } as unknown as InternalHorzScaleItem, false)).to.be.equal(2);
		});

		it('should return null for time not on scale', () => {
			const ts = new TimeScale<Time>(chartModelMock(), timeScaleOptionsDefaults, fakeLocalizationOptions, behavior);

			ts.update(...tsUpdate(2));

			expect(ts.timeToIndex({ timestamp: -1 as UTCTimestamp } as unknown as InternalHorzScaleItem, false)).to.be.equal(null);
			expect(ts.timeToIndex({ timestamp: 3 as UTCTimestamp } as unknown as InternalHorzScaleItem, false)).to.be.equal(null);
		});

		it('should return null if time scale is empty', () => {
			const ts = new TimeScale<Time>(chartModelMock(), timeScaleOptionsDefaults, fakeLocalizationOptions, behavior);

			expect(ts.timeToIndex({ timestamp: 123 as UTCTimestamp } as unknown as InternalHorzScaleItem, false)).to.be.equal(null);
		});

		it('should return null if timestamp is between two values on the scale', () => {
			const ts = new TimeScale<Time>(chartModelMock(), timeScaleOptionsDefaults, fakeLocalizationOptions, behavior);

			ts.update(...tsUpdate(1));

			expect(ts.timeToIndex({ timestamp: 0.5 as UTCTimestamp } as unknown as InternalHorzScaleItem, false)).to.be.equal(null);
		});

		it('should return last index if timestamp is greater than last timestamp and findNearest is parameter is true', () => {
			const ts = new TimeScale<Time>(chartModelMock(), timeScaleOptionsDefaults, fakeLocalizationOptions, behavior);

			ts.update(...tsUpdate(2));

			expect(ts.timeToIndex({ timestamp: 3 as UTCTimestamp } as unknown as InternalHorzScaleItem, true)).to.be.equal(2);
		});

		it('should return first index if timestamp is less than first timestamp and findNearest is parameter is true', () => {
			const ts = new TimeScale<Time>(chartModelMock(), timeScaleOptionsDefaults, fakeLocalizationOptions, behavior);

			ts.update(...tsUpdate(2));

			expect(ts.timeToIndex({ timestamp: -1 as UTCTimestamp } as unknown as InternalHorzScaleItem, true)).to.be.equal(0);
		});

		it('should return next index if timestamp is between two values on the scale and findNearest parameter is true', () => {
			const ts = new TimeScale<Time>(chartModelMock(), timeScaleOptionsDefaults, fakeLocalizationOptions, behavior);

			ts.update(...tsUpdate(1));

			expect(ts.timeToIndex({ timestamp: 0.5 as UTCTimestamp } as unknown as InternalHorzScaleItem, true)).to.be.equal(1);
		});
	});

	describe('scrollToOffsetAnimated', () => {
		const start = 1000;

		function animationOf(offset: number, duration: number): ITimeScaleAnimation {
			let animation: ITimeScaleAnimation | null = null;
			const model = {
				recalculateAllPanes: () => {},
				lightUpdate: () => {},
				setTimeScaleAnimation: (value: ITimeScaleAnimation) => { animation = value; },
			} as unknown as ChartModel<Time>;
			const ts = new TimeScale<Time>(model, { ...timeScaleOptionsDefaults, barSpacing: 1, rightOffset: 0 }, fakeLocalizationOptions, behavior);

			const now = mock.method(performance, 'now', () => start);
			try {
				ts.scrollToOffsetAnimated(offset, duration);
			} finally {
				now.mock.restore();
			}

			expect(animation).not.to.be.equal(null);
			return animation as unknown as ITimeScaleAnimation;
		}

		it('should be finished once the duration has passed', () => {
			const animation = animationOf(-200, 400);

			expect(animation.finished(start)).to.be.equal(false);
			expect(animation.finished(start + 399)).to.be.equal(false);
			expect(animation.finished(start + 1000)).to.be.equal(true);
		});

		it('should resolve to the exact target position on and after the final frame', () => {
			const animation = animationOf(-200, 400);

			expect(animation.getPosition(start + 400)).to.be.equal(-200);
			expect(animation.getPosition(start + 100000)).to.be.equal(-200);
		});

		it('should stay at the source position for frames timestamped before the start', () => {
			const animation = animationOf(-200, 400);

			expect(animation.finished(start - 1)).to.be.equal(false);
			expect(animation.getPosition(start - 1)).to.be.equal(0);
			expect(animation.getPosition(start - 100)).to.be.equal(0);
		});
	});
});
