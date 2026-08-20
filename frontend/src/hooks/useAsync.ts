import { useCallback, useEffect, useRef, useState } from 'react';

export interface AsyncResult<T> {
  data: T | undefined;
  error: Error | undefined;
  isLoading: boolean;
  /** Replaces the loaded value; ignored while nothing is loaded. */
  setData: (updater: (current: T) => T) => void;
}

/** What the most recent completed request produced, and which key it was for. */
interface Outcome<T> {
  key: string;
  data?: T;
  error?: Error;
}

/**
 * Runs a fetch when its key changes and reports the outcome. Deliberately small:
 * a data-fetching library would be the right call in a larger app, but this
 * covers the two screens here without adding a dependency.
 *
 * Loading is derived from the outcome's key rather than written to state when
 * the request starts, so a key change never costs an extra render.
 *
 * @param load issues the request; held in a ref so an inline function does not
 *   restart the request on every render
 * @param key identifies the request, and re-runs it when it changes
 */
export function useAsync<T>(
  load: (signal: AbortSignal) => Promise<T>,
  key: string,
): AsyncResult<T> {
  // No key matches on the first render, which is what makes the initial state loading.
  const [outcome, setOutcome] = useState<Outcome<T>>({ key: NO_KEY });

  const loadRef = useRef(load);

  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    const controller = new AbortController();

    loadRef.current(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setOutcome({ key, data });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setOutcome({ key, error: asError(error) });
        }
      },
    );

    return () => {
      controller.abort();
    };
  }, [key]);

  const setData = useCallback(
    (updater: (current: T) => T) => {
      setOutcome((current) =>
        current.key === key && current.data !== undefined
          ? { ...current, data: updater(current.data) }
          : current,
      );
    },
    [key],
  );

  const isCurrent = outcome.key === key;

  return {
    data: isCurrent ? outcome.data : undefined,
    error: isCurrent ? outcome.error : undefined,
    isLoading: !isCurrent,
    setData,
  };
}

/** Cannot collide with a real key, which is always a non-empty request id. */
const NO_KEY = '\u0000pending';

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}
