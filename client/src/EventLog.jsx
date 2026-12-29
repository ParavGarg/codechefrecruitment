import { useEffect, useRef, useState } from "react";
import { fetchEvents } from "./api.js";

const POLL_INTERVAL_MS = 2000;
const MAX_ENTRIES = 200;

function getTypeLabel(type) {
  if (type === "ACTION") return "Action";
  if (type === "EVENT") return "Event";
  if (type === "RESOLVED") return "Resolved";
  return type;
}

function formatLocalTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function EventLog() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const newestTsRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let timeoutId = null;
    let activeController = null;

    async function poll() {
      if (cancelled) return;
      activeController = new AbortController();

      try {
        const items = await fetchEvents(
          newestTsRef.current,
          activeController.signal
        );
        if (cancelled) return;
        setLoading(false);

        if (Array.isArray(items) && items.length > 0) {
          const maxTs = items.reduce(
            (max, item) => (item.timestamp > max ? item.timestamp : max),
            newestTsRef.current ?? 0
          );
          newestTsRef.current = maxTs;

          setEntries((prev) => {
            const existing = new Set(prev.map((e) => e.timestamp));
            const fresh = [];
            for (let i = items.length - 1; i >= 0; i -= 1) {
              const item = items[i];
              if (!existing.has(item.timestamp)) {
                existing.add(item.timestamp);
                fresh.push(item);
              }
            }
            if (fresh.length === 0) return prev;
            return [...fresh, ...prev].slice(0, MAX_ENTRIES);
          });
        }
      } catch (err) {
        if (cancelled || (err && err.name === "AbortError")) return;
      } finally {
        activeController = null;
        if (!cancelled) {
          timeoutId = setTimeout(poll, POLL_INTERVAL_MS);
        }
      }
    }

    poll();

    return () => {
      cancelled = true;
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
      if (activeController) {
        activeController.abort();
      }
    };
  }, []);

  return (
    <div className="event-log-panel">
      {loading && entries.length === 0 ? (
        <p className="status-text event-log-empty">Loading events...</p>
      ) : entries.length === 0 ? (
        <p className="status-text event-log-empty">No events yet.</p>
      ) : (
        <ul className="event-log-list">
          {entries.map((entry) => {
            const typeKey = String(entry.type || "").toLowerCase();
            return (
              <li
                key={entry.timestamp}
                className={`event-log-item event-log-item-${typeKey}`}
              >
                <div className="event-log-row-top">
                  <span className="event-log-type-group">
                    <span
                      className={`event-dot event-dot-${typeKey}`}
                      aria-hidden="true"
                    />
                    <span className="event-type-label">
                      {getTypeLabel(entry.type)}
                    </span>
                  </span>
                  <time
                    className="event-log-time tabular"
                    dateTime={new Date(entry.timestamp).toISOString()}
                  >
                    {formatLocalTime(entry.timestamp)}
                  </time>
                </div>
                <p className="event-log-message">{entry.message}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
