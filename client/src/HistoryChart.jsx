import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchCityHistory } from "./api.js";

const POLL_INTERVAL_MS = 2000;

const SERIES = {
  happiness: { key: "happiness", label: "Happiness" },
  avgPollution: { key: "avgPollution", label: "Pollution" },
};

function formatTimeTick(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function HistoryChart() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [metric, setMetric] = useState("happiness");

  useEffect(() => {
    let cancelled = false;
    let timeoutId = null;
    let activeController = null;

    async function poll() {
      if (cancelled) return;
      activeController = new AbortController();

      try {
        const items = await fetchCityHistory(100, activeController.signal);
        if (cancelled) return;
        setLoading(false);
        if (Array.isArray(items)) {
          setHistory(items);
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

  const activeSeries = SERIES[metric];

  return (
    <div className="history-panel">
      <div className="history-toolbar">
        <div className="history-toggle" role="group" aria-label="Chart metric">
          <button
            type="button"
            className={metric === "happiness" ? "toggle-active" : "toggle-inactive"}
            aria-pressed={metric === "happiness"}
            onClick={() => setMetric("happiness")}
          >
            Happiness
          </button>
          <button
            type="button"
            className={metric === "avgPollution" ? "toggle-active" : "toggle-inactive"}
            aria-pressed={metric === "avgPollution"}
            onClick={() => setMetric("avgPollution")}
          >
            Pollution
          </button>
        </div>
      </div>

      {loading && history.length === 0 ? (
        <p className="status-text">Loading history...</p>
      ) : (
        <div className="history-chart-wrap tabular">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart
              data={history}
              margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid stroke="#E4EEF3" strokeDasharray="3 3" />
              <XAxis
                dataKey="timestamp"
                tickFormatter={formatTimeTick}
                tick={{ fontSize: 12, fill: "#4A6072" }}
                stroke="#4A6072"
                minTickGap={36}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 12, fill: "#4A6072" }}
                stroke="#4A6072"
              />
              <Tooltip
                labelFormatter={(ts) => formatTimeTick(ts)}
                formatter={(value) => [value, activeSeries.label]}
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #3D5064",
                  borderRadius: "8px",
                  boxShadow: "none",
                  fontSize: "12px",
                  color: "#14283B",
                }}
              />
              <Line
                type="monotone"
                dataKey={activeSeries.key}
                name={activeSeries.label}
                stroke="#1F4FD8"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
