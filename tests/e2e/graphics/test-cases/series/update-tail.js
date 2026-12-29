async function runTestCase(container) {
	const chart = window.chart = LightweightCharts.createChart(container, {
		layout: { attributionLogo: false },
		timeScale: { rightOffset: 3, barSpacing: 12 },
	});
	const candles = chart.addSeries(LightweightCharts.CandlestickSeries);
	const curve = chart.addSeries(LightweightCharts.LineSeries, { lineType: LightweightCharts.LineType.Curved });
	const volume = chart.addSeries(LightweightCharts.HistogramSeries, {}, 1);
	const time = i => 1700000000 + 86400 * i;
	const bar = i => ({ time: time(i), open: 100 + i % 4, high: 108, low: 98, close: 105 });
	const bars = Array.from({ length: 120 }, (_, i) => bar(i));
	candles.setData(bars);
	curve.setData(bars.map(b => ({ time: b.time, value: b.open })));
	volume.setData(bars.map(b => ({ time: b.time, value: b.close })));
	await new Promise(requestAnimationFrame);

	// Change the old tail, advance the shared scale twice, then update the same
	// slot again, all before the next paint. Keep the crosshair on the old slot.
	chart.setCrosshairPosition(105, time(119), candles);
	candles.update({ ...bar(119), high: 114, close: 111, color: 'blue' });
	curve.update({ time: time(119), value: 110 });
	volume.update({ time: time(119), value: 130, color: 'red' });
	candles.update(bar(120));
	candles.update(bar(121));
	candles.update({ ...bar(121), low: 90, close: 92, wickColor: 'purple' });
	curve.update({ time: time(120) });
	curve.update({ time: time(121), value: 92, color: 'red' });
	volume.update({ time: time(121), value: 170, color: 'blue' });
	await new Promise(requestAnimationFrame);
}
