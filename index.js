import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "*")
  .split(",")
  .map(s => s.trim());

app.use(express.json());

// CORS
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || ALLOWED_ORIGINS.includes("*") || ALLOWED_ORIGINS.includes(origin)) {
        cb(null, true);
      } else {
        cb(new Error("Not allowed by CORS"));
      }
    }
  })
);

// Health check
app.get("/", (_req, res) => {
  res.json({ ok: true, service: "vintaa-translate-server" });
});

// Translate endpoint
app.post("/translate", async (req, res) => {
  try {
    const { text, source, target } = req.body || {};
    if (!text || !target) {
      return res.status(400).json({ error: "Missing required fields: text, target" });
    }

    // Google Translate REST v2 (simple API key auth)
    // Docs: https://cloud.google.com/translate/docs/basic/translating-text
    const url = "https://translation.googleapis.com/language/translate/v2";

    const params = {
      key: process.env.GOOGLE_API_KEY,
      q: text,
      target: target,
    };
    // Only include source if you provided one
    if (source) params.source = source;

    const { data } = await axios.post(url, null, { params, timeout: 10000 });
    const translatedText = data?.data?.translations?.[0]?.translatedText ?? "";

    res.json({ translatedText });
  } catch (err) {
    console.error("Translate error:", err?.response?.data || err.message);
    const status = err?.response?.status || 500;
    res.status(status).json({
      error: "Translation failed",
      detail: err?.response?.data || err.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Translate server on http://localhost:${PORT}`);
});
