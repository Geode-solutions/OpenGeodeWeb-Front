// Local imports
import type { TopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { mockAs } from "@ogw_tests/utils";

type Area = Record<string, number>;

interface SharpMaps {
  // The areas of the sharper maps asked, to the metre
  sharpAreas: () => Area[];
  // The one a sharper map was asked for
  areaOf: (id: string | undefined) => Area | undefined;
  // From now on, they come once the function returned is called
  holdSharp: () => () => void;
  holdBase: () => () => void;
}

const AROUND = { x_min: -5000, y_min: -5000, x_max: 5000, y_max: 5000 };
const ANSWER = { rows: 1, failed_maps: [] };

function toTheMetre(bounds: unknown): Area {
  return Object.fromEntries(
    Object.entries(mockAs<Area>(bounds)).map(([side, value]) => [side, Math.round(value)]),
  );
}

// The back builds every map asked: "basemap-1", "basemap-2"... around the project, and "sharp-1", "sharp-2"...
function answerMaps({ buildRequest }: TopographyMocks): SharpMaps {
  const areas = new Map<string, Area>();
  let bases = 0;
  let sharpReady: Promise<unknown> = Promise.resolve();
  let baseReady: Promise<unknown> = Promise.resolve();
  buildRequest.mockReset();
  buildRequest.mockImplementation(async ({ bounds, margin, maps }) => {
    const answer = { ...ANSWER, maps: mockAs<string[]>(maps).map((map) => ({ map })) };
    if (margin === false) {
      const id = `sharp-${areas.size + 1}`;
      areas.set(id, toTheMetre(bounds));
      await sharpReady;
      return { ...answer, id, columns: 4, zoom: 18, bounds };
    }
    bases += 1;
    const id = `basemap-${bases}`;
    await baseReady;
    return { ...answer, id, columns: 1, zoom: 10, bounds: AROUND };
  });
  return {
    sharpAreas: () => [...areas.values()],
    areaOf: (id) => areas.get(id ?? ""),
    holdSharp: () => {
      const { promise, resolve } = Promise.withResolvers<unknown>();
      sharpReady = promise;
      return () => {
        resolve({});
      };
    },
    holdBase: () => {
      const { promise, resolve } = Promise.withResolvers<unknown>();
      baseReady = promise;
      return () => {
        resolve({});
      };
    },
  };
}

export type { SharpMaps };
export { answerMaps };
