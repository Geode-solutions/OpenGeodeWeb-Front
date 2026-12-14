// Stand-ins for the vtk.js render window and annotated cube of the camera orientation panel:
// Happy-dom has no WebGL, so the real ones cannot render
function noop(): void {
  // Nothing to render without WebGL
}

function fakeGenericRenderWindow(): Record<string, unknown> {
  const renderer = {
    addActor: noop,
    resetCamera: noop,
    getActiveCamera: (): Record<string, unknown> => ({ set: noop }),
  };
  return {
    getInteractor: (): Record<string, unknown> => ({
      onStartAnimation: noop,
      onEndAnimation: noop,
    }),
    getRenderer: (): typeof renderer => renderer,
    getRenderWindow: (): Record<string, unknown> => ({ render: noop }),
    getApiSpecificRenderWindow: (): Record<string, unknown> => ({
      getCanvas: (): Record<string, unknown> => ({ style: {} }),
    }),
    setContainer: noop,
    resize: noop,
    delete: noop,
  };
}

// Every setter of the cube, such as setXPlusFaceProperty, does nothing
function fakeAnnotatedCubeActor(): Record<string, unknown> {
  const property = { setBackfaceCulling: noop };
  function getProperty(): typeof property {
    return property;
  }
  return new Proxy(
    {},
    {
      get: (_target, name): (() => unknown) => {
        if (name === "getProperty") {
          return getProperty;
        }
        return noop;
      },
    },
  );
}

export { fakeAnnotatedCubeActor, fakeGenericRenderWindow };
