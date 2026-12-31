import type { BasemapId } from "@ogw_front/types/identifiers";
import { useBasemapViewer } from "./viewer.js";

// A build of the basemap, by the number it is started with
type BasemapBuildNumber = number;

interface BuildNumbers {
  start: () => BasemapBuildNumber;
  isLatest: (build: BasemapBuildNumber) => boolean;
  discard: (build: BasemapBuildNumber, id: BasemapId, registered: boolean) => Promise<void>;
  leaveProject: () => void;
}

// Each build gets a number: a build finishing after a newer one started is discarded
function useBuildNumbers(): BuildNumbers {
  const { discardMap } = useBasemapViewer();
  let lastBuild = 0;
  // Builds up to this number belong to a project the viewer and the back already cleared
  let lastBuildOfPreviousProject = 0;

  function start(): BasemapBuildNumber {
    lastBuild += 1;
    return lastBuild;
  }

  function isLatest(build: BasemapBuildNumber): boolean {
    return build === lastBuild;
  }

  // A build of a previous project: the viewer and the back already cleared it
  async function discard(
    build: BasemapBuildNumber,
    id: BasemapId,
    registered: boolean,
  ): Promise<void> {
    if (build > lastBuildOfPreviousProject) {
      await discardMap(id, registered);
    }
  }

  function leaveProject(): void {
    lastBuildOfPreviousProject = start();
  }

  return { start, isLatest, discard, leaveProject };
}

export type { BasemapBuildNumber, BuildNumbers };
export { useBuildNumbers };
