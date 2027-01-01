import { coalesced, useBasemapViewer } from "./viewer.js";
import type { BasemapBuilds } from "./builds.js";
import type { BasemapLayers } from "./layers.js";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { renderEveryViewer } from "@ogw_front/utils/render_every_viewer";
import { until } from "@vueuse/core";
import { useTopographyStore } from "@ogw_front/stores/topography";

// The basemap stays while data come and go in the chosen area, and while topographies are shown or added: only its
// Drape follows them
function useBasemapDrape(
  { draped }: Pick<BasemapLayers, "draped">,
  { basemapId, downloading }: Pick<BasemapBuilds, "basemapId" | "downloading">,
  drapedIds: () => DataId[],
  dataKey: () => string,
): void {
  const { sendDrape } = useBasemapViewer();

  function isDraped(): boolean {
    const id = basemapId.value;
    if (id === undefined) {
      return true;
    }
    // A list sent to a basemap still being applied says nothing of the one shown, and the other way round
    const { basemapId: sentTo, dataIds } = draped.value ?? { basemapId: undefined, dataIds: [] };
    return sentTo === id && drapedIds().join(",") === dataIds.join(",");
  }

  // No download, no new mesh, and no render
  const syncDrape = coalesced(async () => {
    const id = basemapId.value;
    if (id === undefined || isDraped()) {
      return;
    }
    const dataIds = drapedIds();
    draped.value = { basemapId: id, dataIds };
    try {
      await sendDrape(id, dataIds);
    } catch {
      // Already reported by the request feedback
    }
  });

  // A map still downloaded is draped on the new ground too once it comes
  useTopographyStore().coverGround({
    prepare: async () => {
      await until(downloading).toBe(false);
      await syncDrape();
    },
    // The next ground gets its own drape
    drop: () => undefined,
    drape: syncDrape,
  });

  async function followData(): Promise<void> {
    await syncDrape();
    await renderEveryViewer();
  }

  watch(
    () => ({ id: basemapId.value, draped: drapedIds().join(","), key: dataKey() }),
    (now, before) => {
      // Else the data change what the map is built for: the new build drapes it
      if (now.key === before.key && !isDraped()) {
        void followData();
      }
    },
  );
}

export { useBasemapDrape };
