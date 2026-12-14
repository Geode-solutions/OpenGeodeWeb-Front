import type {
  ComponentType,
  ElementType,
} from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import { type NonEmptyArray, isNonEmpty } from "@ogw_front/utils/arrays";
import type { AttributeName } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { PhysicalPropertyNode } from "@ogw_front/utils/physical_properties_tree";
import type { ValidAttributeInput } from "@ogw_internal/stores/data_style/remote/attribute_types";
import { useColorMapResolver } from "@ogw_front/composables/attribute_selector";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerId } from "@ogw_front/composables/viewer_id";

// The coloring a component goes back to when the property coloring is removed
const CONSTANT_COLORING: ColoringType = "constant";

type DataStyleStore = ReturnType<typeof useDataStyleStore>;

// The style store methods coloring the components of one type by an attribute of one element
interface ColoringMethods {
  setAttribute: (
    modelId: ModelId,
    ids: NonEmptyArray<ModelComponentId>,
    input: ValidAttributeInput,
  ) => Promise<unknown>;
  setActiveColoring: (
    modelId: ModelId,
    ids: NonEmptyArray<ModelComponentId>,
    activeColoring: ColoringType,
  ) => Promise<unknown>;
  activeColoring: (modelId: ModelId, id: ModelComponentId) => unknown;
  attributeName: (modelId: ModelId, id: ModelComponentId) => AttributeName | undefined;
}

// The same methods as the coloring options, for each element a component type has: a pair the
// Back schema allows but no component has (e.g. a Corner polygon) has none
function coloringMethods(
  store: DataStyleStore,
  componentType: ComponentType,
  elementType: ElementType,
): ColoringMethods | undefined {
  const methods: Record<ComponentType, Partial<Record<ElementType, ColoringMethods>>> = {
    Block: {
      polyhedron: {
        setAttribute: store.setModelBlocksRemotePolyhedronAttribute,
        setActiveColoring: store.setModelBlocksRemoteActiveColoring,
        activeColoring: store.modelBlockRemoteActiveColoring,
        attributeName: store.modelBlocksRemotePolyhedronAttributeName,
      },
      vertex: {
        setAttribute: store.setModelBlocksRemoteVertexAttribute,
        setActiveColoring: store.setModelBlocksRemoteActiveColoring,
        activeColoring: store.modelBlockRemoteActiveColoring,
        attributeName: store.modelBlocksRemoteVertexAttributeName,
      },
    },
    Surface: {
      polygon: {
        setAttribute: store.setModelSurfacesRemotePolygonAttribute,
        setActiveColoring: store.setModelSurfacesRemoteActiveColoring,
        activeColoring: store.modelSurfaceRemoteActiveColoring,
        attributeName: store.modelSurfacesRemotePolygonAttributeName,
      },
      vertex: {
        setAttribute: store.setModelSurfacesRemoteVertexAttribute,
        setActiveColoring: store.setModelSurfacesRemoteActiveColoring,
        activeColoring: store.modelSurfaceRemoteActiveColoring,
        attributeName: store.modelSurfacesRemoteVertexAttributeName,
      },
    },
    Line: {
      edge: {
        setAttribute: store.setModelLinesRemoteEdgeAttribute,
        setActiveColoring: store.setModelLinesRemoteActiveColoring,
        activeColoring: store.modelLineRemoteActiveColoring,
        attributeName: store.modelLinesRemoteEdgeAttributeName,
      },
      vertex: {
        setAttribute: store.setModelLinesRemoteVertexAttribute,
        setActiveColoring: store.setModelLinesRemoteActiveColoring,
        activeColoring: store.modelLineRemoteActiveColoring,
        attributeName: store.modelLinesRemoteVertexAttributeName,
      },
    },
    Corner: {
      vertex: {
        setAttribute: store.setModelCornersRemoteVertexAttribute,
        setActiveColoring: store.setModelCornersRemoteActiveColoring,
        activeColoring: store.modelCornerRemoteActiveColoring,
        attributeName: store.modelCornersRemoteVertexAttributeName,
      },
    },
  };
  return methods[componentType][elementType];
}

// Colors the components carrying a physical property by its attribute, through the same style
// Store methods as the coloring options, e.g. "setModelBlocksRemotePolyhedronAttribute"
export function usePhysicalPropertyColoring(modelId: ModelId): {
  isColoredBy: (node: PhysicalPropertyNode) => boolean;
  toggleColoring: (node: PhysicalPropertyNode) => Promise<void>;
} {
  const viewerId = useViewerId();
  const dataStyleStore = useDataStyleStore(viewerId);
  const hybridViewerStore = useHybridViewerStore(viewerId);
  const defaultColorMapFor = useColorMapResolver(() => modelId);

  function nodeMethods(node: PhysicalPropertyNode): ColoringMethods | undefined {
    return coloringMethods(dataStyleStore, node.component_type, node.element_type);
  }

  // The components of a property share its coloring: reading the first one is enough
  function isColoredBy(node: PhysicalPropertyNode): boolean {
    const [component] = node.children;
    const methods = nodeMethods(node);
    if (component === undefined || methods === undefined) {
      return false;
    }
    return (
      methods.activeColoring(modelId, component.id) === node.element_type &&
      methods.attributeName(modelId, component.id) === node.attribute_name
    );
  }

  async function toggleColoring(node: PhysicalPropertyNode): Promise<void> {
    const methods = nodeMethods(node);
    const componentIds = node.children.map((component) => component.id);
    if (methods === undefined || !isNonEmpty(componentIds)) {
      return;
    }
    if (isColoredBy(node)) {
      await methods.setActiveColoring(modelId, componentIds, CONSTANT_COLORING);
    } else if (node.coloring !== undefined) {
      const { item, minimum, maximum } = node.coloring;
      const colorMap = await defaultColorMapFor(node.attribute_name);
      await methods.setAttribute(modelId, componentIds, {
        name: node.attribute_name,
        item,
        minimum,
        maximum,
        colorMap,
      });
      await methods.setActiveColoring(modelId, componentIds, node.element_type);
    }
    await hybridViewerStore.remoteRender();
  }

  return { isColoredBy, toggleColoring };
}
