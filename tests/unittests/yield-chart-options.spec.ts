/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

import { createYieldCurveChartOptions } from '../../src/api/yield-chart-api';

describe('Yield curve chart options', () => {
	it('do not carry over from one chart to the next', () => {
		const before = createYieldCurveChartOptions();

		const custom = createYieldCurveChartOptions({
			layout: { textColor: 'white' },
			leftPriceScale: { visible: false },
			yieldCurve: { minimumTimeRange: 36 },
		});
		expect(custom.layout.textColor).to.equal('white');
		expect(custom.leftPriceScale.visible).to.equal(false);
		expect(custom.yieldCurve).to.deep.equal({ baseResolution: 1, minimumTimeRange: 36, startTimeRange: 0 });

		const after = createYieldCurveChartOptions();
		expect(after.layout).to.equal(undefined);
		expect(after.leftPriceScale.visible).to.equal(true);
		expect(after.yieldCurve.minimumTimeRange).to.equal(120);

		expect(before.yieldCurve.minimumTimeRange).to.equal(120);
	});
});
