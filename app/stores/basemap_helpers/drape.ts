import { coalesced, useBasemapViewer } from "./viewer.js";
import type { BasemapId } from "@ogw_front/types/identifiers";
import type { BasemapLayers } from "./layers.js";
import type { Count } from "@ogw_front/types/ui";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Ref } from "vue";
import { renderEveryViewer } from "@ogw_front/utils/render_every_viewer";

interface BasemapDrape {
  // How many times the basemap shown was draped on other data without a new build
  drapeChanges: Ref<Count>;
  // Drapes the basemap shown on the current data, when they changed since. No download, no new mesh
  syncDrape: () => Promise<void>;
}

// The basemap stays while data come and go in the chosen area: only its drape follows them
function useBasemapDrape(
  { draped }: Pick<BasemapLayers, "draped">,
  basemapId: Ref<BasemapId | undefined>,
  georeferencedIds: () => DataId[],
): BasemapDrape {
  const { sendDrape } = useBasemapViewer();
  const drapeChanges = ref<Count>(0);

  const syncDrape = coalesced(async () => {
    const id = basemapId.value;
    const dataIds = georeferencedIds();
    if (id === undefined || dataIds.join(",") === draped.value.join(",")) {
      return;
    }
    draped.value = dataIds;
    try {
      await sendDrape(id, dataIds);
      drapeChanges.value += 1;
      await renderEveryViewer();
    } catch {
      // Already reported by the request feedback
    }
  });

  return { drapeChanges, syncDrape };
}

export { useBasemapDrape };
