// Third party imports
import pTimeout, { TimeoutError } from "p-timeout";

const MILLISECONDS_PER_SECOND = 1000;

interface LateTimeoutOptions<Value> {
  milliseconds: number;
  // What did not happen in time, completed with " within <n> s"
  description: string;
  // Receives the promise still running once the timeout is over, and the timeout error
  onLate: (promise: Promise<Value>, timeoutError: TimeoutError) => void | Promise<void>;
}

// Rejects once the timeout is over, and hands the still-running promise to onLate in the background
async function withLateTimeout<Value>(
  promise: Promise<Value>,
  { milliseconds, description, onLate }: LateTimeoutOptions<Value>,
): Promise<Value> {
  try {
    return await pTimeout(promise, {
      milliseconds,
      message: `${description} within ${milliseconds / MILLISECONDS_PER_SECOND} s`,
    });
  } catch (error) {
    if (error instanceof TimeoutError) {
      void onLate(promise, error);
    }
    throw error;
  }
}

export { withLateTimeout };
