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
import { type WritableComputedRef, computed } from "vue";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerId } from "@ogw_front/composables/viewer_id";

// How a coloring by attribute (of the vertices, the polygons, the lines...) reads its style, and writes it
interface AttributeStyleAccess {
  name: () => AttributeName | undefined;
  setName: (name: AttributeName) => Promise<unknown>;
  timeStep: () => AttributeTimeStep | undefined;
  setTimeStep: (timeStep: AttributeTimeStep) => Promise<unknown>;
  item: () => AttributeItem;
  setItem: (item: AttributeItem) => Promise<unknown>;
  range: () => AttributeRange;
  setRange: (minimum: AttributeRangeMinimum, maximum: AttributeRangeMaximum) => Promise<unknown>;
  colorMap: () => AttributeColorMap | undefined;
  setColorMap: (colorMap: AttributeColorMap) => Promise<unknown>;
  noDataColor: () => ColorRGBA;
  setNoDataColor: (color: ColorRGBA) => Promise<unknown>;
}

// The style of a coloring by attribute, for the v-models of the coloring type selector
interface AttributeStyle {
  name: WritableComputedRef<AttributeName | undefined>;
  timeStep: WritableComputedRef<AttributeTimeStep | undefined>;
  item: WritableComputedRef<AttributeItem>;
  range: WritableComputedRef<AttributeRange>;
  colorMap: WritableComputedRef<AttributeColorMap | undefined>;
  noDataColor: WritableComputedRef<ColorRGBA>;
}

// A value left undefined is no choice: it is not written
function styleModel<Value>(
  get: () => Value,
  set: (value: NonNullable<Value>) => Promise<unknown>,
  render: () => Promise<unknown>,
): WritableComputedRef<Value> {
  async function apply(value: NonNullable<Value>): Promise<void> {
    await set(value);
    await render();
  }

  return computed<Value>({
    get,
    // Vue's WritableComputedOptions setter is strictly `(v: T) => void`: the async write is delegated.
    set: (value): void => {
      if (value === undefined || value === null) {
        return;
      }
      /* oxlint-disable-next-line promise/prefer-await-to-then -- setter cannot be async; see comment above. */
      apply(value).catch(() => undefined);
    },
  });
}

// Each change is written, then rendered
function useAttributeStyle(access: AttributeStyleAccess): AttributeStyle {
  const viewerId = useViewerId();
  const hybridViewerStore = useHybridViewerStore(viewerId);

  async function render(): Promise<void> {
    await hybridViewerStore.remoteRender();
  }

  // A range is written once both its bounds are known
  async function setRange([minimum, maximum]: AttributeRange): Promise<void> {
    if (minimum !== undefined && maximum !== undefined) {
      await access.setRange(minimum, maximum);
    }
  }

  return {
    name: styleModel(access.name, access.setName, render),
    timeStep: styleModel(access.timeStep, access.setTimeStep, render),
    item: styleModel(access.item, access.setItem, render),
    range: styleModel(access.range, setRange, render),
    colorMap: styleModel(access.colorMap, access.setColorMap, render),
    noDataColor: styleModel(access.noDataColor, access.setNoDataColor, render),
  };
}

export { useAttributeStyle };
export type { AttributeStyle, AttributeStyleAccess };
