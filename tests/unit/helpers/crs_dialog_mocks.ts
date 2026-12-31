// Third party imports
import { vi } from "vitest";

// Local imports
import { LAMBERT, UTM } from "@ogw_tests/unit/helpers/crs";
import type { DataItem } from "@ogw_front/stores/data";

const FIRST_EVENT_INDEX = 0;
const EXPECTED_EVENT_COUNT = 1;
const EXPECTED_REQUEST_COUNT = 2;
const CREATED_AT = "2026-01-01T00:00:00.000Z";

// The GlassCard stub renders the content only
const GLASS_CARD_STUB = {
  name: "GlassCard",
  template: "<div class='glass-card-stub'><slot /></div>",
};

// The CrsSelector stub can emit LAMBERT, or UTM as another choice
const CRS_SELECTOR_STUB = {
  name: "CrsSelector",
  props: ["fittedDataIds"],
  emits: ["update:modelValue"],
  data: (): { crs: typeof LAMBERT; other: typeof UTM } => ({ crs: LAMBERT, other: UTM }),
  template:
    "<div><button data-testid='crsSelectorStub' @click=\"$emit('update:modelValue', crs)\" />" +
    "<button data-testid='crsSelectorOtherStub' @click=\"$emit('update:modelValue', other)\" /></div>",
};

// The CrsList stub: the list is tested on its own, it asks the back for the data CRSs
const CRS_LIST_STUB = {
  name: "CrsList",
  template: "<div data-testid='crsList' />",
};

// The useCrs mocks, checked by the tests
const convertCrs = vi.fn<(...args: unknown[]) => Promise<void>>();
const changeProjectCrs = vi.fn<(...args: unknown[]) => Promise<boolean>>();
const followProject = vi.fn<(...args: unknown[]) => Promise<void>>();
const CRS_MOCKS = { followProject, changeProjectCrs };

// Replaces useCrs in the dialog
function useCrsMock(): unknown {
  return {
    convertCrs,
    changeProjectCrs,
    followProject,
    alignCrs: vi.fn<() => Promise<void>>(),
  };
}

const mockItem: DataItem = {
  data_id: "item-1",
  geode_id: "00000000-0000-0000-0000-000000000001",
  name: "Points",
  geode_object_type: "PointSet3D",
  viewer_object_type: "mesh",
  visible: true,
  created_at: CREATED_AT,
};

export {
  CREATED_AT,
  CRS_LIST_STUB,
  CRS_MOCKS,
  CRS_SELECTOR_STUB,
  EXPECTED_EVENT_COUNT,
  EXPECTED_REQUEST_COUNT,
  FIRST_EVENT_INDEX,
  GLASS_CARD_STUB,
  changeProjectCrs,
  convertCrs,
  followProject,
  mockItem,
  useCrsMock,
};
