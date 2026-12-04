// A curved line leaves the pane with the slope its neighbours beyond the edge
// give it: the bar one further out than the first and last drawn bars counts.
function generateData() {
	const values = [10, 30, 10, 30, 10, 22, 14, 28, 10, 30];
	const time = new Date(Date.UTC(2018, 0, 1, 0, 0, 0, 0));
	return values.map(value => {
		const item = { time: time.getTime() / 1000, value };
		time.setUTCDate(time.getUTCDate() + 1);
		return item;
	});
}

function runTestCase(container) {
	const chart = (window.chart = LightweightCharts.createChart(container, {
		layout: { attributionLogo: false },
	}));

	const series = chart.addCustomSeries(new LwcPlugin.BrushableAreaSeries(), {
		priceLineVisible: false,
		lastValueVisible: false,
		lineType: LightweightCharts.LineType.Curved,
		lineColor: 'rgb(245, 124, 0)',
		topColor: 'rgba(245, 124, 0, 0.4)',
		bottomColor: 'rgba(245, 124, 0, 0)',
		lineWidth: 3,
	});
	series.setData(generateData());

	chart.timeScale().setVisibleLogicalRange({ from: 3, to: 6 });
}
