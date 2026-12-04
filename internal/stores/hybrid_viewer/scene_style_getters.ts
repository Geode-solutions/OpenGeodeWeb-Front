import type { ColorRGB } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { RGB_MAX } from "./constants";
import { useHybridDb } from "./hybrid_db";

// The colors the light view draws; data out of the light view has none

// The color of a mesh's cells: its whole light actor
function meshColor(meshId: DataId): ColorRGB | undefined {
  return useHybridDb()[meshId]?.parts[meshId]?.color;
}

// The color of the edges drawn over the light actor, which VTK keeps in [0, 1]
function edgesColor(dataId: DataId): ColorRGB | undefined {
  const entry = useHybridDb()[dataId];
  if (!entry) {
    return undefined;
  }
  const [red, green, blue] = entry.actor.getProperty().getEdgeColor();
  return {
    red: Math.round(red * RGB_MAX),
    green: Math.round(green * RGB_MAX),
    blue: Math.round(blue * RGB_MAX),
  };
}

export { edgesColor, meshColor };
