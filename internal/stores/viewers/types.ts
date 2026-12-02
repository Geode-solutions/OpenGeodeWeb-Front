import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";

type ViewerId = string;
type ViewerMode = "duplicate" | "duplicate_linked";
type LinkChannel = "camera" | "content";

interface ViewerRecord {
  id: ViewerId;
  name: string;
  view_id: string;
}

interface ViewerLink {
  id: string;
  viewerIds: ViewerId[];
  channels: LinkChannel[];
}

interface ViewersSnapshot {
  viewers: ViewerRecord[];
  contents: Record<ViewerId, DataId[]>;
  links: ViewerLink[];
  lastUsedViewerId: ViewerId;
  counter: number;
}

const INITIAL_VIEWER_ID = "viewer_1";
const MAX_VIEWERS = 4;

export type { LinkChannel, ViewerId, ViewerLink, ViewerMode, ViewerRecord, ViewersSnapshot };
export { INITIAL_VIEWER_ID, MAX_VIEWERS };
