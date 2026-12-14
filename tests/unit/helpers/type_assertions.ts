// Narrows a possibly-undefined value in place, as an assertion function
function assertIsDefined<Value>(value: Value | undefined): asserts value is Value {
  if (value === undefined) {
    throw new Error("Expected value to be defined");
  }
}

export { assertIsDefined };
