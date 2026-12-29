import { getLevel } from "./levels.js";

const AVERAGES = [
  { key: "avgTraffic", label: "Avg traffic" },
  { key: "avgPower", label: "Avg power" },
  { key: "avgPollution", label: "Avg pollution" },
];

export default function Summary({ summary, loading }) {
  if (loading && !summary) {
    return (
      <div className="summary-loading">
        <p className="status-text">Loading city summary...</p>
      </div>
    );
  }

  if (!summary) {
    return null;
  }

  return (
    <div className="summary-bar">
      <div className="summary-happiness">
        <span className="summary-label">Happiness</span>
        <div className="summary-happiness-row">
          <span className="summary-happiness-value tabular">
            {summary.happiness}
          </span>
          <span className="summary-scale tabular">/ 100</span>
        </div>
      </div>

      <div className="summary-averages">
        {AVERAGES.map(({ key, label }) => {
          const value = summary[key];
          const level = getLevel(value);

          return (
            <div className="summary-metric" key={key}>
              <div className="summary-metric-top">
                <span className="summary-label">{label}</span>
                <span className={`level-badge level-${level.key}`}>
                  {level.label}
                </span>
              </div>
              <div className="summary-metric-bottom">
                <span className="summary-metric-value tabular">{value}</span>
                <div
                  className="metric-bar-track"
                  role="progressbar"
                  aria-label={`${label} level`}
                  aria-valuenow={value}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`metric-bar-fill level-fill-${level.key}`}
                    style={{ width: `${value}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
