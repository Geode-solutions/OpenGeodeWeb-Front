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
import type { ZScale } from "@ogw_front/types/geometry";
import { base64ToArrayBuffer } from "./base64";
import { crsPointsArrayName } from "@ogw_front/utils/wire";
import { entryStyler } from "./entry_styler";
import { newHybridEntry } from "./parts";
import type vtkPolyData from "@kitware/vtk.js/Common/DataModel/PolyData";
import { newInstance as vtkXMLPolyDataReader } from "@kitware/vtk.js/IO/XML/XMLPolyDataReader";

// A wire or a well piece holds native 1D points: its points become those of the CRS, when it has them.
// Its bounding box is already in 3D and has no such array
function applyCrsPoints(polydata: vtkPolyData, crsName: string): void {
  const crsPoints = polydata.getPointData().getArrayByName(crsPointsArrayName(crsName));
  if (!crsPoints) {
    return;
  }
  polydata.getPoints().setData(crsPoints.getData(), crsPoints.getNumberOfComponents());
  polydata.modified();
}

function createHybridPart(
  binaryLightViewable: LightViewable,
  color: ColorRGBA,
  componentVisible: boolean,
  crsName?: string,
): HybridPart {
  const reader = vtkXMLPolyDataReader();
  reader.parseAsArrayBuffer(base64ToArrayBuffer(binaryLightViewable));
  // oxlint-disable-next-line no-unsafe-type-assertion -- vtk.js's algorithm interface types getOutputData as `any`; this reader always produces polydata.
  const polydata = reader.getOutputData(0) as unknown as vtkPolyData;
  if (crsName !== undefined) {
    applyCrsPoints(polydata, crsName);
  }
  return { polydata, componentVisible, color };
}

// What a rebuilt entry keeps of the one it replaces, and the z-scaling of the scene
interface EntryState {
  zScale: ZScale;
  modelVisible: boolean;
  explodedBounds: HybridDbEntry["explodedBounds"];
}

// Styles are read here, once the geometry has loaded, so a change made during the load is drawn.
function createHybridEntry(
  dataId: DataId,
  sources: Readonly<EntrySources>,
  { zScale, modelVisible, explodedBounds }: Readonly<EntryState>,
): HybridDbEntry {
  const componentTypes = sources.isModel ? sources.types : undefined;
  const colors = entryStyler().partColors(
    dataId,
    Object.keys(sources.lightViewables),
    componentTypes,
  );
  const parts: Record<PartId, HybridPart> = {};
  for (const [partId, lightViewable] of Object.entries(sources.lightViewables)) {
    parts[partId] = createHybridPart(
      lightViewable,
      colors[partId] ?? OPAQUE_WHITE,
      !sources.hidden.has(partId),
      sources.crsName,
    );
  }
  const entry = newHybridEntry(parts, modelVisible, explodedBounds);
  entry.componentTypes = componentTypes;
  entry.actor.setScale(1, 1, zScale);
  if (sources.isModel) {
    applyModelActorStyle(entry, dataId);
    applyModelOverlayStyles(entry, dataId);
  } else {
    applyMeshActorStyle(entry, dataId);
    applyMeshOverlayStyles(entry, dataId);
  }
  return entry;
}

export { createHybridEntry, createHybridPart };
