// Third party imports
import { createApp, effectScope } from "vue";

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

// The composable registers a window-level Escape listener: every instance is unmounted in afterEach
let unmounts: (() => void)[] = [];

// Runs the composable in a real component, as its onUnmounted and onKeyStroke need one
function mountTool<Result>(composable: () => Result): { result: Result } {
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

function unmountAll(): void {
  for (const unmount of unmounts) {
    unmount();
  }
  unmounts = [];
}

export { mount, mountTool, unmountAll };
