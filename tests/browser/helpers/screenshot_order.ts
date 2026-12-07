// Numbers the screenshot of each test by its declaration order, so the screenshots of a folder sort like the tests of
// Their test file or suite. Playwright gives no position to a running test: the apps' test (see ./app_test.ts) is
// Wrapped to count the tests when they are declared and keep the number in an annotation of the test. The numbering
// Restarts for each test file (at its test.use({ suiteId })) and each describe (each shared suite has its own folder)

// Third party imports
import type { TestInfo } from "@playwright/test";

// Local imports
import { callWithCallerLocation } from "./caller_location";

const SCREENSHOT_INDEX_ANNOTATION = "screenshotIndex";
const INDEX_DIGITS = 3;
// Test.skip(title, body)...: declarations, unlike their test.skip(condition) form inside a test or a describe
const DECLARING_MODIFIERS = new Set(["skip", "fixme", "fail", "only"]);
const DESCRIBE_VARIANTS = new Set(["only", "skip", "fixme", "serial", "parallel"]);

interface Annotation {
  type: string;
  description?: string;
}

// The fields of the Playwright TestInfo the index is read from
type IndexedTestInfo = Pick<TestInfo, "annotations" | "title">;

interface TestDetails {
  annotation?: Annotation | Annotation[];
}

type AnyFunction = (...args: unknown[]) => unknown;

// Number of tests declared so far in the test file, then in each open describe
const counters: number[] = [0];

function isCallable(value: unknown): value is AnyFunction {
  return typeof value === "function";
}

function nextIndex(): number {
  const index = (counters.pop() ?? 0) + 1;
  counters.push(index);
  return index;
}

// Prefix of the screenshot of the test declared at this index: 001-<name>
function screenshotFileName(index: number, name: string): string {
  return `${String(index).padStart(INDEX_DIGITS, "0")}-${name}`;
}

function screenshotIndex(testInfo: IndexedTestInfo): number {
  const annotation = testInfo.annotations.find(({ type }) => type === SCREENSHOT_INDEX_ANNOTATION);
  if (annotation?.description === undefined) {
    throw new Error(`${testInfo.title}: declared without the test of ./app_test.ts`);
  }
  return Number(annotation.description);
}

function annotationList(details: TestDetails): Annotation[] {
  if (details.annotation === undefined) {
    return [];
  }
  return [details.annotation].flat();
}

// Test(title, body) or test(title, details, body): adds the index to the annotations of the details
function withIndex(args: unknown[]): unknown[] {
  const [title, ...rest] = args;
  const body = rest.pop();
  const details = (rest[0] ?? {}) as TestDetails;
  const annotation: Annotation = {
    type: SCREENSHOT_INDEX_ANNOTATION,
    description: String(nextIndex()),
  };
  return [title, { ...details, annotation: [...annotationList(details), annotation] }, body];
}

function declaresTest(args: unknown[]): boolean {
  return typeof args[0] === "string" && isCallable(args.at(-1));
}

// A describe numbers its tests from 1, then its parent goes on with its own numbering
function orderedDescribe(describe: AnyFunction): AnyFunction {
  return new Proxy(describe, {
    apply: (target, thisArg, args: unknown[]): unknown => {
      counters.push(0);
      try {
        return callWithCallerLocation(target, thisArg, args);
      } finally {
        counters.pop();
      }
    },
    get: (target, property, receiver): unknown => {
      const value: unknown = Reflect.get(target, property, receiver);
      if (typeof property === "string" && DESCRIBE_VARIANTS.has(property) && isCallable(value)) {
        return orderedDescribe(value);
      }
      return value;
    },
  });
}

function orderedModifier(modifier: AnyFunction): AnyFunction {
  return (...args: unknown[]) => {
    if (declaresTest(args)) {
      return callWithCallerLocation(modifier, undefined, withIndex(args));
    }
    return callWithCallerLocation(modifier, undefined, args);
  };
}

// Test.use({ suiteId }) is called once at the top of each test file: its tests are numbered from 1
function orderedUse(use: AnyFunction): AnyFunction {
  return (fixtures: unknown) => {
    if (typeof fixtures === "object" && fixtures !== null && "suiteId" in fixtures) {
      counters.splice(0, counters.length, 0);
    }
    return callWithCallerLocation(use, undefined, [fixtures]);
  };
}

function orderedProperty(property: string | symbol, value: unknown): unknown {
  if (!isCallable(value)) {
    return value;
  }
  if (property === "describe") {
    return orderedDescribe(value);
  }
  if (property === "use") {
    return orderedUse(value);
  }
  if (typeof property === "string" && DECLARING_MODIFIERS.has(property)) {
    return orderedModifier(value);
  }
  return value;
}

// Wraps Playwright's test (a function with properties): the tests of the apps extending it are numbered too
function orderedTest<Test extends object>(test: Test): Test {
  return new Proxy(test, {
    apply: (target, thisArg, args: unknown[]): unknown => {
      if (!isCallable(target)) {
        throw new TypeError("Only a Playwright test can be numbered");
      }
      return callWithCallerLocation(target, thisArg, withIndex(args));
    },
    get: (target, property, receiver): unknown => {
      const value: unknown = Reflect.get(target, property, receiver);
      if (property === "extend" && isCallable(value)) {
        return (...args: unknown[]): unknown => {
          const extended = callWithCallerLocation(value, undefined, args);
          if (typeof extended !== "function") {
            throw new TypeError("Playwright's test.extend must return a test");
          }
          return orderedTest(extended);
        };
      }
      return orderedProperty(property, value);
    },
  });
}

export { orderedTest, screenshotFileName, screenshotIndex };
export type { IndexedTestInfo };
