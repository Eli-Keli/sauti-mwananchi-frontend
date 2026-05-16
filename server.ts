import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API route that proxies to your FastAPI backend
  app.post("/api/chat", async (req, res) => {
    const remoteUrl = process.env.REMOTE_BACKEND_URL;
    
    if (remoteUrl) {
      console.log(`[Proxy] Attempting to forward request to: ${remoteUrl}/chat`);
      try {
        const response = await fetch(`${remoteUrl}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(req.body)
        });
        
        console.log(`[Proxy] Backend responded with status: ${response.status}`);
        
        if (!response.ok) {
          throw new Error(`Remote backend error: ${response.statusText}`);
        }
        
        const data = await response.json();
        return res.json(data);
      } catch (error: any) {
        console.error("[Proxy] ERROR:", error.message);
        return res.status(502).json({ 
          agent: "system", 
          reply: `Mawasiliano na seva yameshindikana. (Error: ${error.message}). Hakikisha REMOTE_BACKEND_URL imewekwa kwa usahihi na ni URL ya umma (kama ngrok).` 
        });
      }
    }

    console.warn("[Proxy] REMOTE_BACKEND_URL is not set. Falling back to mock response.");
    // Fallback Mock logic (in case no REMOTE_BACKEND_URL is provided)
    const { message, image_base64 } = req.body;
    let agent = "msaidizi";
    let reply = "Proxy setup incomplete. Please set REMOTE_BACKEND_URL in your environment variables to connect to your real FastAPI backend.";

    // Artificial delay for realism
    setTimeout(() => {
      res.json({ agent, reply });
    }, 1000);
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
    // In Express v4, use app.get('*', ...)
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
