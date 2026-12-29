/* eslint-env node, browser */

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import puppeteer from 'puppeteer';

// Compare local production standalone bundles. One fresh page per measurement,
// rotating the order to balance warm-up and slow changes in machine load.
const paths = process.argv.slice(2);
if (!paths.length) {
	throw new Error('Pass one or more standalone .js bundles. See tests/README.md.');
}
const rounds = Number(process.env.ROUNDS ?? paths.length);
const frames = Number(process.env.FRAMES ?? 90);
if (![rounds, frames].every(n => Number.isSafeInteger(n) && n > 0)) {
	throw new Error('ROUNDS and FRAMES must be positive integers.');
}
const cases = [
	['replace', 300], ['replace', 2000], ['replace', 8000], ['replace', 20000],
	['daily', 8000], ['append', 300], ['append', 8000], ['batch', 8000],
	['history', 8000], ['early', 8000], ['reset', 8000], ['scroll', 8000],
];

function setup(mode, count) {
	const lib = window.LightweightCharts;
	const chart = lib.createChart(document.body, {
		width: 900, height: 500, layout: { attributionLogo: false },
	});
	const series = [
		chart.addSeries(lib.CandlestickSeries),
		chart.addSeries(lib.LineSeries),
		chart.addSeries(lib.LineSeries),
		chart.addSeries(lib.HistogramSeries, { priceScaleId: 'volume' }),
	];
	function row(i, j, change = 0) {
		const time = mode === 'daily'
			? new Date(Date.UTC(2000, 0, 3 + i)).toISOString().slice(0, 10)
			: 1700000000 + i * 60;
		const open = 100 + Math.sin(i / 50) * 20;
		if (j === 0) {
			return { time, open, high: open + 2, low: open - 2, close: open + change };
		}
		return { time, value: j === 3 ? 1000 + change : open + j + change };
	}
	const data = series.map((s, j) => Array.from({ length: count }, (_, i) => row(i, j)));
	series.forEach((s, j) => s.setData(data[j]));
	const scroll = offset => chart.timeScale().setVisibleLogicalRange({ from: count - 250 - offset, to: count - 1 - offset });
	scroll(0);
	let last = count - 1;
	let tick = 0;
	function update() {
		++tick;
		if (mode === 'scroll') {
			scroll(tick % 25);
			return;
		}
		if (mode === 'append' || mode === 'batch') {
			++last;
		}
		const index = mode === 'early' ? 30 : mode === 'history' ? last - 30 : last;
		const historical = index !== last;
		for (let k = 0; k < (mode === 'batch' ? 4 : 1); k++) {
			const change = Math.sin(tick + k);
			series.forEach((s, j) => {
				const next = row(index, j, change);
				if (mode === 'reset') {
					data[j][index] = next;
					s.setData(data[j]);
				} else {
					s.update(next, historical);
				}
			});
		}
	}
	// The chart schedules its paint during update(), ahead of the next
	// callback. Resolve after the last paint, including any missed frames.
	window.measure = async n => {
		const intervals = [];
		let previous = await new Promise(requestAnimationFrame);
		for (let i = 0; i < n; ++i) {
			update();
			const now = await new Promise(requestAnimationFrame);
			intervals.push(now - previous);
			previous = now;
		}
		return intervals;
	};
	window.snapshot = () => chart.takeScreenshot().toDataURL();
}

async function measure(browser, content, mode, count) {
	const page = await browser.newPage();
	try {
		const errors = [];
		page.on('pageerror', err => errors.push(err));
		await page.setViewport({ width: 940, height: 540, deviceScaleFactor: 1 });
		await page.addScriptTag({ content });
		await page.evaluate(setup, mode, count);
		await page.evaluate(() => window.measure(20));
		const session = await page.createCDPSession();
		await session.send('Performance.enable', { timeDomain: 'threadTicks' });
		const cpu = async () => {
			const { metrics } = await session.send('Performance.getMetrics');
			return metrics.find(m => m.name === 'TaskDuration').value;
		};
		const before = await cpu();
		const intervals = await page.evaluate(n => window.measure(n), frames);
		const cpuMs = 1000 * (await cpu() - before) / frames;
		const snapshot = await page.evaluate(() => window.snapshot());
		if (errors.length || intervals.length !== frames || !intervals.every(ms => ms > 0) || !(cpuMs > 0)) {
			throw errors[0] ?? new Error('Incomplete performance trace');
		}
		return { cpuMs, intervals, image: createHash('sha256').update(snapshot).digest('hex') };
	} finally {
		await page.close();
	}
}

async function main() {
	const bundles = await Promise.all(paths.map(path => readFile(path, 'utf8')));
	const browser = await puppeteer.launch({ args: process.env.NO_SANDBOX ? ['--no-sandbox'] : [] });
	try {
		const version = await browser.version();
		for (const [mode, count] of cases) {
			let image;
			for (let round = 0; round < rounds; ++round) {
				for (let position = 0; position < paths.length; ++position) {
					const offset = Math.floor(round / paths.length) % 2 === 0 ? position : paths.length - 1 - position;
					const index = (round + offset) % paths.length;
					const result = await measure(browser, bundles[index], mode, count);
					image = image ?? result.image;
					if (image !== result.image) {
						throw new Error(`Rendering mismatch: ${paths[index]}, ${mode}, ${count}, round ${round}`);
					}
					process.stdout.write(JSON.stringify({ version, mode, count, round, position, index, ...result }) + '\n');
				}
			}
		}
	} finally {
		await browser.close();
	}
}

main().catch(error => {
	process.stderr.write(String(error.stack ?? error) + '\n');
	process.exitCode = 1;
});
