// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter. Real value for a handful of mocks, but for the many plain mock objects across this test suite it would mean guessing a signature that's already implied by how the mock is used (risking a type that quietly doesn't match, which defeats the point) rather than deriving it from each real function - left off rather than doing that at scale.
// oxlint-disable vitest/require-mock-type-parameters
import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest";
import { consola } from "consola";

import { useAppStore } from "@ogw_front/stores/app";

import { setupActivePinia } from "@ogw_tests/utils";

// Constants
const SINGLE_STORE_LENGTH = 1;
const MULTIPLE_STORES_LENGTH = 2;
const FIRST_INDEX = 0;
const SECOND_INDEX = 1;
const CALL_COUNT_ONCE = 1;

describe("app store", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("state", () => {
    test("initial state", () => {
      const appStore = useAppStore();

      expectTypeOf(appStore.stores).toBeArray();
      expectTypeOf(appStore.exportStores).toBeFunction();
      expectTypeOf(appStore.importStores).toBeFunction();
      expectTypeOf(appStore.registerStore).toBeFunction();
    });
  });

  describe("actions", () => {
    describe("registerStore", () => {
      test("register single store", () => {
        const appStore = useAppStore();
        const mock_store = {
          $id: "testStore",
          save: vi.fn().mockReturnValue({ data: "test" }),
          load: vi.fn(),
        };

        appStore.registerStore(mock_store);

        expect(appStore.stores).toHaveLength(SINGLE_STORE_LENGTH);
        expect(appStore.stores[FIRST_INDEX]).toStrictEqual(mock_store);
      });

      test("register multiple stores", () => {
        const appStore = useAppStore();
        const mock_store_1 = {
          $id: "userStore",
          save: vi.fn(),
          load: vi.fn(),
        };
        const mock_store_2 = {
          $id: "backStore",
          save: vi.fn(),
          load: vi.fn(),
        };

        appStore.registerStore(mock_store_1);
        appStore.registerStore(mock_store_2);

        expect(appStore.stores).toHaveLength(MULTIPLE_STORES_LENGTH);
        expect(appStore.stores[FIRST_INDEX]?.$id).toBe("userStore");
        expect(appStore.stores[SECOND_INDEX]?.$id).toBe("backStore");
      });
    });

    describe("unregisterStore", () => {
      test("removes the store from the registered ones", () => {
        const appStore = useAppStore();
        appStore.registerStore({ $id: "userStore" });
        appStore.registerStore({ $id: "extensionStore" });

        appStore.unregisterStore("extensionStore");

        expect(appStore.stores).toHaveLength(SINGLE_STORE_LENGTH);
        expect(appStore.stores[FIRST_INDEX]?.$id).toBe("userStore");
      });

      test("an unregistered store is no longer exported", async () => {
        const appStore = useAppStore();
        const exportStores = vi.fn().mockResolvedValue({ value: 1 });
        appStore.registerStore({ $id: "extensionStore", exportStores });

        appStore.unregisterStore("extensionStore");
        const snapshot = await appStore.exportStores();

        expect(snapshot).not.toHaveProperty("extensionStore");
        expect(exportStores).not.toHaveBeenCalled();
      });

      test("an unknown id changes nothing", () => {
        const appStore = useAppStore();
        appStore.registerStore({ $id: "userStore" });

        appStore.unregisterStore("unknownStore");

        expect(appStore.stores).toHaveLength(SINGLE_STORE_LENGTH);
      });
    });

    describe("export", () => {
      test("export stores with exportStores method", async () => {
        const appStore = useAppStore();
        const mock_store_1 = {
          $id: "userStore",
          exportStores: vi.fn().mockReturnValue({
            name: "toto",
            email: "toto@titi.com",
          }),
          importStores: vi.fn(),
        };
        const mock_store_2 = {
          $id: "backStore",
          exportStores: vi.fn().mockReturnValue({ items: [], total: 0 }),
          importStores: vi.fn(),
        };

        appStore.registerStore(mock_store_1);
        appStore.registerStore(mock_store_2);

        const snapshot = await appStore.exportStores();

        expect(mock_store_1.exportStores).toHaveBeenCalledTimes(CALL_COUNT_ONCE);
        expect(mock_store_2.exportStores).toHaveBeenCalledTimes(CALL_COUNT_ONCE);
        expect(snapshot).toStrictEqual({
          userStore: { name: "toto", email: "toto@titi.com" },
          backStore: { items: [], total: 0 },
        });
      });

      test("skip stores without exportSave method", async () => {
        const appStore = useAppStore();
        const mock_store_1 = {
          $id: "withSave",
          exportStores: vi.fn().mockReturnValue({ data: "test" }),
          importStores: vi.fn(),
        };
        const mock_store_2 = {
          $id: "withoutSave",
          importStores: vi.fn(),
        };

        appStore.registerStore(mock_store_1);
        appStore.registerStore(mock_store_2);

        const snapshot = await appStore.exportStores();

        expect(mock_store_1.exportStores).toHaveBeenCalledTimes(CALL_COUNT_ONCE);
        expect(snapshot).toStrictEqual({
          withSave: { data: "test" },
        });
        expect(snapshot.withoutSave).toBeUndefined();
      });

      test("return empty snapshot when no stores registered", async () => {
        const appStore = useAppStore();
        const snapshot = await appStore.exportStores();

        expect(snapshot).toStrictEqual({});
      });
    });

    describe("load", () => {
      test("import stores with importStores method", async () => {
        const appStore = useAppStore();
        const userStore = {
          $id: "userStore",
          importStores: vi.fn().mockResolvedValue(undefined),
        };
        const backStore = {
          $id: "backStore",
          importStores: vi.fn().mockResolvedValue(undefined),
        };
        appStore.registerStore(userStore);
        appStore.registerStore(backStore);
        const snapshot = {
          userStore: { some: "data" },
          backStore: { other: "data" },
        };
        await appStore.importStores(snapshot);

        expect(userStore.importStores).toHaveBeenCalledTimes(CALL_COUNT_ONCE);
        expect(backStore.importStores).toHaveBeenCalledTimes(CALL_COUNT_ONCE);
      });

      test("skip stores without importStores method", async () => {
        const appStore = useAppStore();
        const mock_store_1 = {
          $id: "withImport",
          save: vi.fn(),
          importStores: vi.fn(),
        };
        const mock_store_2 = {
          $id: "withoutImport",
          save: vi.fn(),
          importStores: undefined,
        };
        appStore.registerStore(mock_store_1);
        appStore.registerStore(mock_store_2);
        const snapshot = {
          withImport: { data: "test" },
          withoutImport: { data: "ignored" },
        };
        await appStore.importStores(snapshot);

        expect(mock_store_1.importStores).toHaveBeenCalledTimes(CALL_COUNT_ONCE);
        expect(mock_store_2.importStores).toBeUndefined();
      });

      test("warn when store not found in snapshot", async () => {
        const appStore = useAppStore();
        const consola_warn_spy = vi.spyOn(consola, "warn").mockReturnValue(undefined);
        const mock_store = {
          $id: "testStore",
          importStores: vi.fn(),
        };
        appStore.registerStore(mock_store);
        await appStore.importStores({});

        expect(consola_warn_spy).toHaveBeenCalledWith(
          expect.stringContaining("Stores not found in snapshot: testStore"),
        );
      });
    });
  });
});
