import { beforeEach, describe, expect, test, vi } from "vitest";
import { consola } from "consola";

import { FOO_VERSION, fooEntry, notesStore } from "@ogw_tests/unit/helpers/extension_stores";
import { markLoaded } from "@ogw_tests/unit/helpers/loaded_extensions";
import { setupActivePinia } from "@ogw_tests/utils";
import { useAppStore } from "@ogw_front/stores/app";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

vi.setConfig({ testTimeout: 10_000 });

describe("app store extension stores", () => {
  beforeEach(() => {
    setupActivePinia();
    vi.spyOn(consola, "error").mockReturnValue(undefined);
    vi.spyOn(consola, "warn").mockReturnValue(undefined);
  });

  describe("save", () => {
    test("saves an enabled extension under its id", async () => {
      const appStore = useAppStore();
      markLoaded("foo");
      appStore.registerExtensionStore("foo", FOO_VERSION, notesStore({ items: [1] }));

      const project = await appStore.exportStores();

      expect(project.extensions).toStrictEqual({
        foo: { version: FOO_VERSION, stores: { notes: { version: 1, state: { items: [1] } } } },
      });
      expect(project.stores).not.toHaveProperty("notes");
    });

    test("saves nothing of an extension disabled without saved state", async () => {
      const appStore = useAppStore();
      markLoaded("foo");
      appStore.registerExtensionStore("foo", FOO_VERSION, notesStore());
      appStore.setExtensionEnabled("foo", false);

      const project = await appStore.exportStores();

      expect(project.extensions).toStrictEqual({});
    });

    test("saves nothing of an extension without a versioned store", async () => {
      const appStore = useAppStore();
      markLoaded("foo");
      appStore.registerExtensionStore("foo", FOO_VERSION, { $id: "notes" });
      appStore.registerExtensionStore("foo", FOO_VERSION, {
        $id: "unversioned",
        exportStores: vi.fn<() => Promise<unknown>>(),
      });

      const project = await appStore.exportStores();

      expect(project.extensions).toStrictEqual({});
    });

    test("an unregistered extension is no longer saved live", async () => {
      const appStore = useAppStore();
      markLoaded("foo");
      appStore.registerExtensionStore("foo", FOO_VERSION, notesStore());

      appStore.unregisterExtensionStores("foo");
      const project = await appStore.exportStores();

      expect(project.extensions).toStrictEqual({});
      expect(appStore.extensionOwners()).toStrictEqual({});
    });

    test("registering a store id again replaces the first store", async () => {
      const appStore = useAppStore();
      const first = notesStore({ items: ["first"] });
      markLoaded("foo");
      appStore.registerExtensionStore("foo", FOO_VERSION, first);
      appStore.registerExtensionStore("foo", FOO_VERSION, notesStore({ items: ["second"] }));

      const project = await appStore.exportStores();

      expect(project.extensions.foo?.stores.notes?.state).toStrictEqual({ items: ["second"] });
      expect(first.exportStores).not.toHaveBeenCalled();
    });

    test("keeps the stores of the host apart from those of an extension", async () => {
      const appStore = useAppStore();
      markLoaded("foo");
      appStore.registerStore({ ...notesStore(), $id: "hostNotes" });
      appStore.registerExtensionStore("foo", FOO_VERSION, notesStore());

      const project = await appStore.exportStores();

      expect(Object.keys(project.stores)).toStrictEqual(["hostNotes"]);
      expect(Object.keys(project.extensions)).toStrictEqual(["foo"]);
    });
  });

  describe("owners", () => {
    test("lists the versioned stores of the enabled extensions", () => {
      const appStore = useAppStore();
      const migrations = { 0: (state: unknown): unknown => state };
      markLoaded("foo");
      markLoaded("bar");
      appStore.registerExtensionStore("foo", FOO_VERSION, { ...notesStore(), migrations });
      appStore.registerExtensionStore("foo", FOO_VERSION, { $id: "plain" });
      appStore.registerExtensionStore("bar", "1.0.0", notesStore());
      appStore.setExtensionEnabled("bar", false);

      expect(appStore.extensionOwners()).toStrictEqual({
        foo: { notes: { snapshotVersion: 1, migrations } },
      });
    });

    test("omits an enabled extension without a versioned store", () => {
      const appStore = useAppStore();
      markLoaded("foo");
      appStore.registerExtensionStore("foo", FOO_VERSION, { $id: "plain" });

      expect(appStore.extensionOwners()).toStrictEqual({});
    });
  });

  describe("restore", () => {
    test("imports the checked state of each store of the extension", async () => {
      const appStore = useAppStore();
      const notes = notesStore();
      appStore.registerExtensionStore("foo", FOO_VERSION, notes);

      await appStore.importExtensionStores({ foo: { notes: { items: ["migrated"] } } });

      expect(notes.importStores).toHaveBeenCalledExactlyOnceWith({ items: ["migrated"] });
    });

    test("does not import a store missing from the saved entry, nor fail", async () => {
      const appStore = useAppStore();
      const notes = notesStore();
      const added = { ...notesStore(), $id: "added" };
      markLoaded("foo");
      appStore.setSavedExtensions({ foo: fooEntry() });
      appStore.registerExtensionStore("foo", FOO_VERSION, notes);
      appStore.registerExtensionStore("foo", FOO_VERSION, added);

      await appStore.importExtensionStores({ foo: { notes: {} } });
      const project = await appStore.exportStores();

      expect(notes.importStores).toHaveBeenCalledExactlyOnceWith({});
      expect(added.importStores).not.toHaveBeenCalled();
      expect(project.extensions.foo?.stores).toHaveProperty("added");
    });

    test("saves the live state of an extension fully restored", async () => {
      const appStore = useAppStore();
      markLoaded("foo");
      appStore.setSavedExtensions({ foo: fooEntry({ items: ["saved"] }) });
      appStore.registerExtensionStore("foo", FOO_VERSION, notesStore({ items: ["live"] }));

      await appStore.importExtensionStores({ foo: { notes: { items: ["saved"] } } });
      const project = await appStore.exportStores();

      expect(project.extensions.foo?.stores.notes?.state).toStrictEqual({ items: ["live"] });
    });

    test("keeps the saved state when a restore fails", async () => {
      const appStore = useAppStore();
      const feedbackStore = useFeedbackStore();
      const addError = vi.spyOn(feedbackStore, "add_error");
      const notes = notesStore();
      notes.importStores.mockRejectedValue(new Error("broken"));
      markLoaded("foo");
      appStore.setSavedExtensions({ foo: fooEntry() });
      appStore.registerExtensionStore("foo", FOO_VERSION, notes);

      await appStore.importExtensionStores({ foo: { notes: {} } });
      const project = await appStore.exportStores();

      expect(addError).toHaveBeenCalledWith(
        0,
        "",
        "Project import",
        '"notes" could not be restored',
      );
      expect(project.extensions.foo).toStrictEqual(fooEntry());
    });
  });

  describe("saved state", () => {
    test("keeps the saved state of an extension disabled after the load", async () => {
      const appStore = useAppStore();
      markLoaded("foo");
      appStore.setSavedExtensions({ foo: fooEntry() });
      appStore.registerExtensionStore("foo", FOO_VERSION, notesStore());
      await appStore.importExtensionStores({ foo: { notes: {} } });

      appStore.setExtensionEnabled("foo", false);
      const project = await appStore.exportStores();

      expect(project.extensions.foo).toStrictEqual(fooEntry());
    });

    test("keeps the saved state of an extension installed after the load", async () => {
      const appStore = useAppStore();
      appStore.setSavedExtensions({ foo: fooEntry() });

      markLoaded("foo");
      appStore.registerExtensionStore("foo", FOO_VERSION, notesStore());
      const project = await appStore.exportStores();

      expect(project.extensions.foo).toStrictEqual(fooEntry());
    });

    test("keeps the saved state of an extension removed and installed again", async () => {
      const appStore = useAppStore();
      markLoaded("foo");
      appStore.setSavedExtensions({ foo: fooEntry() });
      appStore.registerExtensionStore("foo", FOO_VERSION, notesStore());
      await appStore.importExtensionStores({ foo: { notes: {} } });

      appStore.unregisterExtensionStores("foo");
      appStore.registerExtensionStore("foo", FOO_VERSION, notesStore({ items: [] }));
      const project = await appStore.exportStores();

      expect(project.extensions.foo).toStrictEqual(fooEntry());
    });

    test("saves back the entries of extensions that are not installed", async () => {
      const appStore = useAppStore();
      appStore.setSavedExtensions({ foo: fooEntry() });

      const project = await appStore.exportStores();

      expect(project.extensions).toStrictEqual({ foo: fooEntry() });
    });
  });

  describe("clear", () => {
    test("clears every extension store, a disabled extension too", async () => {
      const appStore = useAppStore();
      const live = notesStore();
      const disabled = notesStore();
      markLoaded("foo");
      markLoaded("bar");
      appStore.registerExtensionStore("foo", FOO_VERSION, live);
      appStore.registerExtensionStore("bar", "1.0.0", disabled);
      appStore.setExtensionEnabled("bar", false);

      await appStore.clearExtensionStores();

      expect(live.clear).toHaveBeenCalledExactlyOnceWith();
      expect(disabled.clear).toHaveBeenCalledExactlyOnceWith();
    });
  });
});
