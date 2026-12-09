// Local imports
import type {
  ComponentType,
  ElementType,
  PhysicalProperty,
} from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import {
  type PhysicalPropertyNode,
  searchPhysicalProperties,
} from "@ogw_front/utils/physical_properties_tree";

function physicalProperty(
  name: string,
  componentType: ComponentType,
  elementType: ElementType,
  componentIds: string[],
  value: number,
): PhysicalProperty {
  return {
    name,
    component_type: componentType,
    attribute_id: `${name}-id`,
    attribute_name: name,
    element_type: elementType,
    nb_items: 1,
    components: componentIds.map((geodeId) => ({
      geode_id: geodeId,
      min_values: [value],
      max_values: [value],
    })),
  };
}

// The titles of the rows a search shows, from the properties down to the components
function shownTitles(nodes: readonly PhysicalPropertyNode[], query: string): string[] {
  const titles: string[] = [];
  for (const node of searchPhysicalProperties(nodes, query)) {
    titles.push(node.title);
    for (const leaf of node.children) {
      titles.push(leaf.title);
    }
  }
  return titles;
}

export { physicalProperty, shownTitles };
