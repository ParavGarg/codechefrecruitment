import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import CityMap from "./CityMap.jsx";
import DistrictDetailPanel from "./DistrictDetailPanel.jsx";
import DistrictPlate, { formatElapsed, getEventLabel } from "./DistrictPlate.jsx";
import EventLog from "./EventLog.jsx";
import HistoryChart from "./HistoryChart.jsx";
import Summary from "./Summary.jsx";
import { useCity } from "./useCity.js";

const HIGHLIGHT_MS = 1500;

export default function App() {
  const { data, loading, connectionLost, clockOffset, refetch } = useCity();
  const [now, setNow] = useState(() => Date.now());
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [selectedDistrictId, setSelectedDistrictId] = useState(null);
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [actionHighlightedId, setActionHighlightedId] = useState(null);

  const actionTimerRef = useRef(null);

  const districts = data?.districts ?? [];
  const activeEventDistricts = districts.filter((d) => d.activeEvent !== null);
  const hasActiveEvents = activeEventDistricts.length > 0;

  useEffect(() => {
    if (!hasActiveEvents) return;
    setNow(Date.now());
    const intervalId = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(intervalId);
  }, [hasActiveEvents]);

  useEffect(() => {
    return () => {
      if (actionTimerRef.current !== null) {
        clearTimeout(actionTimerRef.current);
      }
    };
  }, []);

  function handleActionSuccess(districtId) {
    if (actionTimerRef.current !== null) {
      clearTimeout(actionTimerRef.current);
    }
    setActionHighlightedId(districtId);
    actionTimerRef.current = setTimeout(() => {
      setActionHighlightedId(null);
      actionTimerRef.current = null;
    }, HIGHLIGHT_MS);

    refetch();
  }

  const serverNow = now + clockOffset;

  const filteredDistricts = districts.filter((d) =>
    filter === "events" ? d.activeEvent !== null : true
  );

  // Desktop default order: left [residential, industrial], right [commercial, green]
  const byId = Object.fromEntries(filteredDistricts.map((d) => [d.id, d]));

  let leftPlates = [];
  let rightPlates = [];

  if (sortBy === "default") {
    leftPlates = [byId.residential, byId.industrial].filter(Boolean);
    rightPlates = [byId.commercial, byId.green].filter(Boolean);
  } else {
    const sorted = [...filteredDistricts].sort((a, b) => {
      if (sortBy === "pollution") return b.pollution - a.pollution;
      if (sortBy === "traffic") return b.traffic - a.traffic;
      return 0;
    });
    leftPlates = sorted.slice(0, 2);
    rightPlates = sorted.slice(2, 4);
  }

  const selectedDistrict =
    selectedDistrictId !== null
      ? districts.find((d) => d.id === selectedDistrictId) ?? null
      : null;

  return (
    <div className="app">
      <header className="top-band">
        <div className="top-band-inner">
          <div className="site-brand">
            <h1 className="site-title">The Living City</h1>
            <p className="site-subtitle">Daytime city operations</p>
          </div>
          <section className="summary-area" aria-label="City summary">
            <Summary summary={data?.summary} loading={loading && !data} />
          </section>
        </div>
      </header>

      {connectionLost && (
        <div className="banner banner-alert" role="alert">
          <div className="banner-inner">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Connection lost. Retrying automatically.</span>
          </div>
        </div>
      )}

      <main className="layout">
        <section className="districts-area" aria-label="Districts">
          <div className="section-header districts-header">
            <h2 className="section-title">City map</h2>
            <div className="districts-controls">
              <div
                className="segmented-control"
                role="group"
                aria-label="Filter districts"
              >
                <button
                  type="button"
                  className={filter === "all" ? "seg-btn seg-active" : "seg-btn"}
                  aria-pressed={filter === "all"}
                  onClick={() => setFilter("all")}
                >
                  All
                </button>
                <button
                  type="button"
                  className={
                    filter === "events" ? "seg-btn seg-active" : "seg-btn"
                  }
                  aria-pressed={filter === "events"}
                  onClick={() => setFilter("events")}
                >
                  With active events
                </button>
              </div>

              <div
                className="segmented-control"
                role="group"
                aria-label="Sort districts"
              >
                <button
                  type="button"
                  className={
                    sortBy === "default" ? "seg-btn seg-active" : "seg-btn"
                  }
                  aria-pressed={sortBy === "default"}
                  onClick={() => setSortBy("default")}
                >
                  Default
                </button>
                <button
                  type="button"
                  className={
                    sortBy === "pollution" ? "seg-btn seg-active" : "seg-btn"
                  }
                  aria-pressed={sortBy === "pollution"}
                  onClick={() => setSortBy("pollution")}
                >
                  Pollution
                </button>
                <button
                  type="button"
                  className={
                    sortBy === "traffic" ? "seg-btn seg-active" : "seg-btn"
                  }
                  aria-pressed={sortBy === "traffic"}
                  onClick={() => setSortBy("traffic")}
                >
                  Traffic
                </button>
              </div>
            </div>
          </div>

          <div className="event-alerts-strip" aria-label="Active district alerts">
            {hasActiveEvents ? (
              <div className="event-alerts-bar" role="alert">
                <div className="event-alerts-count tabular">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>
                    {activeEventDistricts.length}{" "}
                    {activeEventDistricts.length === 1
                      ? "active event"
                      : "active events"}
                  </span>
                </div>
                <div className="event-alerts-chips">
                  {activeEventDistricts.map((d) => (
                    <span
                      className="event-alert-chip"
                      key={`${d.id}-${d.activeEvent.startedAt}`}
                    >
                      <span className="event-chip-district">{d.name}</span>
                      <span className="event-chip-type">
                        {getEventLabel(d.activeEvent.type)}
                      </span>
                      <span className="event-chip-duration tabular">
                        {formatElapsed(d.activeEvent.startedAt, serverNow)}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="calm-status">
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>All districts are calm.</span>
              </div>
            )}
          </div>

          {loading && !data ? (
            <div className="district-grid-loading">
              <p className="status-text">Loading city data...</p>
            </div>
          ) : (
            <div className="map-plates-layout">
              <div className="plates-column plates-left">
                {leftPlates.map((district) => (
                  <DistrictPlate
                    key={district.id}
                    district={district}
                    serverNow={serverNow}
                    isSelected={selectedBlockId === district.id}
                    isActionHighlighted={actionHighlightedId === district.id}
                    onActionSuccess={handleActionSuccess}
                    onSelect={setSelectedDistrictId}
                  />
                ))}
              </div>

              <div className="map-center">
                <CityMap
                  districts={districts}
                  filter={filter}
                  selectedBlockId={selectedBlockId}
                  actionHighlightedId={actionHighlightedId}
                  onSelectBlock={(id) =>
                    setSelectedBlockId((prev) => (prev === id ? null : id))
                  }
                />
                {filteredDistricts.length === 0 && (
                  <div className="district-grid-empty">
                    <p className="status-text">
                      No districts have an active event.
                    </p>
                  </div>
                )}
              </div>

              <div className="plates-column plates-right">
                {rightPlates.map((district) => (
                  <DistrictPlate
                    key={district.id}
                    district={district}
                    serverNow={serverNow}
                    isSelected={selectedBlockId === district.id}
                    isActionHighlighted={actionHighlightedId === district.id}
                    onActionSuccess={handleActionSuccess}
                    onSelect={setSelectedDistrictId}
                  />
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="bottom-columns">
          <section className="history-area" aria-label="City history">
            <div className="section-header">
              <h2 className="section-title">History</h2>
            </div>
            <HistoryChart />
          </section>

          <aside className="event-log-column" aria-label="Event log">
            <div className="section-header">
              <h2 className="section-title">Event log</h2>
            </div>
            <EventLog />
          </aside>
        </div>
      </main>

      <DistrictDetailPanel
        district={selectedDistrict}
        serverNow={serverNow}
        onClose={() => setSelectedDistrictId(null)}
      />
    </div>
  );
}
