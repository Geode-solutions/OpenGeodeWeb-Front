import { type ViewerId, useViewersStore } from "@ogw_front/stores/viewers";

// No viewer is listed while the viewers are closed or not opened yet, and for a short while when a project is
// Imported or reset: naming one (such as viewer_1) would create the stores of a viewer that does not exist
function noViewerError(): Error {
  return new Error("No viewer is open");
}

// An app action that names no viewer changes the view of every viewer
function viewerIds(): ViewerId[] {
  return useViewersStore().viewerIdList;
}

// An app action that names no viewer reads the first one: every viewer shows the same data. It is undefined while
// No viewer is open
function firstViewerId(): ViewerId | undefined {
  const [first] = viewerIds();
  return first;
}

// For the actions that answer from a viewer: with no viewer they have nothing to answer
function requireFirstViewerId(): ViewerId {
  const first = firstViewerId();
  if (first === undefined) {
    throw noViewerError();
  }
  return first;
}

// Runs the action in the first viewer, then in the others: a failing action stops before the others change
async function runInViewers<Result>(
  [firstId, ...otherIds]: [ViewerId, ...ViewerId[]],
  run: (viewerId: ViewerId) => Promise<Result>,
): Promise<Result> {
  const result = await run(firstId);
  await Promise.all(
    otherIds.map(async (viewerId) => {
      await run(viewerId);
    }),
  );
  return result;
}

// With no viewer there is nothing to apply the action to: it does nothing, so that a back-end event that comes
// While the viewers are listed again does not fail
async function inEveryViewer<Result>(
  run: (viewerId: ViewerId) => Promise<Result>,
): Promise<Result | undefined> {
  const [firstId, ...otherIds] = viewerIds();
  if (firstId === undefined) {
    return undefined;
  }
  const result = await runInViewers([firstId, ...otherIds], run);
  return result;
}

// For the actions that answer with the result of a viewer: with no viewer they have nothing to answer
async function requireInEveryViewer<Result>(
  run: (viewerId: ViewerId) => Promise<Result>,
): Promise<Result> {
  const [firstId, ...otherIds] = viewerIds();
  if (firstId === undefined) {
    throw noViewerError();
  }
  const result = await runInViewers([firstId, ...otherIds], run);
  return result;
}

export { firstViewerId, inEveryViewer, requireFirstViewerId, requireInEveryViewer, viewerIds };
