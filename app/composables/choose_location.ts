import type { ChosenArea, GeographicArea } from "@ogw_front/stores/crs_helpers/chosen_area";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { ComputedRef } from "vue";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { focusCameraOnMap } from "@ogw_internal/stores/hybrid_viewer/camera_map";
import { readBasemapOption } from "@ogw_front/utils/basemap_option";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { toErrorResponse } from "@ogw_shared/utils/error_response";
import { useBackStore } from "@ogw_front/stores/back";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useViewersStore } from "@ogw_front/stores/viewers";

const BAD_REQUEST = 400;
const schema = back_schemas.opengeodeweb_back.crs.area;

// Each choice of a place or of a CRS gets a number: an answer coming after a newer one is ignored
let lastChoice = 0;

function startChoice(): () => boolean {
  lastChoice += 1;
  const choice = lastChoice;
  return () => choice === lastChoice;
}

// The place still being chosen is given up: its dialog is closed, or it belongs to the previous project
function ignorePendingChoice(): void {
  lastChoice += 1;
}

function hasGeoreferencedData(): boolean {
  return useCrsStore().crsItems.some((item) => item.crs !== undefined);
}

// Keeps the area with the project CRS, and shows it in every viewer
function showArea(chosen: ChosenArea): void {
  useCrsStore().setChosenArea(chosen);
  for (const viewerId of useViewersStore().viewerIdList) {
    focusCameraOnMap(viewerId, chosen.bounds);
  }
}

// The back picks the CRS of the area. A failed request changes nothing, nor does an answer coming
// After a data with a CRS: the project is then in the one of its data
async function chooseLocation(area: GeographicArea): Promise<void> {
  const isLatest = startChoice();
  const { crs, bounds } = await useBackStore().request({ schema, params: { area } });
  if (isLatest() && !hasGeoreferencedData()) {
    showArea({ area, crs, bounds, automatic: true });
    useBasemapStore().showMaps();
  }
}

// The chosen area follows the project to the CRS picked by the user, to keep its map at the same
// Place. An area the CRS cannot represent is forgotten: the CRS is changed anyway, without an error.
// Returns false once a newer choice replaced this one: the project must not take the CRS
async function moveChosenArea(crs: CRS, isLatest: () => boolean): Promise<boolean> {
  const crsStore = useCrsStore();
  const { chosenArea } = crsStore;
  if (chosenArea === undefined) {
    return true;
  }
  if (hasGeoreferencedData()) {
    // The map lies under the data: only the CRS is no longer the automatic one
    crsStore.chosenArea = { ...chosenArea, automatic: false };
    return true;
  }
  const { area } = chosenArea;
  try {
    const response = await useBackStore().request(
      { schema, params: { area, crs } },
      { skip_feedback_error: true },
    );
    if (isLatest()) {
      showArea({ area, crs: response.crs, bounds: response.bounds, automatic: false });
    }
  } catch (error) {
    if (!isLatest()) {
      return false;
    }
    if (toErrorResponse(error).code !== BAD_REQUEST) {
      reportError(schema.$id, error);
      throw error;
    }
    crsStore.chosenArea = undefined;
  }
  return isLatest();
}

interface ChooseLocation {
  // Only in an app with the basemap, and before a data brings its CRS: the place would override it
  canChooseLocation: ComputedRef<boolean>;
  chooseLocation: typeof chooseLocation;
}

function useChooseLocation(): ChooseLocation {
  const appConfig = useAppConfig();
  const canChooseLocation = computed(() => readBasemapOption(appConfig) && !hasGeoreferencedData());
  return { canChooseLocation, chooseLocation };
}

export { ignorePendingChoice, moveChosenArea, startChoice, useChooseLocation };
