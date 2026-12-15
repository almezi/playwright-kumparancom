import type { CustomWorld } from './world';

/** Per-scenario state keyed by World, created on first access and released with the scenario. */
export function scenarioState<T extends object>(init: () => T): (world: CustomWorld) => T {
  const states = new WeakMap<CustomWorld, T>();
  return (world) => {
    let s = states.get(world);
    if (!s) {
      s = init();
      states.set(world, s);
    }
    return s;
  };
}
