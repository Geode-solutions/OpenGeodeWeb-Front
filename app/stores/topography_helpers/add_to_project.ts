import type { ComputedRef, Ref } from "vue";
import type { DataName } from "@ogw_front/types/data";
import type { TopographyLayer } from "./types.js";
import type { TopographyLayers } from "./layer.js";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { consola } from "consola";
import { importItem } from "@ogw_front/utils/import_item";
import { useAddedTopographiesStore } from "./added_topographies.js";
import { useBackStore } from "@ogw_front/stores/back";
import { useBasemapViewer } from "@ogw_front/stores/basemap_helpers/viewer";
import { useDataStore } from "@ogw_front/stores/data";
import { useViewersStore } from "@ogw_front/stores/viewers";

type Surface = TopographyLayer["surface"];

interface AddTopography {
  adding: ComputedRef<boolean>;
  addToProject: () => Promise<void>;
}

// Numbered from the second one, as the objects the user creates
function freeName(name: DataName, taken: ReadonlySet<DataName>): DataName {
  let free = name;
  for (let count = 2; taken.has(free); count += 1) {
    free = `${name} ${count}`;
  }
  return free;
}

// The surface shown becomes a data of the project, as any new object. The layer goes: both would be at the same place
function useAddTopography(
  {
    layer,
    addingId,
    forget,
    leaveViewer,
  }: Pick<TopographyLayers, "addingId" | "forget" | "layer" | "leaveViewer">,
  shownGround: ComputedRef<TopographyLayer | undefined>,
  eye: Ref<boolean>,
  // The layer, when it is still there, follows the view again
  followAgain: () => void,
  // The ground is downloaded again
  showAgain: () => Promise<void>,
): AddTopography {
  const backStore = useBackStore();
  const dataStore = useDataStore();
  const viewersStore = useViewersStore();
  const addedTopographies = useAddedTopographiesStore();
  const { discardMap } = useBasemapViewer();
  const adding = computed(() => addingId.value !== undefined);

  function isLayer({ id }: Surface): boolean {
    return layer.value?.surface.id === id;
  }

  async function keepInBack({ id }: Surface): Promise<boolean> {
    try {
      await backStore.request({
        schema: back_schemas.opengeodeweb_back.basemap.topography_add,
        params: { id },
      });
      return true;
    } catch {
      // Already reported by the request feedback
      return false;
    }
  }

  // Each step whatever the others give. One that fails is not tried again, and the user already knows the first failure
  async function takeOut({ id }: Surface): Promise<void> {
    const removals: Promise<unknown>[] = [viewersStore.removeData(id), dataStore.deleteItem(id)];
    if (dataStore.isRegistered(id)) {
      removals.push(dataStore.deregisterObject(id));
    }
    const fromApp = await Promise.allSettled(removals);
    // Its files last: the viewer no longer reads them
    const fromBack = await Promise.allSettled([
      backStore.request(
        {
          schema: back_schemas.opengeodeweb_back.basemap.delete,
          params: { id, added: true },
        },
        { skip_feedback_error: true, is_silent_error: () => true },
      ),
    ]);
    for (const result of [...fromApp, ...fromBack]) {
      if (result.status === "rejected") {
        consola.warn(`[Topography] ${id} is not wholly taken out of the project:`, result.reason);
      }
    }
  }

  // Whether it is a data of the project. Nothing of it stays there otherwise
  async function becomeData(surface: Surface): Promise<boolean> {
    // Before it is a data: the area must not follow it, even for a moment
    addedTopographies.ids.push(surface.id);
    const name = freeName(surface.name, new Set(dataStore.items.map((item) => item.name)));
    try {
      await importItem({ ...surface, name });
      return true;
    } catch {
      // Already reported by the request feedback
    }
    // Else the project was left meanwhile
    if (addingId.value === surface.id) {
      await takeOut(surface);
    }
    return false;
  }

  // Whether the ground is to be shown again: the layer went, and its surface could not become a data
  async function add(surface: Surface): Promise<boolean> {
    const kept = await keepInBack(surface);
    if (addingId.value !== surface.id) {
      // The project was left meanwhile
      return false;
    }
    if (!kept) {
      if (!isLayer(surface)) {
        // Replaced meanwhile: nothing else would delete it
        await discardMap(surface.id, true);
      }
      return false;
    }
    const wasLayer = isLayer(surface);
    if (wasLayer) {
      eye.value = false;
      forget();
    }
    await leaveViewer(surface.id);
    if (addingId.value !== surface.id) {
      // The project was left meanwhile
      return false;
    }
    const isData = await becomeData(surface);
    return wasLayer && !isData;
  }

  async function addToProject(): Promise<void> {
    const surface = shownGround.value?.surface;
    if (surface === undefined || adding.value) {
      return;
    }
    addingId.value = surface.id;
    const isGroundLost = await add(surface);
    if (addingId.value !== surface.id) {
      return;
    }
    addingId.value = undefined;
    followAgain();
    // Unless the user did it meanwhile
    if (isGroundLost && !eye.value) {
      await showAgain();
    }
  }

  return { adding, addToProject };
}

export { useAddTopography };
