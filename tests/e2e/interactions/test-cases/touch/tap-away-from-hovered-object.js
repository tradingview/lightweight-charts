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

const priceLineCoordinate = 50;

function initialInteractionsToPerform() {
	return [{
		action: 'moveMouseXY',
		target: 'pane',
		options: { x: 50, y: priceLineCoordinate },
	}];
}

function finalInteractionsToPerform() {
	// the tap lands in the middle of the pane
	return [{ action: 'tap', target: 'pane' }];
}

let chart;
let hoveredByMouse;
const clicks = [];

function beforeInteractions(container) {
	chart = LightweightCharts.createChart(container);

	const mainSeries = chart.addSeries(LightweightCharts.LineSeries);
	mainSeries.setData(generateData());

	chart.subscribeCrosshairMove(mouseParams => {
		if (mouseParams.hoveredObjectId !== undefined) {
			hoveredByMouse = mouseParams.hoveredObjectId;
		}
	});
	chart.subscribeClick(mouseParams => clicks.push(mouseParams));

	return new Promise(resolve => {
		requestAnimationFrame(() => {
			mainSeries.createPriceLine({
				price: mainSeries.coordinateToPrice(priceLineCoordinate),
				color: '#000',
				lineWidth: 2,
				axisLabelVisible: false,
				id: 'TEST',
			});
			requestAnimationFrame(resolve);
		});
	});
}

function afterInitialInteractions() {
	return new Promise(resolve => {
		requestAnimationFrame(resolve);
	});
}

function afterFinalInteractions() {
	if (hoveredByMouse !== 'TEST') {
		throw new Error('Expected the price line to be hovered by the mouse before the tap.');
	}
	if (clicks.length !== 1) {
		throw new Error(`Expected exactly one click event. Received ${clicks.length}.`);
	}
	if (clicks[0].hoveredObjectId !== undefined) {
		throw new Error(`Expected no hoveredObjectId for a tap away from the price line. Received ${String(clicks[0].hoveredObjectId)}.`);
	}

	return Promise.resolve();
}
