import type { ColorRGB, Opacity, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { fromUnitRgb } from "@ogw_front/utils/rgb";
import { useHybridDb } from "./hybrid_db";

// The points drawn over a mesh, read back from their overlay; points never shown have no overlay yet

function pointsVisibility(viewerId: ViewerId, meshId: DataId): Visibility | undefined {
  const entry = useHybridDb(viewerId)[meshId];
  return entry && (entry.pointsOverlay?.visible ?? false);
}

function pointsColor(viewerId: ViewerId, meshId: DataId): ColorRGB | undefined {
  const overlay = useHybridDb(viewerId)[meshId]?.pointsOverlay;
  return overlay && fromUnitRgb(overlay.actor.getProperty().getColor());
}

function pointsOpacity(viewerId: ViewerId, meshId: DataId): Opacity | undefined {
  return useHybridDb(viewerId)[meshId]?.pointsOverlay?.actor.getProperty().getOpacity();
}

export { pointsColor, pointsOpacity, pointsVisibility };
