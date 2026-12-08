import { type InjectionKey, inject, provide } from "vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

const VIEWER_ID_KEY: InjectionKey<ViewerId> = Symbol("viewer_id");

function provideViewerId(viewerId: ViewerId): void {
  provide(VIEWER_ID_KEY, viewerId);
}

function useViewerId(): ViewerId {
  const viewerId = inject(VIEWER_ID_KEY, undefined);
  if (viewerId === undefined) {
    throw new Error("useViewerId called outside a ViewerView");
  }
  return viewerId;
}

export { VIEWER_ID_KEY, provideViewerId, useViewerId };
