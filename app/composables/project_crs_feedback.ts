import type { CrsItem, DataItem } from "@ogw_front/stores/data";
import { type FeedbackAction, useFeedbackStore } from "@ogw_front/stores/feedback";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import { useCrsStore } from "@ogw_front/stores/crs";

function names(items: Pick<DataItem, "name">[]): string {
  return items.map((item) => item.name).join(", ");
}

// One dialog can only edit one item: several items are fixed from the data manager
function editAction(items: Pick<DataItem, "data_id">[]): FeedbackAction | undefined {
  const [item] = items;
  if (items.length !== 1 || item === undefined) {
    return undefined;
  }
  return {
    label: "Edit CRS",
    onClick: (): void => {
      useCrsStore().requestCrsEdit(item.data_id);
    },
  };
}

function reportConversions(converted: DataItem[], failed: DataItem[], code: CRS["code"]): void {
  if (converted.length > 0) {
    useFeedbackStore().add_success(`Converted to ${code}: ${names(converted)}`);
  }
  if (failed.length > 0) {
    useFeedbackStore().add_warning(
      `Could not convert to ${code}: ${names(failed)}`,
      editAction(failed),
    );
  }
}

// Without a code, the project has no CRS of its own yet
function warnWithoutCrs(withoutCrs: CrsItem[], code?: CRS["code"]): void {
  if (withoutCrs.length > 0) {
    const project = code === undefined ? "" : `, project in ${code}`;
    useFeedbackStore().add_warning(
      `No CRS${project}: ${names(withoutCrs)}`,
      editAction(withoutCrs),
    );
  }
}

export { names, reportConversions, warnWithoutCrs };
