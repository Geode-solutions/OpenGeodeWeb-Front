// Third party imports
import { type MockInstance, vi } from "vitest";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";

// Local imports
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

function dataItem(id: string, createdAt: string, crs?: CRS): DataItem {
  const item = { data_id: id, name: id, created_at: createdAt, ...(crs !== undefined && { crs }) };
  // oxlint-disable-next-line no-unsafe-type-assertion -- minimal item, only fields read by useProjectCrs.
  return item as DataItem;
}

function setItems(items: DataItem[]): void {
  vi.spyOn(useDataStore(), "allItems").mockResolvedValue(items);
}

type FeedbackStore = ReturnType<typeof useFeedbackStore>;

function spyFeedback(): {
  addSuccess: MockInstance<FeedbackStore["add_success"]>;
  addWarning: MockInstance<FeedbackStore["add_warning"]>;
} {
  const feedbackStore = useFeedbackStore();
  return {
    addSuccess: vi.spyOn(feedbackStore, "add_success"),
    addWarning: vi.spyOn(feedbackStore, "add_warning"),
  };
}

export { dataItem, setItems, spyFeedback };
