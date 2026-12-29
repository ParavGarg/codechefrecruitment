import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bus, Power, Trees, ZapOff } from "lucide-react";
import { postDistrictAction } from "./api.js";
import { getLevel } from "./levels.js";

const METRICS = [
  { key: "traffic", label: "Traffic" },
  { key: "power", label: "Power" },
  { key: "pollution", label: "Pollution" },
];

export function getEventLabel(type) {
  if (type === "TRAFFIC_JAM") return "Traffic jam";
  if (type === "POWER_OUTAGE") return "Power outage";
  return type;
}

export function formatElapsed(startedAt, serverNow) {
  const totalSeconds = Math.max(0, Math.floor((serverNow - startedAt) / 1000));
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

export default function DistrictPlate({
  district,
  serverNow,
  isSelected,
  isActionHighlighted,
  onActionSuccess,
  onSelect,
}) {
  const [inFlight, setInFlight] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function handleAction(action) {
    if (inFlight) return;
    setInFlight(true);
    setFeedback(null);

    try {
      const result = await postDistrictAction(district.id, action);
      if (!mountedRef.current) return;

      if (result && typeof result.message === "string") {
        setFeedback({ type: "success", text: result.message });
      }

      if (onActionSuccess) {
        onActionSuccess(district.id);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      const text = err && err.message ? err.message : "Request failed";
      setFeedback({ type: "error", text });
    } finally {
      if (mountedRef.current) {
        setInFlight(false);
      }
    }
  }

  const isPowerOff = !district.powerOn;
  const activeEvent = district.activeEvent;
  const plateClasses = [
    "district-plate",
    isPowerOff ? "district-plate-off" : "",
    activeEvent ? "district-plate-event" : "",
    isSelected ? "district-plate-selected" : "",
    isActionHighlighted ? "district-plate-highlighted" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article className={plateClasses} aria-label={district.name}>
      <div className="district-plate-header">
        <div className="district-title-group">
          <h3 className="district-name">{district.name}</h3>
          <button
            type="button"
            className="btn-details"
            onClick={() => onSelect && onSelect(district.id)}
            aria-label={`Details for ${district.name}`}
          >
            Details
          </button>
        </div>
        {isPowerOff && (
          <span className="power-off-badge">
            <ZapOff size={13} aria-hidden="true" />
            <span>Power off</span>
          </span>
        )}
      </div>

      {activeEvent && (
        <div
          className="district-event-tag"
          key={`${district.id}-${activeEvent.startedAt}`}
          role="status"
        >
          <AlertTriangle size={14} aria-hidden="true" />
          <span>{getEventLabel(activeEvent.type)}</span>
          <span className="district-event-time tabular">
            {formatElapsed(activeEvent.startedAt, serverNow)}
          </span>
        </div>
      )}

      <div className="district-metrics">
        {METRICS.map(({ key, label }) => {
          const value = district[key];
          const level = getLevel(value);

          return (
            <div className="plate-metric-item" key={key}>
              <div className="plate-metric-row">
                <span className="metric-label">{label}</span>
                <span className="metric-number tabular">{value}</span>
                <span className={`level-badge level-${level.key}`}>
                  {level.label}
                </span>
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
                  style={{
                    width: `${Math.min(100, Math.max(0, Number(value) || 0))}%`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="district-actions">
        <button
          type="button"
          className="btn-outline-action"
          disabled={inFlight}
          onClick={() => handleAction("add_bus")}
        >
          <Bus size={15} aria-hidden="true" />
          <span>Add bus</span>
        </button>

        <button
          type="button"
          className="btn-outline-action"
          disabled={inFlight}
          onClick={() => handleAction("plant_trees")}
        >
          <Trees size={15} aria-hidden="true" />
          <span>Plant trees</span>
        </button>

        <button
          type="button"
          className={isPowerOff ? "btn-power-on" : "btn-power-off"}
          disabled={inFlight}
          onClick={() => handleAction("toggle_power")}
        >
          <Power size={15} aria-hidden="true" />
          <span>{isPowerOff ? "Turn power on" : "Turn power off"}</span>
        </button>
      </div>

      {feedback && (
        <p
          className={`district-feedback district-feedback-${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.text}
        </p>
      )}
    </article>
  );
}
