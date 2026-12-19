import { Delegate } from '../helpers/delegate';

// Internal only: a sibling series can move logical indexes without changing the visible range.
export const timeScalePointsChanged = new WeakMap<object, Delegate<number>>();
