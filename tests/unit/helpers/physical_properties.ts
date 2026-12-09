// Third party imports
import type { PhysicalProperty } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import type { FormattedComponent } from "@ogw_internal/stores/data/model/mesh_components";
import { searchPhysicalProperties } from "@ogw_front/utils/physical_properties_tree";

type PhysicalPropertyNodes = Parameters<typeof searchPhysicalProperties>[0];

function formattedComponent(id: string, title: string, category: string): FormattedComponent {
  return { id, geode_id: id, title, category, viewer_id: 0, is_active: true };
}

function component(
  geode_id: string,
  min_values: (number | null)[],
  max_values: (number | null)[] = min_values,
): PhysicalProperty["components"][number] {
  return { geode_id, min_values, max_values };
}

// The porosity is on blocks, every other property on surfaces
function physicalProperty(
  name: string,
  attribute_name: string,
  components: PhysicalProperty["components"],
): PhysicalProperty {
  const onBlocks = name === "porosity";
  return {
    name,
    component_type: onBlocks ? "Block" : "Surface",
    attribute_id: `${name}-id`,
    attribute_name,
    element_type: onBlocks ? "polyhedron" : "polygon",
    nb_items: components[0]?.min_values.length ?? 1,
    components,
  };
}

// The titles of the rows a search shows, from the properties down to the components
function shownTitles(nodes: PhysicalPropertyNodes, query: string): string[] {
  const titles: string[] = [];
  for (const node of searchPhysicalProperties(nodes, query)) {
    titles.push(node.title);
    for (const leaf of node.children) {
      titles.push(leaf.title);
    }
  }
  return titles;
}

export { component, formattedComponent, physicalProperty, shownTitles };
