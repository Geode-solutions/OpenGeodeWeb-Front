import type { Count, Pixels } from "@ogw_front/types/ui";
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import type {
  GeodeObjectType,
  ViewerObjectType,
} from "@geode/opengeodeweb-microservice/data_types";
import type { BlockId } from "@geode/opengeodeweb-viewer/schema_types";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataIdentified } from "@ogw_front/types/identifiers";
import { computeMenuPosition } from "@ogw_front/composables/overlapping_picker_menu";
import { isImage } from "@ogw_front/utils/viewer_object_type";
import { ref } from "vue";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerId } from "@ogw_front/composables/viewer_id";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface PickedItem {
  id: DataId;
  block_id: BlockId | undefined;
}

interface ProposedItem extends DataIdentified {
  block_id: BlockId | undefined;
  name: DataItem["name"];
  viewer_object_type: ViewerObjectType | undefined;
  geode_object_type: GeodeObjectType | undefined;
}

interface BlockIdResult {
  id: DataId | undefined;
  block_id: BlockId | undefined;
  // True when objects were under the cursor but the user closed the picker without choosing
  dismissed?: boolean;
}

// Where the intermediate menu is placed in its container, as CSS values
interface IntermediateMenuStyle {
  position: string;
  left: string;
  top: string;
}

interface GetBlockIdParams {
  x: Coordinate;
  y: Coordinate;
  containerWidth: Pixels;
  containerHeight: Pixels;
  containerRect: { left: Pixels; top: Pixels };
}

interface UseOverlappingPickerReturn {
  displayIntermediate: Ref<boolean>;
  intermediateItems: Ref<ProposedItem[]>;
  intermediateMenuX: Ref<Coordinate>;
  intermediateMenuY: Ref<Coordinate>;
  getIntermediateMenuStyle: () => IntermediateMenuStyle;
  selectIntermediateItem: (item: ProposedItem | undefined) => void;
  handleIntermediateMenuUpdate: (val: boolean) => void;
  get_block_id: (params: GetBlockIdParams) => Promise<BlockIdResult>;
}

export function useOverlappingPicker(): UseOverlappingPickerReturn {
  const dataStore = useDataStore();
  const viewerId = useViewerId();
  const dataStyleStore = useDataStyleStore(viewerId);
  const viewerStore = useViewerStore();

  const displayIntermediate = ref(false);
  const intermediateItems = ref<ProposedItem[]>([]);
  const intermediateMenuX = ref(0);
  const intermediateMenuY = ref(0);
  let resolveIntermediate: ((item: ProposedItem | undefined) => void) | undefined = undefined;

  async function fetchProposedItems(pickedList: readonly PickedItem[]): Promise<ProposedItem[]> {
    const proposedItems = await Promise.all(
      pickedList.map(async (pick: PickedItem) => {
        try {
          const item = await dataStore.item(pick.id);
          return {
            data_id: pick.id,
            block_id: pick.block_id,
            name: item.name || "Unnamed Object",
            viewer_object_type: item.viewer_object_type,
            geode_object_type: item.geode_object_type,
          };
        } catch {
          return {
            data_id: pick.id,
            block_id: pick.block_id,
            name: "Unnamed Object",
            viewer_object_type: undefined,
            geode_object_type: undefined,
          };
        }
      }),
    );
    return proposedItems;
  }

  function getIntermediateMenuStyle(): IntermediateMenuStyle {
    return {
      position: "fixed",
      left: `${intermediateMenuX.value}px`,
      top: `${intermediateMenuY.value}px`,
    };
  }

  function selectIntermediateItem(item: ProposedItem | undefined): void {
    if (resolveIntermediate) {
      resolveIntermediate(item);
      resolveIntermediate = undefined;
    }
  }

  function handleIntermediateMenuUpdate(val: boolean): void {
    if (!val && resolveIntermediate) {
      resolveIntermediate(undefined);
      resolveIntermediate = undefined;
    }
  }

  function getViewableIds(): DataId[] {
    // Images are not pickable
    const activeIds = new Set(
      dataStore.items.filter((i: DataItem) => !isImage(i)).map((i: DataItem) => i.data_id),
    );
    const visibleStyleIds = Object.keys(dataStyleStore.styles).filter(
      (styleId) => activeIds.has(styleId) && dataStyleStore.objectVisibility(styleId) === true,
    );

    return visibleStyleIds.filter((styleId) => dataStore.isViewable(styleId));
  }

  function showIntermediateMenu(
    { x, y, containerWidth, containerHeight, containerRect }: GetBlockIdParams,
    itemCount: Count,
  ): void {
    const position = computeMenuPosition({ x, y, containerWidth, containerHeight, itemCount });
    intermediateMenuX.value = containerRect.left + position.x;
    intermediateMenuY.value = containerRect.top + position.y;
    displayIntermediate.value = true;
  }

  async function get_block_id(params: GetBlockIdParams): Promise<BlockIdResult> {
    const ids = getViewableIds();

    const schema = viewer_schemas.opengeodeweb_viewer.viewer.picked_ids;
    const { array_ids, block_id } = await viewerStore.request({
      schema,
      params: { viewer_id: viewerId, x: params.x, y: params.y, ids },
    });

    if (array_ids.length === 0) {
      return { id: undefined, block_id: undefined };
    }

    const pickedList: PickedItem[] = array_ids.map((pickId) => ({ id: pickId, block_id }));

    if (pickedList.length <= 1) {
      return { id: pickedList[0]?.id, block_id: pickedList[0]?.block_id };
    }

    const proposedItems = await fetchProposedItems(pickedList);
    intermediateItems.value = proposedItems;
    showIntermediateMenu(params, proposedItems.length);

    /* eslint-disable-next-line promise/avoid-new */
    return new Promise<BlockIdResult>((resolve) => {
      resolveIntermediate = (chosenResult: ProposedItem | undefined): void => {
        displayIntermediate.value = false;
        if (chosenResult) {
          resolve({ id: chosenResult.data_id, block_id: chosenResult.block_id });
        } else {
          resolve({ id: undefined, block_id: undefined, dismissed: true });
        }
      };
    });
  }

  return {
    displayIntermediate,
    intermediateItems,
    intermediateMenuX,
    intermediateMenuY,
    getIntermediateMenuStyle,
    selectIntermediateItem,
    handleIntermediateMenuUpdate,
    get_block_id,
  };
}

export type { IntermediateMenuStyle, ProposedItem, BlockIdResult };
