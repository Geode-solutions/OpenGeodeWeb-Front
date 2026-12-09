// Third party imports
import { type Ref, ref } from "vue";

// Local imports
import { useModelTabs } from "@ogw_front/composables/model_tabs";

function setupModelTabs(
  type?: string,
  id?: string,
  supportedTypes?: string[],
): {
  componentType: Ref<string | undefined>;
  componentId: Ref<string | undefined>;
} & ReturnType<typeof useModelTabs> {
  const componentType = ref<string | undefined>(type);
  const componentId = ref<string | undefined>(id);
  function isTypeSupported(componentTypeName: string): boolean {
    return supportedTypes === undefined || supportedTypes.includes(componentTypeName);
  }
  return {
    componentType,
    componentId,
    ...useModelTabs({ componentType, componentId, isTypeSupported }),
  };
}

export { setupModelTabs };
