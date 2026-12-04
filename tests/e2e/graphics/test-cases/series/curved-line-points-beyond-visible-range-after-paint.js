// A curved line must keep the right slope at both edges of the pane when it is scrolled after a first paint
// so that two or more points lie beyond each edge: the items beyond the edges must not keep stale coordinates.
function generateData() {
	const values = [10, 10, 10, 30, 10, 22, 14, 28, 16, 18];
	const time = new Date(Date.UTC(2000, 0, 1, 0, 0, 0, 0));

	return values.map(value => {
		const item = {
			time: time.getTime() / 1000,
			value,
		};
		time.setUTCDate(time.getUTCDate() + 1);
		return item;
	});
}

function runTestCase(container) {
	const chart = window.chart = LightweightCharts.createChart(container, { layout: { attributionLogo: false } });

	const data = generateData();

	const areaSeries = chart.addSeries(LightweightCharts.AreaSeries, {
		lineType: LightweightCharts.LineType.Curved,
		pointMarkersVisible: true,
		priceLineVisible: false,
		lastValueVisible: false,
	});
	areaSeries.setData(data);

	const lineSeries = chart.addSeries(LightweightCharts.LineSeries, {
		lineType: LightweightCharts.LineType.Curved,
		pointMarkersVisible: true,
		priceLineVisible: false,
		lastValueVisible: false,
	});
	lineSeries.setData(data.map(item => ({ ...item, value: item.value + 20 })));

	chart.timeScale().fitContent();

	return new Promise(resolve => {
		requestAnimationFrame(() => {
			chart.timeScale().setVisibleLogicalRange({ from: 3, to: 6 });
			requestAnimationFrame(() => resolve());
		});
	});
}
