import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fetch from "node-fetch";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Mock GPS data helper
  const getMockGpsData = () => ({
    success: true,
    data: {
      list: [
        {
          vehicleNumber: "DL1GC1234",
          latitude: 28.6139,
          longitude: 77.2090,
          speed: 45,
          dttime: new Date().toISOString(),
          ignition: true,
          address: "Connaught Place, New Delhi"
        },
        {
          vehicleNumber: "MH01AB5678",
          latitude: 19.0760,
          longitude: 72.8777,
          speed: 0,
          dttime: new Date().toISOString(),
          ignition: false,
          address: "Marine Drive, Mumbai"
        },
        {
          vehicleNumber: "KA03XY9012",
          latitude: 12.9716,
          longitude: 77.5946,
          speed: 30,
          dttime: new Date().toISOString(),
          ignition: true,
          address: "MG Road, Bangalore"
        }
      ]
    }
  });

  // API Proxy for WheelsEye to avoid CORS issues
  app.get("/api/gps/wheelseye", async (req, res) => {
    const DEFAULT_TOKEN = '53afc208-0981-48c7-b134-d85d2f33dc0c';
    const token = process.env.WHEELSEYE_TOKEN || DEFAULT_TOKEN;
    
    try {
      const response = await fetch(`https://api.wheelseye.com/currentLoc?accessToken=${token}`);
      
      if (!response.ok) {
        if (response.status === 401) {
          console.warn(`WheelsEye API: Unauthorized (401) with token: ${token.substring(0, 5)}... Falling back to mock data.`);
          return res.json(getMockGpsData());
        }
        throw new Error(`WheelsEye API responded with status: ${response.status}`);
      }
      
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("WheelsEye Proxy Error:", error);
      res.json(getMockGpsData());
    }
  });

  // Google Maps Geocoding Proxy
  app.get("/api/maps/geocode", async (req, res) => {
    const { lat, lng } = req.query;
    const apiKey = process.env.VITE_GOOGLE_MAPS_GEOCODING_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      return res.status(400).json({ error: "Google Maps API Key not configured" });
    }

    try {
      const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Geocoding Proxy Error:", error);
      res.status(500).json({ error: "Failed to fetch address" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
