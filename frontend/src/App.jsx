import { useEffect, useState } from "react";
import "./App.css";
import "leaflet/dist/leaflet.css";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
} from "react-leaflet";

import L from "leaflet";

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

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

  const searchTrain = async () => {
    if (!trainNumber.trim()) {
      setError("Please enter a train number");
      setTrain(null);
      return;
    }

    setLoading(true);
    setError("");
    setTrain(null);

    try {
      const response = await fetch(
        `/api/railway/train/${trainNumber.trim()}/clean`,
      );

      if (!response.ok) {
        throw new Error("Train data not found");
      }

      const data = await response.json();
      setTrain(data);

      // Get AI prediction
      try {
        const predictionResponse = await fetch(
          `/api/railway/train/${trainNumber.trim()}/prediction`,
        );

        if (predictionResponse.ok) {
          const predictionData = await predictionResponse.json();
          setPrediction(predictionData);

          const currentDelay = Number(data.delayMinutes) || 0;
          const predictedDelay =
            Number(predictionData.predictedDelay15Min) || 0;

          if (currentDelay >= 60) {
            setAlert({
              type: "danger",
              title: "High Delay Alert",
              message: `Train ${data.trainNumber} is currently delayed by ${currentDelay} minutes.`,
            });
          } else if (predictedDelay > currentDelay + 10) {
            setAlert({
              type: "warning",
              title: "AI Delay Alert",
              message: `AI predicts the delay may increase to ${predictedDelay} minutes in the next 15 minutes.`,
            });
          } else {
            setAlert(null);
          }
        } else {
          setPrediction(null);
          setAlert(null);
        }
      } catch (predictionError) {
        console.error("AI prediction error:", predictionError);
        setPrediction(null);
      }

      const historyResponse = await fetch(
        `/api/railway/train/${trainNumber.trim()}/history`,
      );

      if (historyResponse.ok) {
        const historyData = await historyResponse.json();
        setHistory(historyData);
      } else {
        setHistory([]);
      }

      console.log("CURRENT STATION:", data.currentStation);
      console.log("NEXT STATION:", data.nextStation);

      const currentCoords = await getCoordinates(data.currentStation);
      const nextCoords = await getCoordinates(data.nextStation);

      console.log("CURRENT COORDINATES:", currentCoords);
      console.log("NEXT COORDINATES:", nextCoords);

      setMapLocation(currentCoords);
      setNextLocation(nextCoords);
    } catch (err) {
      setError("Unable to fetch train data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getPrediction = async () => {
    try {
      const response = await fetch(
        `/api/railway/train/${trainNumber.trim()}/prediction`,
      );

      if (!response.ok) {
        throw new Error("Prediction failed");
      }

      const data = await response.json();

      return data;
    } catch (error) {
      console.error("AI prediction error:", error);
      return null;
    }
  };

  const getCoordinates = async (station) => {
    if (!station) return null;

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          station + ", India",
        )}&limit=1`,
      );

      const data = await response.json();

      if (data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lon: parseFloat(data[0].lon),
        };
      }
    } catch (error) {
      console.error("Location lookup failed:", error);
    }

    return null;
  };

  const refreshTrain = () => {
    if (trainNumber.trim()) {
      searchTrain();
    }
  };

  return (
    <div className="app">
      {/* SIDEBAR */}
      <aside className="sidebar">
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
          <div
            className={`nav-item ${activeSection === "dashboard" ? "active" : ""}`}
            onClick={() => {
              setActiveSection("dashboard");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <span>⌂</span>
            Dashboard
          </div>

          <div
            className="nav-item"
            onClick={() => {
              setActiveSection("live");

              document
                .getElementById("live-section")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <span>◉</span>
            Live Tracking
          </div>

          <div
            className="nav-item"
            onClick={() => {
              setActiveSection("history");
              document
                .getElementById("history-section")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <span>▤</span>
            Train History
          </div>

          <div
            className="nav-item"
            onClick={() => {
              setActiveSection("ai");
              document
                .getElementById("ai-section")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <span>◈</span>
            AI Prediction
          </div>

          <div className="nav-item">
            <span>⌖</span>
            Stations
          </div>

          <div
            className="nav-item"
            onClick={() => {
              setActiveSection("alerts");
              document
                .getElementById("alerts-section")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <span>♧</span>
            Alerts
          </div>

          <div className="nav-item">
            <span>⚙</span>
            Settings
          </div>

          <div className="nav-item">
            <span>ⓘ</span>
            About
          </div>
        </nav>

        <div className="quick-tips">
          <h3>💡 Quick Tips</h3>
          <p>
            Enter a train number to track its live status, delay, speed and
            route information.
          </p>
        </div>

        <div className="sidebar-train">🚄</div>
      </aside>

      {/* MAIN */}
      <main className="main">
        {/* TOP BAR */}
        <header className="topbar">
          <button className="menu-button">☰</button>

          <div className="page-title">
            <span>Dashboard</span>
          </div>

          <div className="top-actions">
            <button>☼</button>
            <button className="notification">
              ♧<b>3</b>
            </button>

            <div className="profile">
              <div className="avatar">AK</div>
              <span>Ajay Kushwaha</span>
              <small>⌄</small>
            </div>
          </div>
        </header>
        <div className="content">
          {/* SEARCH */}
          <section className="search-panel">
            <label>Enter Train Number</label>

            <div className="search-row">
              <input
                type="text"
                placeholder="Enter train number e.g. 12919"
                value={trainNumber}
                onChange={(e) => setTrainNumber(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    searchTrain();
                  }
                }}
              />

              <button
                className="search-button"
                onClick={searchTrain}
                disabled={loading}
              >
                {loading ? "Searching..." : "⌕  Search Train"}
              </button>

              <button
                className="refresh-button"
                onClick={refreshTrain}
                disabled={loading || !trainNumber}
              >
                ↻ &nbsp; Refresh
              </button>
            </div>
          </section>
          {/* LOADING */}
          {loading && (
            <div className="message loading">
              <div className="spinner"></div>
              Fetching live train data...
            </div>
          )}

          {/* ERROR */}
          {error && <div className="message error">⚠️ {error}</div>}

          {/* DASHBOARD */}
          {train && !loading && (
            <>
              {/* SUMMARY CARDS */}
              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon train-icon">🚆</div>
                  <div className="stat-info">
                    <span>Train Name</span>
                    <strong>{train.trainName}</strong>
                    <small className="running">
                      ● {train.status || "Running"}
                    </small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon number-icon">🏷</div>
                  <div className="stat-info">
                    <span>Train Number</span>
                    <strong>{train.trainNumber}</strong>
                    <small>Superfast Express</small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon delay-icon">◷</div>
                  <div className="stat-info">
                    <span>Current Delay</span>
                    <strong className="delay-value">
                      {train.delayMinutes} min
                    </strong>
                    <small>
                      {train.delayMinutes > 60
                        ? "Very High"
                        : train.delayMinutes > 15
                          ? "Delayed"
                          : "On Time"}
                    </small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon speed-icon">⌁</div>
                  <div className="stat-info">
                    <span>Current Speed</span>
                    <strong>{train.speedKmph} km/h</strong>
                    <small>
                      {Number(train.speedKmph) === 0 ? "Stopped" : "Moving"}
                    </small>
                  </div>
                </div>

                <div className="stat-card last-updated">
                  <div className="stat-icon update-icon">▣</div>
                  <div className="stat-info">
                    <span>Last Updated</span>
                    <strong>Live</strong>
                    <small>Auto-updating every 60 seconds</small>
                  </div>
                </div>
              </section>
              {/* MAIN DASHBOARD GRID */}
              <section className="dashboard-grid">
                {/* LIVE STATUS */}
                <div className="panel live-panel" id="live-section">
                  <div className="panel-header">
                    <h2>
                      <i className="live-dot"></i>
                      Live Train Status
                    </h2>
                    <span className="live-badge">LIVE</span>
                  </div>
                  <div className="timeline">
                    <div className="timeline-item">
                      <div className="timeline-marker current">🚉</div>
                      <div className="timeline-content">
                        <div className="timeline-top">
                          <span>Current Station</span>
                          <b className="current-badge">Current</b>
                        </div>

                        <h3>{train.currentStation || "Not Available"}</h3>
                        <div className="timeline-bottom">
                          <span>● Current Location</span>
                          <span>Delay: {train.delayMinutes} min</span>
                        </div>
                      </div>
                    </div>
                    <div className="timeline-line"></div>

                    <div className="timeline-item">
                      <div className="timeline-marker next">🚉</div>
                      <div className="timeline-content">
                        <div className="timeline-top">
                          <span>Next Station</span>
                          <b className="upcoming">Upcoming</b>
                        </div>
                        <h3>{train.nextStation || "Not Available"}</h3>

                        <div className="timeline-bottom">
                          <span>ETA information</span>
                          <span>Delay: {train.delayMinutes} min</span>
                        </div>
                      </div>
                    </div>

                    <div className="timeline-line"></div>

                    <div className="timeline-item">
                      <div className="timeline-marker future">□</div>
                      <div className="timeline-content">
                        <div className="timeline-top">
                          <span>Route</span>
                          <b className="upcoming">Tracking</b>
                        </div>

                        <h3>Live route tracking</h3>
                        <div className="timeline-bottom">
                          <span>More stations</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <button className="route-button">
                    ⌖ &nbsp; View Full Route
                  </button>
                </div>

                {/* MAP */}
                <div className="panel map-panel">
                  <div className="panel-header">
                    <h2>Live Location</h2>
                    <span className="map-live">● Updated just now</span>
                  </div>

                  <div className="map">
                    {mapLocation ? (
                      <MapContainer
                        center={[mapLocation.lat, mapLocation.lon]}
                        zoom={8}
                        scrollWheelZoom={true}
                        className="leaflet-map"
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                          url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
                        />

                        <Marker position={[mapLocation.lat, mapLocation.lon]}>
                          <Popup>
                            <strong>{train.trainName}</strong>
                            <br />
                            Train No: {train.trainNumber}
                            <br />
                            Current Station: {train.currentStation}
                            <br />
                            Delay: {train.delayMinutes} min
                          </Popup>
                        </Marker>

                        {nextLocation && (
                          <>
                            <Marker
                              position={[nextLocation.lat, nextLocation.lon]}
                            >
                              <Popup>
                                <strong>Next Station</strong>
                                <br />
                                {train.nextStation}
                              </Popup>
                            </Marker>

                            <Polyline
                              positions={[
                                [mapLocation.lat, mapLocation.lon],
                                [nextLocation.lat, nextLocation.lon],
                              ]}
                            />
                          </>
                        )}
                      </MapContainer>
                    ) : (
                      <div className="map-loading">Loading map location...</div>
                    )}
                  </div>

                  <div className="location-footer">
                    <span>
                      ⌖ Near {train.currentStation || "current station"}
                    </span>
                    <span className="map-status">● Live</span>
                  </div>
                </div>
              </section>

              {/* BOTTOM */}
              <section className="bottom-grid" id="history-section">
                {/* HISTORY */}
                <div className="panel history-panel">
                  <div className="panel-header">
                    <h2>Delay History</h2>
                    <button>View All →</button>
                  </div>

                  <p className="panel-subtitle">Recent delay trend</p>

                  <div className="chart">
                    <div className="chart-y">
                      <span>100</span>
                      <span>75</span>
                      <span>50</span>
                      <span>25</span>
                      <span>0</span>
                    </div>
                    <div className="chart-area">
                      <div className="chart-grid"></div>

                      {history.length > 1 && (
                        <svg
                          viewBox="0 0 700 220"
                          preserveAspectRatio="none"
                          className="chart-svg"
                        >
                          {(() => {
                            const delays = history
                              .slice(-20)
                              .map((item) => Number(item.delayMinutes) || 0);

                            const maxDelay = Math.max(...delays, 1);

                            const points = delays
                              .map((delay, index) => {
                                const x = (index / (delays.length - 1)) * 700;
                                const y = 190 - (delay / maxDelay) * 160;

                                return `${x},${y}`;
                              })
                              .join(" ");

                            return (
                              <>
                                <polyline
                                  points={points}
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                />

                                <polygon
                                  points={`${points} 700,220 0,220`}
                                  fill="currentColor"
                                  opacity="0.08"
                                />
                              </>
                            );
                          })()}
                        </svg>
                      )}

                      {history.length === 0 && (
                        <div className="no-history">
                          No delay history available
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="chart-labels">
                    <span>Older</span>
                    <span>Recent Updates</span>
                    <span>Live</span>
                  </div>
                </div>

                <div className="history-table-wrapper">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>Station</th>
                        <th>Next Station</th>
                        <th>Delay</th>
                        <th>Speed</th>
                        <th>Status</th>
                        <th>Recorded At</th>
                      </tr>
                    </thead>

                    <tbody>
                      {history.slice(0, 20).map((record) => (
                        <tr key={record.id}>
                          <td>{record.currentStation || "N/A"}</td>
                          <td>{record.nextStation || "N/A"}</td>
                          <td>{record.delayMinutes} min</td>
                          <td>{record.speedKmph} km/h</td>
                          <td>{record.status || "N/A"}</td>
                          <td>
                            {record.recordedAt
                              ? new Date(record.recordedAt).toLocaleString()
                              : "N/A"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {history.length === 0 && (
                    <p className="no-history">No history available.</p>
                  )}
                </div>

                {/* AI */}
                <div className="panel ai-panel" id="ai-section">
                  <div className="panel-header">
                    <h2>🤖 AI Delay Prediction</h2>
                    <span className="ai-tag">AI</span>
                  </div>

                  <div className="ai-content">
                    <span className="prediction-label">Predicted Delay</span>
                    <div className="prediction-value">
                      {prediction
                        ? `${prediction.predictedDelay15Min} min`
                        : "Unavailable"}
                    </div>

                    <p>
                      AI model predicts the train delay for the next 15 minutes.
                    </p>

                    <div className="prediction-bar">
                      <div></div>
                    </div>

                    <div className="ai-footer">
                      <span>
                        Model integration
                        <br />
                        will be added next.
                      </span>

                      <button>View Details</button>
                    </div>
                  </div>
                </div>
              </section>
              <section className="panel alerts-panel" id="alerts-section">
                <div className="panel-header">
                  <h2>🔔 Alerts</h2>
                  <span className="ai-tag">
                    {alert ? "1 Active" : "No Alerts"}
                  </span>
                </div>

                {alert ? (
                  <div className={`alert-item ${alert.type}`}>
                    <div className="alert-item-icon">
                      {alert.type === "danger" ? "⚠️" : "🤖"}
                    </div>

                    <div className="alert-item-content">
                      <strong>{alert.title}</strong>
                      <p>{alert.message}</p>
                      <small>Detected just now</small>
                    </div>
                  </div>
                ) : (
                  <div className="no-alerts">
                    <span>✓</span>
                    <p>No active alerts for this train.</p>
                  </div>
                )}
              </section>
            </>
          )}

          {/* EMPTY STATE */}
          {!train && !loading && !error && alert && (
            <>
              <div className={`train-alert ${alert.type}`}>
                <div className="alert-icon">
                  {alert.type === "danger" ? "⚠️" : "🤖"}
                </div>
                <div>
                  <strong>{alert.title}</strong>
                  <p>{alert.message}</p>
                </div>
              </div>

              <div className="welcome">
                <div className="welcome-icon">🚆</div>
                <h2>Track Your Train</h2>
                <p>
                  Enter a train number above to see live location, delay, and
                  route information.
                </p>
              </div>
            </>
          )}
        </div>
      </main>

      {/* MOBILE NAV */}
      <nav className="mobile-nav">
        <div className="mobile-nav-item active">
          <span>⌂</span>
          Dashboard
        </div>
        <div className="mobile-nav-item">
          <span>◉</span>
          Live
        </div>
        <div className="mobile-nav-item">
          <span>▤</span>
          History
        </div>
        <div className="mobile-nav-item">
          <span>◈</span>
          AI
        </div>
        <div className="mobile-nav-item">
          <span>•••</span>
          More
        </div>
      </nav>
    </div>
  );
}

export default App;
