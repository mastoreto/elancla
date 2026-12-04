import { initSermonFilters } from './filters';
import { initLiveHero } from './liveHero';

/** Entry of the sermons page: re-bound on every page load, so the previous listeners are aborted first. */
export function initSermons(): void {
  const routeState = window as typeof window & {
    __elanclaSermonsController?: AbortController;
  };
  routeState.__elanclaSermonsController?.abort();
  const controller = new AbortController();
  routeState.__elanclaSermonsController = controller;

  initLiveHero(controller.signal);
  initSermonFilters(controller.signal);
}
