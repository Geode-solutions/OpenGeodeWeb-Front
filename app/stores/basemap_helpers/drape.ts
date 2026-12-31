import { coalesced, useBasemapViewer } from "./viewer.js";
import type { BasemapId } from "@ogw_front/types/identifiers";
import type { BasemapLayers } from "./layers.js";
import type { Count } from "@ogw_front/types/ui";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Ref } from "vue";
import { renderEveryViewer } from "@ogw_front/utils/render_every_viewer";
import { useCrsStore } from "@ogw_front/stores/crs";

// The basemap stays while data come and go in the chosen area: only its drape follows them. Returns how many
// Times it was draped on other data without a new build
function useBasemapDrape(
  { draped }: Pick<BasemapLayers, "draped">,
  basemapId: Ref<BasemapId | undefined>,
  georeferencedIds: () => DataId[],
): Ref<Count> {
  const crsStore = useCrsStore();
  const { sendDrape } = useBasemapViewer();
  const drapeChanges = ref<Count>(0);

  // No download, no new mesh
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

  watch([basemapId, (): string => georeferencedIds().join(",")], () => {
    // Elsewhere, the data change what the map is built for: the new build drapes it
    if (crsStore.mapArea !== undefined) {
      void syncDrape();
    }
  });

  return drapeChanges;
}

export { useBasemapDrape };
