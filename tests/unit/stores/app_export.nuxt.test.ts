// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter. Real value for a handful of mocks, but for the many plain mock objects across this test suite it would mean guessing a signature that's already implied by how the mock is used (risking a type that quietly doesn't match, which defeats the point) rather than deriving it from each real function - left off rather than doing that at scale.
// oxlint-disable vitest/require-mock-type-parameters
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { useAppStore } from "@ogw_front/stores/app";

import { setupActivePinia } from "@ogw_tests/utils";

// Constants
const CALL_COUNT_ONCE = 1;

describe("app store export", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("export", () => {
    test("export stores with exportStores method", async () => {
      const appStore = useAppStore();
      const mock_store_1 = {
        $id: "userStore",
        snapshotVersion: 1,
        exportStores: vi.fn().mockReturnValue({ name: "toto", email: "toto@titi.com" }),
        importStores: vi.fn(),
      };
      const mock_store_2 = {
        $id: "backStore",
        snapshotVersion: 2,
        exportStores: vi.fn().mockReturnValue({ items: [], total: 0 }),
        importStores: vi.fn(),
      };

      appStore.registerStore(mock_store_1);
      appStore.registerStore(mock_store_2);

      const project = await appStore.exportStores();

      expect(mock_store_1.exportStores).toHaveBeenCalledTimes(CALL_COUNT_ONCE);
      expect(mock_store_2.exportStores).toHaveBeenCalledTimes(CALL_COUNT_ONCE);
      expect(project).toMatchObject({ projectVersion: 1, extensions: {} });
      expect(project.stores).toStrictEqual({
        userStore: { version: 1, state: { name: "toto", email: "toto@titi.com" } },
        backStore: { version: 2, state: { items: [], total: 0 } },
      });
    });

    test("skip stores without exportSave method", async () => {
      const appStore = useAppStore();
      const mock_store_1 = {
        $id: "withSave",
        snapshotVersion: 1,
        exportStores: vi.fn().mockReturnValue({ data: "test" }),
        importStores: vi.fn(),
      };
      const mock_store_2 = { $id: "withoutSave", importStores: vi.fn() };

      appStore.registerStore(mock_store_1);
      appStore.registerStore(mock_store_2);

      const project = await appStore.exportStores();

      expect(mock_store_1.exportStores).toHaveBeenCalledTimes(CALL_COUNT_ONCE);
      expect(project.stores).toStrictEqual({ withSave: { version: 1, state: { data: "test" } } });
    });

    test("skip stores without a snapshot version", async () => {
      const appStore = useAppStore();
      const unversioned = { $id: "unversioned", exportStores: vi.fn() };
      appStore.registerStore(unversioned);

      const project = await appStore.exportStores();

      expect(project.stores).toStrictEqual({});
      expect(unversioned.exportStores).not.toHaveBeenCalled();
    });

    test("return empty snapshot when no stores registered", async () => {
      const appStore = useAppStore();
      const project = await appStore.exportStores();

      expect(project.stores).toStrictEqual({});
      expect(project.extensions).toStrictEqual({});
    });

    test("saves back the extensions of the loaded project that are not installed", async () => {
      const appStore = useAppStore();
      const saved = { foo: { version: "1.0.0", stores: { store: { version: 1, state: {} } } } };

      appStore.setSavedExtensions(saved);
      const project = await appStore.exportStores();

      expect(project.extensions).toStrictEqual(saved);
    });
  });
});
