import { isImage, isMesh, isModel } from "@ogw_front/utils/viewer_object_type";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { useDataStore } from "@ogw_front/stores/data";

// Runs the image, the mesh or the model implementation for a data, or `notViewable` for a data the viewer
// Does not show. An unknown viewer_object_type throws, unless `unknownType` handles it
async function forViewerType<Result>(
  dataId: DataId,
  handlers: {
    image: (id: DataId) => Promise<Result>;
    mesh: (id: DataId) => Promise<Result>;
    model: (id: DataId) => Promise<Result>;
    notViewable: (id: DataId) => Promise<Result> | Result;
    unknownType?: (id: DataId) => Result;
  },
): Promise<Result> {
  const dataStore = useDataStore();
  const item = await dataStore.item(dataId);
  if (!(await dataStore.fetchIsViewable(dataId))) {
    const result = await handlers.notViewable(dataId);
    return result;
  }
  if (isImage(item)) {
    const result = await handlers.image(dataId);
    return result;
  }
  if (isMesh(item)) {
    const result = await handlers.mesh(dataId);
    return result;
  }
  if (isModel(item)) {
    const result = await handlers.model(dataId);
    return result;
  }
  if (handlers.unknownType) {
    return handlers.unknownType(dataId);
  }
  throw new Error(`Unknown viewer_object_type: ${item.viewer_object_type}`);
}

export { forViewerType };
