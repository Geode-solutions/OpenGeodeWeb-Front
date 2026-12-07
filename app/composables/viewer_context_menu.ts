import { type MenuMetaData, useMenuStore } from "@ogw_front/stores/menu";
import type { ModelComponentMenuPayload, TreeMenuPayload } from "@ogw_front/utils/treeview";
import type { Ref, ShallowRef } from "vue";
import { getMenuItems, isModelComponentMenuType } from "@ogw_front/stores/menu_helpers/menus_data";
import { BASEMAP_GROUP_ID } from "@ogw_front/utils/basemap_tree";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ModelComponentMenuType } from "@ogw_front/stores/menu_helpers/types";
import type { Pixels } from "@ogw_front/types/ui";
import type { TreeNodeId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerIdResult } from "@ogw_front/composables/use_overlapping_picker";
import { isModel } from "@ogw_front/utils/viewer_object_type";
import { useDataStore } from "@ogw_front/stores/data";
import { useElementSize } from "@vueuse/core";

interface ViewerUIExposed {
  get_viewer_id: (x: Coordinate, y: Coordinate) => Promise<ViewerIdResult>;
}

interface MenuTarget {
  id: TreeNodeId;
  meta_data: MenuMetaData;
}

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
  viewer_id: ViewerId | undefined,
): Promise<MenuTarget> {
  const item = await dataStore.item(pickedId);
  const meta_data: MenuMetaData = { ...item };
  if (isModel(item) && viewer_id !== undefined) {
    const component = await dataStore.getComponentByViewerId(pickedId, viewer_id);
    if (component) {
      meta_data.pickedComponentId = component.geode_id;
    }
  }
  return { id: pickedId, meta_data };
}

export function useViewerContextMenu(
  container: Readonly<ShallowRef<HTMLElement | null>>,
  viewerUI: Readonly<ShallowRef<ViewerUIExposed | null>>,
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
  function openMenuAt(event: MouseEvent, element: HTMLElement, target: MenuTarget): void {
    const { viewer_object_type, geode_object_type } = target.meta_data;
    if (getMenuItems(viewer_object_type, geode_object_type).length === 0) {
      menuStore.closeMenu();
      return;
    }
    const rect = element.getBoundingClientRect();
    menuStore.openMenu({
      id: target.id,
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      width: containerWidth.value,
      height: containerHeight.value,
      top: rect.top,
      left: rect.left,
      meta_data: target.meta_data,
    });
  }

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
    const { id: pickedId, viewer_id, dismissed } = await viewerComponent.get_viewer_id(x, yPicking);
    if (pickedId === undefined) {
      if (dismissed !== true) {
        openMenuAt(event, element, SCENE_MENU_TARGET);
      }
      return;
    }
    openMenuAt(event, element, await viewerMenuTarget(dataStore, pickedId, viewer_id));
  }

  return { containerWidth, containerHeight, openTreeMenu, openViewerMenu };
}
