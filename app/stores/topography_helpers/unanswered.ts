import type { Ref } from "vue";
import type { Tooltip } from "@ogw_front/types/ui";
import type { TopographyProvider } from "./types.js";
import { toErrorResponse } from "@ogw_shared/utils/error_response";

// What the back answers when no provider has enough heights, and at least one did not answer
const BAD_GATEWAY = 502;
const NOT_FOUND = 404;

type Asked = readonly Pick<TopographyProvider, "id" | "name">[];

interface Unanswered {
  // The providers that did not answer the last download: the ground may be coarser, or have holes, because of them
  hint: Ref<Tooltip | undefined>;
  // A surface came, maybe without some of the providers
  answered: (asked: Asked, failedSources: readonly string[]) => void;
  failed: (asked: Asked, error: unknown) => void;
  forget: () => void;
}

function useUnanswered(): Unanswered {
  const { $i18n } = useNuxtApp();
  const hint = ref<Tooltip | undefined>(undefined);

  function forget(): void {
    hint.value = undefined;
  }

  function tell(missing: Asked): void {
    const providers = missing.map(({ name }) => name).join(", ");
    hint.value = $i18n.t("onlineData.unanswered", { providers });
  }

  return {
    hint,
    answered: (asked, failedSources): void => {
      const missing = asked.filter(({ id }) => failedSources.includes(id));
      if (missing.length === 0) {
        forget();
        return;
      }
      tell(missing);
    },
    failed: (asked, error): void => {
      const { code } = toErrorResponse(error);
      if (code === NOT_FOUND) {
        // They all answered, without any heights there
        forget();
      }
      if (code !== BAD_GATEWAY) {
        return;
      }
      if (asked.length === 1) {
        tell(asked);
        return;
      }
      // The back does not tell which ones
      hint.value = $i18n.t("onlineData.someUnanswered");
    },
    forget,
  };
}

export type { Unanswered };
export { useUnanswered };
