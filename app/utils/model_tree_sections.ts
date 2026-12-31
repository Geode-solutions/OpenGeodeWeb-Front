import type { IconName } from "@ogw_front/types/ui";
import type { ModelTreeItem } from "@ogw_front/types/props/viewer/object_tree";
import type { TreeNodeId } from "@ogw_front/types/identifiers";

type ModelTreeSection = "components" | "physicalProperties";

// The row ids of the sections, never taken for component ids
const MODEL_TREE_SECTION_IDS: Readonly<Record<ModelTreeSection, TreeNodeId>> = {
  components: "section:components",
  physicalProperties: "section:physical_properties",
};
const MODEL_TREE_SECTION_ICONS: Readonly<Record<ModelTreeSection, IconName>> = {
  components: "ph-cube",
  physicalProperties: "ph-flask",
};

// The components of a model and its physical properties, each under its title. A section without any row is left out
function modelTreeSections(
  components: ModelTreeItem[],
  physicalProperties: ModelTreeItem[],
): ModelTreeItem[] {
  const sections: ModelTreeItem[] = [
    {
      id: MODEL_TREE_SECTION_IDS.components,
      section: "components",
      title: "Components",
      children: components,
    },
    {
      id: MODEL_TREE_SECTION_IDS.physicalProperties,
      section: "physicalProperties",
      title: "Physical properties",
      children: physicalProperties,
    },
  ];
  return sections.filter(({ children }) => children !== undefined && children.length > 0);
}

function isSectionId(id: TreeNodeId): boolean {
  return Object.values(MODEL_TREE_SECTION_IDS).includes(id);
}

export { MODEL_TREE_SECTION_ICONS, MODEL_TREE_SECTION_IDS, isSectionId, modelTreeSections };
export type { ModelTreeSection };
