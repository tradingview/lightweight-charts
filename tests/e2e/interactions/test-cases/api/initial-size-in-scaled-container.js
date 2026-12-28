// The initial size of the chart used to be measured with `getBoundingClientRect()`,
// which includes CSS transforms, while the resize observer reports the layout size.
// Inside a scaled element the chart started with the wrong size, so `fitContent()`
// called right after creation left bars outside of the view (or an empty gap).
//
// The test creates charts inside scaled elements and passes if they have the layout
// size of the container and all the bars fit after the observer has fired.
// The container with a fractional width checks that the chart still doesn't exceed it.

const width = 400;
const height = 200;
const barsCount = 60;

function generateData() {
	const res = [];
	const time = new Date(Date.UTC(2023, 0, 1, 0, 0, 0, 0));
	for (let i = 0; i < barsCount; ++i) {
		res.push({
			time: time.getTime() / 1000,
			value: 100 + 10 * Math.sin(i / 10),
		});

		time.setUTCDate(time.getUTCDate() + 1);
	}
	return res;
}

const testCases = [];

function initialInteractionsToPerform() {
	return [];
}

function finalInteractionsToPerform() {
	return [];
}

function beforeInteractions(container) {
	const configs = [
		{ scale: 0.5, boxWidth: width },
		{ scale: 1, boxWidth: width },
		{ scale: 1.5, boxWidth: width },
		{ scale: 1, boxWidth: width + 1.6 },
	];

	for (const { scale, boxWidth } of configs) {
		for (const autoSize of [true, false]) {
			const box = document.createElement('div');
			box.style.width = `${boxWidth}px`;
			box.style.height = `${height}px`;
			box.style.transform = `scale(${scale})`;
			container.appendChild(box);

			const chart = LightweightCharts.createChart(box, { autoSize });
			chart.addSeries(LightweightCharts.LineSeries).setData(generateData());
			chart.timeScale().fitContent();

			testCases.push({ chart, box, description: `scale=${scale} width=${boxWidth} autoSize=${autoSize}` });
		}
	}

	return new Promise(resolve => {
		requestAnimationFrame(() => requestAnimationFrame(resolve));
	});
}

function afterInitialInteractions() {
	for (const { chart, box, description } of testCases) {
		const table = box.querySelector('table');
		if (table.offsetWidth !== width || table.offsetHeight !== height) {
			throw new Error(`Expected the chart size to be ${width}x${height} (${description}), but got ${table.offsetWidth}x${table.offsetHeight}.`);
		}

		const range = chart.timeScale().getVisibleLogicalRange();
		if (Math.abs(range.from) > 0.5 || Math.abs(range.to - (barsCount - 1)) > 0.5) {
			throw new Error(`Expected all bars to fit (${description}), but got the range ${range.from}..${range.to}.`);
		}
	}

	return Promise.resolve();
}

function afterFinalInteractions() {
	return Promise.resolve();
}
