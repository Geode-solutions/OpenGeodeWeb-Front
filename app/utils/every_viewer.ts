import { type ViewerId, useViewersStore } from "@ogw_front/stores/viewers";
import { INITIAL_VIEWER_ID } from "@ogw_internal/stores/viewers/types";

// An app action that names no viewer reads the first one: every viewer shows the same data
function firstViewerId(): ViewerId {
  return useViewersStore().viewers[0]?.id ?? INITIAL_VIEWER_ID;
}

// An app action that names no viewer and changes the view applies to every viewer
function viewerIds(): ViewerId[] {
  const ids = useViewersStore().viewers.map(({ id }) => id);
  if (ids.length === 0) {
    return [INITIAL_VIEWER_ID];
  }
  return ids;
}

// Runs the action in the first viewer, then in the others: a failing action stops before the others change
async function inEveryViewer<Result>(
  run: (viewerId: ViewerId) => Promise<Result>,
): Promise<Result> {
  const [firstId = INITIAL_VIEWER_ID, ...otherIds] = viewerIds();
  const result = await run(firstId);
  await Promise.all(
    otherIds.map(async (viewerId) => {
      await run(viewerId);
    }),
  );
  return result;
}

export { firstViewerId, inEveryViewer, viewerIds };
