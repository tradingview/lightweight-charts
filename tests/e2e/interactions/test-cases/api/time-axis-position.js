function initialInteractionsToPerform() {
	return [];
}

function finalInteractionsToPerform() {
	return [];
}

function checkLayout(chart, position) {
	// Taking a screenshot flushes any pending full layout invalidation.
	const screenshot = chart.takeScreenshot();
	const chartRect = chart.chartElement().getBoundingClientRect();
	const firstPane = chart.panes()[0].getHTMLElement().getBoundingClientRect();
	const axisHeight = chart.timeScale().height();
	const top = position === 'top';
	if (firstPane.top - chartRect.top !== (top ? axisHeight : 0)) {
		throw new Error('Unexpected first pane offset with the time axis ' + position);
	}
	if (position === 'hidden') {
		if (axisHeight !== 0) {
			throw new Error('Hidden time axis reserved space');
		}
		return;
	}

	const borderOffset = Math.round(axisHeight * Math.max(1, window.devicePixelRatio));
	const y = top ? borderOffset - 1 : screenshot.height - borderOffset;
	const context = screenshot.getContext('2d');
	const [r, g, b] = context.getImageData(Math.floor(screenshot.width / 2), y, 1, 1).data;
	if (r !== 255 || g !== 0 || b !== 255) {
		throw new Error('Screenshot lost the time axis border at the ' + position);
	}
}

async function beforeInteractions(container) {
	const chart = LightweightCharts.createChart(container, {
		width: 600,
		height: 400,
		leftPriceScale: { visible: true },
		timeScale: { position: 'top', borderColor: '#ff00ff', minimumHeight: 48 },
	});
	const data = [{ time: '2025-01-01', value: 1 }, { time: '2025-01-02', value: 2 }];
	chart.addSeries(LightweightCharts.LineSeries).setData(data);
	checkLayout(chart, 'top');
	chart.timeScale().applyOptions({ position: 'bottom' });
	checkLayout(chart, 'bottom');
	chart.applyOptions({ timeScale: { position: 'top' } });
	chart.addSeries(LightweightCharts.LineSeries, {}, 1).setData(data);
	checkLayout(chart, 'top');
	chart.applyOptions({ timeScale: { visible: false } });
	checkLayout(chart, 'hidden');
	chart.timeScale().applyOptions({ visible: true });
	checkLayout(chart, 'top');
}

function afterInitialInteractions() {
	return Promise.resolve();
}

function afterFinalInteractions() {
	return Promise.resolve();
}
