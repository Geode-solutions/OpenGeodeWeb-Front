// Third party imports
import { vi } from "vitest";

// Local imports
import type { CrsMocks } from "@ogw_tests/unit/helpers/crs_dialog";

// The GlassCard stub renders the content only
const GLASS_CARD_STUB = {
  name: "GlassCard",
  template: "<div class='glass-card-stub'><slot /></div>",
};

// The CrsSelector stub can emit LAMBERT, or UTM as another choice
const LAMBERT = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
const UTM = { authority: "EPSG", code: "32631", name: "WGS 84 / UTM zone 31N" };
const CRS_SELECTOR_STUB = {
  name: "CrsSelector",
  emits: ["update:modelValue"],
  data: (): { crs: typeof LAMBERT; other: typeof UTM } => ({ crs: LAMBERT, other: UTM }),
  template:
    "<div><button data-testid='crsSelectorStub' @click=\"$emit('update:modelValue', crs)\" />" +
    "<button data-testid='crsSelectorOtherStub' @click=\"$emit('update:modelValue', other)\" /></div>",
};

// The useCrs mocks, checked by the tests
const convertCrs = vi.fn<(...args: unknown[]) => Promise<void>>();
const changeProjectCrs = vi.fn<(...args: unknown[]) => Promise<void>>();
const followProject = vi.fn<(...args: unknown[]) => Promise<void>>();
const crsMocks: CrsMocks = { followProject, changeProjectCrs };

// Replaces useCrs in the dialog
function useCrsMock(): unknown {
  return {
    convertCrs,
    changeProjectCrs,
    followProject,
    alignCrs: vi.fn<() => Promise<void>>(),
  };
}

export {
  CRS_SELECTOR_STUB,
  GLASS_CARD_STUB,
  LAMBERT,
  UTM,
  changeProjectCrs,
  convertCrs,
  crsMocks,
  followProject,
  useCrsMock,
};
