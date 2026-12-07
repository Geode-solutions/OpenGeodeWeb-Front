import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ElementSize, ElementStyleConfig, ElementStyleRequest } from "./types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";

type ElementSetter<Value> = (
  modelId: ModelId,
  componentIds: ModelComponentId[],
  value: Value,
) => Promise<unknown>;

interface ElementStyleSetters {
  setVisibility: ElementSetter<Visibility>;
  setSize: ElementSetter<ElementSize>;
  setColor: ElementSetter<ColorRGBA>;
}

// The element visibility, size and constant color of components
export function useRemoteElementStyleSetters(
  { sizeKey, schemas }: ElementStyleConfig,
  requestElement: ElementStyleRequest,
): ElementStyleSetters {
  return {
    setVisibility: async (modelId, componentIds, visibility): Promise<unknown> => {
      const result = await requestElement(modelId, componentIds, schemas.visibility, {
        visibility,
        style: { visibility },
      });
      return result;
    },
    setSize: async (modelId, componentIds, size): Promise<unknown> => {
      const result = await requestElement(modelId, componentIds, schemas.size, {
        [sizeKey]: size,
        style: { [sizeKey]: size },
      });
      return result;
    },
    setColor: async (modelId, componentIds, color): Promise<unknown> => {
      const result = await requestElement(modelId, componentIds, schemas.color, {
        color,
        style: { coloring: { active: "constant", constant: color } },
      });
      return result;
    },
  };
}
