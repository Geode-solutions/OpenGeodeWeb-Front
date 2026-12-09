// Third party imports
import { createApp, effectScope } from "vue";

// Runs the composable in a real component, as its onUnmounted and onKeyStroke need one.
// Its unmount is pushed to `unmounts`, for unmountAll to run after the test
function mountTool<Result>(composable: () => Result, unmounts: (() => void)[]): { result: Result } {
  let result: Result | undefined = undefined;
  const app = createApp({
    setup(): () => undefined {
      result = composable();
      return () => undefined;
    },
  });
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

// Runs a composable in its own scope, as a component would: stop() unmounts it
function mount<Result>(setup: () => Result): { result: Result; stop: () => void } {
  const scope = effectScope();
  const result = scope.run(setup);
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
