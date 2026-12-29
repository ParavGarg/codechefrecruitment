import { useEffect, useRef } from "react";
import { AlertTriangle, X, ZapOff } from "lucide-react";
import { formatElapsed, getEventLabel } from "./DistrictPlate.jsx";
import { getLevel } from "./levels.js";

const METRICS = [
  { key: "traffic", label: "Traffic" },
  { key: "power", label: "Power" },
  { key: "pollution", label: "Pollution" },
];

export default function DistrictDetailPanel({ district, serverNow, onClose }) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!district) return;

    if (closeButtonRef.current) {
      closeButtonRef.current.focus();
    }

    function handleKeyDown(e) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [district, onClose]);

  if (!district) {
    return null;
  }

  const isPowerOff = !district.powerOn;
  const activeEvent = district.activeEvent;

  return (
    <div
      className="detail-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="detail-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-panel-title"
      >
        <div className="detail-panel-header">
          <div>
            <h2 id="detail-panel-title" className="detail-panel-title">
              {district.name}
            </h2>
            <p className="detail-panel-status">
              {isPowerOff ? "Power off" : "Power on"}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={`Close ${district.name} details`}
          >
            <X size={16} aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Active event</h3>
          {activeEvent ? (
            <div className="district-event-tag" role="status">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>{getEventLabel(activeEvent.type)}</span>
              <span className="district-event-time tabular">
                {formatElapsed(activeEvent.startedAt, serverNow)}
              </span>
            </div>
          ) : (
            <p className="status-text">No active event.</p>
          )}
        </div>

        {isPowerOff && (
          <div className="detail-power-note">
            <ZapOff size={15} aria-hidden="true" />
            <span>Power is currently turned off in this district.</span>
          </div>
        )}

        <div className="detail-section">
          <h3 className="detail-section-title">Live metrics</h3>
          <div className="district-metrics">
            {METRICS.map(({ key, label }) => {
              const value = district[key];
              const level = getLevel(value);

              return (
                <div className="metric-row" key={key}>
                  <div className="metric-meta">
                    <span className="metric-label">{label}</span>
                    <div className="metric-values">
                      <span className="metric-number tabular">{value}</span>
                      <span className={`level-badge level-${level.key}`}>
                        {level.label}
                      </span>
                    </div>
                  </div>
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
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
