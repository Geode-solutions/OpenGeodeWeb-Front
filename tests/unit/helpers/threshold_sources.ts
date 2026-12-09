// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { vi } from "vitest";

// Local imports
import { mockAs } from "@ogw_tests/utils";
import type { useDataStore } from "@ogw_front/stores/data";

function dataStoreWith(item: Record<string, string>): ReturnType<typeof useDataStore> {
  return mockAs<ReturnType<typeof useDataStore>>({ item: vi.fn().mockResolvedValue(item) });
}

export { dataStoreWith };
