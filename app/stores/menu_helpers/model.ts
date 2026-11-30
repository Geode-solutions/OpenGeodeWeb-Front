import type { MenuItems } from "./types.js";
import ModelEdgesOptions from "@ogw_front/components/Viewer/Generic/Model/EdgesOptions.vue";
import ModelPointsOptions from "@ogw_front/components/Viewer/Generic/Model/PointsOptions.vue";
import ModelStyleOptions from "@ogw_front/components/Viewer/Generic/Model/ModelStyleOptions.vue";

const Model_menu = [ModelEdgesOptions, ModelPointsOptions, ModelStyleOptions];

const modelMenus: Record<string, MenuItems> = {
  BRep: Model_menu,
  CrossSection: Model_menu,
  ImplicitCrossSection: Model_menu,
  ImplicitStructuralModel: Model_menu,
  Section: Model_menu,
  StructuralModel: Model_menu,
};

type ModelComponentType = "Corner" | "Line" | "Surface" | "Block";

// A component or component type menu only offers what its mesh type has.
// Lines are edges themselves, corners are points themselves
const modelComponentTypeMenus: Record<ModelComponentType, MenuItems> = {
  Corner: [ModelStyleOptions],
  Line: [ModelPointsOptions, ModelStyleOptions],
  Surface: Model_menu,
  Block: Model_menu,
};

const modelComponentMenus: Record<ModelComponentType, MenuItems> = modelComponentTypeMenus;

function isModelComponentType(type: string | undefined): type is ModelComponentType {
  return type !== undefined && Object.hasOwn(modelComponentTypeMenus, type);
}

export { isModelComponentType, modelComponentMenus, modelComponentTypeMenus, modelMenus };
export type { ModelComponentType };
