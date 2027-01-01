import type { ComputedRef, Ref } from "vue";
import type { DataName } from "@ogw_front/types/data";
import type { TopographyLayer } from "./types.js";
import type { TopographyLayers } from "./layer.js";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { importItem } from "@ogw_front/utils/import_item";
import { useAddedTopographiesStore } from "./added_topographies.js";
import { useBackStore } from "@ogw_front/stores/back";
import { useBasemapViewer } from "@ogw_front/stores/basemap_helpers/viewer";
import { useDataStore } from "@ogw_front/stores/data";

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
): AddTopography {
  const backStore = useBackStore();
  const dataStore = useDataStore();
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

  async function add(surface: Surface): Promise<void> {
    const kept = await keepInBack(surface);
    if (addingId.value !== surface.id) {
      // The project was left meanwhile
      return;
    }
    if (!kept) {
      if (!isLayer(surface)) {
        // Replaced meanwhile: nothing else would delete it
        await discardMap(surface.id, true);
      }
      return;
    }
    if (isLayer(surface)) {
      eye.value = false;
      forget();
    }
    await leaveViewer(surface.id);
    if (addingId.value !== surface.id) {
      // The project was left meanwhile
      return;
    }
    // Before it is a data: the area must not follow it, even for a moment
    addedTopographies.ids.push(surface.id);
    const name = freeName(surface.name, new Set(dataStore.items.map((item) => item.name)));
    await importItem({ ...surface, name });
  }

  async function addToProject(): Promise<void> {
    const surface = shownGround.value?.surface;
    if (surface === undefined || adding.value) {
      return;
    }
    addingId.value = surface.id;
    try {
      await add(surface);
    } catch {
      // Already reported by the request feedback
    }
    if (addingId.value === surface.id) {
      addingId.value = undefined;
      followAgain();
    }
  }

  return { adding, addToProject };
}

export { useAddTopography };
