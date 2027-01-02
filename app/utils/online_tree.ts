import type { TreeNodeId } from "@ogw_front/types/identifiers";

// The group of the data provided by others: the maps and the topography
const ONLINE_GROUP_ID = "online";
const TOPOGRAPHY_ID = `${ONLINE_GROUP_ID}:topography`;

// Tree ids of the online data: never project data
function isOnlineId(id: TreeNodeId): boolean {
  return id === ONLINE_GROUP_ID || id === TOPOGRAPHY_ID;
}

export { ONLINE_GROUP_ID, TOPOGRAPHY_ID, isOnlineId };
