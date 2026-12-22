// A touch cancelled by the browser never gets a touchend event, so the chart has to end the gesture on touchcancel.
// Otherwise the time axis keeps tracking the cancelled touch and also handles the next touch with the same identifier.
let chart;
let clicksCount = 0;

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
	return [];
}

function finalInteractionsToPerform() {
	return [];
}

function dispatchTouch(type, target, x, y) {
	const touch = new Touch({ identifier: 0, target, clientX: x, clientY: y, pageX: x, pageY: y });
	target.dispatchEvent(new TouchEvent(type, {
		bubbles: true,
		cancelable: type !== 'touchcancel',
		touches: type === 'touchend' || type === 'touchcancel' ? [] : [touch],
		changedTouches: [touch],
	}));
}

function dragTouch(x, y, endEventType) {
	const target = document.elementFromPoint(x, y);
	dispatchTouch('touchstart', target, x, y);
	for (let i = 1; i <= 5; i++) {
		dispatchTouch('touchmove', target, x + i * 10, y);
	}
	dispatchTouch(endEventType, target, x + 50, y);
}

function tapTouch(x, y, endEventType) {
	const target = document.elementFromPoint(x, y);
	dispatchTouch('touchstart', target, x, y);
	dispatchTouch(endEventType, target, x, y);
}

function beforeInteractions(container) {
	chart = LightweightCharts.createChart(container, { kineticScroll: { touch: false } });

	const mainSeries = chart.addSeries(LightweightCharts.LineSeries);
	mainSeries.setData(generateData());

	chart.subscribeClick(() => {
		clicksCount++;
	});

	return new Promise(resolve => {
		requestAnimationFrame(() => {
			requestAnimationFrame(resolve);
		});
	});
}

function afterInitialInteractions() {
	const timeScale = chart.timeScale();
	const timeAxisY = window.innerHeight - timeScale.height() / 2;

	dragTouch(200, timeAxisY, 'touchcancel');

	const barSpacing = timeScale.options().barSpacing;
	const rangeBefore = timeScale.getVisibleLogicalRange();

	dragTouch(200, 200, 'touchend');

	if (timeScale.options().barSpacing !== barSpacing) {
		throw new Error(`Expected the pan to keep the bar spacing. Before: ${barSpacing}, after: ${timeScale.options().barSpacing}`);
	}

	const rangeAfter = timeScale.getVisibleLogicalRange();
	if (rangeAfter.to >= rangeBefore.to) {
		throw new Error(`Expected the pan to scroll the chart. Before: ${rangeBefore.to}, after: ${rangeAfter.to}`);
	}

	tapTouch(200, 200, 'touchcancel');

	if (clicksCount !== 0) {
		throw new Error('Expected a cancelled touch to NOT be handled as a tap');
	}

	return Promise.resolve();
}

function afterFinalInteractions() {
	return Promise.resolve();
}
