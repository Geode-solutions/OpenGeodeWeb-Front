// oxlint-disable unicorn/no-null -- the back sends null for an item without value (NaN is not JSON)
// Local imports
import type { FormattedComponent } from "@ogw_internal/stores/data/model/mesh_components";
import type { PhysicalProperty } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

function formattedComponent(id: string, title: string, category: string): FormattedComponent {
  return { id, geode_id: id, title, category, viewer_id: 0, is_active: true };
}

function component(
  geodeId: string,
  minValues: (number | null)[],
  maxValues: (number | null)[] = minValues,
): PhysicalProperty["components"][number] {
  return { geode_id: geodeId, min_values: minValues, max_values: maxValues };
}

function physicalProperty(
  name: string,
  attributeName: string,
  components: PhysicalProperty["components"],
): PhysicalProperty {
  const onBlocks = name === "porosity";
  return {
    name,
    component_type: onBlocks ? "Block" : "Surface",
    attribute_id: `${name}-id`,
    attribute_name: attributeName,
    element_type: onBlocks ? "polyhedron" : "polygon",
    nb_items: components[0]?.min_values.length ?? 1,
    components,
  };
}

export { component, formattedComponent, physicalProperty };
