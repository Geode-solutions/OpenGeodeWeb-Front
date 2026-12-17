import { type AssignedData, refresh } from "@ogw_front/composables/crs_refresh";
import { type CrsItem, type DataItem, useDataStore } from "@ogw_front/stores/data";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataIdentified } from "@ogw_front/types/identifiers";
import type { Description } from "@ogw_front/types/ui";
import { formatCrsCode } from "@ogw_front/utils/crs";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { viewersShowing } from "@ogw_front/utils/reload_object";

interface AssignedEntry extends DataIdentified, AssignedData {
  name: CrsItem["name"];
  implausible?: boolean;
}

// A data with a CRS its coordinates match
interface PlausibleEntry extends DataIdentified {
  name: CrsItem["name"];
  crs: CRS;
}

// Unsupported: the data cannot hold a CRS, like a grid, and is left as it is
interface AssignResponse extends AssignedData {
  implausible?: boolean;
  unsupported?: boolean;
  linked?: (AssignedData & { id: DataId; implausible?: boolean; unsupported?: boolean })[];
}

// Assigning only relabels the coordinates: the stored CRS follows the back.
// Only wires and wells are reloaded, as the array holding their displayed points is renamed
async function storeAssigned({
  data_id,
  ...assigned
}: Pick<DataItem, "data_id"> & AssignedData): Promise<void> {
  if (assigned.binary_light_viewable === undefined) {
    await useDataStore().updateItem(data_id, { crs: assigned.crs });
    return;
  }
  await refresh({ data_id }, assigned, false);
}

function plausibleEntries(entries: AssignedEntry[]): PlausibleEntry[] {
  return entries.flatMap(({ data_id, name, crs, implausible }) => {
    if (crs === undefined || implausible === true) {
      return [];
    }
    return [{ data_id, name, crs }];
  });
}

function assignedEntry(
  { data_id, name }: Pick<CrsItem, "data_id" | "name">,
  response: (AssignedData & { implausible?: boolean }) | undefined,
): AssignedEntry {
  return {
    data_id,
    name,
    crs: response?.crs,
    default_crs: response?.default_crs,
    binary_light_viewable: response?.binary_light_viewable,
    implausible: response?.implausible,
  };
}

function buildAssignedEntries(
  assignedItem: Pick<CrsItem, "data_id" | "name">,
  linked: CrsItem[],
  { linked: linkedResponses, ...assigned }: AssignResponse,
): AssignedEntry[] {
  return [
    assignedEntry(assignedItem, assigned),
    ...linked.map((item) =>
      assignedEntry(
        item,
        linkedResponses?.find((entry) => entry.id === item.data_id),
      ),
    ),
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
export {
  buildAssignedEntries,
  plausibleEntries,
  storeAssigned,
  useImplausibleWarning,
  useOpenCrsAlignment,
};
