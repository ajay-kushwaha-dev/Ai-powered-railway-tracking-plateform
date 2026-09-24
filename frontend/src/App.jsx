import { useState, useEffect } from "react";
import "./App.css";
import "leaflet/dist/leaflet.css";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

setWorkerUrl(workerUrl);
import {
  MapContainer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";

const trainIcon = L.divIcon({
  className: "train-marker",
  html: `
          <div class="train-marker-inner">
                🚆
                    </div>
                      `,
  iconSize: [42, 42],
  iconAnchor: [21, 21],
  popupAnchor: [0, -21],
});

function MapAutoFit({
  mapLocation,
  nextLocation,
  route = []
}) {
  const map = useMap();

  useEffect(() => {
    if (!mapLocation) return;

    // If the entire route is available, fit it along the whole route.
    if (route && route.length > 1) {
      const validPoints = route
        .filter((stop) => stop && stop.lat != null && stop.lng != null)
        .map((stop) => [Number(stop.lat), Number(stop.lng)]);

      if (validPoints.length > 1) {
        map.fitBounds(validPoints, {
          padding: [40, 40],
          maxZoom: 10,
        });
        return;
      }
    }

    //Fallback: If there is no route, fit to the current + next station.
    const points = [
      [mapLocation.lat, mapLocation.lon],
    ];

    if (nextLocation && nextLocation.lat != null && nextLocation.lon != null) {
      points.push([
        nextLocation.lat,
        nextLocation.lon,
      ]);
    }

    if (points.length > 1) {
      map.fitBounds(points, {
        padding: [50, 50],
        maxZoom: 10,
      });
    } else {
      map.setView([mapLocation.lat, mapLocation.lon], 10);
    }
  }, [map, mapLocation, nextLocation, route]);

  return null;
}

function MapLibreLayer() {
  const map = useMap();

  useEffect(() => {
    const gl = maplibreGL({
      style: "https://tiles.openfreemap.org/styles/liberty",
    });

    gl.addTo(map);

    return () => {
      map.removeLayer(gl);
    };
  }, [map]);

  return null;
}

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});
function ChangeMapView({ coords }) {
  const map = useMap();
  if (coords) {
    map.setView([coords.lat, coords.lon], 9);
  }
  return null;
}

function App() {
  const [trainNumber, setTrainNumber] = useState("");
  const [train, setTrain] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mapLocation, setMapLocation] = useState(null);
  const [nextLocation, setNextLocation] = useState(null);
  const [history, setHistory] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [alert, setAlert] = useState(null);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [route, setRoute] = useState([]);

  const getCoordinates = async (station) => {
    if (!station) return null;
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          station + " railway station, India"
        )}&limit=1`
      );
      const data = await response.json();
      if (data && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lon: parseFloat(data[0].lon),
        };
      }
    } catch (err) {
      console.error("Location lookup failed:", err);
    }
    return null;
  };

  const searchTrain = async () => {
    const trimmedTrainNumber = trainNumber.trim();
    if (!trimmedTrainNumber) {
      setError("Please enter a valid train number.");
      setTrain(null);
      return;
    }
    setLoading(true);
    setError("");
    setTrain(null);
    setPrediction(null);
    setAlert(null);
    setRoute([]);

    try {
      const response = await fetch(`/api/railway/train/${trimmedTrainNumber}/clean`);
      if (!response.ok) {
        throw new Error("Train data not found. Please verify the train number.");
      }

      const data = await response.json();
      setTrain(data);
      try {
        const predRes = await fetch(`/api/railway/train/${trimmedTrainNumber}/prediction`);
        if (predRes.ok) {
          const predData = await predRes.json();
          setPrediction(predData);

          const currentDelay = Number(data.delayMinutes) || 0;
          const predictedDelay = Number(predData.predictedDelay15Min) || 0;

          if (currentDelay >= 60) {
            setAlert({
              type: "danger",
              title: "High Delay Alert",
              message: `Train ${data.trainNumber} is currently delayed by ${currentDelay} minutes.`,
            });
          } else if (predictedDelay > currentDelay + 10) {
            setAlert({
              type: "warning",
              title: "AI Delay Prediction Alert",
              message: `AI predicts delay may rise to ${predictedDelay} minutes soon.`,
            });
          }
        }
      } catch (e) {
        console.error("Prediction fetch failed:", e);
      }
      // Fetch Delay History
      try {
        const histRes = await fetch(`/api/railway/train/${trimmedTrainNumber}/history`);
        if (histRes.ok) {
          const histData = await histRes.json();
          setHistory(Array.isArray(histData) ? histData : []);
        }
      } catch (e) {
        console.error("History fetch failed:", e);
      }

      // Fetch Train Route
      try {
        const routeResponse = await fetch(
          `/api/railway/train/${trimmedTrainNumber}/route`
        );

        let currentRoute = [];
        if (routeResponse.ok) {
          const routeData = await routeResponse.json();
          currentRoute = Array.isArray(routeData) ? routeData : [];
          setRoute(currentRoute);
        } else {
          setRoute([]);
        }

        // Fetch Geo Coordinate
        let currentCoords = null;
        let nextCoords = null;

        if (currentRoute.length > 0) {
          const currMatch = currentRoute.find(
            (s) =>
              s.name?.toLowerCase().trim() === data.currentStation?.toLowerCase().trim() ||
              s.code?.toLowerCase().trim() === data.currentStation?.toLowerCase().trim()
          );

          const nextMatch = currentRoute.find(
            (s) =>
              s.name?.toLowerCase().trim() === data.nextStation?.toLowerCase().trim() ||
              s.code?.toLowerCase().trim() === data.nextStation?.toLowerCase().trim()
          );

          if (currMatch && currMatch.lat != null && currMatch.lng != null) {
            currentCoords = { lat: Number(currMatch.lat), lon: Number(currMatch.lng) };
          }

          if (nextMatch && nextMatch.lat != null && nextMatch.lng != null) {
            nextCoords = { lat: Number(nextMatch.lat), lon: Number(nextMatch.lng) };
          }
        }

        if (!currentCoords) {
          currentCoords = await getCoordinates(data.currentStation);
        }
        if (!nextCoords) {
          nextCoords = await getCoordinates(data.nextStation);
        }

        if (!currentCoords && currentRoute.length > 0) {
          currentCoords = {
            lat: Number(currentRoute[0].lat),
            lon: Number(currentRoute[0].lng),
          };
        }

        if (!currentCoords) {
          currentCoords = { lat: 20.5937, lon: 78.9629 };
        }

        setMapLocation(currentCoords);
        setNextLocation(nextCoords);
      } catch (routeAndCoordErr) {
        console.error("Route & Coordinates error:", routeAndCoordErr);
        setMapLocation({ lat: 20.5937, lon: 78.9629 });
      }

    } catch (err) {
      setError(err.message || "Failed to connect to railway tracking servers.");
    } finally {
      setLoading(false);
    }

  };
  const scrollToSection = (id, sectionName) => {
    setActiveSection(sectionName);
    setSidebarOpen(false);
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="app">
      {/* SIDEBAR OVERLAY FOR MOBILE */}
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">🚆</div>
          <div>
            <h1>
              RailWay <span>AI</span>
            </h1>
            <p>Tracking Platform</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className={`nav-item ${activeSection === "dashboard" ? "active" : ""}`}
            onClick={() => scrollToSection("top", "dashboard")}
          >
            <span>⌂</span> Dashboard
          </button>
          <button
            type="button"
            className={`nav-item ${activeSection === "live" ? "active" : ""}`}
            onClick={() => scrollToSection("live-section", "live")}
          >
            <span>◉</span> Live Tracking
          </button>
          <button
            type="button"
            className={`nav-item ${activeSection === "history" ? "active" : ""}`}
            onClick={() => scrollToSection("history-section", "history")}
          >
            <span>▤</span> Train History
          </button>
          <button
            type="button"
            className={`nav-item ${activeSection === "ai" ? "active" : ""}`}
            onClick={() => scrollToSection("ai-section", "ai")}
          >
            <span>◈</span> AI Prediction
          </button>
          <button
            type="button"
            className={`nav-item ${activeSection === "alerts" ? "active" : ""}`}
            onClick={() => scrollToSection("alerts-section", "alerts")}
          >
            <span>♧</span> Alerts
          </button>
        </nav>

        <div className="quick-tips">
          <h3>💡 Quick Tips</h3>
          <p>
            Enter a 5-digit Indian Railway train number (e.g. 12919, 12002) to track live status.
          </p>
        </div>

        <div className="sidebar-train">🚄</div>
      </aside>
      {/* MAIN CONTAINER */}
      <main className="main">
        {/* HEADER */}
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle Menu"
          >
            ☰
          </button>

          <div className="page-title">
            <span>Dashboard</span>
          </div>

          <div className="top-actions">
            <div className="profile">
              <div className="avatar">AI</div>
              <span>Ajay Kushwaha</span>
            </div>
          </div>
        </header>
        {/* BODY CONTENT */}
        <div className="content">
          {/* SEARCH BOX */}
          <section className="search-panel">
            <label htmlFor="train-search">Track Live Train</label>
            <div className="search-row">
              <input
                id="train-search"
                type="text"
                placeholder="Enter Train Number (e.g. 12919, 12002)..."
                value={trainNumber}
                onChange={(e) => setTrainNumber(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && searchTrain()}
              />
              <button
                className="search-button"
                onClick={searchTrain}
                disabled={loading}
              >
                {loading ? "Searching..." : "⌕ Search Train"}
              </button>
              <button
                className="refresh-button"
                onClick={searchTrain}
                disabled={loading || !trainNumber.trim()}
              >
                ↻ Refresh
              </button>
            </div>
          </section>
          {/* LOADING STATE */}
          {loading && (
            <div className="message loading">
              <div className="spinner"></div>
              Fetching real-time data and AI telemetry...
            </div>
          )}

          {/* ERROR STATE */}
          {error && <div className="message error">⚠️ {error}</div>}

          {/* WELCOME / INITIAL STATE (Jab train search na ki gayi ho) */}
          {!train && !loading && (
            <div className="welcome">
              <div className="welcome-icon">🚆</div>
              <h2>Ready to Track</h2>
              <p>
                Enter any valid train number above to preview live coordinates,
                real-time delays, AI congestion forecasts, and route paths.
              </p>
            </div>
          )}

          {/* TRAIN FOUND CONTENT */}
          {train && !loading && (
            <>
              {/* STATS OVERVIEW */}
              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon train-icon">🚆</div>
                  <div className="stat-info">
                    <span>Train Name</span>
                    <strong>{train.trainName || "Express Special"}</strong>
                    <small className="running">● {train.status || "In Transit"}</small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon number-icon">🏷</div>
                  <div className="stat-info">
                    <span>Train Number</span>
                    <strong>{train.trainNumber}</strong>
                    <small>Indian Railways</small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon delay-icon">◷</div>
                  <div className="stat-info">
                    <span>Current Delay</span>
                    <strong className="delay-value">
                      {train.delayMinutes ?? 0} min
                    </strong>
                    <small>
                      {Number(train.delayMinutes) > 30 ? "Delayed" : "On Schedule"}
                    </small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon speed-icon">⌁</div>
                  <div className="stat-info">
                    <span>Speed</span>
                    <strong>{train.speedKmph || 0} km/h</strong>
                    <small>
                      {Number(train.speedKmph) > 0 ? "Moving" : "Halted"}
                    </small>
                  </div>
                </div>

                <div className="stat-card last-updated">
                  <div className="stat-icon update-icon">▣</div>
                  <div className="stat-info">
                    <span>Status</span>
                    <strong>Live Satellite</strong>
                    <small>Telemetry Active</small>
                  </div>
                </div>
              </section>
              {/* TIMELINE & MAP */}
              <section className="dashboard-grid">
                <div className="panel live-panel" id="live-section">
                  <div className="panel-header">
                    <h2><i className="live-dot"></i> Live Train Status</h2>
                    <span className="live-badge">GPS ACTIVE</span>
                  </div>

                  <div className="timeline">
                    <div className="timeline-item">
                      <div className="timeline-marker current">🚉</div>
                      <div className="timeline-content">
                        <div className="timeline-top">
                          <span>Current Station</span>
                          <b className="current-badge">Current</b>
                        </div>
                        <h3>{train.currentStation || "En Route"}</h3>
                        <div className="timeline-bottom">
                          <span>Delay: {train.delayMinutes ?? 0} min</span>
                        </div>
                      </div>
                    </div>

                    <div className="timeline-line"></div>

                    <div className="timeline-item">
                      <div className="timeline-marker next">📍</div>
                      <div className="timeline-content">
                        <div className="timeline-top">
                          <span>Next Station</span>
                          <b className="upcoming">Upcoming</b>
                        </div>
                        <h3>{train.nextStation || "Calculating..."}</h3>
                      </div>
                    </div>
                  </div>
                </div>
                {/* INTERACTIVE LEAFLET MAP */}
                <div className="panel map-panel">
                  <div className="panel-header">
                    <h2>Live Location</h2>
                    <span className="map-live">● Updated just now</span>
                  </div>

                  <div className="map-container-box">
                    {mapLocation ? (
                      <MapContainer
                        center={[mapLocation.lat, mapLocation.lon]}
                        zoom={10}
                        scrollWheelZoom={true}
                        className="leaflet-map"
                      >

                        <MapLibreLayer />

                        { /* Automatically fit current + next station */}
                        <MapAutoFit
                          mapLocation={mapLocation}
                          nextLocation={nextLocation}
                          route={route}
                        />


                        {/* Train / Current Location */}
                        <Marker
                          position={[
                            mapLocation.lat,
                            mapLocation.lon,
                          ]}
                          icon={trainIcon}
                        >
                          <Popup>
                            <div className="train-popup">
                              <strong>🚆 {train.trainName}</strong>

                              <br />

                              <span>
                                Train No: {train.trainNumber}
                              </span>

                              <br />

                              <span>
                                Current Station:{" "}
                                {train.currentStation || "Unknown"}
                              </span>

                              <br />

                              <span>
                                Delay: {train.delayMinutes} min
                              </span>

                              <br />

                              <span>
                                Status: {train.status || "Running"}
                              </span>
                            </div>
                          </Popup>
                        </Marker>

                        {/* Next Station */}
                        {nextLocation && (
                          <Marker
                            position={[
                              nextLocation.lat,
                              nextLocation.lon,
                            ]}
                          >
                            <Popup>
                              <strong>📍 Next Station</strong>
                              <br />
                              {train.nextStation || "Unknown"}
                            </Popup>
                          </Marker>
                        )}

                        {/* Full Train Route */}
                        {route.length > 1 && (
                          <Polyline
                            positions={[...route]
                              .filter(
                                (stop) =>
                                  stop &&
                                  stop.lat != null &&
                                  stop.lng != null
                              )
                              .sort(
                                (a, b) =>
                                  Number(a.sequence) -
                                  Number(b.sequence)
                              )
                              .map((stop) => [
                                Number(stop.lat),
                                Number(stop.lng),
                              ])}
                            pathOptions={{
                              color: "#087eea",
                              weight: 5,
                              opacity: 0.85,
                            }}
                          />
                        )}
                      </MapContainer>
                    ) : (
                      <div className="map-loading">
                        Loading map location...
                      </div>
                    )}
                  </div>
                </div>
              </section>
              {/* DELAY HISTORY & AI FORECAST */}
              <section className="bottom-grid" id="history-section">
                <div className="panel history-panel">
                  <div className="panel-header">
                    <h2>Delay History Trend</h2>
                  </div>

                  <div className="history-table-wrapper">
                    {history && history.length > 0 ? (
                      <table className="history-table">
                        <thead>
                          <tr>
                            <th>Station</th>
                            <th>Next Stop</th>
                            <th>Delay</th>
                            <th>Speed</th>
                            <th>Timestamp</th>
                          </tr>
                        </thead>
                        <tbody>
                          {history.slice(0, 8).map((record, index) => (
                            <tr key={record.id || index}>
                              <td>{record.currentStation || "N/A"}</td>
                              <td>{record.nextStation || "N/A"}</td>
                              <td className="delay-text">{record.delayMinutes ?? 0}m</td>
                              <td>{record.speedKmph ?? 0} km/h</td>
                              <td>
                                {record.recordedAt
                                  ? new Date(record.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                  : "Recently"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="no-history">No past delay trends logged yet for this trip.</p>
                    )}
                  </div>
                </div>
                {/* AI PREDICTION CARD */}
                <div className="panel ai-panel" id="ai-section">
                  <div className="panel-header">
                    <h2>🤖 AI Delay Predictor</h2>
                    <span className="ai-tag">ML Engine</span>
                  </div>

                  <div className="ai-content">
                    <span className="prediction-label">Estimated Delay (Next 15m)</span>
                    <div className="prediction-value">
                      {prediction?.predictedDelay15Min != null
                        ? `${prediction.predictedDelay15Min} min`
                        : `${train.delayMinutes ?? 0} min`}
                    </div>
                    <p>
                      Neural analysis based on track traffic and historical congestion.
                    </p>
                  </div>
                </div>
              </section>

              {/* ALERTS SECTION */}
              <section className="panel alerts-panel" id="alerts-section">
                <div className="panel-header">
                  <h2>🔔 Notifications & Warnings</h2>
                  <span className="ai-tag">{alert ? "Action Required" : "Normal"}</span>
                </div>

                {alert ? (
                  <div className={`alert-item ${alert.type}`}>
                    <div className="alert-item-icon">
                      {alert.type === "danger" ? "⚠️" : "🤖"}
                    </div>
                    <div className="alert-item-content">
                      <strong>{alert.title}</strong>
                      <p>{alert.message}</p>
                    </div>
                  </div>
                ) : (
                  <div className="no-alerts">
                    <span>✓</span>
                    <p>No critical track or delay warnings found.</p>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>
      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="mobile-nav">
        <div
          className={`mobile-nav-item ${activeSection === "dashboard" ? "active" : ""}`}
          onClick={() => scrollToSection("top", "dashboard")}
        >
          <span>⌂</span> Dashboard
        </div>
        <div
          className={`mobile-nav-item ${activeSection === "live" ? "active" : ""}`}
          onClick={() => scrollToSection("live-section", "live")}
        >
          <span>◉</span> Live
        </div>
        <div
          className={`mobile-nav-item ${activeSection === "history" ? "active" : ""}`}
          onClick={() => scrollToSection("history-section", "history")}
        >
          <span>▤</span> History
        </div>
        <div
          className={`mobile-nav-item ${activeSection === "ai" ? "active" : ""}`}
          onClick={() => scrollToSection("ai-section", "ai")}
        >
          <span>◈</span> AI
        </div>
      </nav>
    </div>
  );
}

export default App;
