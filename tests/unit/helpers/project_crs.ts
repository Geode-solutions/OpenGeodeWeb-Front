// Third party imports
import { type MockInstance, vi } from "vitest";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";

// Local imports
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

type FeedbackStore = ReturnType<typeof useFeedbackStore>;

interface FeedbackSpies {
  addSuccess: MockInstance<FeedbackStore["add_success"]>;
  addWarning: MockInstance<FeedbackStore["add_warning"]>;
}

// An item named after its id: useProjectCrs only reads its id, name, creation date and crs
function dataItem(id: string, created_at: string, crs?: CRS): DataItem {
  return {
    data_id: id,
    geode_id: "",
    name: id,
    geode_object_type: "PointSet3D",
    viewer_object_type: "mesh",
    visible: true,
    created_at,
    ...(crs !== undefined && { crs }),
  };
}

function setItems(items: DataItem[]): void {
  vi.spyOn(useDataStore(), "allItems").mockResolvedValue(items);
}

function spyFeedback(): FeedbackSpies {
  const feedbackStore = useFeedbackStore();
  return {
    addSuccess: vi.spyOn(feedbackStore, "add_success"),
    addWarning: vi.spyOn(feedbackStore, "add_warning"),
  };
}

export { dataItem, setItems, spyFeedback };
