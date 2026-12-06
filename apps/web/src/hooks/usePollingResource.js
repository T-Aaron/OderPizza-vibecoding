import { useCallback, useEffect, useState } from 'react';

const POLL_INTERVAL_MS = 10000;

// load must be memoized. Each cycle waits for the previous request to settle;
// cleanup aborts the request and prevents results from an old key reaching UI.
export function usePollingResource(
  load,
  { key, enabled = true, interval = POLL_INTERVAL_MS },
) {
  const [state, setState] = useState({
    key,
    data: null,
    error: null,
    loading: true,
  });
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timer;

    async function poll() {
      try {
        const data = await load(controller.signal);
        if (!controller.signal.aborted)
          setState({ key, data, error: null, loading: false });
      } catch (error) {
        if (!controller.signal.aborted) {
          setState((previous) => ({
            key,
            data: previous.key === key ? previous.data : null,
            error,
            loading: false,
          }));
        }
      } finally {
        if (!controller.signal.aborted && interval > 0)
          timer = setTimeout(poll, interval);
      }
    }

    poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [load, key, enabled, interval, revision]);

  const replaceData = useCallback(
    (data) => setState({ key, data, error: null, loading: false }),
    [key],
  );
  const current =
    state.key === key ? state : { data: null, error: null, loading: enabled };
  return { ...current, refresh, replaceData };
}
