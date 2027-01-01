function runTestCase(container) {
	const chart = window.chart = LightweightCharts.createChart(container, {
		layout: {
			attributionLogo: false,
			background: { type: 'gradient', topColor: '#dbeafe', bottomColor: '#fff' },
		},
		leftPriceScale: { visible: true },
		timeScale: {
			position: 'top',
			minimumHeight: 48,
			ticksVisible: true,
			borderColor: '#1d4ed8',
		},
	});
	const data = Array.from({ length: 60 }, (_, i) => ({
		time: 1704067200 + i * 86400,
		value: Math.sin(i / 5),
	}));
	const series = chart.addSeries(LightweightCharts.LineSeries);
	series.setData(data);
	chart.addSeries(LightweightCharts.HistogramSeries, {}, 1).setData(data);
	chart.timeScale().fitContent();

	return new Promise(resolve => {
		requestAnimationFrame(() => {
			const point = data[30];
			chart.setCrosshairPosition(point.value, point.time, series);
			requestAnimationFrame(resolve);
		});
	});
}
