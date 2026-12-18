type ViewerId = string;
type ViewerMode = "duplicate" | "duplicate_linked";

interface ViewerRecord {
  id: ViewerId;
  name: string;
  view_id: string;
}

interface ViewerLink {
  id: string;
  viewerIds: ViewerId[];
}

interface ViewersSnapshot {
  viewers: ViewerRecord[];
  links: ViewerLink[];
  counter: number;
}

const INITIAL_VIEWER_ID = "viewer_1";
const MAX_VIEWERS = 4;

// The viewers of a project that names none: viewer_1 alone
const SINGLE_VIEWER: ViewersSnapshot = {
  viewers: [{ id: INITIAL_VIEWER_ID, name: "Viewer 1", view_id: "" }],
  links: [],
  counter: 1,
};

export type { ViewerId, ViewerLink, ViewerMode, ViewerRecord, ViewersSnapshot };
export { INITIAL_VIEWER_ID, MAX_VIEWERS, SINGLE_VIEWER };
