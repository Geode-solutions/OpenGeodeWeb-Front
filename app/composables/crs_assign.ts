import { type CrsItem, useDataStore } from "@ogw_front/stores/data";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataIdentified } from "@ogw_front/types/identifiers";
import type { Description } from "@ogw_front/types/ui";
import { formatCrsCode } from "@ogw_front/utils/crs";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { viewersShowing } from "@ogw_front/utils/reload_object";

interface AssignedEntry extends DataIdentified {
  name: CrsItem["name"];
  crs?: CRS;
  implausible?: boolean;
}

// A data with a CRS its coordinates match
interface PlausibleEntry extends DataIdentified {
  name: CrsItem["name"];
  crs: CRS;
}

// Unsupported: the data cannot hold a CRS, like a grid, and is left as it is
interface AssignResponse {
  crs?: CRS;
  implausible?: boolean;
  unsupported?: boolean;
  linked?: { id: DataId; crs?: CRS; implausible?: boolean; unsupported?: boolean }[];
}

function plausibleEntries(entries: AssignedEntry[]): PlausibleEntry[] {
  return entries.flatMap(({ data_id, name, crs, implausible }) => {
    if (crs === undefined || implausible === true) {
      return [];
    }
    return [{ data_id, name, crs }];
  });
}

function buildAssignedEntries(
  assignedItem: Pick<CrsItem, "data_id" | "name">,
  linked: CrsItem[],
  { crs, implausible, linked: linkedResponses }: AssignResponse,
): AssignedEntry[] {
  return [
    { data_id: assignedItem.data_id, name: assignedItem.name, crs, implausible },
    ...linked.map(({ data_id: linkedId, name }) => {
      const response = linkedResponses?.find((entry) => entry.id === linkedId);
      return {
        data_id: linkedId,
        name,
        crs: response?.crs,
        implausible: response?.implausible,
      };
    }),
  ];
}

function implausibleDescription(
  implausibleItems: Pick<CrsItem, "data_id" | "name">[],
  crs: CRS | undefined,
  itemId: DataId | undefined,
): Description {
  const mismatch = `do not match ${formatCrsCode(crs)}. Georeference the data?`;
  // Named when linked data were assigned too: the user must know which one to align
  return implausibleItems.length === 1 && implausibleItems[0]?.data_id === itemId
    ? `These coordinates ${mismatch}`
    : `${implausibleItems.map(({ name }) => name).join(", ")}: these coordinates ${mismatch}`;
}

type ImplausibleWarning = (
  implausibleItems: Pick<CrsItem, "data_id" | "name">[],
  crs: CRS | undefined,
  itemId: DataId | undefined,
) => void;

// Picking only works in the viewer: the alignment continues in its floating panel
function useOpenCrsAlignment(): (target: Pick<CrsItem, "data_id">) => Promise<void> {
  const dataStore = useDataStore();
  const crsStore = useCrsStore();
  return async (target) => {
    // The panel needs the whole data: a linked data is only known by its CRS fields
    const full = await dataStore.item(target.data_id);
    // The viewer that asked for the CRS edit, else the first one showing the data
    const viewerId = crsStore.crsEditViewerId ?? viewersShowing([target.data_id])[0];
    if (viewerId !== undefined) {
      crsStore.openCrsAlign(full, viewerId);
    }
  };
}

function useImplausibleWarning(
  openAlignment: (target: Pick<CrsItem, "data_id">) => Promise<void>,
): ImplausibleWarning {
  const feedbackStore = useFeedbackStore();

  // The label is kept: local coordinates usually need an alignment instead
  return (implausibleItems, crs, itemId) => {
    const [first] = implausibleItems;
    if (!first) {
      return;
    }
    const description = implausibleDescription(implausibleItems, crs, itemId);
    feedbackStore.add_warning(description, {
      label: "Georeference",
      onClick: () => {
        void openAlignment(first);
      },
    });
  };
}

export type { AssignResponse, AssignedEntry, PlausibleEntry };
export { buildAssignedEntries, plausibleEntries, useImplausibleWarning, useOpenCrsAlignment };
