import { type InjectionKey, inject, provide } from "vue";
import type { SceneId } from "@ogw_internal/stores/scenes/types";

const SCENE_ID_KEY: InjectionKey<SceneId> = Symbol("scene_id");

function provideSceneId(sceneId: SceneId): void {
  provide(SCENE_ID_KEY, sceneId);
}

function useSceneId(): SceneId {
  const sceneId = inject(SCENE_ID_KEY, undefined);
  if (sceneId === undefined) {
    throw new Error("useSceneId called outside a SceneView");
  }
  return sceneId;
}

export { SCENE_ID_KEY, provideSceneId, useSceneId };
