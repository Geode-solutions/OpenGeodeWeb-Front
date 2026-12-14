// Third party imports
import { createApp, effectScope } from "vue";

// Local imports
import { VIEWER_ID_KEY } from "@ogw_front/composables/viewer_id";
import { runInViewer } from "@ogw_tests/utils";

// Runs the composable in a real component under viewer_1, as its onUnmounted and onKeyStroke need one.
// Its unmount is pushed to `unmounts`, for unmountAll to run after the test
function mountTool<Result>(composable: () => Result, unmounts: (() => void)[]): { result: Result } {
  let result: Result | undefined = undefined;
  const app = createApp({
    setup(): () => undefined {
      result = composable();
      return () => undefined;
    },
  });
  app.provide(VIEWER_ID_KEY, "viewer_1");
  app.mount(document.createElement("div"));
  unmounts.push(() => {
    app.unmount();
  });
  if (result === undefined) {
    throw new Error("The composable did not run");
  }
  return { result };
}

function unmountAll(unmounts: (() => void)[]): void {
  for (const unmount of unmounts) {
    unmount();
  }
  unmounts.length = 0;
}

// Runs a composable in its own scope under viewer_1, as a component would: stop() unmounts it
function mount<Result>(setup: () => Result): { result: Result; stop: () => void } {
  const scope = effectScope();
  const result = runInViewer(() => scope.run(setup));
  if (result === undefined) {
    throw new Error("setup returned nothing");
  }
  return {
    result,
    stop: (): void => {
      scope.stop();
    },
  };
}

export { mount, mountTool, unmountAll };
