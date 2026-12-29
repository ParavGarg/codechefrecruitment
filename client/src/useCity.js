import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCity } from "./api.js";

const POLL_INTERVAL_MS = 2000;
const MAX_CONSECUTIVE_500 = 3;

export function useCity() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connectionLost, setConnectionLost] = useState(false);
  const [clockOffset, setClockOffset] = useState(0);

  const latestTimestampRef = useRef(0);
  const consecutive500Ref = useRef(0);
  const cancelledRef = useRef(false);

  const applySuccess = useCallback((result) => {
    consecutive500Ref.current = 0;
    setConnectionLost(false);
    setLoading(false);

    const ts = result && typeof result.timestamp === "number" ? result.timestamp : 0;
    if (ts >= latestTimestampRef.current) {
      latestTimestampRef.current = ts;
      if (ts > 0) {
        setClockOffset(ts - Date.now());
      }
      setData(result);
    }
  }, []);

  const handleFailure = useCallback((err) => {
    if (err && err.isNetworkError) {
      consecutive500Ref.current = 0;
      setConnectionLost(true);
    } else if (err && err.status >= 500) {
      consecutive500Ref.current += 1;
      if (consecutive500Ref.current >= MAX_CONSECUTIVE_500) {
        setConnectionLost(true);
      }
    }
  }, []);

  const refetch = useCallback(async () => {
    try {
      const result = await fetchCity();
      if (cancelledRef.current) return;
      applySuccess(result);
    } catch (err) {
      if (cancelledRef.current || (err && err.name === "AbortError")) return;
      handleFailure(err);
    }
  }, [applySuccess, handleFailure]);

  useEffect(() => {
    cancelledRef.current = false;
    let timeoutId = null;
    let activeController = null;

    async function poll() {
      if (cancelledRef.current) return;

      activeController = new AbortController();

      try {
        const result = await fetchCity(activeController.signal);
        if (cancelledRef.current) return;
        applySuccess(result);
      } catch (err) {
        if (cancelledRef.current || (err && err.name === "AbortError")) return;
        handleFailure(err);
      } finally {
        activeController = null;
        if (!cancelledRef.current) {
          timeoutId = setTimeout(poll, POLL_INTERVAL_MS);
        }
      }
    }

    poll();

    return () => {
      cancelledRef.current = true;
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
      if (activeController) {
        activeController.abort();
      }
    };
  }, [applySuccess, handleFailure]);

  return { data, loading, connectionLost, clockOffset, refetch };
}
