import { expect } from 'chai';
import type { LineData, UTCTimestamp } from 'lightweight-charts';
import { describe, it } from 'node:test';

import { calculateCorrelationIndicatorValues } from '../../src/indicators/correlation/correlation-calculation';

function series(values: number[]): LineData<UTCTimestamp>[] {
	return values.map((value, time) => ({ time: time as UTCTimestamp, value }));
}

void describe('calculateCorrelationIndicatorValues', () => {
	void it('preserves correlation as a window with a large offset slides', () => {
		const primary = series([0, 1, 2, 3, 4].map(x => 1e9 + x));
		const secondary = series([1, 2, 3, 4, 1]);
		const result = calculateCorrelationIndicatorValues(primary, secondary, { length: 4 });

		expect(result.slice(0, 3)).to.deep.equal([{ time: 0 }, { time: 1 }, { time: 2 }]);
		expect(result[3]).to.have.property('value').closeTo(1, 1e-12);
		expect(result[4]).to.have.property('value').closeTo(-0.2, 1e-12);
	});

	void it('resolves small moves in the secondary series', () => {
		const primary = series([4, 3, 2, 1]);
		const secondary = series([100000, 100000.0001, 100000.0002, 100000.0003]);
		const result = calculateCorrelationIndicatorValues(primary, secondary, { length: 4 });

		expect(result[3]).to.have.property('value').closeTo(-1, 1e-12);
	});

	void it('returns zero for a constant window', () => {
		const primary = series([0.1, 0.1, 0.1]);
		const secondary = series([1, 3, 2]);
		const result = calculateCorrelationIndicatorValues(primary, secondary, { length: 3 });

		expect(result[2]).to.deep.equal({ time: 2, value: 0 });
	});
});
