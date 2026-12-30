// The options of the first chart must not change the defaults of the second one
function runTestCase(container) {
	const data = [
		{ time: 1, value: 5.378 },
		{ time: 12, value: 4.739 },
		{ time: 60, value: 3.887 },
	];

	const box1 = document.createElement('div');
	const box2 = document.createElement('div');
	container.append(box1, box2);

	const chart1 = LightweightCharts.createYieldCurveChart(box1, {
		width: 600,
		height: 240,
		layout: { attributionLogo: false, background: { color: '#222222' }, textColor: 'white' },
	});
	chart1.addSeries(LightweightCharts.LineSeries).setData(data);
	chart1.timeScale().fitContent();

	const chart2 = (window.chart = LightweightCharts.createYieldCurveChart(box2, { width: 600, height: 240 }));
	chart2.addSeries(LightweightCharts.LineSeries).setData(data);
	chart2.timeScale().fitContent();
}
