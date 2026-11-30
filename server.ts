import "dotenv/config";
import express from "express";
import path from "path";
import { readFileSync } from "fs";
import { GoogleGenAI } from "@google/genai";

const firebaseConfig = JSON.parse(
  readFileSync(path.join(process.cwd(), "firebase-applet-config.json"), "utf-8")
);

// Modelos que o frontend pode pedir. Impede que o endpoint seja usado para outros modelos.
const ALLOWED_MODELS = new Set(["gemini-3-flash-preview", "gemini-3.1-pro-preview"]);

// Cache curto de tokens já validados, para não consultar o Google a cada chamada.
const tokenCache = new Map<string, number>();

async function verifyFirebaseToken(idToken: string): Promise<boolean> {
  const cachedUntil = tokenCache.get(idToken);
  if (cachedUntil && cachedUntil > Date.now()) return true;

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!res.ok) return false;
  const data: any = await res.json();
  const ok = Array.isArray(data.users) && data.users.length > 0 && !data.users[0].disabled;
  if (ok) {
    tokenCache.set(idToken, Date.now() + 5 * 60 * 1000);
    if (tokenCache.size > 1000) tokenCache.clear();
  }
  return ok;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Áudios e imagens chegam em base64, por isso o limite maior.
  app.use(express.json({ limit: "50mb" }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/gemini/generate", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY não configurada no servidor." });
      }

      const authHeader = req.headers.authorization || "";
      const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
      if (!idToken || !(await verifyFirebaseToken(idToken))) {
        return res.status(401).json({ error: "Sessão inválida. Faça login novamente." });
      }

      const { model, contents, config } = req.body || {};
      if (!ALLOWED_MODELS.has(model)) {
        return res.status(400).json({ error: "Modelo não permitido." });
      }

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({ model, contents, config });
      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Erro na chamada ao Gemini:", error);
      res.status(500).json({ error: error?.message || "Erro ao chamar a IA." });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
