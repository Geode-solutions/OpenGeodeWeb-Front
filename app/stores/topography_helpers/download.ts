import type { TopographyProvider, TopographyRequest } from "./types.js";
import back_schemas, {
  type BasemapTopographyResponse,
} from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { Ratio } from "@ogw_front/types/geometry";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

// Over this share without height, the user is told
const MISSING_TO_TELL = 0.1;
const PERCENT = 100;

const { topography, topography_providers } = back_schemas.opengeodeweb_back.basemap;

interface TopographyDownload {
  // The providers of the area, without any outside request
  listProviders: (asked: TopographyRequest) => Promise<readonly TopographyProvider[]>;
  download: (
    asked: TopographyRequest,
    providers: readonly TopographyProvider[],
  ) => Promise<BasemapTopographyResponse>;
  // No provider covers the area
  tellNoHeights: () => void;
  // The holes of a surface just shown, when they are large
  tellMissing: (missing: Ratio) => void;
}

// The stores are taken once: a call still running after a project reset reaches its own stores
function useTopographyDownload(): TopographyDownload {
  const backStore = useBackStore();
  const feedbackStore = useFeedbackStore();
  const { $i18n } = useNuxtApp();

  async function listProviders(asked: TopographyRequest): Promise<readonly TopographyProvider[]> {
    const { providers } = await backStore.request({ schema: topography_providers, params: asked });
    return providers;
  }

  async function download(
    asked: TopographyRequest,
    providers: readonly TopographyProvider[],
  ): Promise<BasemapTopographyResponse> {
    const surface = await backStore.request({
      schema: topography,
      params: { ...asked, sources: providers.map(({ id }) => id) },
    });
    return surface;
  }

  function tellNoHeights(): void {
    feedbackStore.add_warning($i18n.t("onlineData.noHeights"));
  }

  function tellMissing(missing: Ratio): void {
    if (missing > MISSING_TO_TELL) {
      const percent = Math.round(missing * PERCENT);
      feedbackStore.add_warning($i18n.t("onlineData.missingHeights", { percent }));
    }
  }

  return { listProviders, download, tellNoHeights, tellMissing };
}

export type { TopographyDownload };
export { useTopographyDownload };
