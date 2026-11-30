import type { LinkChannel, SceneId, SceneLink } from "./types";

// The other scenes linked to a scene on a channel
function linkedScenes(
  links: readonly SceneLink[],
  sceneId: SceneId,
  channel: LinkChannel,
): SceneId[] {
  const linked = new Set<SceneId>();
  for (const link of links) {
    if (link.channels.includes(channel) && link.sceneIds.includes(sceneId)) {
      for (const linkedId of link.sceneIds) {
        linked.add(linkedId);
      }
    }
  }
  linked.delete(sceneId);
  return [...linked];
}

// A scene linked to an already linked scene joins its group: links are never duplicated
function joinLink(
  links: readonly SceneLink[],
  sourceId: SceneId,
  newId: SceneId,
  channels: readonly LinkChannel[],
): SceneLink[] {
  const group = links.find((link) => link.sceneIds.includes(sourceId));
  if (!group) {
    // A new scene id is never reused, so neither is the id of its link
    return [
      ...links,
      {
        id: `link_${newId}`,
        sceneIds: [sourceId, newId],
        channels: [...channels],
      },
    ];
  }
  return links.map((link) => {
    if (link !== group) {
      return link;
    }
    return { ...link, sceneIds: [...link.sceneIds, newId] };
  });
}

// A group left with a single scene links nothing anymore
function leaveLinks(links: readonly SceneLink[], sceneId: SceneId): SceneLink[] {
  return links
    .map((link) => ({
      ...link,
      sceneIds: link.sceneIds.filter((id) => id !== sceneId),
    }))
    .filter((link) => link.sceneIds.length > 1);
}

export { joinLink, leaveLinks, linkedScenes };
