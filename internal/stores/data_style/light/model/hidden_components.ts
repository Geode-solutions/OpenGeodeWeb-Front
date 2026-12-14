import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ModelComponentStyle } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { componentDataStyleDb } from "@ogw_internal/database/accessors";

// The components of a model whose stored style hides them in a viewer
async function hiddenComponentIds(
  viewerId: ViewerId,
  modelId: ModelId,
): Promise<Set<ModelComponentId>> {
  const styles: ModelComponentStyle[] = await componentDataStyleDb()
    .where("[viewer_id+id_model]")
    .equals([viewerId, modelId])
    .toArray();
  return new Set(
    styles.filter((style) => style.visibility === false).map((style) => style.id_component),
  );
}

export { hiddenComponentIds };
