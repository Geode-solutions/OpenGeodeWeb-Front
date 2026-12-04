import { type ViewerId, useViewersStore } from "@ogw_front/stores/viewers";

// No viewer is listed while the viewers are closed or not opened yet: naming one (such as viewer_1) would create the
// Stores of a viewer that does not exist
function noViewerError(): Error {
  return new Error("No viewer is open");
}

// An app action that names no viewer changes the view of every viewer
function viewerIds(): ViewerId[] {
  return useViewersStore().viewers.map(({ id }) => id);
}

// An app action that names no viewer reads the first one: every viewer shows the same data
function firstViewerId(): ViewerId {
  const [first] = viewerIds();
  if (first === undefined) {
    throw noViewerError();
  }
  return first;
}

// Runs the action in the first viewer, then in the others: a failing action stops before the others change
async function inEveryViewer<Result>(
  run: (viewerId: ViewerId) => Promise<Result>,
): Promise<Result> {
  const [firstId, ...otherIds] = viewerIds();
  if (firstId === undefined) {
    throw noViewerError();
  }
  const result = await run(firstId);
  await Promise.all(
    otherIds.map(async (viewerId) => {
      await run(viewerId);
    }),
  );
  return result;
}

export { firstViewerId, inEveryViewer, viewerIds };
