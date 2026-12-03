import type { ParamsOf } from "@ogw_shared/utils/types.js";
import type viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

type ModelComponentSchemas = (typeof viewer_schemas)["opengeodeweb_viewer"]["model"][
  | "corners"
  | "lines"
  | "surfaces"
  | "blocks"];
type ModelColorSchema = ModelComponentSchemas["color"];
type ModelVisibilitySchema = ModelComponentSchemas["visibility"];
type ModelColorMode = ParamsOf<ModelColorSchema>["color_mode"];

export type { ModelColorMode, ModelColorSchema, ModelVisibilitySchema };
