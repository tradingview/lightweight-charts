function generateData() {
	const res = [];
	const time = new Date(Date.UTC(2018, 0, 1, 0, 0, 0, 0));
	for (let i = 0; i < 500; ++i) {
		res.push({
			time: time.getTime() / 1000,
			value: i,
		});

		time.setUTCDate(time.getUTCDate() + 1);
	}
	return res;
}

function initialInteractionsToPerform() {
	// the first tap is reported as a click, the second one as a double click
	return [
		{ action: 'tap', target: 'pane' },
		{ action: 'tap', target: 'pane' },
	];
}

function finalInteractionsToPerform() {
	return [];
}

let chart;
let mainSeries;
const clicks = [];
const dblClicks = [];

function beforeInteractions(container) {
	chart = LightweightCharts.createChart(container);

	mainSeries = chart.addSeries(LightweightCharts.LineSeries);
	mainSeries.setData(generateData());

	chart.subscribeClick(mouseParams => clicks.push(mouseParams));
	chart.subscribeDblClick(mouseParams => dblClicks.push(mouseParams));

	return new Promise(resolve => {
		requestAnimationFrame(() => {
			// the taps land in the middle of the pane
			mainSeries.createPriceLine({
				price: mainSeries.coordinateToPrice(chart.paneSize().height / 2),
				color: '#000',
				lineWidth: 2,
				axisLabelVisible: false,
				id: 'TEST',
			});
			requestAnimationFrame(resolve);
		});
	});
}

function checkEvents(name, events) {
	if (events.length !== 1) {
		throw new Error(`Expected exactly one ${name} event. Received ${events.length}.`);
	}

	const { hoveredObjectId, hoveredSeries, hoveredInfo } = events[0];
	if (hoveredObjectId !== 'TEST') {
		throw new Error(`Expected hoveredObjectId of the ${name} event to be equal to 'TEST'. Received ${String(hoveredObjectId)}.`);
	}
	if (hoveredSeries !== mainSeries) {
		throw new Error(`Expected hoveredSeries of the ${name} event to be the series which owns the price line.`);
	}
	if (hoveredInfo?.type !== 'price-line' || hoveredInfo.objectId !== 'TEST') {
		throw new Error(`Expected hoveredInfo of the ${name} event to describe the price line. Received ${String(hoveredInfo?.type)}.`);
	}
}

function afterFinalInteractions() {
	checkEvents('click', clicks);
	checkEvents('double click', dblClicks);

	return Promise.resolve();
}
