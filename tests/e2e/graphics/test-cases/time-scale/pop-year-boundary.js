async function runTestCase(container) {
	const chart = window.chart = LightweightCharts.createChart(container, { layout: { attributionLogo: false } });
	const line = chart.addSeries(LightweightCharts.LineSeries);
	const sibling = chart.addSeries(LightweightCharts.LineSeries);
	line.setData([
		{ time: '2024-12-31', value: 10 },
		{ time: '2025-01-02', value: 20 },
		{ time: '2025-01-03', value: 10 },
	]);
	sibling.setData([{ time: '2025-01-01', value: 15 }]);
	chart.timeScale().fitContent();
	await new Promise(resolve => requestAnimationFrame(resolve));

	// Jan 2 should now carry the 2025 label.
	sibling.pop();
	chart.timeScale().fitContent();
}
