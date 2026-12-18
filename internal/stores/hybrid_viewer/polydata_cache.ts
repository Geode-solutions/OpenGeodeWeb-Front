import type { LightViewable } from "@ogw_front/types/data";
import type { PartId } from "./vtk_types";
import { base64ToArrayBuffer } from "./base64";
import type vtkPolyData from "@kitware/vtk.js/Common/DataModel/PolyData";
import { newInstance as vtkXMLPolyDataReader } from "@kitware/vtk.js/IO/XML/XMLPolyDataReader";
import { withoutStringArrays } from "./string_arrays";

interface CachedPolydata {
  source: LightViewable;
  polydata: WeakRef<vtkPolyData>;
}

// The last geometry parsed for each part, kept as long as a viewer draws it
const cache = new Map<PartId, CachedPolydata>();

const collected = new FinalizationRegistry<PartId>((partId) => {
  // The part may have been parsed again since
  if (cache.get(partId)?.polydata.deref() === undefined) {
    cache.delete(partId);
  }
});

function parsePolydata(lightViewable: LightViewable): vtkPolyData {
  const reader = vtkXMLPolyDataReader();
  reader.parseAsArrayBuffer(withoutStringArrays(base64ToArrayBuffer(lightViewable)));
  // oxlint-disable-next-line no-unsafe-type-assertion -- vtk.js's algorithm interface types getOutputData as `any`; this reader always produces polydata.
  const polydata = reader.getOutputData(0) as unknown as vtkPolyData;
  return polydata;
}

// The viewers showing the same part share its parsed geometry: they only read it, each one draws its own merged copy
function sharedPolydata(partId: PartId, lightViewable: LightViewable): vtkPolyData {
  const cached = cache.get(partId);
  if (cached?.source === lightViewable) {
    const polydata = cached.polydata.deref();
    if (polydata) {
      return polydata;
    }
  }
  const polydata = parsePolydata(lightViewable);
  cache.set(partId, { source: lightViewable, polydata: new WeakRef(polydata) });
  collected.register(polydata, partId);
  return polydata;
}

export { sharedPolydata };
