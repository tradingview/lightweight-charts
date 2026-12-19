import { Delegate } from '../helpers/delegate';

let events: WeakMap<object, Delegate<number>> | undefined;

// Only charts and series markers need these notifications.
export function timeScalePointsChanged(): WeakMap<object, Delegate<number>> {
	events ??= new WeakMap();
	return events;
}
