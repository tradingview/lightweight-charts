/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

import type { CandlestickStyleOptions } from '../../src/model/series-options';
import { fillUpDownCandlesticksColors, precisionByMinMove } from '../../src/model/series-options';

describe('SeriesOptions', () => {
	it('precisionByMinMove', () => {
		expect(precisionByMinMove(0.001)).to.be.equal(3);
		expect(precisionByMinMove(0.01)).to.be.equal(2);
		expect(precisionByMinMove(0.1)).to.be.equal(1);
		expect(precisionByMinMove(1)).to.be.equal(0);
		expect(precisionByMinMove(10)).to.be.equal(0);
		expect(precisionByMinMove(0.25)).to.be.equal(2);
	});

	it('fillUpDownCandlesticksColors preserves explicit longhand colors', () => {
		const options: Partial<CandlestickStyleOptions> = {
			borderColor: 'red',
			borderUpColor: 'green',
			wickColor: 'red',
			wickDownColor: 'blue',
		};

		fillUpDownCandlesticksColors(options);

		expect(options.borderUpColor).to.be.equal('green');
		expect(options.borderDownColor).to.be.equal('red');
		expect(options.wickUpColor).to.be.equal('red');
		expect(options.wickDownColor).to.be.equal('blue');
	});
});
