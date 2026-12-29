async function runTestCase(container) {
	const chart = window.chart = LightweightCharts.createChart(container, {
		layout: { attributionLogo: false },
		timeScale: { ignoreWhitespaceIndices: true },
	});
	const area = chart.addSeries(LightweightCharts.AreaSeries);
	const bars = chart.addSeries(LightweightCharts.BarSeries);
	const baseline = chart.addSeries(LightweightCharts.BaselineSeries, { baseValue: { type: 'price', price: 4 } });
	const data = [1, 3, 5, 7, 9].map(time => ({ time, value: time }));
	area.setData(data);
	baseline.setData(data);
	bars.setData([{ time: 1, open: 3, high: 6, low: 1, close: 4 }]);
	chart.timeScale().fitContent();
	await new Promise(requestAnimationFrame);

	area.applyOptions({ visible: false });
	area.update({ time: 9, value: 7 });
	// Insert into the shared timeline. The other series' unchanged row objects
	// now have different indices. A later update must not hide this invalidation.
	bars.update({ time: 4, open: 2, high: 8, low: 1, close: 6 });
	bars.update({ time: 6, open: 6, high: 8, low: 2, close: 5 });
	baseline.update({ time: 9, value: 3 });
	await new Promise(requestAnimationFrame);

	area.applyOptions({ visible: true, lineColor: 'purple' });
	area.update({ time: 9, value: 8 });
	baseline.update({ time: 5, value: 1 }, true);
	baseline.update({ time: 9, value: 6 });
	bars.update({ time: 6, open: 5, high: 9, low: 3, close: 8, color: 'blue' });
	chart.timeScale().fitContent();
}
