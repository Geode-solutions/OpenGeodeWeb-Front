// Third party imports
import { type Mock, vi } from "vitest";
import { computed, createApp } from "vue";

// Local imports
import { BATCH_GROUP_KEY, useBatchStyle } from "@ogw_front/composables/batch_style";

type StyleAction = (id: string) => Promise<unknown>;

// The batch style of a component whose group holds `targetIds`
function batchStyleIn(targetIds: string[]): ReturnType<typeof useBatchStyle> {
  const app = createApp({});
  app.provide(
    BATCH_GROUP_KEY,
    computed(() => targetIds),
  );
  return app.runWithContext(() => useBatchStyle("viewer_1"));
}

function styleAction(): Mock<StyleAction> {
  return vi.fn<StyleAction>().mockResolvedValue(undefined);
}

function styledIds(action: Mock<StyleAction>): string[] {
  return action.mock.calls.map(([styledId]) => styledId).toSorted();
}

export { batchStyleIn, styleAction, styledIds };
export type { StyleAction };
