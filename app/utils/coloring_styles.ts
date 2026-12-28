import type { AttributeSchemas } from "@ogw_front/utils/attribute_range";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { FeatureId } from "@ogw_front/types/features";
import type { IconName } from "@ogw_front/types/ui";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

interface Schemas {
  vertex?: AttributeSchemas;
  edge?: AttributeSchemas;
  cell?: AttributeSchemas;
  polygon?: AttributeSchemas;
  polyhedron?: AttributeSchemas;
}

// A choice of a coloring selector: the name it shows and the coloring type it stands for
interface ColoringStyle {
  name: string;
  value: ColoringType;
  feature: FeatureId;
  icon: IconName;
}

interface ColoringAvailability {
  color: boolean;
  textures: boolean;
  vertex: boolean;
  edge: boolean;
  cell: boolean;
  polygon: boolean;
  polyhedron: boolean;
}

const COLORING_STYLES = {
  color: {
    name: "Constant",
    value: "constant",
    feature: "dataStyle.coloring.constant",
    icon: "ph-palette",
  },
  random: {
    name: "Random",
    value: "random",
    feature: "dataStyle.coloring.random",
    icon: "ph-shuffle",
  },
  textures: {
    name: "Textures",
    value: "textures",
    feature: "dataStyle.coloring.textures",
    icon: "ph-image",
  },
  vertex: {
    name: "Vertex attribute",
    value: "vertex",
    feature: "dataStyle.coloring.vertex",
    icon: "ph-dots-nine",
  },
  edge: {
    name: "Edge attribute",
    value: "edge",
    feature: "dataStyle.coloring.edge",
    icon: "ph-line-segments",
  },
  cell: {
    name: "Cell attribute",
    value: "cell",
    feature: "dataStyle.coloring.cell",
    icon: "ph-grid-four",
  },
  polygon: {
    name: "Polygon attribute",
    value: "polygon",
    feature: "dataStyle.coloring.polygon",
    icon: "ph-polygon",
  },
  polyhedron: {
    name: "Polyhedron attribute",
    value: "polyhedron",
    feature: "dataStyle.coloring.polyhedron",
    icon: "ph-cube",
  },
};

const ATTRIBUTE_STYLE_KEYS = [
  "textures",
  "vertex",
  "edge",
  "cell",
  "polygon",
  "polyhedron",
] as const;

function buildColoringStyles(
  available: ColoringAvailability,
  allowRandom: boolean,
): ColoringStyle[] {
  const array: ColoringStyle[] = [];
  if (available.color) {
    array.push(COLORING_STYLES.color);
    if (allowRandom) {
      array.push(COLORING_STYLES.random);
    }
  }
  for (const key of ATTRIBUTE_STYLE_KEYS) {
    if (available[key]) {
      array.push(COLORING_STYLES[key]);
    }
  }

  return array;
}

// The attribute schemas of the props, each defaulting to the ones of the mesh elements
function resolveAttributeSchemas(schemas: Schemas): Required<Schemas> {
  const backSchemas = back_schemas.opengeodeweb_back;
  return {
    vertex: schemas.vertex ?? {
      names: backSchemas.vertex_attribute_names,
      range: backSchemas.vertex_attribute_range,
    },
    edge: schemas.edge ?? {
      names: backSchemas.edge_attribute_names,
      range: backSchemas.edge_attribute_range,
    },
    cell: schemas.cell ?? {
      names: backSchemas.cell_attribute_names,
      range: backSchemas.cell_attribute_range,
    },
    polygon: schemas.polygon ?? {
      names: backSchemas.polygon_attribute_names,
      range: backSchemas.polygon_attribute_range,
    },
    polyhedron: schemas.polyhedron ?? {
      names: backSchemas.polyhedron_attribute_names,
      range: backSchemas.polyhedron_attribute_range,
    },
  };
}

export { COLORING_STYLES, buildColoringStyles, resolveAttributeSchemas };
export type { ColoringStyle, Schemas };
