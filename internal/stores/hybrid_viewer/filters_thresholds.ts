import type {
  AttributeItem,
  AttributeName,
  AttributeRangeMaximum,
  AttributeRangeMinimum,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Index } from "@ogw_front/types/ui";
import { toRaw } from "vue";

// A threshold of a data, by the id the filters store gives it
type ThresholdId = number;

// The position of a threshold in the list of thresholds of its data
type ThresholdIndex = number;

interface ThresholdAttribute {
  name: AttributeName;
  location: "point" | "cell";
  item: AttributeItem;
  minimum: AttributeRangeMinimum;
  maximum: AttributeRangeMaximum;
}
interface Threshold {
  id: ThresholdId;
  sourceIndex: Index | undefined;
  attributeName: AttributeName | undefined;
  item: AttributeItem;
  minimum: AttributeRangeMinimum | undefined;
  maximum: AttributeRangeMaximum | undefined;
  thresholdAttribute: ThresholdAttribute | undefined;
}

// What a project saves of the thresholds: the list of each data
type ThresholdsSnapshot = Record<DataId, Threshold[]>;

interface Thresholds {
  getThresholds: (dataId: DataId) => Threshold[];
  addThreshold: (dataId: DataId) => void;
  removeThreshold: (dataId: DataId, index: ThresholdIndex) => void;
  removeThresholds: (dataId: DataId) => void;
  exportThresholds: () => ThresholdsSnapshot;
  importThresholds: (snapshot: ThresholdsSnapshot | undefined) => void;
}

function createThresholds(): Thresholds {
  const thresholds = reactive<ThresholdsSnapshot>({});
  let lastThresholdId = 0;

  function getThresholds(dataId: DataId): Threshold[] {
    return thresholds[dataId] ?? [];
  }

  function addThreshold(dataId: DataId): void {
    lastThresholdId += 1;
    thresholds[dataId] ??= [];
    thresholds[dataId].push({
      id: lastThresholdId,
      sourceIndex: undefined,
      attributeName: undefined,
      item: 0,
      minimum: undefined,
      maximum: undefined,
      thresholdAttribute: undefined,
    });
  }

  function removeThreshold(dataId: DataId, index: ThresholdIndex): void {
    thresholds[dataId]?.splice(index, 1);
  }

  function removeThresholds(dataId: DataId): void {
    thresholds[dataId] = [];
  }

  function exportThresholds(): ThresholdsSnapshot {
    return structuredClone(toRaw(thresholds));
  }

  // The ids of the imported thresholds stay unique among the thresholds added afterwards
  function importThresholds(snapshot: ThresholdsSnapshot | undefined): void {
    for (const dataId of Object.keys(thresholds)) {
      Reflect.deleteProperty(thresholds, dataId);
    }
    Object.assign(thresholds, structuredClone(toRaw(snapshot ?? {})));
    const importedIds = Object.values(thresholds).flatMap((list) =>
      list.map((threshold) => threshold.id),
    );
    lastThresholdId = Math.max(lastThresholdId, ...importedIds);
  }

  return {
    getThresholds,
    addThreshold,
    removeThreshold,
    removeThresholds,
    exportThresholds,
    importThresholds,
  };
}

export { createThresholds };
export type {
  Threshold,
  ThresholdAttribute,
  ThresholdId,
  ThresholdIndex,
  Thresholds,
  ThresholdsSnapshot,
};
