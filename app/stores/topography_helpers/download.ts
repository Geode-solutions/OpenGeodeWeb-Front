import type { TopographyProvider, TopographyRequest } from "./types.js";
import { type Unanswered, useUnanswered } from "./unanswered.js";
import back_schemas, {
  type BasemapTopographyResponse,
} from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { Ratio } from "@ogw_front/types/geometry";
import type { Route } from "@ogw_front/types/server";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

// Over this share without height, the user is told
const MISSING_TO_TELL = 0.1;
const PERCENT = 100;

const { topography, topography_providers } = back_schemas.opengeodeweb_back.basemap;

// Asked once a request failed: whether the user is not told
type IsSilent = (error: unknown) => boolean;

interface TopographyDownload {
  // The providers of the area, without any outside request
  listProviders: (
    asked: TopographyRequest,
    isSilent?: IsSilent,
  ) => Promise<readonly TopographyProvider[]>;
  download: (
    asked: TopographyRequest,
    providers: readonly TopographyProvider[],
    isSilent?: IsSilent,
  ) => Promise<BasemapTopographyResponse>;
  // Of the last download
  unanswered: Unanswered;
  // No provider covers the area
  tellNoHeights: () => void;
  // The holes of a surface just shown, when they are large
  tellMissing: (missing: Ratio) => void;
}

function neverSilent(): boolean {
  return false;
}

// The failure is told here, and not by the request itself
async function tellFailure<Answer>(
  route: Route,
  answer: Promise<Answer>,
  isSilent: IsSilent,
): Promise<Answer> {
  try {
    return await answer;
  } catch (error) {
    if (!isSilent(error)) {
      reportError(route, error);
    }
    throw error;
  }
}

// The stores are taken once: a call still running after a project reset reaches its own stores
function useTopographyDownload(): TopographyDownload {
  const backStore = useBackStore();
  const feedbackStore = useFeedbackStore();
  const { $i18n } = useNuxtApp();

  async function listProviders(
    asked: TopographyRequest,
    isSilent: IsSilent = neverSilent,
  ): Promise<readonly TopographyProvider[]> {
    const answer = backStore.request(
      { schema: topography_providers, params: asked },
      { skip_feedback_error: true, is_silent_error: isSilent },
    );
    const { providers } = await tellFailure(topography_providers.$id, answer, isSilent);
    return providers;
  }

  async function download(
    asked: TopographyRequest,
    providers: readonly TopographyProvider[],
    isSilent: IsSilent = neverSilent,
  ): Promise<BasemapTopographyResponse> {
    const params = { ...asked, sources: providers.map(({ id }) => id) };
    const answer = backStore.request(
      { schema: topography, params },
      { skip_feedback_error: true, is_silent_error: isSilent },
    );
    const surface = await tellFailure(topography.$id, answer, isSilent);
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

  return { listProviders, download, unanswered: useUnanswered(), tellNoHeights, tellMissing };
}

export type { TopographyDownload };
export { useTopographyDownload };
