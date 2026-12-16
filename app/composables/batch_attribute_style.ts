import type {
  AttributeColorMap,
  AttributeRange,
  AttributeTimeStep,
} from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  AttributeRangeMaximum,
  AttributeRangeMinimum,
  ColorRGBA,
} from "@geode/opengeodeweb-viewer/schema_types";
import { type AttributeStyle, useAttributeStyle } from "@ogw_front/composables/attribute_style";
import { type MaybeRefOrGetter, type UnwrapNestedRefs, reactive, toValue } from "vue";
import {
  type RangesPerData,
  applyRangesPerData,
  useBatchStyle,
} from "@ogw_front/composables/batch_style";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The style of a coloring by attribute of a mesh, read and written by mesh
interface MeshAttributeStyleAccess {
  name: (meshId: MeshId) => AttributeName | undefined;
  setName: (meshId: MeshId, name: AttributeName) => unknown;
  timeStep: (meshId: MeshId) => AttributeTimeStep | undefined;
  setTimeStep: (meshId: MeshId, timeStep: AttributeTimeStep) => unknown;
  item: (meshId: MeshId) => AttributeItem;
  setItem: (meshId: MeshId, item: AttributeItem) => unknown;
  range: (meshId: MeshId) => AttributeRange;
  setRange: (
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => unknown;
  colorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  setColorMap: (meshId: MeshId, colorMap: AttributeColorMap) => unknown;
  noDataColor: (meshId: MeshId) => ColorRGBA;
  setNoDataColor: (meshId: MeshId, color: ColorRGBA) => unknown;
}

// Also sets a range of its own to each data of the batch
type BatchAttributeStyle = UnwrapNestedRefs<
  AttributeStyle & { setRangesPerData: (ranges: RangesPerData) => Promise<void> }
>;

// The style of a coloring by attribute of the data, written to every mesh of its batch
function useBatchAttributeStyle(
  viewerId: ViewerId,
  dataId: MaybeRefOrGetter<DataId>,
  style: MeshAttributeStyleAccess,
): BatchAttributeStyle {
  const hybridViewerStore = useHybridViewerStore(viewerId);
  const { applyBatchStyle } = useBatchStyle(viewerId);

  function current(): DataId {
    return toValue(dataId);
  }

  async function onBatch(set: (meshId: MeshId) => unknown): Promise<void> {
    await applyBatchStyle(current(), async (meshId: MeshId) => {
      await set(meshId);
    });
  }

  function read<Value>(get: (meshId: MeshId) => Value): () => Value {
    return () => get(current());
  }

  function write<Value>(
    set: (meshId: MeshId, value: Value) => unknown,
  ): (value: Value) => Promise<void> {
    return async (value) => {
      await onBatch((meshId) => set(meshId, value));
    };
  }

  async function setRangesPerData(ranges: RangesPerData): Promise<void> {
    await applyRangesPerData(ranges, style.setRange);
    await hybridViewerStore.remoteRender();
  }

  const attributeStyle = useAttributeStyle(viewerId, {
    name: read(style.name),
    setName: write(style.setName),
    timeStep: read(style.timeStep),
    setTimeStep: write(style.setTimeStep),
    item: read(style.item),
    setItem: write(style.setItem),
    range: read(style.range),
    setRange: async (minimum, maximum) => {
      await onBatch((meshId) => style.setRange(meshId, minimum, maximum));
    },
    colorMap: read(style.colorMap),
    setColorMap: write(style.setColorMap),
    noDataColor: read(style.noDataColor),
    setNoDataColor: write(style.setNoDataColor),
  });

  return reactive({ ...attributeStyle, setRangesPerData });
}

export { useBatchAttributeStyle };
export type { BatchAttributeStyle, MeshAttributeStyleAccess };
