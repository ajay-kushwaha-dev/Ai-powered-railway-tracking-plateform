import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import "leaflet/dist/leaflet.css";

const BACKEND_URL = "https://surprising-happiness-production-6b1f86ad.up.railway.app";

// Automatic global redirect for all /api calls in production
const originalFetch = window.fetch;
window.fetch = (url, options) => {
  if (typeof url === "string" && url.startsWith("/api")) {
      url = BACKEND_URL + url;
        }
          return originalFetch(url, options);
          };
          

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
