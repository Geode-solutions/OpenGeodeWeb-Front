// Local imports
import type { ViewerId, ViewerRecord } from "./types";
import { disposeViewerScope, disposeViewerStoresOf } from "./viewer_scope";
// Third party imports
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataItem } from "@ogw_internal/database/tables/data";
import { isImplicitModelType } from "@ogw_front/utils/implicit_model";
import { toRaw } from "vue";
import { treeviewConfigDb } from "@ogw_internal/database/accessors";
import { useBoundarySurfacesDefaultStyle } from "@ogw_internal/stores/data_style/remote/model/boundary_surfaces";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerPreparing } from "@ogw_internal/stores/hybrid_viewer/preparing";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const viewerSchemas = viewer_schemas.opengeodeweb_viewer.viewer;

// The viewer renders a registered data in the viewer
async function addToViewer(viewerId: ViewerId, dataId: DataId): Promise<void> {
  await useViewerStore().request({
    schema: viewerSchemas.add_to_viewer,
    params: { viewer_id: viewerId, id: dataId },
  });
}

// Only the data the viewer holds a pipeline for is shown in the viewer
async function showInViewer(viewerId: ViewerId, dataId: DataId): Promise<void> {
  if (!useDataStore().isRegistered(dataId)) {
    return;
  }
  await addToViewer(viewerId, dataId);
  await useHybridViewerStore(viewerId).addItem(dataId);
}

// Lists the data in the viewer tree, loading until the viewer shows it
async function showItem(viewerId: ViewerId, item: DataItem): Promise<void> {
  const treeviewStore = useTreeviewStore(viewerId);
  treeviewStore.addItem(
    item.geode_object_type,
    item.name,
    item.data_id,
    item.geode_id,
    item.viewer_object_type,
  );
  await treeviewStore.untilLoaded(item.data_id, showInViewer(viewerId, item.data_id));
}

// The simplified light viewable takes a while: nothing waits for it.
// It counts as pending from here, so that no wait sees the data shown before the refine starts.
// The detail is stored on the component rows: they must exist first
function refineInViewer(viewerId: ViewerId, dataId: DataId): void {
  const hybridViewerStore = useHybridViewerStore(viewerId);
  void (async (): Promise<void> => {
    try {
      await hybridViewerStore.trackRefine(async () => {
        await hybridViewerStore.refineItem(dataId);
      });
    } catch {
      // A failed detail leaves the bounding box shown; the back store reports the error
    }
  })();
}

// A data added to a viewer gets the default style of that viewer. Its model components and relations are
// Stored first: the default style of the boundary surfaces reads them
async function addToViewerStores(viewerId: ViewerId, dataId: DataId): Promise<void> {
  const item = await useDataStore().item(dataId);
  const dataStyleStore = useDataStyleStore(viewerId);
  await dataStyleStore.addDataStyle(dataId, item.geode_object_type);
  await showItem(viewerId, item);
  if (!useDataStore().isRegistered(dataId)) {
    return;
  }
  if (isImplicitModelType(item.geode_object_type)) {
    await dataStyleStore.applyImplicitDefaultStyle(dataId, item.geode_object_type);
  }
  await useBoundarySurfacesDefaultStyle(viewerId)(dataId);
  await dataStyleStore.applyDefaultStyle(dataId);
  refineInViewer(viewerId, dataId);
}

// The viewer no longer shows the data: its tree, its view and its styles drop it
async function removeFromViewerStores(viewerId: ViewerId, dataId: DataId): Promise<void> {
  useHybridViewerStore(viewerId).removeItem(dataId);
  const treeviewStore = useTreeviewStore(viewerId);
  treeviewStore.removeItem(dataId);
  treeviewStore.closeView(dataId);
  await useDataStyleStore(viewerId).removeDataStyle(dataId);
}

// Copies what the source viewer shows, its styles and its tree
async function copyViewerContent(
  sourceId: ViewerId,
  viewerId: ViewerId,
  content: readonly DataId[],
): Promise<void> {
  const dataStore = useDataStore();
  await Promise.all(
    content.map(async (dataId) => {
      await showItem(viewerId, await dataStore.item(dataId));
    }),
  );

  const dataStyleStore = useDataStyleStore(viewerId);
  await dataStyleStore.importStores(useDataStyleStore(sourceId).exportStores());
  await dataStyleStore.applyAllStylesFromState();

  const treeviewStore = useTreeviewStore(viewerId);
  treeviewStore.importStores(useTreeviewStore(sourceId).exportStores());
  treeviewStore.finalizeImportSelection();
}

// The new viewer is hidden until it shows the data with their styles
async function duplicateViewerStores(
  sourceId: ViewerId,
  viewerId: ViewerId,
  content: readonly DataId[],
): Promise<void> {
  await useHybridViewerPreparing(viewerId).prepareWhile(async () => {
    await copyViewerContent(sourceId, viewerId, content);
  });
}

// Applied by the hybrid viewer of the viewer when it is created: copied before the viewer is shown, as its viewer
// Reads them as soon as it mounts. The tools are only copied: the viewer applies them once it shows the content
function copyViewerView(sourceId: ViewerId, viewerId: ViewerId): void {
  const hybridViewerStore = useHybridViewerStore(viewerId);
  const { zScale, camera_options, filters } = useHybridViewerStore(sourceId).exportStores();
  hybridViewerStore.zScale = zScale;
  Object.assign(hybridViewerStore.camera_options, structuredClone(toRaw(camera_options)));
  hybridViewerStore.importFilters(filters);
}

// The stores of a closed viewer are no longer saved in projects, nor its rows in the database
async function disposeViewerStores(viewerId: ViewerId): Promise<void> {
  await useDataStyleStore(viewerId).clear();
  await treeviewConfigDb().delete(viewerId);
  // A viewer opened again under the same id must not inherit its size. The other per-viewer state (such as the
  // Orientation marker) goes with the viewer scope
  useViewerStore().forget_view_size(viewerId);
  disposeViewerStoresOf(viewerId);
  disposeViewerScope(viewerId);
}

// Every viewer is disposed even if one fails: a mix of disposed and live viewers is worse than a reported error
async function disposeEveryViewerStores(viewers: readonly ViewerRecord[]): Promise<void> {
  const results = await Promise.allSettled(
    viewers.map(async (viewer) => {
      await disposeViewerStores(viewer.id);
    }),
  );
  const errors: unknown[] = [];
  for (const result of results) {
    if (result.status === "rejected") {
      errors.push(result.reason);
    }
  }
  if (errors.length > 0) {
    throw new AggregateError(errors, "Some viewers could not be disposed");
  }
}

export {
  addToViewerStores,
  addToViewer,
  copyViewerView,
  disposeEveryViewerStores,
  disposeViewerStores,
  duplicateViewerStores,
  removeFromViewerStores,
};
