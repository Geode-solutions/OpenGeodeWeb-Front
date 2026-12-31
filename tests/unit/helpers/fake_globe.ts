// Third party imports
import { MapLibreMap } from "maplibre-gl";
import { vi } from "vitest";

// Local imports
import type { GeographicArea } from "@ogw_front/stores/crs_helpers/chosen_area";

const WORLD: GeographicArea = { west: -180, south: -90, east: 180, north: 90 };

// The name of a method of the map, too short for the linter as a key
const LISTEN = "on";
const removeGlobe = vi.fn<() => void>();
const listeners: (() => void)[] = [];
let shown = WORLD;

// WebGL does not exist in happy-dom: a map that only has a view, for the tests that call
// Vi.mock(import("maplibre-gl"))
function setupFakeGlobe(): void {
  removeGlobe.mockClear();
  listeners.length = 0;
  shown = WORLD;
  const handler = { disableRotation: vi.fn<() => void>() };
  const fakeMap = {
    keyboard: handler,
    touchZoomRotate: handler,
    [LISTEN]: (_event: string, listener: () => void): void => {
      listeners.push(listener);
    },
    getBounds: (): Record<string, () => number> => ({
      getWest: (): number => shown.west,
      getSouth: (): number => shown.south,
      getEast: (): number => shown.east,
      getNorth: (): number => shown.north,
    }),
    remove: removeGlobe,
  };
  vi.mocked(MapLibreMap)
    .mockReset()
    .mockImplementation(function createFakeMap(this: MapLibreMap) {
      Object.assign(this, fakeMap);
    });
}

// Moves the globe, like a user would
function moveGlobe(view: GeographicArea): void {
  shown = view;
  for (const listener of listeners) {
    listener();
  }
}

export { WORLD, moveGlobe, removeGlobe, setupFakeGlobe };
