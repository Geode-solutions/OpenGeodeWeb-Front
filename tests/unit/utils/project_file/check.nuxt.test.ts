// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import {
  LAMBERT,
  UTM,
  legacyOwner,
  legacyProject,
  missingStepMigrations,
  projectFile,
  projectOwners,
  stepMigrations,
  storeOwner,
} from "@ogw_tests/unit/helpers/project_file";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { checkProject } from "@ogw_front/utils/project_file/check";

vi.setConfig({ testTimeout: 10_000 });

const NOT_A_PROJECT = "Not a valid project file.";

describe("check project stores", () => {
  test("upgrades a store state through each step", () => {
    const raw = projectFile({ stack: { version: 1, state: { alpha: 0 } } });
    const owners = projectOwners({ stack: storeOwner(3, stepMigrations) });

    expect(checkProject(raw, owners).stores.stack).toStrictEqual({ alpha: 0, beta: 1, gamma: 2 });
  });

  test("keeps a current state as is", () => {
    const raw = projectFile({ stack: { version: 3, state: { alpha: 0 } } });
    const owners = projectOwners({ stack: storeOwner(3, stepMigrations) });

    expect(checkProject(raw, owners).stores.stack).toStrictEqual({ alpha: 0 });
  });

  test("refuses a newer store", () => {
    const raw = projectFile({ stack: { version: 4, state: {} } });
    const owners = projectOwners({ stack: storeOwner(3, stepMigrations) });

    expect(() => checkProject(raw, owners)).toThrow(ProjectFileError);
    expect(() => checkProject(raw, owners)).toThrow(
      'This project was saved with a newer version of "stack" (version 4); this app supports up to version 3.',
    );
  });

  test("refuses a missing step", () => {
    const raw = projectFile({ stack: { version: 1, state: {} } });
    const owners = projectOwners({ stack: storeOwner(3, missingStepMigrations) });

    expect(() => checkProject(raw, owners)).toThrow(
      'Cannot upgrade "stack" from version 1: no migration.',
    );
  });

  test("skips host entries without owner, with a warning", () => {
    const raw = projectFile({
      stack: { version: 3, state: {} },
      notes: { version: 1, state: {} },
      tags: { version: 1, state: {} },
    });
    const checked = checkProject(raw, projectOwners({ stack: storeOwner(3) }));

    expect(Object.keys(checked.stores)).toStrictEqual(["stack"]);
    expect(checked.warnings).toStrictEqual([
      "Skipped project data this app doesn't know: notes, tags.",
    ]);
    expect(checked.skipped).toStrictEqual(["notes", "tags"]);
  });

  test("upgrades the state of a store created on demand", () => {
    const raw = projectFile({
      stack: { version: 1, state: { alpha: 0 } },
      notes: { version: 1, state: {} },
    });
    const onDemand = new Map([["stack", storeOwner(3, stepMigrations)]]);
    const checked = checkProject(raw, {
      ...projectOwners(),
      onDemand: (storeId) => onDemand.get(storeId),
    });

    expect(checked.stores).toStrictEqual({ stack: { alpha: 0, beta: 1, gamma: 2 } });
    expect(checked.warnings).toStrictEqual(["Skipped project data this app doesn't know: notes."]);
  });

  test("never changes the raw project", () => {
    const raw = projectFile({ stack: { version: 1, state: { alpha: 0 } } });
    const saved = structuredClone(raw);
    checkProject(raw, projectOwners({ stack: storeOwner(3, stepMigrations) }));

    expect(raw).toStrictEqual(saved);
  });
});

describe("check project format", () => {
  test("refuses a newer project format", () => {
    const raw = projectFile({}, {}, 2);

    expect(() => checkProject(raw, projectOwners())).toThrow(ProjectFileError);
    expect(() => checkProject(raw, projectOwners())).toThrow(
      "This project was saved by a newer version of the app (project format 2); this app supports up to 1.",
    );
  });

  test("rejects what is not a project", () => {
    for (const raw of [JSON.parse("null"), [], "text"]) {
      expect(() => checkProject(raw, projectOwners())).toThrow(NOT_A_PROJECT);
    }
  });

  test("rejects a bad envelope", () => {
    const badStore = { ...projectFile(), stores: { stack: { state: {} } } };
    const noApp = { projectVersion: 1, stores: {}, extensions: {} };

    for (const raw of [{ projectVersion: "1" }, noApp, badStore]) {
      expect(() => checkProject(raw, projectOwners())).toThrow(NOT_A_PROJECT);
    }
  });
});

describe("check legacy project", () => {
  const owners = projectOwners({
    data: legacyOwner,
    "treeview-viewer_1": legacyOwner,
    viewers: legacyOwner,
    crs: legacyOwner,
  });

  test("upgrades a legacy project", () => {
    const raw = legacyProject();
    const checked = checkProject(raw, owners);

    expect(checked.stores.crs).toStrictEqual({ projectCrs: UTM });
    expect(checked.stores.data).toStrictEqual(raw.data);
    expect(checked.stores["treeview-viewer_1"]).toStrictEqual(raw.treeview);
    expect(checked.warnings).toStrictEqual([]);
  });

  test("keeps the legacy project CRS when saved", () => {
    const checked = checkProject(legacyProject({ projectCrs: LAMBERT }), owners);

    expect(checked.stores.crs).toStrictEqual({ projectCrs: LAMBERT });
  });
});

describe("check project extensions", () => {
  test("carries inactive extension entries verbatim, with a warning", () => {
    const foo = { version: "2.0.0", stores: { store: { version: 5, state: { kept: [1, 2] } } } };
    const checked = checkProject(projectFile({}, { foo }), projectOwners());

    expect(checked.saved.foo).toStrictEqual(foo);
    expect(checked.extensions).toStrictEqual({});
    expect(checked.warnings).toStrictEqual([
      'This project contains data of "foo", which is not installed or is disabled: it is kept and saved back unchanged.',
    ]);
    expect(checked.skipped).toStrictEqual([]);
  });

  test("migrates active extension stores", () => {
    const foo = { version: "1.0.0", stores: { store: { version: 1, state: { alpha: 0 } } } };
    const owners = projectOwners({}, { foo: { store: storeOwner(3, stepMigrations) } });
    const checked = checkProject(projectFile({}, { foo }), owners);

    expect(checked.extensions.foo?.store).toStrictEqual({ alpha: 0, beta: 1, gamma: 2 });
    expect(checked.saved.foo).toStrictEqual(foo);
    expect(checked.warnings).toStrictEqual([]);
    expect(checked.skipped).toStrictEqual([]);
  });

  test("keeps the saved entry of every extension of the file", () => {
    const foo = { version: "1.0.0", stores: { store: { version: 1, state: {} } } };
    const bar = { version: "3.0.0", stores: { other: { version: 2, state: { kept: true } } } };
    const owners = projectOwners({}, { foo: { store: storeOwner(1) } });
    const checked = checkProject(projectFile({}, { foo, bar }), owners);

    expect(checked.saved).toStrictEqual({ foo, bar });
    expect(Object.keys(checked.extensions)).toStrictEqual(["foo"]);
  });

  test("treats an extension without a versioned store as unable to read its entry", () => {
    const foo = { version: "1.0.0", stores: { store: { version: 1, state: {} } } };
    const checked = checkProject(projectFile({}, { foo }), projectOwners({}, { foo: {} }));

    expect(checked.saved.foo).toStrictEqual(foo);
    expect(checked.extensions).toStrictEqual({});
    expect(checked.warnings).toStrictEqual([
      'This project contains data of "foo", which is not installed or is disabled: it is kept and saved back unchanged.',
    ]);
    expect(checked.skipped).toStrictEqual([]);
  });

  test("skips the stores of an active extension it has no owner for, with a warning", () => {
    const foo = {
      version: "1.0.0",
      stores: { store: { version: 1, state: {} }, gone: { version: 1, state: {} } },
    };
    const owners = projectOwners({}, { foo: { store: storeOwner(1) } });
    const checked = checkProject(projectFile({}, { foo }), owners);

    expect(checked.extensions).toStrictEqual({ foo: { store: {} } });
    expect(checked.warnings).toStrictEqual([
      "Skipped project data this app doesn't know: foo/gone.",
    ]);
    expect(checked.skipped).toStrictEqual(["foo/gone"]);
  });
});
