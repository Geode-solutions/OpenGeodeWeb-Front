import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";

type SceneId = string;
type SceneMode = "empty" | "duplicate" | "duplicate_linked";
type LinkChannel = "camera" | "content";

interface SceneRecord {
  id: SceneId;
  name: string;
  view_id: string;
}

interface SceneLink {
  id: string;
  sceneIds: SceneId[];
  channels: LinkChannel[];
}

interface ScenesSnapshot {
  scenes: SceneRecord[];
  contents: Record<SceneId, DataId[]>;
  links: SceneLink[];
  lastUsedSceneId: SceneId;
  counter: number;
}

const INITIAL_SCENE_ID = "scene_1";
const MAX_SCENES = 4;

export type { LinkChannel, SceneId, SceneLink, SceneMode, SceneRecord, ScenesSnapshot };
export { INITIAL_SCENE_ID, MAX_SCENES };
