import { type MenuMetaData, useMenuStore } from "@ogw_front/stores/menu";
import type { ModelComponentMenuPayload, TreeMenuPayload } from "@ogw_front/utils/treeview";
import type { Ref, ShallowRef } from "vue";
import type { TreeNodeId, ViewerId } from "@ogw_front/types/identifiers";
import { getMenuItems, isModelComponentMenuType } from "@ogw_front/stores/menu_helpers/menus_data";
import { BASEMAP_GROUP_ID } from "@ogw_front/utils/basemap_tree";
import type { BlockIdResult } from "@ogw_front/composables/use_overlapping_picker";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { FeatureId } from "@ogw_front/types/features";
import type { ModelComponentMenuType } from "@ogw_front/stores/menu_helpers/types";
import type { Pixels } from "@ogw_front/types/ui";
import { isModel } from "@ogw_front/utils/viewer_object_type";
import { useDataStore } from "@ogw_front/stores/data";
import { useElementSize } from "@vueuse/core";

interface ViewerUIExposed {
  get_block_id: (x: Coordinate, y: Coordinate) => Promise<BlockIdResult>;
}

interface MenuTarget {
  id: TreeNodeId;
  meta_data: MenuMetaData;
  feature?: FeatureId;
}

type MenuPosition = Pick<MouseEvent, "clientX" | "clientY">;

const SCENE_MENU_TARGET: MenuTarget = {
  id: "scene",
  meta_data: { viewer_object_type: "scene", geode_object_type: "scene" },
};

// The mesh type of a component, or of a component type row: its own id, else (a collection) its first component's
async function modelComponentMenuType(
  dataStore: ReturnType<typeof useDataStore>,
  payload: ModelComponentMenuPayload,
): Promise<ModelComponentMenuType | undefined> {
  if (isModelComponentMenuType(payload.modelComponentType)) {
    return payload.modelComponentType;
  }
  const componentId =
    payload.context_type === "model_component" ? payload.itemId : payload.targetComponentIds?.[0];
  if (componentId === undefined) {
    return undefined;
  }
  const type = await dataStore.meshComponentType(payload.modelId, componentId);
  return isModelComponentMenuType(type) ? type : undefined;
}

async function treeMenuTarget(
  dataStore: ReturnType<typeof useDataStore>,
  payload: TreeMenuPayload,
): Promise<MenuTarget | undefined> {
  if (payload.context_type === "basemap") {
    return {
      id: payload.itemId,
      meta_data: {
        viewer_object_type: "basemap",
        geode_object_type: payload.itemId === BASEMAP_GROUP_ID ? "Basemap" : "Map",
      },
    };
  }
  if (payload.context_type === "topography") {
    return {
      id: payload.itemId,
      meta_data: { viewer_object_type: "topography", geode_object_type: "Topography" },
    };
  }
  if (payload.context_type === "geode_object_type") {
    const [referenceId] = payload.targetIds;
    if (referenceId === undefined) {
      return undefined;
    }
    const referenceItem = await dataStore.item(referenceId);
    return { id: referenceId, meta_data: { ...referenceItem, targetIds: payload.targetIds } };
  }
  if (payload.context_type === "model_component") {
    return {
      id: payload.itemId,
      meta_data: {
        viewer_object_type: "model_component",
        geode_object_type: await modelComponentMenuType(dataStore, payload),
        modelId: payload.modelId,
        pickedComponentId: payload.itemId,
      },
    };
  }
  if (payload.context_type === "model_component_type") {
    return {
      id: payload.itemId,
      meta_data: {
        viewer_object_type: "model_component_type",
        geode_object_type: await modelComponentMenuType(dataStore, payload),
        modelId: payload.modelId,
        modelComponentType: payload.modelComponentType,
        targetComponentIds: payload.targetComponentIds,
      },
    };
  }
  return { id: payload.itemId, meta_data: { ...(await dataStore.item(payload.itemId)) } };
}

async function viewerMenuTarget(
  dataStore: ReturnType<typeof useDataStore>,
  pickedId: DataId,
  block_id: BlockIdResult["block_id"],
): Promise<MenuTarget> {
  const item = await dataStore.item(pickedId);
  const meta_data: MenuMetaData = { ...item };
  if (isModel(item) && block_id !== undefined) {
    const component = await dataStore.getComponentByBlockId(pickedId, block_id);
    if (component) {
      meta_data.pickedComponentId = component.geode_id;
    }
  }
  return { id: pickedId, meta_data };
}

export function useViewerContextMenu(
  container: Readonly<Ref<HTMLElement | null | undefined>>,
  viewerUI: Readonly<ShallowRef<ViewerUIExposed | null>>,
  viewerId: ViewerId,
): {
  containerWidth: Ref<Pixels>;
  containerHeight: Ref<Pixels>;
  openTreeMenu: (payload: TreeMenuPayload) => Promise<void>;
  openViewerMenu: (event: MouseEvent) => Promise<void>;
} {
  const menuStore = useMenuStore();
  const dataStore = useDataStore();
  const { width: containerWidth, height: containerHeight } = useElementSize(container);

  // An entry without menu items opens no menu, and closes the one open
  function openMenuAt(position: MenuPosition, element: HTMLElement, target: MenuTarget): void {
    const { viewer_object_type, geode_object_type } = target.meta_data;
    if (getMenuItems(viewer_object_type, geode_object_type).length === 0) {
      menuStore.closeMenu();
      return;
    }
    const rect = element.getBoundingClientRect();
    menuStore.openMenu({
      viewer_id: viewerId,
      id: target.id,
      x: position.clientX - rect.left,
      y: position.clientY - rect.top,
      width: containerWidth.value,
      height: containerHeight.value,
      top: rect.top,
      left: rect.left,
      meta_data: target.meta_data,
      feature: target.feature,
    });
  }

  // In the middle of the viewer, once it has its size
  watch(
    () => [menuStore.scene_menu_request, container.value, containerWidth.value] as const,
    ([request, element, width]) => {
      if (request?.viewer_id !== viewerId || !element || width === 0) {
        return;
      }
      menuStore.scene_menu_request = undefined;
      const { left, top, height } = element.getBoundingClientRect();
      openMenuAt({ clientX: left + width / 2, clientY: top + height / 2 }, element, {
        ...SCENE_MENU_TARGET,
        feature: request.feature,
      });
    },
    { immediate: true },
  );

  async function openTreeMenu(payload: TreeMenuPayload): Promise<void> {
    const element = container.value;
    const target = await treeMenuTarget(dataStore, payload);
    if (element && target) {
      openMenuAt(payload.event, element, target);
    }
  }

  async function openViewerMenu(event: MouseEvent): Promise<void> {
    const element = container.value;
    const viewerComponent = viewerUI.value;
    if (!element || !viewerComponent) {
      return;
    }
    const rect = element.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const yPicking = containerHeight.value - (event.clientY - rect.top);
    const { id: pickedId, block_id, dismissed } = await viewerComponent.get_block_id(x, yPicking);
    if (pickedId === undefined) {
      if (dismissed !== true) {
        openMenuAt(event, element, SCENE_MENU_TARGET);
      }
      return;
    }
    openMenuAt(event, element, await viewerMenuTarget(dataStore, pickedId, block_id));
  }

  return { containerWidth, containerHeight, openTreeMenu, openViewerMenu };
}
