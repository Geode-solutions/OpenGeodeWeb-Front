import type { ElementStyle, ElementStyleConfig, ElementStyleGetter } from "./types";
import merge from "lodash/merge";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

// Without an explicit element style, components follow the model element style
export function useRemoteElementStyle({
  viewerId,
  type,
  element,
  sizeKey,
  defaults,
}: ElementStyleConfig): ElementStyleGetter<ElementStyle> {
  const dataStyleState = useRemoteDataStyleState(viewerId);

  return (modelId, componentId) => {
    // oxlint-disable-next-line no-unsafe-type-assertion -- the element shape is defined by the data style schema.
    const modelElement = (dataStyleState.getStyle(modelId)[element] ?? {}) as ElementStyle;
    // oxlint-disable-next-line no-unsafe-type-assertion -- the element shape is defined by the data style schema.
    const typeElement = dataStyleState.getModelComponentTypeRemoteStyle(modelId, type)[element] as
      | ElementStyle
      | undefined;
    const componentElement =
      componentId === undefined
        ? undefined
        : // oxlint-disable-next-line no-unsafe-type-assertion -- the element shape is defined by the data style schema.
          (dataStyleState.getComponentStyle(modelId, componentId)[element] as
            | ElementStyle
            | undefined);
    return merge(
      {
        visibility: modelElement.visibility ?? defaults.visibility,
        [sizeKey]: modelElement[sizeKey] ?? defaults.size,
        coloring: { active: "constant", constant: defaults.color },
      },
      typeElement,
      componentElement,
    );
  };
}
