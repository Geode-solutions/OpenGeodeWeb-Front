import type { DataIdentified, TreeNodeId } from "@ogw_front/types/identifiers";
import type { MenuItemIndex, Pixels } from "@ogw_front/types/ui";
import type { MenuObjectType, MenuViewerObjectType } from "./menu_helpers/types.js";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { FeatureId } from "@ogw_front/types/features";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface MenuMetaData extends Partial<DataIdentified> {
  viewer_object_type?: MenuViewerObjectType;
  geode_object_type?: MenuObjectType;
  targetIds?: DataId[];
  [key: string]: unknown;
}

interface OpenMenuOptions {
  readonly viewer_id: ViewerId;
  readonly id: TreeNodeId;
  readonly x: Coordinate | undefined;
  readonly y: Coordinate | undefined;
  readonly width: Pixels;
  readonly height: Pixels;
  readonly top: Pixels;
  readonly left: Pixels;
  readonly meta_data: MenuMetaData | undefined;
  // The setting to show, behind one of its buttons
  readonly feature?: FeatureId;
}

interface SceneMenuRequest {
  readonly viewer_id: ViewerId;
  readonly feature: FeatureId;
}

const MENU_RADIUS = 80;
// Same gap between neighbour items as a 4-item object menu (3 items, no center button)
const VIEWER_MENU_RADIUS = 65;
// A menu does not follow the user to another page
function closeOnNavigation(isOpen: () => boolean, closeMenu: () => void): void {
  const router = useRouter();
  watch(
    () => router.currentRoute.value.path,
    () => {
      if (isOpen()) {
        closeMenu();
      }
    },
  );
}

export const useMenuStore = defineStore("menu", () => {
  const display_menu = ref(false);
  // The viewer the menu is open for: only its own viewer UI shows it
  const current_viewer_id = ref<ViewerId | undefined>(undefined);
  const current_id = ref<TreeNodeId | undefined>(undefined);
  const menuX = ref(0);
  const menuY = ref(0);
  const containerWidth = ref(window.innerWidth);
  const containerHeight = ref(window.innerHeight);
  const containerTop = ref(0);
  const containerLeft = ref(0);
  const active_item_index = ref<MenuItemIndex | undefined>(undefined);
  const current_meta_data = ref<MenuMetaData>({});
  const current_feature = ref<FeatureId | undefined>(undefined);
  // The menu of the scene without a right click, such as from a search: its viewer opens it once it is on the page
  const scene_menu_request = shallowRef<SceneMenuRequest | undefined>(undefined);
  const menuRadius = computed(() =>
    current_meta_data.value.viewer_object_type === "scene" ? VIEWER_MENU_RADIUS : MENU_RADIUS,
  );

  function closeMenu(): void {
    active_item_index.value = undefined;
    current_viewer_id.value = undefined;
    current_id.value = undefined;
    current_meta_data.value = {};
    current_feature.value = undefined;
    menuX.value = 0;
    menuY.value = 0;
    display_menu.value = false;
  }

  function openMenu(options: OpenMenuOptions): void {
    const { viewer_id, id, x, y, width, height, top, left, meta_data, feature } = options;
    closeMenu();
    current_viewer_id.value = viewer_id;
    current_id.value = id;
    current_meta_data.value = meta_data ?? {};
    current_feature.value = feature;

    if (x !== undefined && y !== undefined) {
      menuX.value = x;
      menuY.value = y;
    }

    containerWidth.value = width;
    containerHeight.value = height;
    containerTop.value = top;
    containerLeft.value = left;

    display_menu.value = true;
  }

  function setMenuPosition(x: Coordinate, y: Coordinate): void {
    menuX.value = x;
    menuY.value = y;
  }

  function toggleItemOptions(index: MenuItemIndex): void {
    if (active_item_index.value === index) {
      active_item_index.value = undefined;
    } else {
      active_item_index.value = index;
    }
  }

  closeOnNavigation(() => display_menu.value || active_item_index.value !== null, closeMenu);

  return {
    display_menu,
    current_viewer_id,
    current_id,
    current_meta_data,
    current_feature,
    scene_menu_request,
    menuX,
    menuY,
    containerWidth,
    containerHeight,
    containerTop,
    containerLeft,
    active_item_index,
    menuRadius,
    closeMenu,
    openMenu,
    setMenuPosition,
    toggleItemOptions,
  };
});

export type { MenuMetaData };
export type { MenuViewerObjectType } from "./menu_helpers/types.js";
