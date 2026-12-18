import type { CRS, DefaultCRS } from "@geode/opengeodeweb-back/schema_types";
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { reloadObject, viewersShowing } from "@ogw_front/utils/reload_object";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { LightViewable } from "@ogw_front/types/data";
import { clearComponentLightViewables } from "@ogw_internal/stores/data/model/light_viewables";
import { setLightViewable } from "@ogw_internal/stores/data/light_viewable";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// What the back returns for a data whose CRS it changed: a light viewable when the data must be reloaded.
// The viewables name the arrays of the CRSs beside the points after them: a renamed one is returned
interface AssignedData {
  crs?: CRS;
  default_crs?: DefaultCRS;
  binary_light_viewable?: LightViewable;
}

// Converting or aligning rewrites the data coordinates: the viewer object is reloaded and the camera moved to it
async function refresh(
  item: Pick<DataItem, "data_id">,
  { binary_light_viewable, crs, default_crs }: AssignedData,
  focus = true,
): Promise<void> {
  // The local actor is rebuilt from the stored light viewable: store the moved one first.
  // The previous detail no longer matches the geometry: dropped, then asked again
  const dataStore = useDataStore();
  // The light viewables are shared by the viewers: every viewer showing the item drops its pending detail
  const viewerIds = viewersShowing([item.data_id]);
  for (const viewerId of viewerIds) {
    useHybridViewerStore(viewerId).cancelRefine(item.data_id);
  }
  await clearComponentLightViewables(item.data_id);
  await setLightViewable(item.data_id, binary_light_viewable);
  // The reload registers the data again, which shows it in its default CRS: the georeferenced one
  if (default_crs !== undefined) {
    await dataStore.updateItem(item.data_id, { default_crs, displayed_crs: undefined });
  }
  await reloadObject(item.data_id, { rebuildActor: true });
  // Only then the CRS: a basemap built for the new CRS reads the data bounds from the actors,
  // Which must no longer hold the previous coordinates
  await dataStore.updateItem(item.data_id, { crs });
  if (focus) {
    // The coordinates moved in every viewer showing the item
    await Promise.all(
      viewerIds.map(async (viewerId) => {
        await useHybridViewerStore(viewerId).focusCameraOnObject(item.data_id);
      }),
    );
  }
  for (const viewerId of viewerIds) {
    const hybridViewerStore = useHybridViewerStore(viewerId);
    const refined = hybridViewerStore.trackRefine(async () => {
      await hybridViewerStore.refineItem(item.data_id);
    });
    // A failed detail leaves the bounding box shown; the back store reports the error
    // oxlint-disable-next-line promise/prefer-await-to-then -- fire-and-forget: the CRS change does not wait for the detail.
    refined.catch(() => undefined);
  }
}

// Shows the data in another of its CRSs: the viewables hold them all, nothing is reloaded.
// Its points move, maybe far, in every viewer showing it
async function displayCrs(dataId: DataId, crs: DefaultCRS): Promise<void> {
  // Stored once the viewer shows it: each register shows the stored one again
  await useViewerStore().request({
    schema: viewer_schemas.opengeodeweb_viewer.generic.display_crs,
    params: { id: dataId, dimension: crs.dimension, crs_name: crs.name },
  });
  await useDataStore().updateItem(dataId, { displayed_crs: crs });
  await Promise.all(
    viewersShowing([dataId]).map(async (viewerId) => {
      const hybridViewerStore = useHybridViewerStore(viewerId);
      // The local actor is rebuilt from the light viewable, in the displayed CRS: another geometry,
      // Whose exploded bounds no longer apply
      await hybridViewerStore.addItem(dataId);
      await hybridViewerStore.focusCameraOnObject(dataId);
      await hybridViewerStore.remoteRender();
    }),
  );
}

// Each reload rebuilds an actor: one after another, then the camera moves once on the item
async function refreshLinked(linked: (AssignedData & { id: DataId })[] | undefined): Promise<void> {
  for (const entry of linked ?? []) {
    // oxlint-disable-next-line no-await-in-loop
    await refresh({ data_id: entry.id }, entry, false);
  }
}

export type { AssignedData };
export { displayCrs, refresh, refreshLinked };
