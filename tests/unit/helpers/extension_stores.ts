// Third party imports
import { type Mock, vi } from "vitest";

// Local imports
import { projectArchive, projectFile, storeSnapshots } from "@ogw_tests/unit/helpers/project_file";
import type { ExtensionSnapshot } from "@ogw_front/utils/project_file/types";
import type { RegisterableStore } from "@ogw_front/stores/app";
import { snapshotMock } from "@ogw_tests/unit/helpers/project_manager_snapshot";

const FOO_VERSION = "2.0.0";
const LIVE_STATE = { items: ["live"] };
const SAVED_STATE = { items: ["saved"] };

interface NotesStore extends RegisterableStore {
  exportStores: Mock<() => Promise<unknown>>;
  importStores: Mock<(snapshot: unknown) => Promise<void>>;
  clear: Mock<() => void>;
}

// A store of an extension, at snapshot version 1, with spied import, export and clear
function notesStore(state: unknown = LIVE_STATE): NotesStore {
  return {
    $id: "notes",
    snapshotVersion: 1,
    exportStores: vi.fn<() => Promise<unknown>>().mockResolvedValue(state),
    importStores: vi.fn<(snapshot: unknown) => Promise<void>>().mockResolvedValue(undefined),
    clear: vi.fn<() => void>(),
  };
}

// The saved entry of extension foo holding one notes store at version 1
function fooEntry(state: unknown = SAVED_STATE): ExtensionSnapshot {
  return { version: FOO_VERSION, stores: { notes: { version: 1, state } } };
}

// A .vease archive of the core stores holding the saved entry of foo
async function projectWithFoo(state: unknown = SAVED_STATE): Promise<File> {
  const file = await projectArchive(
    projectFile(storeSnapshots(snapshotMock), { foo: fooEntry(state) }),
  );
  return file;
}

export { FOO_VERSION, fooEntry, notesStore, projectWithFoo };
