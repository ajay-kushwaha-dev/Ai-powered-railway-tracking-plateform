import { useState, useEffect, useRef } from "react";
import "./App.css";
import "leaflet/dist/leaflet.css";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

setWorkerUrl(workerUrl);
import {
  MapContainer,
  TileLayer,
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
        .filter((stop) => {
          if (!stop || stop.lat == null || stop.lng == null) {
            return false;
          }

          const lat = Number(stop.lat);
          const lng = Number(stop.lng);

          return (
            Number.isFinite(lat) &&
            Number.isFinite(lng) &&
            lat !== 0 &&
            lng !== 0 &&
            lat >= -90 &&
            lat <= 90 &&
            lng >= -180 &&
            lng <= 180
          );
        })
        .map((stop) => [
          Number(stop.lat),
          Number(stop.lng),
        ]);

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
  // Additional smart train alerts
  const [alertHistory, setAlertHistory] = useState([]);
  const [browserNotificationsEnabled, setBrowserNotificationsEnabled] =
    useState(false);
  const [notificationMessage, setNotificationMessage] = useState("");

  const previousTrainSnapshot = useRef(null);
  const seenAlertKeys = useRef(new Set());
  const [activeSection, setActiveSection] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [route, setRoute] = useState([]);
  const [showFullRoute, setShowFullRoute] = useState(false);

  const [fromStation, setFromStation] = useState(null);
  const [toStation, setToStation] = useState(null);
  const [fromQuery, setFromQuery] = useState("");
  const [toQuery, setToQuery] = useState("");
  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);
  const [betweenLoading, setBetweenLoading] = useState(false);
  const [betweenError, setBetweenError] = useState("");
  const [availableBetweenTrains, setAvailableBetweenTrains] = useState([]);
  const [betweenRouteLoading, setBetweenRouteLoading] = useState(false);
  const [selectedBetweenTrain, setSelectedBetweenTrain] = useState(null);
  const [selectedBetweenRoute, setSelectedBetweenRoute] = useState([]);
  const [selectedBetweenLive, setSelectedBetweenLive] = useState(null);
  const [betweenRouteError, setBetweenRouteError] = useState("");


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

        // Coordinate valid hai ya 0.0 samundar hai, check karne ke liye helper
        const isRealCoord = (lat, lng) => {
          const nLat = Number(lat);
          const nLng = Number(lng);
          return (
            Number.isFinite(nLat) &&
            Number.isFinite(nLng) &&
            nLat !== 0 &&
            nLng !== 0
          );
        };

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

          // YAHAN FIX HAI: lat != 0 aur lng != 0 hona zaroori hai
          if (currMatch && isRealCoord(currMatch.lat, currMatch.lng)) {
            currentCoords = { lat: Number(currMatch.lat), lon: Number(currMatch.lng) };
          }

          if (nextMatch && isRealCoord(nextMatch.lat, nextMatch.lng)) {
            nextCoords = { lat: Number(nextMatch.lat), lon: Number(nextMatch.lng) };
          }
        }

        // Agar API ne 0.0 bheja hai, to OpenStreetMap Nominatim se coordinates dhundho
        if (!currentCoords && data.currentStation) {
          currentCoords = await getCoordinates(data.currentStation);
        }

        if (!nextCoords && data.nextStation) {
          nextCoords = await getCoordinates(data.nextStation);
        }

        // Agar OpenStreetMap bhi fail ho, to route ka koi valid stop dhoondo
        if (!currentCoords && currentRoute.length > 0) {
          const firstValidStop = currentRoute.find((stop) =>
            isRealCoord(stop.lat, stop.lng)
          );

          if (firstValidStop) {
            currentCoords = {
              lat: Number(firstValidStop.lat),
              lon: Number(firstValidStop.lng),
            };
          }
        }

        // Agar kuch bhi na mile to India center fallback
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


  const enableBrowserNotifications = async () => {
    if (!("Notification" in window)) {
      setNotificationMessage(
        "Browser notifications are not supported."
      );
      return;
    }

    try {
      const permission = await Notification.requestPermission();

      if (permission === "granted") {
        setBrowserNotificationsEnabled(true);
        setNotificationMessage(
          "Browser notifications enabled."
        );
      } else {
        setBrowserNotificationsEnabled(false);
        setNotificationMessage(
          "Notification permission was not granted."
        );
      }
    } catch (err) {
      setNotificationMessage(
        "Unable to enable browser notifications."
      );
    }
  };

  useEffect(() => {
    if (!train) return;

    const current = {
      trainNumber: String(train.trainNumber || trainNumber),
      delay: Number(train.delayMinutes) || 0,
      currentStation: String(train.currentStation || "").trim(),
      nextStation: String(train.nextStation || "").trim(),
    };

    const previous = previousTrainSnapshot.current;
    previousTrainSnapshot.current = current;

    const emitAlert = (type, title, message) => {
      const key = [
        current.trainNumber,
        type,
        message,
      ].join("|");

      // Same alert baar-baar add mat karo.
      if (seenAlertKeys.current.has(key)) return;

      seenAlertKeys.current.add(key);

      const entry = {
        id: key,
        type,
        title,
        message,
        trainNumber: current.trainNumber,
        createdAt: new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setAlertHistory((items) => [entry, ...items].slice(0, 10));

      if (
        browserNotificationsEnabled &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        try {
          new Notification(title, {
            body: message,
            tag: key,
          });
        } catch (err) {
          console.error("Notification failed:", err);
        }
      }
    };

    // New train ki initial condition check karo.
    const isNewTrain =
      !previous ||
      previous.trainNumber !== current.trainNumber;

    if (current.delay >= 60) {
      emitAlert(
        "danger",
        "Critical Delay Alert",
        `Train ${current.trainNumber} is delayed by ${current.delay} minutes.`
      );
    } else if (current.delay >= 30) {
      emitAlert(
        "warning",
        "Delay Warning",
        `Train ${current.trainNumber} is delayed by ${current.delay} minutes.`
      );
    }

    // AI prediction ko available hone par check karo.
    const predictedDelay = Number(
      prediction?.predictedDelay15Min
    );

    if (
      prediction?.predictedDelay15Min != null &&
      Number.isFinite(predictedDelay) &&
      predictedDelay > current.delay + 10
    ) {
      emitAlert(
        "ai",
        "AI Delay Prediction",
        `AI predicts a delay of ${predictedDelay} minutes for train ${current.trainNumber}.`
      );
    }

    if (isNewTrain) return;

    // Refresh ke baad delay mein significant increase.
    if (current.delay - previous.delay >= 10) {
      emitAlert(
        "warning",
        "Delay Increased",
        `Train ${current.trainNumber} delay increased from ${previous.delay} to ${current.delay} minutes.`
      );
    }

    // Delay threshold cross hone par alert.
    if (previous.delay < 60 && current.delay >= 60) {
      emitAlert(
        "danger",
        "Critical Delay Threshold",
        `Train ${current.trainNumber} has crossed 60 minutes of delay.`
      );
    }

    // Station changes ko detect karo.
    if (
      previous.currentStation &&
      current.currentStation &&
      previous.currentStation.toLowerCase() !==
      current.currentStation.toLowerCase()
    ) {
      emitAlert(
        "info",
        "Current Station Updated",
        `Train ${current.trainNumber} current station is now ${current.currentStation}.`
      );
    }

    if (
      previous.nextStation &&
      current.nextStation &&
      previous.nextStation.toLowerCase() !==
      current.nextStation.toLowerCase()
    ) {
      emitAlert(
        "info",
        "Next Station Updated",
        `Train ${current.trainNumber} next station is now ${current.nextStation}.`
      );
    }
  }, [train, trainNumber, prediction, browserNotificationsEnabled]);


  // NEW: Station autocomplete. Existing API calls remain unchanged.
  useEffect(() => {
    if (fromQuery.trim().length < 2) {
      setFromSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/stations/search?q=${encodeURIComponent(fromQuery.trim())}`
        );
        if (!response.ok) return;

        const data = await response.json();
        setFromSuggestions(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("From-station search failed:", err);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [fromQuery]);

  useEffect(() => {
    if (toQuery.trim().length < 2) {
      setToSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/stations/search?q=${encodeURIComponent(toQuery.trim())}`
        );
        if (!response.ok) return;

        const data = await response.json();
        setToSuggestions(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("To-station search failed:", err);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [toQuery]);

  const selectBetweenStation = (station, side) => {
    if (side === "from") {
      setFromStation(station);
      setFromQuery("");
      setFromSuggestions([]);
    } else {
      setToStation(station);
      setToQuery("");
      setToSuggestions([]);
    }
  };

  const swapBetweenStations = () => {
    setFromStation(toStation);
    setToStation(fromStation);
    setFromQuery("");
    setToQuery("");
    setFromSuggestions([]);
    setToSuggestions([]);
    setAvailableBetweenTrains([]);
    setSelectedBetweenTrain(null);
    setSelectedBetweenRoute([]);
    setSelectedBetweenLive(null);
    setBetweenError("");
    setBetweenRouteError("");
  };

  const viewBetweenTrains = async () => {
    if (!fromStation || !toStation) {
      setBetweenError("Please select both stations from the suggestions.");
      return;
    }

    if (fromStation.code === toStation.code) {
      setBetweenError("From and To stations must be different.");
      return;
    }

    setBetweenLoading(true);
    setBetweenError("");
    setAvailableBetweenTrains([]);
    setSelectedBetweenTrain(null);
    setSelectedBetweenRoute([]);
    setSelectedBetweenLive(null);
    setBetweenRouteError("");

    try {
      const response = await fetch(
        `/api/stations/trains?from=${encodeURIComponent(fromStation.code)}&to=${encodeURIComponent(toStation.code)}`
      );

      if (!response.ok) {
        throw new Error(`Train search failed (${response.status}).`);
      }

      const data = await response.json();
      const trains = Array.isArray(data.trains) ? data.trains : [];

      setAvailableBetweenTrains(trains);

      // Scroll to the result section after results render.
      requestAnimationFrame(() => {
        document.getElementById("between-trains-section")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    } catch (err) {
      setBetweenError(err.message || "Unable to fetch trains.");
    } finally {
      setBetweenLoading(false);
    }
  };

  const openBetweenTrainRoute = async (trainItem) => {
    const number = trainItem?.train?.number;
    if (!number) return;

    setSelectedBetweenTrain(trainItem);
    setSelectedBetweenRoute([]);
    setSelectedBetweenLive(null);
    setBetweenRouteError("");
    setBetweenRouteLoading(true);

    try {
      const [routeResponse, liveResponse] = await Promise.all([
        fetch(`/api/railway/train/${encodeURIComponent(number)}/route`),
        fetch(`/api/railway/train/${encodeURIComponent(number)}/clean`),
      ]);

      if (!routeResponse.ok) {
        throw new Error("Could not load this train's route.");
      }

      const routeData = await routeResponse.json();
      setSelectedBetweenRoute(
        Array.isArray(routeData) ? routeData : []
      );

      if (liveResponse.ok) {
        setSelectedBetweenLive(await liveResponse.json());
      }
    } catch (err) {
      setBetweenRouteError(
        err.message || "Unable to load the selected train's timeline."
      );
    } finally {
      setBetweenRouteLoading(false);
    }
  };

  // NEW: Scroll to the selected train's current station after its route renders.
  useEffect(() => {
    if (
      !selectedBetweenTrain ||
      betweenRouteLoading ||
      selectedBetweenRoute.length === 0
    ) {
      return;
    }

    const timer = setTimeout(() => {
      const currentStationElement = document.getElementById(
        "between-current-station"
      );

      const target =
        currentStationElement ||
        document.getElementById("between-train-timeline");

      target?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 150);

    return () => clearTimeout(timer);
  }, [
    selectedBetweenTrain,
    selectedBetweenRoute,
    selectedBetweenLive,
    betweenRouteLoading,
  ]);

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
          {/* NEW FEATURE: FIND TRAINS BETWEEN STATIONS */}
          <section className="panel between-stations-panel">
            <div className="panel-header">
              <div>
                <h2>🚆 Find Trains Between Stations</h2>
                <p className="panel-subtitle">
                  Choose your source and destination stations
                </p>
              </div>
            </div>

            <div className="between-station-fields">
              <div className="between-station-field">
                <label htmlFor="between-from">From Station</label>
                <input
                  id="between-from"
                  value={
                    fromQuery ||
                    (fromStation
                      ? `${fromStation.name} (${fromStation.code})`
                      : "")
                  }
                  placeholder="Search source station..."
                  autoComplete="off"
                  onChange={(e) => {
                    setFromQuery(e.target.value);
                    setFromStation(null);
                    setBetweenError("");
                  }}
                />

                {fromSuggestions.length > 0 && (
                  <div className="station-suggestions">
                    {fromSuggestions.map((station) => (
                      <button
                        type="button"
                        key={station.code}
                        onClick={() => selectBetweenStation(station, "from")}
                      >
                        <strong>{station.name}</strong>
                        <span>{station.code}{station.city ? ` · ${station.city}` : ""}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="between-swap-button"
                onClick={swapBetweenStations}
                aria-label="Swap source and destination stations"
                title="Swap stations"
              >
                ⇅ <span>Swap</span>
              </button>



              <div className="between-station-field">
                <label htmlFor="between-to">To Station</label>
                <input
                  id="between-to"
                  value={
                    toQuery ||
                    (toStation
                      ? `${toStation.name} (${toStation.code})`
                      : "")
                  }
                  placeholder="Search destination station..."
                  autoComplete="off"
                  onChange={(e) => {
                    setToQuery(e.target.value);
                    setToStation(null);
                    setBetweenError("");
                  }}
                />

                {toSuggestions.length > 0 && (
                  <div className="station-suggestions">
                    {toSuggestions.map((station) => (
                      <button
                        type="button"
                        key={station.code}
                        onClick={() => selectBetweenStation(station, "to")}
                      >
                        <strong>{station.name}</strong>
                        <span>{station.code}{station.city ? ` · ${station.city}` : ""}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {betweenError && (
              <div className="message error">{betweenError}</div>
            )}

            <button
              type="button"
              className="search-button between-view-button"
              onClick={viewBetweenTrains}
              disabled={betweenLoading}
            >
              {betweenLoading ? "Finding Trains..." : "🚆 View Trains"}
            </button>
          </section>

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
                {/* LIVE TRAIN STATUS + VERTICAL ROUTE */}
                <div className="panel live-panel" id="live-section">

                  <div className="panel-header">
                    <h2>
                      <i className="live-dot"></i> Live Train Status
                    </h2>

                    <span className="live-badge">
                      LIVE
                    </span>
                  </div>

                  <div className="vertical-route">

                    {/* CURRENT STATION */}
                    <div className="route-stop current-stop">

                      <div className="route-marker current-marker">
                        🚆
                      </div>

                      <div className="route-stop-content">

                        <div className="route-stop-top">
                          <span>Current Station</span>

                          <b className="current-badge">
                            Current
                          </b>
                        </div>

                        <h3>
                          {train.currentStation || "En Route"}
                        </h3>

                        <p className="route-delay">
                          Delay: {train.delayMinutes ?? 0} min
                        </p>

                      </div>

                    </div>


                    {/* NEXT STATION */}
                    <div className="route-stop">

                      <div className="route-marker next-marker">
                        📍
                      </div>

                      <div className="route-stop-content">

                        <div className="route-stop-top">
                          <span>Next Station</span>

                          <b className="upcoming">
                            Upcoming
                          </b>
                        </div>

                        <h3>
                          {train.nextStation || "Calculating..."}
                        </h3>

                        <p className="route-delay">
                          Delay: {train.delayMinutes ?? 0} min
                        </p>

                      </div>

                    </div>

                    {/* FULL ROUTE - TIMETABLE STYLE */}
                    {showFullRoute && route.length > 0 && (
                      <div className="train-timetable">

                        <div className="timetable-header">
                          <div>
                            <h3>Full Route</h3>
                            <p>
                              {train.trainName || "Train"} • {train.trainNumber}
                            </p>
                          </div>

                          <span className="route-count">
                            {route.length} Stations
                          </span>
                        </div>

                        <div className="timetable-list">

                          {route
                            .filter((stop) => stop && stop.name)
                            .sort(
                              (a, b) =>
                                Number(a.sequence) - Number(b.sequence)
                            )
                            .map((stop, index, stops) => {

                              const currentName =
                                train.currentStation?.toLowerCase().trim();

                              const nextName =
                                train.nextStation?.toLowerCase().trim();

                              const stopName =
                                stop.name?.toLowerCase().trim();

                              const stopCode =
                                stop.code?.toLowerCase().trim();

                              const isCurrent =
                                stopName === currentName ||
                                stopCode === currentName;

                              const isNext =
                                stopName === nextName ||
                                stopCode === nextName;

                              const isPast =
                                stop.status?.toLowerCase() === "departed" ||
                                stop.status?.toLowerCase() === "completed";

                              // --------------------------------
                              // TIME FORMATTER
                              // --------------------------------

                              const formatTime = (value) => {

                                if (!value) return "--:--";

                                try {

                                  const date = new Date(value);

                                  if (!isNaN(date.getTime())) {

                                    return date.toLocaleTimeString(
                                      "en-IN",
                                      {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                        hour12: false,
                                      }
                                    );
                                  }

                                  // fallback for simple HH:mm values
                                  return String(value).slice(0, 5);

                                } catch {
                                  return "--:--";
                                }
                              };


                              // --------------------------------
                              // SCHEDULED TIMES
                              // --------------------------------

                              const arrivalTime =
                                formatTime(stop.scheduledArrival);

                              const departureTime =
                                formatTime(stop.scheduledDeparture);


                              // --------------------------------
                              // ACTUAL / UPDATED TIMES
                              // --------------------------------

                              const actualArrival =
                                formatTime(stop.actualArrival);

                              const actualDeparture =
                                formatTime(stop.actualDeparture);

                              // --------------------------------
                              // DELAY
                              // --------------------------------

                              const arrivalDelay =
                                stop.delayArrival != null
                                  ? Number(stop.delayArrival)
                                  : 0;

                              const departureDelay =
                                stop.delayDeparture != null
                                  ? Number(stop.delayDeparture)
                                  : 0;


                              const arrivalDelayed =
                                arrivalDelay > 0;

                              const departureDelayed =
                                departureDelay > 0;


                              return (
                                <div
                                  className={`timetable-row
                ${isCurrent ? "timetable-current" : ""}
                ${isNext ? "timetable-next" : ""}
                ${isPast ? "timetable-past" : ""}
              `}
                                  key={`${stop.code || stop.name}-${stop.sequence}`}
                                >

                                  {/* LEFT TIME - ARRIVAL */}
                                  <div className="timetable-arrival">

                                    <div className="scheduled-time">
                                      {arrivalTime}
                                    </div>

                                    {stop.actualArrival && (
                                      <div
                                        className={`actual-time ${arrivalDelayed ? "delayed-time" : ""
                                          }`}
                                      >
                                        {actualArrival}

                                        {arrivalDelayed && (
                                          <span>
                                            +{arrivalDelay}m
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    <div className="time-label">
                                      Arrival
                                    </div>

                                  </div>

                                  {/* CENTER RAILWAY LINE */}
                                  <div className="timetable-center">

                                    {index > 0 && (
                                      <div className="rail-line rail-line-top"></div>
                                    )}

                                    <div
                                      className={`station-marker
                    ${isCurrent ? "current-marker" : ""}
                    ${isNext ? "next-marker" : ""}
                    ${isPast ? "past-marker" : ""}
                  `}
                                    >
                                      {isCurrent ? "🚆" : ""}
                                    </div>

                                    {index < stops.length - 1 && (
                                      <div className="rail-line rail-line-bottom"></div>
                                    )}

                                  </div>


                                  {/* CENTER STATION INFORMATION */}
                                  <div className="timetable-station">

                                    <div className="station-name">
                                      {stop.name}
                                    </div>

                                    {stop.code && (
                                      <div className="station-code">
                                        {stop.code}
                                      </div>
                                    )}

                                    <div className="station-meta">

                                      {stop.distance != null && (
                                        <span>
                                          📍 {Number(stop.distance).toFixed(1)} km
                                        </span>
                                      )}

                                      {stop.platform && (
                                        <span>
                                          Platform {stop.platform}
                                        </span>
                                      )}

                                    </div>


                                    {isCurrent && (
                                      <span className="station-status current-status">
                                        ● Current Location
                                      </span>
                                    )}

                                    {isNext && !isCurrent && (
                                      <span className="station-status next-status">
                                        Next Station
                                      </span>
                                    )}

                                  </div>

                                  {/* RIGHT TIME - DEPARTURE */}
                                  <div className="timetable-departure">

                                    <div className="scheduled-time">
                                      {departureTime}
                                    </div>

                                    {stop.actualDeparture && (
                                      <div
                                        className={`actual-time ${departureDelayed ? "delayed-time" : ""
                                          }`}
                                      >
                                        {actualDeparture}

                                        {departureDelayed && (
                                          <span>
                                            +{departureDelay}m
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    <div className="time-label">
                                      Departure
                                    </div>

                                  </div>

                                </div>
                              );
                            })}

                        </div>

                      </div>
                    )}

                    {/* VIEW FULL ROUTE BUTTON */}
                    {route.length > 1 && (

                      <button
                        type="button"
                        className="view-route-button"
                        onClick={() =>
                          setShowFullRoute(!showFullRoute)
                        }
                      >
                        {showFullRoute
                          ? "⌃ Hide Full Route"
                          : "✦ View Full Route"}
                      </button>

                    )}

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

                        {/* Ek hi MapAutoFit kaafi hai poore route aur stations ke liye */}
                        <MapAutoFit
                          mapLocation={mapLocation}
                          nextLocation={nextLocation}
                          route={route}
                        />

                        {/* Train / Current Location */}
                        <Marker
                          position={[mapLocation.lat, mapLocation.lon]}
                          icon={trainIcon}
                        >
                          <Popup>
                            <div className="train-popup">
                              <strong>🚆 {train.trainName}</strong>
                              <br />
                              <span>Train No: {train.trainNumber}</span>
                              <br />
                              <span>
                                Current Station: {train.currentStation || "Unknown"}
                              </span>
                              <br />
                              <span>Delay: {train.delayMinutes} min</span>
                              <br />
                              <span>Status: {train.status || "Running"}</span>
                            </div>
                          </Popup>
                        </Marker>

                        {/* Next Station Marker */}
                        {nextLocation && (
                          <Marker
                            position={[nextLocation.lat, nextLocation.lon]}
                          >
                            <Popup>
                              <strong>📍 Next Station</strong>
                              <br />
                              {train.nextStation || "Unknown"}
                            </Popup>
                          </Marker>
                        )}

                        {/* Poore Route ki Line (0.0 filter ke sath taaki samundar me na jaye) */}
                        {route && route.length > 1 && (
                          <Polyline
                            positions={route
                              .filter((stop) => {
                                const lat = Number(stop?.lat);
                                const lng = Number(stop?.lng);
                                return (
                                  Number.isFinite(lat) &&
                                  Number.isFinite(lng) &&
                                  lat !== 0 &&
                                  lng !== 0
                                );
                              })
                              .sort((a, b) => Number(a.sequence) - Number(b.sequence))
                              .map((stop) => [Number(stop.lat), Number(stop.lng)])}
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

                <div className="smart-alert-controls">
                  <button
                    type="button"
                    className="notification-enable-button"
                    onClick={enableBrowserNotifications}
                    disabled={browserNotificationsEnabled}
                  >
                    {browserNotificationsEnabled
                      ? "✓ Notifications Enabled"
                      : "🔔 Enable Browser Notifications"}
                  </button>

                  {notificationMessage && (
                    <p className="notification-permission-message">
                      {notificationMessage}
                    </p>
                  )}
                </div>

                <div className="smart-alert-history">
                  <div className="smart-alert-history-header">
                    <h3>Recent Train Alerts</h3>
                    <span>{alertHistory.length} alerts</span>
                  </div>

                  {alertHistory.length === 0 ? (
                    <p className="no-smart-alerts">
                      No new alerts yet. Search or refresh a train to monitor
                      its latest available status.
                    </p>
                  ) : (
                    <div className="smart-alert-list">
                      {alertHistory.map((item) => (
                        <article
                          className={`smart-alert-item ${item.type}`}
                          key={item.id}
                        >
                          <div className="smart-alert-item-icon">
                            {item.type === "danger"
                              ? "⚠️"
                              : item.type === "ai"
                                ? "🤖"
                                : item.type === "info"
                                  ? "📍"
                                  : "🔔"}
                          </div>

                          <div className="smart-alert-item-content">
                            <strong>{item.title}</strong>
                            <p>{item.message}</p>
                            <small>
                              Train {item.trainNumber} · {item.createdAt}
                            </small>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

              </section>
            </>
          )}
          {/* NEW FEATURE: AVAILABLE TRAINS AT THE BOTTOM */}
          <section
            className="panel between-results-panel"
            id="between-trains-section"
          >
            <div className="panel-header">
              <div>
                <h2>🚆 Available Trains</h2>
                <p className="panel-subtitle">
                  {fromStation && toStation
                    ? `${fromStation.name} → ${toStation.name}`
                    : "Select stations above to find trains"}
                </p>
              </div>

              {availableBetweenTrains.length > 0 && (
                <span className="route-count">
                  {availableBetweenTrains.length} Trains
                </span>
              )}
            </div>

            {betweenLoading && (
              <div className="between-empty">Searching available trains...</div>
            )}

            {!betweenLoading &&
              availableBetweenTrains.length === 0 &&
              !betweenError && (
                <div className="between-empty">
                  Select your stations above and click View Trains.
                </div>
              )}
            {!betweenLoading &&
              availableBetweenTrains.length === 0 &&
              fromStation &&
              toStation &&
              !betweenError && (
                <div className="between-empty">
                  No trains were returned for this station pair.
                </div>
              )}

            {availableBetweenTrains.map((item) => {
              const t = item.train || {};
              const duration = Number(item.duration);
              const durationText = Number.isFinite(duration)
                ? `${Math.floor(duration / 60)}h ${duration % 60}m`
                : "Duration unavailable";

              const isSelected =
                selectedBetweenTrain?.train?.number === t.number;

              return (
                <button
                  type="button"
                  className={`between-train-card ${isSelected ? "selected" : ""}`}
                  key={t.number}
                  onClick={() => openBetweenTrainRoute(item)}
                >
                  <div className="between-train-card-header">
                    <div>
                      <span className="between-train-number">{t.number}</span>
                      <h3>{t.name || "Train name unavailable"}</h3>
                      <p>{t.type || "Train type unavailable"}</p>
                    </div>
                    <span className="between-train-open">
                      {isSelected ? "Selected ✓" : "View Route ↗"}
                    </span>
                  </div>

                  <div className="between-times">
                    <div>
                      <strong>{item.from?.departure || "--:--"}</strong>
                      <span>{item.from?.name || fromStation?.name}</span>
                      <small>Departure</small>
                    </div>

                    <div className="between-duration">
                      <span>──────→</span>
                      <small>{durationText}</small>
                    </div>

                    <div>
                      <strong>{item.to?.arrival || "--:--"}</strong>
                      <span>{item.to?.name || toStation?.name}</span>
                      <small>Arrival</small>
                    </div>
                  </div>
                  <div className="between-train-meta">
                    <span>📍 {item.distance ?? "—"} km</span>
                    <span>🚉 {item.totalHaltsBetween ?? "—"} halts</span>
                    <span>
                      📅{" "}
                      {Array.isArray(t.runDays) && t.runDays.length === 7
                        ? "Daily"
                        : Array.isArray(t.runDays) && t.runDays.length > 0
                          ? t.runDays.join(", ").toUpperCase()
                          : "Running days unavailable"}
                    </span>
                  </div>
                </button>
              );
            })}

            {/* SELECTED TRAIN'S FULL ROUTE */}
            {selectedBetweenTrain && (
              <section
                className="between-timeline-panel"
                id="between-train-timeline"
              >
                <div className="panel-header">
                  <div>
                    <h2>Full Train Timeline</h2>
                    <p className="panel-subtitle">
                      {selectedBetweenTrain.train?.number} ·{" "}
                      {selectedBetweenTrain.train?.name}
                    </p>
                  </div>
                </div>

                {betweenRouteLoading && (
                  <div className="between-empty">Loading train route...</div>
                )}

                {betweenRouteError && (
                  <div className="message error">{betweenRouteError}</div>
                )}

                {!betweenRouteLoading &&
                  !betweenRouteError &&
                  selectedBetweenRoute.length === 0 && (
                    <div className="between-empty">
                      No station-by-station route data was returned.
                    </div>
                  )}

                {!betweenRouteLoading &&
                  selectedBetweenRoute.length > 0 && (
                    <div className="between-timeline-list">
                      {selectedBetweenRoute
                        .filter((stop) => stop && (stop.name || stop.stationName))
                        .slice()
                        .sort(
                          (a, b) =>
                            Number(a.sequence) - Number(b.sequence)
                        )
                        .map((stop, index, stops) => {
                          const name = stop.name || stop.stationName || "";
                          const code = stop.code || stop.stationCode || "";
                          const liveCurrent =
                            selectedBetweenLive?.currentStation || "";
                          const liveNext =
                            selectedBetweenLive?.nextStation || "";

                          const normalize = (value) =>
                            String(value || "")
                              .trim()
                              .toLowerCase()
                              .replace(/\s+/g, " ");

                          const isCurrent =
                            normalize(name) === normalize(liveCurrent) ||
                            normalize(code) === normalize(liveCurrent);

                          const isNext =
                            normalize(name) === normalize(liveNext) ||
                            normalize(code) === normalize(liveNext);

                          const status = normalize(stop.status);
                          const isPast =
                            status.includes("departed") ||
                            status.includes("completed") ||
                            status.includes("passed");

                          const formatRouteTime = (value) => {
                            if (!value) return "--:--";

                            const text = String(value);

                            // Keep API times such as 03:20 as-is.
                            if (/^\d{1,2}:\d{2}/.test(text)) {
                              return text.slice(0, 5);
                            }
                            const date = new Date(value);
                            return Number.isNaN(date.getTime())
                              ? "--:--"
                              : date.toLocaleTimeString("en-IN", {
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: false,
                              });
                          };

                          return (
                            <div
                              key={`${code || name}-${stop.sequence ?? index}`}
                              id={isCurrent ? "between-current-station" : undefined}
                              className={`between-timeline-row ${isCurrent ? "current" : ""
                                } ${isNext ? "next" : ""} ${isPast ? "past" : ""
                                }`}
                            >
                              <div className="between-timeline-time">
                                <strong>
                                  {formatRouteTime(stop.scheduledArrival)}
                                </strong>
                                <small>Arrival</small>
                                {stop.actualArrival && (
                                  <span>
                                    Actual: {formatRouteTime(stop.actualArrival)}
                                  </span>
                                )}
                              </div>

                              <div className="between-timeline-rail">
                                {index > 0 && <span className="between-rail-line top" />}
                                <span className="between-station-dot">
                                  {isCurrent ? "🚆" : ""}
                                </span>
                                {index < stops.length - 1 && (
                                  <span className="between-rail-line bottom" />
                                )}
                              </div>

                              <div className="between-timeline-station">
                                <strong>{name}</strong>
                                {code && <small>{code}</small>}

                                <div className="between-timeline-meta">
                                  {stop.distance != null && (
                                    <span>{stop.distance} km</span>
                                  )}
                                  {stop.platform && (
                                    <span>Platform {stop.platform}</span>
                                  )}
                                </div>

                                {isCurrent && (
                                  <span className="between-current-badge">
                                    🚆 Current Station
                                  </span>
                                )}
                                {isNext && !isCurrent && (
                                  <span className="between-next-badge">
                                    Next Station
                                  </span>
                                )}
                                {!isCurrent && !isNext && isPast && (
                                  <span className="between-past-badge">
                                    Passed
                                  </span>
                                )}
                              </div>

                              <div className="between-timeline-time departure">
                                <strong>
                                  {formatRouteTime(stop.scheduledDeparture)}
                                </strong>
                                <small>Departure</small>
                                {stop.actualDeparture && (
                                  <span>
                                    Actual: {formatRouteTime(stop.actualDeparture)}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
              </section>
            )}
          </section>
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
