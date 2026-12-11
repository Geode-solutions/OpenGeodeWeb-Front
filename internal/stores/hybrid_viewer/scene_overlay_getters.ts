import type { ColorRGB, Opacity, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { fromUnitRgb } from "@ogw_front/utils/rgb";
import { useHybridDb } from "./hybrid_db";

// The points drawn over a mesh, read back from their overlay; points never shown have no overlay yet

function pointsVisibility(meshId: DataId): Visibility | undefined {
  const entry = useHybridDb()[meshId];
  return entry && (entry.pointsOverlay?.visible ?? false);
}

function pointsColor(meshId: DataId): ColorRGB | undefined {
  const overlay = useHybridDb()[meshId]?.pointsOverlay;
  return overlay && fromUnitRgb(overlay.actor.getProperty().getColor());
}

function pointsOpacity(meshId: DataId): Opacity | undefined {
  return useHybridDb()[meshId]?.pointsOverlay?.actor.getProperty().getOpacity();
}

export { pointsColor, pointsOpacity, pointsVisibility };
