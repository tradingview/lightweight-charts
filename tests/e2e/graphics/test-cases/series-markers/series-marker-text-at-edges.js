function runTestCase(container) {
	const chart = window.chart = LightweightCharts.createChart(container, {
		layout: { attributionLogo: false },
		timeScale: { fixLeftEdge: true, fixRightEdge: true },
	});

	const series = chart.addSeries(LightweightCharts.LineSeries);
	const data = Array.from({ length: 101 }, (_, i) => ({
		time: 1514764800 + i * 86400,
		value: 10 + Math.cos(i * Math.PI / 25),
	}));
	series.setData(data);

	LightweightCharts.createSeriesMarkers(series, [
		{ time: data[0].time, position: 'aboveBar', color: 'green', shape: 'circle', text: 'First bar' },
		{ time: data[50].time, position: 'aboveBar', color: 'green', shape: 'circle', text: 'Middle bar' },
		{ time: data[100].time, position: 'aboveBar', color: 'green', shape: 'circle', text: 'Last bar' },
	]);

	chart.timeScale().fitContent();
}
