// Playwright locates a test, a describe or a test.use by the frame calling it (wrapFunctionWithLocation of
// Playwright/lib/transform/transform.js captures a 2 frames stack trace and reads its second frame): called by a
// Wrapper, they would all be located in the wrapper. While the wrapper calls Playwright, the stack traces get the
// Frames of the wrapper on top of their limit, and lose them: they keep the location of the test file declaring them

type AnyFunction = (...args: unknown[]) => unknown;
type CallSite = NodeJS.CallSite;
// Undefined when no prepareStackTrace is installed
type PrepareStackTrace = NonNullable<typeof Error.prepareStackTrace> | undefined;
type ErrorProperty = "captureStackTrace" | "prepareStackTrace";

// Frames of wrapperFileNames: itself, callWithCallerLocation, then the wrapper calling callWithCallerLocation
const OWN_FRAME = 0;
const WRAPPER_FRAME = 2;
// Frames of the wrapper and of this file, in a describe of the wrapper too
const WRAPPER_FRAMES = 10;

function isCallable(value: unknown): value is AnyFunction {
  return typeof value === "function";
}

function restoreErrorProperty(
  property: ErrorProperty,
  descriptor: PropertyDescriptor | undefined,
): void {
  if (descriptor === undefined) {
    Reflect.deleteProperty(Error, property);
  } else {
    Object.defineProperty(Error, property, descriptor);
  }
}

function defineErrorValue(property: ErrorProperty, value: unknown): void {
  Object.defineProperty(Error, property, { configurable: true, writable: true, value });
}

function fileName(callSite: CallSite | undefined): string {
  return callSite?.getFileName() ?? "";
}

// Defined, not set: a wrapper called in a describe of a wrapper must see its own frames
function wrapperFileNames(): Set<string> {
  const descriptor = Object.getOwnPropertyDescriptor(Error, "prepareStackTrace");
  let fileNames = new Set<string>();
  defineErrorValue("prepareStackTrace", (_error: Error, callSites: CallSite[]): string => {
    fileNames = new Set([fileName(callSites[OWN_FRAME]), fileName(callSites[WRAPPER_FRAME])]);
    return "";
  });
  try {
    // Reading the stack calls prepareStackTrace
    const { stack } = new Error("Stack of the wrapper");
    if (stack === undefined) {
      return new Set();
    }
    return fileNames;
  } finally {
    restoreErrorProperty("prepareStackTrace", descriptor);
  }
}

// Read through the accessor of a wrapper calling this wrapper from one of its describes
function currentPrepareStackTrace(): PrepareStackTrace {
  const prepare: unknown = Reflect.get(Error, "prepareStackTrace");
  if (isCallable(prepare)) {
    return prepare;
  }
  return undefined;
}

function withoutFrames(prepare: PrepareStackTrace, hiddenFiles: Set<string>): PrepareStackTrace {
  if (prepare === undefined) {
    return undefined;
  }
  return (error, callSites): unknown =>
    prepare(
      error,
      callSites.filter((callSite) => !hiddenFiles.has(fileName(callSite))),
    );
}

function withWrapperFrames(capture: AnyFunction): AnyFunction {
  return (...args: unknown[]): void => {
    const limit = Error.stackTraceLimit;
    Error.stackTraceLimit = limit + WRAPPER_FRAMES;
    try {
      Reflect.apply(capture, Error, args);
    } finally {
      Error.stackTraceLimit = limit;
    }
  };
}

function callWithCallerLocation(func: AnyFunction, thisArg: unknown, args: unknown[]): unknown {
  const hiddenFiles = wrapperFileNames();
  const prepareDescriptor = Object.getOwnPropertyDescriptor(Error, "prepareStackTrace");
  const captureDescriptor = Object.getOwnPropertyDescriptor(Error, "captureStackTrace");
  let prepare = currentPrepareStackTrace();
  Object.defineProperty(Error, "prepareStackTrace", {
    configurable: true,
    get: (): PrepareStackTrace => prepare,
    set: (value: PrepareStackTrace): void => {
      prepare = withoutFrames(value, hiddenFiles);
    },
  });
  const capture: unknown = captureDescriptor?.value;
  if (isCallable(capture)) {
    defineErrorValue("captureStackTrace", withWrapperFrames(capture));
  }
  try {
    return Reflect.apply(func, thisArg, args);
  } finally {
    restoreErrorProperty("captureStackTrace", captureDescriptor);
    restoreErrorProperty("prepareStackTrace", prepareDescriptor);
  }
}

export { callWithCallerLocation };
