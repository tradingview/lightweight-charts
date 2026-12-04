// A curved line must pass through every visible point and run to both edges of the pane
// when two or more points lie beyond each edge and the visible range is set before the first paint.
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

	const baselineSeries = chart.addSeries(LightweightCharts.BaselineSeries, {
		lineType: LightweightCharts.LineType.Curved,
		baseValue: { type: 'price', price: 18 },
		pointMarkersVisible: true,
		priceLineVisible: false,
		lastValueVisible: false,
	});
	baselineSeries.setData(data);

	const lineSeries = chart.addSeries(LightweightCharts.LineSeries, {
		lineType: LightweightCharts.LineType.Curved,
		pointMarkersVisible: true,
		priceLineVisible: false,
		lastValueVisible: false,
	});
	lineSeries.setData(data.map(item => ({ ...item, value: item.value + 20 })));

	chart.timeScale().setVisibleLogicalRange({ from: 3, to: 6 });
}
