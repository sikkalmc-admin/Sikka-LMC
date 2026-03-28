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

  // API Proxy for WheelsEye to avoid CORS issues
  app.get("/api/gps/wheelseye", async (req, res) => {
    let token = process.env.WHEELSEYE_TOKEN || '53afc208-0981-48c7-b134-d85d2f33dc0c';
    
    // If user provided the full URL in the environment variable, extract the token
    if (token.includes('accessToken=')) {
      try {
        const url = new URL(token);
        token = url.searchParams.get('accessToken') || token;
      } catch (e) {
        // Not a valid URL, use as is
      }
    }

    try {
      const apiUrl = `https://api.wheelseye.com/currentLoc?accessToken=${token}`;
      const response = await fetch(apiUrl);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`WheelsEye API Error (${response.status}):`, errorText);
        return res.status(response.status).json({ 
          error: `WheelsEye API responded with status: ${response.status}`,
          details: errorText
        });
      }
      
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("WheelsEye Proxy Error:", error);
      res.status(500).json({ error: "Failed to connect to WheelsEye API" });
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
