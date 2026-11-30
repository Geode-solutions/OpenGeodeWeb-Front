import { ACTOR_COLOR } from "./constants";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { HybridDbEntry } from "./vtk_types";
import { base64ToArrayBuffer } from "./base64";
import { useDataStore } from "@ogw_front/stores/data";
import { newInstance as vtkActor } from "@kitware/vtk.js/Rendering/Core/Actor";
import { newInstance as vtkMapper } from "@kitware/vtk.js/Rendering/Core/Mapper";
import type vtkPolyData from "@kitware/vtk.js/Common/DataModel/PolyData";
import { newInstance as vtkXMLPolyDataReader } from "@kitware/vtk.js/IO/XML/XMLPolyDataReader";

async function fetchBinaryLightViewable(dataId: DataId): Promise<string | undefined> {
  const dataStore = useDataStore();
  const isViewable = await dataStore.fetchIsViewable(dataId);
  if (!isViewable) {
    return undefined;
  }
  const value = await dataStore.item(dataId);
  return value.binary_light_viewable;
}

function createHybridDbEntry(binaryLightViewable: string, zScale: number): HybridDbEntry {
  const reader = vtkXMLPolyDataReader();
  reader.parseAsArrayBuffer(base64ToArrayBuffer(binaryLightViewable));
  const actor = vtkActor();
  const mapper = vtkMapper();
  // oxlint-disable-next-line no-unsafe-type-assertion -- vtk.js's algorithm interface types getOutputData as `any`; this reader always produces polydata.
  const polydata = reader.getOutputData(0) as unknown as vtkPolyData;
  mapper.setInputData(polydata);
  const property = actor.getProperty();
  property.setColor(ACTOR_COLOR);
  actor.setMapper(mapper);
  actor.setScale(1, 1, zScale);
  const compactPoints = Float64Array.from(polydata.getPoints().getData());
  return { actor, polydata, mapper, compactPoints };
}

export { createHybridDbEntry, fetchBinaryLightViewable };
