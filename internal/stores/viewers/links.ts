import type { LinkChannel, ViewerId, ViewerLink } from "./types";

// The other viewers linked to a viewer on a channel
function linkedViewers(
  links: readonly ViewerLink[],
  viewerId: ViewerId,
  channel: LinkChannel,
): ViewerId[] {
  const linked = new Set<ViewerId>();
  for (const link of links) {
    if (link.channels.includes(channel) && link.viewerIds.includes(viewerId)) {
      for (const linkedId of link.viewerIds) {
        linked.add(linkedId);
      }
    }
  }
  linked.delete(viewerId);
  return [...linked];
}

// A viewer linked to an already linked viewer joins its group: links are never duplicated
function joinLink(
  links: readonly ViewerLink[],
  sourceId: ViewerId,
  newId: ViewerId,
  channels: readonly LinkChannel[],
): ViewerLink[] {
  const group = links.find((link) => link.viewerIds.includes(sourceId));
  if (!group) {
    // A new viewer id is never reused, so neither is the id of its link
    return [
      ...links,
      {
        id: `link_${newId.replace("viewer_", "")}`,
        viewerIds: [sourceId, newId],
        channels: [...channels],
      },
    ];
  }
  return links.map((link) => {
    if (link !== group) {
      return link;
    }
    return { ...link, viewerIds: [...link.viewerIds, newId] };
  });
}

// A group left with a single viewer links nothing anymore
function leaveLinks(links: readonly ViewerLink[], viewerId: ViewerId): ViewerLink[] {
  return links
    .map((link) => ({
      ...link,
      viewerIds: link.viewerIds.filter((id) => id !== viewerId),
    }))
    .filter((link) => link.viewerIds.length > 1);
}

export { joinLink, leaveLinks, linkedViewers };
