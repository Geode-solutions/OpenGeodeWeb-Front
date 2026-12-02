import type {
  AttributeColorMap,
  AttributeTimeStep,
  AttributeTimeValue,
  ValidAttributeRange,
} from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  AttributeRangeMaximum,
  AttributeRangeMinimum,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { Count, Title } from "@ogw_front/types/ui";
import type { AttributeRangeInfo } from "@ogw_front/utils/attribute_range";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { ModelComponentId } from "@ogw_front/types/identifiers";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import { defaultAttributeColorMap } from "@ogw_front/utils/colormap";
import { getAttributeRange } from "@ogw_front/utils/attributes";
import { useDataStore } from "@ogw_front/stores/data";

// The minimum and maximum of an attribute range: each one is clamped by the other
function useAttributeRangeBounds(attributeRange: Ref<(number | undefined)[]>): {
  rangeMin: WritableComputedRef<AttributeRangeMinimum | undefined>;
  rangeMax: WritableComputedRef<AttributeRangeMaximum | undefined>;
} {
  const rangeMin = computed<AttributeRangeMinimum | undefined>({
    get: () => attributeRange.value[0],
    set: (val: AttributeRangeMinimum | undefined) => {
      if (val === undefined) {
        return;
      }
      const [, currentMax] = attributeRange.value;
      let newMin = val;
      if (typeof currentMax === "number" && val > currentMax) {
        newMin = currentMax;
      }
      attributeRange.value = [newMin, currentMax];
    },
  });
  const rangeMax = computed<AttributeRangeMaximum | undefined>({
    get: () => attributeRange.value[1],
    set: (val: AttributeRangeMaximum | undefined) => {
      if (val === undefined) {
        return;
      }
      const [currentMin] = attributeRange.value;
      let newMax = val;
      if (typeof currentMin === "number" && val < currentMin) {
        newMax = currentMin;
      }
      attributeRange.value = [currentMin, newMax];
    },
  });
  return { rangeMin, rangeMax };
}

// The items of an attribute with several components
// An entry of the item select of an attribute with several components
interface AttributeItemOption {
  title: Title;
  value: AttributeItem;
}

function attributeItemOptions(itemCount: Count): AttributeItemOption[] {
  return Array.from({ length: itemCount }, (_, index) => ({
    title: `Item ${index + 1}`,
    value: index,
  }));
}

// The range of every target for the picked item
function attributeRangesPerTarget(
  rangesPerTarget: ReadonlyMap<DataId, AttributeRangeInfo>,
  item: AttributeItem,
): Map<DataId, ValidAttributeRange> {
  const ranges = new Map<DataId, ValidAttributeRange>();
  for (const [targetId, range] of rangesPerTarget) {
    const { min, max } = getAttributeRange(range, item);
    ranges.set(targetId, [min, max]);
  }
  return ranges;
}

// Commits the first time step when the picked series changes and the stored one is not valid
function useSeriesTimeStepCommit(
  timeSteps: ComputedRef<AttributeTimeValue[]>,
  seriesName: () => AttributeName | undefined,
  attributeTimeStep: Readonly<Ref<AttributeTimeStep | undefined>>,
  resetTimeStep: () => void,
): () => void {
  let committedSeries: AttributeName | undefined = undefined;

  return (): void => {
    if (timeSteps.value.length === 0) {
      committedSeries = undefined;
      return;
    }
    const name = seriesName();
    if (name === committedSeries) {
      return;
    }
    committedSeries = name;
    const current = attributeTimeStep.value;
    const valid = current !== undefined && current >= 0 && current < timeSteps.value.length;
    // A valid step is already stored and applied with the series: emitting it again re-applies the attribute
    if (!valid) {
      resetTimeStep();
    }
  };
}

interface AttributeRequestParams {
  id: DataId;
  component_ids?: NonEmptyArray<ModelComponentId>;
}

// Params of the "names" request: model routes need the components, mesh routes have none
function attributeRequestParams(
  dataId: DataId,
  componentIds: NonEmptyArray<ModelComponentId> | undefined,
): AttributeRequestParams {
  if (componentIds === undefined) {
    return { id: dataId };
  }
  return { id: dataId, component_ids: componentIds };
}

// Resolves the default colormap of an attribute from its data's geode object type
function useDefaultAttributeColorMap(
  dataId: () => DataId,
): (attributeName: AttributeName | undefined) => Promise<AttributeColorMap> {
  const dataStore = useDataStore();
  let cachedId: DataId | undefined = undefined;
  let cachedType: GeodeObjectType | undefined = undefined;

  async function resolveObjectType(): Promise<GeodeObjectType | undefined> {
    const requestedId = dataId();
    if (cachedId === requestedId) {
      return cachedType;
    }
    try {
      const dataItem = await dataStore.item(requestedId);
      if (requestedId === dataId()) {
        cachedType = dataItem.geode_object_type;
        cachedId = requestedId;
      }
      return dataItem.geode_object_type;
    } catch {
      return undefined;
    }
  }

  return async (attributeName) => {
    const objectType = await resolveObjectType();
    return defaultAttributeColorMap(objectType, attributeName);
  };
}

// Resolves and fills the default colormap of the selected attribute when none is stored yet
function useAttributeDefaultColorMap(
  dataId: () => DataId,
  attributeName: Readonly<Ref<AttributeName | undefined>>,
  attributeColorMap: Ref<AttributeColorMap | undefined>,
): {
  resolveColorMap: (name: AttributeName) => Promise<AttributeColorMap>;
  ensureColorMap: () => Promise<void>;
} {
  const defaultColorMapFor = useDefaultAttributeColorMap(dataId);

  async function resolveColorMap(name: AttributeName): Promise<AttributeColorMap> {
    if (attributeColorMap.value !== undefined) {
      return attributeColorMap.value;
    }
    const colorMap = await defaultColorMapFor(name);
    return colorMap;
  }

  async function ensureColorMap(): Promise<void> {
    const selectedName = attributeName.value;
    if (attributeColorMap.value !== undefined || selectedName === undefined) {
      return;
    }
    const defaultColorMap = await defaultColorMapFor(selectedName);
    if (attributeName.value === selectedName && attributeColorMap.value === undefined) {
      attributeColorMap.value = defaultColorMap;
    }
  }

  return { resolveColorMap, ensureColorMap };
}

export type { AttributeInfo } from "@ogw_front/utils/attributes";
export {
  type AttributeItemOption,
  type AttributeRequestParams,
  attributeItemOptions,
  attributeRequestParams,
  attributeRangesPerTarget,
  useAttributeDefaultColorMap,
  useAttributeRangeBounds,
  useDefaultAttributeColorMap,
  useSeriesTimeStepCommit,
};
