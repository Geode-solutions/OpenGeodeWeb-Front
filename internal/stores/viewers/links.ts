import type { ViewerId, ViewerLink } from "./types";

// A link joins viewers directly, two by two; the camera follows every viewer reachable through links
function isDirectlyLinked(
  links: readonly ViewerLink[],
  viewerId: ViewerId,
  otherId: ViewerId,
): boolean {
  return links.some(
    (link) => link.viewerIds.includes(viewerId) && link.viewerIds.includes(otherId),
  );
}

// The other viewers linked to a viewer, directly or through other viewers: they share its camera
function linkedViewers(links: readonly ViewerLink[], viewerId: ViewerId): ViewerId[] {
  const reached = new Set<ViewerId>([viewerId]);
  const queue: ViewerId[] = [viewerId];
  for (let current = queue.shift(); current !== undefined; current = queue.shift()) {
    for (const link of links) {
      if (!link.viewerIds.includes(current)) {
        continue;
      }
      for (const linkedId of link.viewerIds) {
        if (!reached.has(linkedId)) {
          reached.add(linkedId);
          queue.push(linkedId);
        }
      }
    }
  }
  reached.delete(viewerId);
  return [...reached];
}

// A viewer that synced, left and syncs again would give its link the id of a link still open
function freeLinkId(links: readonly ViewerLink[], viewerId: ViewerId): string {
  const base = `link_${viewerId.replace("viewer_", "")}`;
  let id = base;
  let suffix = 2;
  while (links.some((link) => link.id === id)) {
    id = `${base}_${suffix}`;
    suffix += 1;
  }
  return id;
}

// A direct link between two viewers: never duplicated
function joinLink(links: readonly ViewerLink[], sourceId: ViewerId, newId: ViewerId): ViewerLink[] {
  if (isDirectlyLinked(links, sourceId, newId)) {
    return [...links];
  }
  return [...links, { id: freeLinkId(links, newId), viewerIds: [sourceId, newId] }];
}

// Every link a viewer takes part in goes: a link left with a single viewer links nothing anymore
function leaveLinks(links: readonly ViewerLink[], viewerId: ViewerId): ViewerLink[] {
  return links
    .map((link) => ({
      ...link,
      viewerIds: link.viewerIds.filter((id) => id !== viewerId),
    }))
    .filter((link) => link.viewerIds.length > 1);
}

// Only the direct link between two viewers goes: a link of more viewers keeps its other pairs
function cutLink(
  links: readonly ViewerLink[],
  viewerId: ViewerId,
  otherId: ViewerId,
): ViewerLink[] {
  return links.flatMap((link) => {
    if (!link.viewerIds.includes(viewerId) || !link.viewerIds.includes(otherId)) {
      return [link];
    }
    const pairs: ViewerLink[] = [];
    for (const [index, first] of link.viewerIds.entries()) {
      for (const second of link.viewerIds.slice(index + 1)) {
        const isCut =
          (first === viewerId && second === otherId) || (first === otherId && second === viewerId);
        if (!isCut) {
          pairs.push({ id: `${link.id}_${first}_${second}`, viewerIds: [first, second] });
        }
      }
    }
    return pairs;
  });
}

// The viewers that share one camera form a group: its rank gives its color, -1 when the viewer is not synced
// The first viewer of each sync group, in the order of the viewers
function syncGroupLeaders(
  links: readonly ViewerLink[],
  viewerIds: readonly ViewerId[],
): ViewerId[] {
  const leaders: ViewerId[] = [];
  for (const id of viewerIds) {
    const group = linkedViewers(links, id);
    if (group.length > 0 && !group.some((member) => leaders.includes(member))) {
      leaders.push(id);
    }
  }
  return leaders;
}

function syncGroupIndex(
  links: readonly ViewerLink[],
  viewerIds: readonly ViewerId[],
  viewerId: ViewerId,
): number {
  const leaders = syncGroupLeaders(links, viewerIds);
  return leaders.findIndex(
    (leader) => leader === viewerId || linkedViewers(links, leader).includes(viewerId),
  );
}

// Every viewer shares one camera: each pair is linked, so that every bridge between viewers shows it
// The viewers side by side in the layout of ViewersLayout, by index: a bridge sits between each pair. With three
// Viewers the bottom one neighbours both top ones; with four the diagonals are not neighbours
const NEIGHBOUR_PAIRS: Record<number, [number, number][]> = {
  2: [[0, 1]],
  3: [
    [0, 1],
    [0, 2],
    [1, 2],
  ],
  4: [
    [0, 1],
    [2, 3],
    [0, 2],
    [1, 3],
  ],
};

function neighbourPairs(count: number): [number, number][] {
  return NEIGHBOUR_PAIRS[count] ?? [];
}

// Every viewer shares one camera through the links of neighbours only: each link has a bridge to cut it
function syncEveryViewer(
  links: readonly ViewerLink[],
  viewerIds: readonly ViewerId[],
): ViewerLink[] {
  let synced: ViewerLink[] = [...links];
  for (const [first, second] of neighbourPairs(viewerIds.length)) {
    const firstId = viewerIds[first];
    const secondId = viewerIds[second];
    if (firstId !== undefined && secondId !== undefined) {
      synced = joinLink(synced, firstId, secondId);
    }
  }
  return synced;
}

function isEveryViewerSynced(
  links: readonly ViewerLink[],
  viewerIds: readonly ViewerId[],
): boolean {
  const [first, ...others] = viewerIds;
  if (first === undefined || others.length === 0) {
    return false;
  }
  const linked = linkedViewers(links, first);
  return others.every((id) => linked.includes(id));
}

export {
  cutLink,
  freeLinkId,
  isDirectlyLinked,
  isEveryViewerSynced,
  joinLink,
  leaveLinks,
  linkedViewers,
  neighbourPairs,
  syncEveryViewer,
  syncGroupIndex,
  syncGroupLeaders,
};
