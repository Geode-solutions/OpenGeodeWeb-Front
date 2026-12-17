import type { HybridDbEntry, HybridPart, PartId } from "./vtk_types";
import {
  applyMeshActorStyle,
  applyMeshOverlayStyles,
  applyModelActorStyle,
  applyModelOverlayStyles,
} from "./entry_styles";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { EntrySources } from "./detail";
import type { LightViewable } from "@ogw_front/types/data";
import { OPAQUE_WHITE } from "@ogw_front/utils/rgb";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ZScale } from "@ogw_front/types/geometry";
import { crsPointsArrayName } from "@ogw_front/utils/wire";
import { entryStyler } from "./entry_styler";
import { newHybridEntry } from "./parts";
import { sharedPolydata } from "./polydata_cache";
import type vtkPolyData from "@kitware/vtk.js/Common/DataModel/PolyData";

// A wire or a well piece holds native 1D points: its points become those of the CRS, when it has them.
// Its bounding box is already in 3D and has no such array.
// Every viewer sharing the geometry shows the data in the same CRS
function applyCrsPoints(polydata: vtkPolyData, crsName: string): void {
  const crsPoints = polydata.getPointData().getArrayByName(crsPointsArrayName(crsName));
  if (!crsPoints) {
    return;
  }
  polydata.getPoints().setData(crsPoints.getData(), crsPoints.getNumberOfComponents());
  polydata.modified();
}

function createHybridPart(
  partId: PartId,
  binaryLightViewable: LightViewable,
  color: ColorRGBA,
  componentVisible: boolean,
): HybridPart {
  return { polydata: sharedPolydata(partId, binaryLightViewable), componentVisible, color };
}

// What a rebuilt entry keeps of the one it replaces, and the z-scaling of the scene
interface EntryState {
  zScale: ZScale;
  modelVisible: boolean;
  explodedBounds: HybridDbEntry["explodedBounds"];
}

// Styles are read here, once the geometry has loaded, so a change made during the load is drawn.
function createHybridEntry(
  viewerId: ViewerId,
  dataId: DataId,
  sources: Readonly<EntrySources>,
  { zScale, modelVisible, explodedBounds }: Readonly<EntryState>,
): HybridDbEntry {
  const componentTypes = sources.isModel ? sources.types : undefined;
  const colors = entryStyler(viewerId).partColors(
    dataId,
    Object.keys(sources.lightViewables),
    componentTypes,
  );
  const parts: Record<PartId, HybridPart> = {};
  for (const [partId, lightViewable] of Object.entries(sources.lightViewables)) {
    const part = createHybridPart(
      partId,
      lightViewable,
      colors[partId] ?? OPAQUE_WHITE,
      !sources.hidden.has(partId),
    );
    if (sources.crsName !== undefined) {
      applyCrsPoints(part.polydata, sources.crsName);
    }
    parts[partId] = part;
  }
  const entry = newHybridEntry(parts, modelVisible, explodedBounds);
  entry.componentTypes = componentTypes;
  entry.actor.setScale(1, 1, zScale);
  if (sources.isModel) {
    applyModelActorStyle(viewerId, entry, dataId);
    applyModelOverlayStyles(viewerId, entry, dataId);
  } else {
    applyMeshActorStyle(viewerId, entry, dataId);
    applyMeshOverlayStyles(viewerId, entry, dataId);
  }
  return entry;
}

export { applyCrsPoints, createHybridEntry, createHybridPart };
