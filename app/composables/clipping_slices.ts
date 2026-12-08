import type { ClippingItemId } from "@ogw_front/composables/clipping_planes_widget_entries";
import type { SliceAxis } from "@ogw_front/utils/slice";

// The layer of cells of a grid a slice shows, counted along the slice axis
type SliceLayer = number;

// The position of a slice in the list of slices
type SliceIndex = number;

// The highest layer a slice can show along each axis
type SliceMaxLayers = [x: SliceLayer, y: SliceLayer, z: SliceLayer];

interface Slice {
  id: ClippingItemId;
  axis: SliceAxis;
  index: SliceLayer;
}

export type { Slice, SliceIndex, SliceLayer, SliceMaxLayers };
