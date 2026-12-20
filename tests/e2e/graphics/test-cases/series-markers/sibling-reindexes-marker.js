function runTestCase(container) {
	const chart = window.chart = LightweightCharts.createChart(container, { layout: { attributionLogo: false } });
	const line = chart.addSeries(LightweightCharts.LineSeries);
	const sibling = chart.addSeries(LightweightCharts.LineSeries, { color: 'blue' });
	line.setData([
		{ time: 1000, value: 10 },
		{ time: 3000, value: 20 },
		{ time: 5000, value: 10 },
	]);
	sibling.setData([{ time: 2000, value: 15 }]);
	LightweightCharts.createSeriesMarkers(line, [
		{ time: 3000, position: 'inBar', shape: 'circle', color: 'red' },
	]);

	// The number of points stays the same, but the peak moves from index 2 to 1.
	sibling.setData([{ time: 4000, value: 15 }]);
	chart.timeScale().fitContent();
}
