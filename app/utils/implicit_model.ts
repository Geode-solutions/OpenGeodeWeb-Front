import type { AttributeName } from "@geode/opengeodeweb-viewer/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";

// The vertex attribute holding the implicit function of an implicit model
const IMPLICIT_ATTRIBUTE_NAME: AttributeName = "geode_implicit_attribute";
const IMPLICIT_MODEL_TYPES: ReadonlySet<GeodeObjectType> = new Set([
  "ImplicitStructuralModel",
  "ImplicitCrossSection",
]);

function isImplicitModelType(geodeObjectType: GeodeObjectType | undefined): boolean {
  return geodeObjectType !== undefined && IMPLICIT_MODEL_TYPES.has(geodeObjectType);
}

export { IMPLICIT_ATTRIBUTE_NAME, isImplicitModelType };
