import type { ColorRGB } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { HybridDb } from "./vtk_types";
import { RGB_MAX } from "./constants";

interface SceneStyleGetters {
  meshColor: (meshId: DataId) => ColorRGB | undefined;
  edgesColor: (dataId: DataId) => ColorRGB | undefined;
}

// The colors the light view draws; data out of the light view has none
function useSceneStyleGetters(hybridDb: HybridDb): SceneStyleGetters {
  // The color of a mesh's cells: its whole light actor
  function meshColor(meshId: DataId): ColorRGB | undefined {
    return hybridDb[meshId]?.parts[meshId]?.color;
  }

  // The color of the edges drawn over the light actor, which VTK keeps in [0, 1]
  function edgesColor(dataId: DataId): ColorRGB | undefined {
    const entry = hybridDb[dataId];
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

  return { meshColor, edgesColor };
}

export { useSceneStyleGetters };
