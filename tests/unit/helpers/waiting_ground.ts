// Third party imports
import { vi } from "vitest";

// Local imports
import {
  NEAR,
  answerSurfaces,
  look,
  showViewer,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { type Pictures, recordPictures } from "@ogw_tests/unit/helpers/topography_pictures";
import { type SharpMaps, answerMaps } from "@ogw_tests/unit/helpers/sharp_maps";
import { type TopographyMocks, VIEWER } from "@ogw_tests/unit/helpers/topography_mocks";
import { setupTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useTopographyStore } from "@ogw_front/stores/topography";

const OTHER_SIDE = 256;
// No view has closer heights: only what the tests do asks another ground.
// The first one is 40 m under the near camera and 60 m above the data, the second one 300 m under the camera
const FIRST = { finest: 1000, lowest: 460, highest: 460 };
const SECOND = { finest: 1000, lowest: 200, highest: 200 };
// What the near camera sees of each, and of the top of the data
const OF_THE_FIRST = { x_min: 450, y_min: 960, x_max: 550, y_max: 1040 };
const OF_THE_SECOND = { x_min: 125, y_min: 700, x_max: 875, y_max: 1300 };
const OF_THE_DATA = { x_min: 375, y_min: 900, x_max: 625, y_max: 1100 };

interface WaitingGround {
  maps: SharpMaps;
  pictures: Pictures;
  // The map of the data is shown, sharp, and the first ground waits for its own until the function returned is called
  startFirst: () => Promise<() => void>;
  // The first ground is shown with its map, and the second one waits for its own
  startSecond: () => Promise<() => void>;
}

// A near view of a project, without any map nor topography yet
async function setupWaitingGround(mocks: TopographyMocks): Promise<WaitingGround> {
  const maps = answerMaps(mocks);
  await setupTopography(mocks);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  answerSurfaces(mocks, (_bounds, count) => [FIRST, SECOND][count - 1] ?? SECOND);
  const pictures = recordPictures(mocks);
  showViewer(VIEWER);
  look({ distance: NEAR });
  return {
    maps,
    pictures,
    startFirst: async (): Promise<() => void> => {
      await useBasemapStore().rebuild();
      await wait();
      const release = maps.holdSharp();
      void useTopographyStore().setShown(true);
      await wait(0);
      return release;
    },
    startSecond: async (): Promise<() => void> => {
      await useBasemapStore().rebuild();
      await useTopographyStore().setShown(true);
      await wait();
      const release = maps.holdSharp();
      void useTopographyStore().setMaxSide(OTHER_SIDE);
      await wait(0);
      return release;
    },
  };
}

export type { WaitingGround };
export { OF_THE_DATA, OF_THE_FIRST, OF_THE_SECOND, OTHER_SIDE, setupWaitingGround };
