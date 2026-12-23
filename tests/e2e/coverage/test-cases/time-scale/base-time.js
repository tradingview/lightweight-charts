function interactionsToPerform() {
	return [];
}

let chart;
let prices;
const lastPrice = 100;
const endOfSession = 500;

function beforeInteractions(container) {
	chart = LightweightCharts.createChart(container, { width: 600, timeScale: { barSpacing: 10 } });
	prices = chart.addSeries(LightweightCharts.LineSeries);
	prices.setData([{ time: lastPrice, value: 1 }]);
	const calendar = chart.addSeries(LightweightCharts.LineSeries);
	calendar.setData(Array.from({ length: endOfSession + 1 }, (_, time) => ({ time })));
	return new Promise(resolve => requestAnimationFrame(resolve));
}

async function afterInteractions() {
	const scale = chart.timeScale();
	async function scrollToEnd() {
		scale.scrollToPosition(endOfSession, false);
		await new Promise(resolve => requestAnimationFrame(resolve));
		return scale.getVisibleRange();
	}

	const original = await scrollToEnd();
	if (original.from > lastPrice || original.to >= endOfSession) {
		throw new Error('Scrolling should stop at the last populated bar by default');
	}
	scale.setBaseTime(endOfSession);
	const extended = await scrollToEnd();
	if (extended.from <= lastPrice || extended.to !== endOfSession) {
		throw new Error('The end of the whitespace series should be reachable');
	}
	if (prices.dataByIndex(endOfSession) !== null || chart.panes()[0].getSeries().length !== 2) {
		throw new Error('An anchor must not create a price or another series');
	}
	scale.setBaseTime(null);
	if ((await scrollToEnd()).to !== original.to) {
		throw new Error('Clearing the anchor should restore the original scroll limit');
	}
}
