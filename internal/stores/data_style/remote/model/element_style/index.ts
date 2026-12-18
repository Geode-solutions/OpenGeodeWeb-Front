import type { ElementStyleConfig } from "./types";
import { useRemoteElementAttributeApply } from "./attribute_apply";
import { useRemoteElementAttributeMutations } from "./attribute_mutations";
import { useRemoteElementAttributeSetters } from "./attribute_setters";
import { useRemoteElementStyleApply } from "./apply";
import { useRemoteElementStyleGetters } from "./getters";
import { useRemoteElementStyleMutation } from "./mutation";
import { useRemoteElementStyleRequest } from "./requests";
import { useRemoteElementStyleSetters } from "./setters";

type ElementStyleGetters = ReturnType<typeof useRemoteElementStyleGetters>;

type ModelComponentElementStyle = Omit<ElementStyleGetters, "style" | "lastItem" | "storedConfig"> &
  ReturnType<typeof useRemoteElementStyleSetters> &
  ReturnType<typeof useRemoteElementAttributeSetters> &
  ReturnType<typeof useRemoteElementStyleApply>;

// The style of the points or the edges of the components of one type
function useRemoteModelComponentElementStyle(
  config: ElementStyleConfig,
): ModelComponentElementStyle {
  const getters = useRemoteElementStyleGetters(config);
  const mutateElement = useRemoteElementStyleMutation(config);
  const requestElement = useRemoteElementStyleRequest(config.viewerId, mutateElement);
  const setters = useRemoteElementStyleSetters(config, requestElement);
  const attributeSetters = useRemoteElementAttributeSetters({
    getters,
    mutateElement,
    setters,
    applyVertexAttribute: useRemoteElementAttributeApply(config, getters, requestElement),
    mutations: useRemoteElementAttributeMutations(getters, mutateElement),
  });
  return {
    visibility: getters.visibility,
    size: getters.size,
    color: getters.color,
    activeColoring: getters.activeColoring,
    vertexAttributeName: getters.vertexAttributeName,
    vertexAttributeItem: getters.vertexAttributeItem,
    vertexAttributeRange: getters.vertexAttributeRange,
    vertexAttributeColorMap: getters.vertexAttributeColorMap,
    vertexAttributeNoDataColor: getters.vertexAttributeNoDataColor,
    ...setters,
    ...attributeSetters,
    ...useRemoteElementStyleApply(config, { getters, mutateElement, setters, attributeSetters }),
  };
}

export { useRemoteModelComponentElementStyle };
export type { ModelComponentElementStyle };
