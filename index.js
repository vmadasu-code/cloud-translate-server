// index.js
// A minimal Translate proxy: POST /translate { text, source, target } -> { translatedText }

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { v2 as TranslateV2 } from '@google-cloud/translate';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());             // allow all origins (fine for an app client)
app.use(express.json());     // parse JSON bodies

// ---------------- Credentials strategy ----------------
//
// LOCAL: .env contains GOOGLE_APPLICATION_CREDENTIALS=./your-key.json
// CLOUD: set GOOGLE_APPLICATION_CREDENTIALS_JSON to the *full JSON* of the key
//
// This supports both without changing code.
let translate;

try {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
    const creds = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
    translate = new TranslateV2.Translate({ credentials: creds });
    console.log('Using credentials from GOOGLE_APPLICATION_CREDENTIALS_JSON');
  } else {
    // Falls back to Application Default Credentials which will read the
    // GOOGLE_APPLICATION_CREDENTIALS file path (from .env) when running locally.
    translate = new TranslateV2.Translate();
    console.log('Using credentials from GOOGLE_APPLICATION_CREDENTIALS file or default ADC');
  }
} catch (e) {
  console.error('Failed to initialize Google Translate client:', e);
  process.exit(1);
}

// ---------------- Routes ----------------

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'translate', ts: Date.now() });
});

/**
 * Body: { text: string, source: "hi" | "te" | "en" | ... , target: "en" | ... }
 */
app.post('/translate', async (req, res) => {
  try {
    const { text, source, target } = req.body || {};

    if (!text || !source || !target) {
      return res.status(400).json({
        error: 'Missing required fields. Provide { text, source, target }.'
      });
    }

    // Google Cloud Translate v2 expects (text, options) with { from, to }
    const [translation] = await translate.translate(text, { from: source, to: target });
    return res.json({ translatedText: translation });

  } catch (err) {
    console.error('Translate error:', err?.message || err);
    return res.status(500).json({ error: 'Translation failed' });
  }
});

// ---------------- Start ----------------
app.listen(PORT, () => {
  console.log(`✅ Translate server running on http://localhost:${PORT}`);
});
