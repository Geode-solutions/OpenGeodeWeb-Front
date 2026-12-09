// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { vi } from "vitest";

// Local imports
import { mockAs } from "@ogw_tests/utils";
import type { useBackStore } from "@ogw_front/stores/back";

const EXPECTED_LENGTH = 1;
const FIRST_INDEX = 0;
const LOADABLE_SCORE = 1;

interface AllowedObjectInfo {
  is_loadable: boolean | number;
  object_priority?: number;
  loadable_family?: string;
}
interface AllowedObjectsResponse {
  allowed_objects: Record<string, AllowedObjectInfo>;
  // Types the backend selected to load the whole file, empty when the user has to choose
  objects_to_load: string[];
}

function mockAllowedObjects(
  backStore: ReturnType<typeof useBackStore>,
  byFile: Record<string, AllowedObjectsResponse>,
): void {
  backStore.request = mockAs<typeof backStore.request>(
    vi.fn(async ({ params }: { params: { filename: string } }) => {
      await Promise.resolve();
      return byFile[params.filename] ?? { allowed_objects: {}, objects_to_load: [] };
    }),
  );
}

export type { AllowedObjectInfo, AllowedObjectsResponse };
export { EXPECTED_LENGTH, FIRST_INDEX, LOADABLE_SCORE, mockAllowedObjects };
