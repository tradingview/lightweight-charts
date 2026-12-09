/* eslint-disable @typescript-eslint/naming-convention -- allows using version numbers as keys (e.g. "3.8") */
export type LightweightChartsApi38 = typeof import('lightweight-charts-3.8');
export type LightweightChartsApi40 = typeof import('lightweight-charts-4.0');
export type LightweightChartsApi41 = typeof import('lightweight-charts-4.1');
export type LightweightChartsApi42 = typeof import('lightweight-charts-4.2');
export type LightweightChartsApi50 = typeof import('lightweight-charts-5.0');
export type LightweightChartsApi51 = typeof import('lightweight-charts-5.1');
export type LightweightChartsApi52 = typeof import('lightweight-charts-5.2');
export type LightweightChartsApi53 = typeof import('lightweight-charts-5.3');
export type LightweightChartsApi54 = typeof import('lightweight-charts-5.4');
export type LightweightChartsApiCurrent = typeof import('../../../../..');

export interface LightweightChartsApiTypeMap {
	'3.8': LightweightChartsApi38;
	'4.0': LightweightChartsApi40;
	'4.1': LightweightChartsApi41;
	'4.2': LightweightChartsApi42;
	'5.0': LightweightChartsApi50;
	'5.1': LightweightChartsApi51;
	'5.2': LightweightChartsApi52;
	'5.3': LightweightChartsApi53;
	'5.4': LightweightChartsApi54;
	current: LightweightChartsApiCurrent;
}

export type VersionsSupportingCreateChartEx = Exclude<keyof LightweightChartsApiTypeMap, '3.8' | '4.0'>;
export type VersionsSupportingTreeShakenSeries = Exclude<VersionsSupportingCreateChartEx, '4.1' | '4.2'>;
export type VersionsSupportingAdditionalChartTypes = VersionsSupportingTreeShakenSeries;

export interface LightweightChartsCreateChartTypeMap {
	'3.8': LightweightChartsApi38['createChart'];
	'4.0': LightweightChartsApi40['createChart'];
	'4.1': LightweightChartsApi41['createChart'];
	'4.2': LightweightChartsApi42['createChart'];
	'5.0': LightweightChartsApi50['createChart'];
	'5.1': LightweightChartsApi51['createChart'];
	'5.2': LightweightChartsApi52['createChart'];
	'5.3': LightweightChartsApi53['createChart'];
	'5.4': LightweightChartsApi54['createChart'];
	current: LightweightChartsApiCurrent['createChart'];
}

export interface LightweightChartsApiGetterResult<T extends keyof LightweightChartsApiTypeMap> {
	module: LightweightChartsApiTypeMap[T];
	createChart: LightweightChartsApiTypeMap[T]['createChart'];
	createChartEx: T extends VersionsSupportingCreateChartEx ? LightweightChartsApiTypeMap[T]['createChartEx'] : undefined;
	createYieldCurveChart: T extends VersionsSupportingAdditionalChartTypes ? LightweightChartsApiTypeMap[T]['createYieldCurveChart'] : undefined;
	createOptionsChart: T extends VersionsSupportingAdditionalChartTypes ? LightweightChartsApiTypeMap[T]['createOptionsChart'] : undefined;
}

export type LightweightChartsApiGetters = {
	[K in keyof LightweightChartsApiTypeMap]: (window: Window) => Promise<LightweightChartsApiGetterResult<K>>;
};

// A chart created with `autoSize` follows its element by itself and warns when
// it is resized from outside, so the handler below leaves it alone.
function resizeUnlessAutoSized(chart: { resize(width: number, height: number): void; options(): object }): (width: number, height: number) => void {
	return (width: number, height: number) => {
		if (!(chart.options() as { autoSize?: boolean }).autoSize) {
			chart.resize(width, height);
		}
	};
}

function addResizeHandler(window: Window, container: HTMLElement, resize: (width: number, height: number) => void): void {
	const resizeListener = () => {
		const boundingClientRect = (container).getBoundingClientRect();
		resize(boundingClientRect.width, boundingClientRect.height);
	};

	window.addEventListener('resize', resizeListener, true);
}

export const importLightweightChartsVersion: LightweightChartsApiGetters = {
	3.8: async (window: Window) => {
		const module = await import('lightweight-charts-3.8');

		const createChart: typeof module.createChart = (container: string | HTMLElement, options?: Parameters<typeof module.createChart>[1]) => {
			const result = module.createChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		return { module, createChart, createChartEx: undefined, createYieldCurveChart: undefined, createOptionsChart: undefined };
	},
	'4.0': async (window: Window) => {
		const module = await import('lightweight-charts-4.0');

		const createChart: typeof module.createChart = (container: string | HTMLElement, options?: Parameters<typeof module.createChart>[1]) => {
			const result = module.createChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		return { module, createChart, createChartEx: undefined, createYieldCurveChart: undefined, createOptionsChart: undefined };
	},
	4.1: async (window: Window) => {
		const module = await import('lightweight-charts-4.1');

		const createChart: typeof module.createChart = (container: string | HTMLElement, options?: Parameters<typeof module.createChart>[1]) => {
			const result = module.createChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createChartEx = (container: string | HTMLElement, behaviour: Parameters<typeof module.createChartEx>[1], options?: Parameters<typeof module.createChartEx>[2]) => {
			const result = module.createChartEx(container, behaviour, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		return { module, createChart, createChartEx: createChartEx as typeof module.createChartEx, createYieldCurveChart: undefined, createOptionsChart: undefined };
	},
	4.2: async (window: Window) => {
		const module = await import('lightweight-charts-4.2');

		const createChart: typeof module.createChart = (container: string | HTMLElement, options?: Parameters<typeof module.createChart>[1]) => {
			const result = module.createChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createChartEx = (container: string | HTMLElement, behaviour: Parameters<typeof module.createChartEx>[1], options?: Parameters<typeof module.createChartEx>[2]) => {
			const result = module.createChartEx(container, behaviour, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		return { module, createChart, createChartEx: createChartEx as typeof module.createChartEx, createYieldCurveChart: undefined, createOptionsChart: undefined };
	},
	'5.0': async (window: Window) => {
		const module = await import('lightweight-charts-5.0');

		const createChart: typeof module.createChart = (container: string | HTMLElement, options?: Parameters<typeof module.createChart>[1]) => {
			const result = module.createChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createChartEx = (container: string | HTMLElement, behaviour: Parameters<typeof module.createChartEx>[1], options?: Parameters<typeof module.createChartEx>[2]) => {
			const result = module.createChartEx(container, behaviour, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createYieldCurveChart = (container: string | HTMLElement, options?: Parameters<typeof module.createYieldCurveChart>[1]) => {
			const result = module.createYieldCurveChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createOptionsChart = (container: string | HTMLElement, options?: Parameters<typeof module.createOptionsChart>[1]) => {
			const result = module.createOptionsChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		return {
			module,
			createChart,
			createChartEx: createChartEx as typeof module.createChartEx,
			createYieldCurveChart,
			createOptionsChart,
		};
	},
	5.1: async (window: Window) => {
		const module = await import('lightweight-charts-5.1');

		const createChart: typeof module.createChart = (container: string | HTMLElement, options?: Parameters<typeof module.createChart>[1]) => {
			const result = module.createChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createChartEx = (container: string | HTMLElement, behaviour: Parameters<typeof module.createChartEx>[1], options?: Parameters<typeof module.createChartEx>[2]) => {
			const result = module.createChartEx(container, behaviour, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createYieldCurveChart = (container: string | HTMLElement, options?: Parameters<typeof module.createYieldCurveChart>[1]) => {
			const result = module.createYieldCurveChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createOptionsChart = (container: string | HTMLElement, options?: Parameters<typeof module.createOptionsChart>[1]) => {
			const result = module.createOptionsChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		return {
			module,
			createChart,
			createChartEx: createChartEx as typeof module.createChartEx,
			createYieldCurveChart,
			createOptionsChart,
		};
	},
	5.2: async (window: Window) => {
		const module = await import('lightweight-charts-5.2');

		const createChart: typeof module.createChart = (container: string | HTMLElement, options?: Parameters<typeof module.createChart>[1]) => {
			const result = module.createChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createChartEx = (container: string | HTMLElement, behaviour: Parameters<typeof module.createChartEx>[1], options?: Parameters<typeof module.createChartEx>[2]) => {
			const result = module.createChartEx(container, behaviour, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createYieldCurveChart = (container: string | HTMLElement, options?: Parameters<typeof module.createYieldCurveChart>[1]) => {
			const result = module.createYieldCurveChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createOptionsChart = (container: string | HTMLElement, options?: Parameters<typeof module.createOptionsChart>[1]) => {
			const result = module.createOptionsChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		return {
			module,
			createChart,
			createChartEx: createChartEx as typeof module.createChartEx,
			createYieldCurveChart,
			createOptionsChart,
		};
	},
	5.3: async (window: Window) => {
		const module = await import('lightweight-charts-5.3');

		const createChart: typeof module.createChart = (container: string | HTMLElement, options?: Parameters<typeof module.createChart>[1]) => {
			const result = module.createChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createChartEx = (container: string | HTMLElement, behaviour: Parameters<typeof module.createChartEx>[1], options?: Parameters<typeof module.createChartEx>[2]) => {
			const result = module.createChartEx(container, behaviour, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createYieldCurveChart = (container: string | HTMLElement, options?: Parameters<typeof module.createYieldCurveChart>[1]) => {
			const result = module.createYieldCurveChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createOptionsChart = (container: string | HTMLElement, options?: Parameters<typeof module.createOptionsChart>[1]) => {
			const result = module.createOptionsChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		return {
			module,
			createChart,
			createChartEx: createChartEx as typeof module.createChartEx,
			createYieldCurveChart,
			createOptionsChart,
		};
	},
	5.4: async (window: Window) => {
		const module = await import('lightweight-charts-5.4');

		const createChart: typeof module.createChart = (container: string | HTMLElement, options?: Parameters<typeof module.createChart>[1]) => {
			const result = module.createChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createChartEx = (container: string | HTMLElement, behaviour: Parameters<typeof module.createChartEx>[1], options?: Parameters<typeof module.createChartEx>[2]) => {
			const result = module.createChartEx(container, behaviour, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createYieldCurveChart = (container: string | HTMLElement, options?: Parameters<typeof module.createYieldCurveChart>[1]) => {
			const result = module.createYieldCurveChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createOptionsChart = (container: string | HTMLElement, options?: Parameters<typeof module.createOptionsChart>[1]) => {
			const result = module.createOptionsChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		return {
			module,
			createChart,
			createChartEx: createChartEx as typeof module.createChartEx,
			createYieldCurveChart,
			createOptionsChart,
		};
	},
	current: async () => {
		const module = await import('../../../../..');

		const createChart: typeof module.createChart = (container: string | HTMLElement, options?: Parameters<typeof module.createChart>[1]) => {
			const result = module.createChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createChartEx = (container: string | HTMLElement, behaviour: Parameters<typeof module.createChartEx>[1], options?: Parameters<typeof module.createChartEx>[2]) => {
			const result = module.createChartEx(container, behaviour, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createYieldCurveChart = (container: string | HTMLElement, options?: Parameters<typeof module.createYieldCurveChart>[1]) => {
			const result = module.createYieldCurveChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		const createOptionsChart = (container: string | HTMLElement, options?: Parameters<typeof module.createOptionsChart>[1]) => {
			const result = module.createOptionsChart(container, options);
			addResizeHandler(window, container as HTMLElement, resizeUnlessAutoSized(result));
			return result;
		};

		return {
			module,
			createChart,
			createChartEx: createChartEx as typeof module.createChartEx,
			createYieldCurveChart,
			createOptionsChart,
		};
	},
};
