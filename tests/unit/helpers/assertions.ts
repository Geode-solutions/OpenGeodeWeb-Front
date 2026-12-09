function assertIsDefined<Value>(value: Value | undefined): asserts value is Value {
  if (value === undefined) {
    throw new Error("Expected value to be defined");
  }
}

export { assertIsDefined };
