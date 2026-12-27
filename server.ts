import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const VALID_WEATHER = ['sunny', 'overcast', 'drizzle', 'monsoon', 'mist'] as const;
const VALID_TIME = ['dawn', 'morning', 'golden', 'sunset', 'night'] as const;
const VALID_SEASON = ['summer', 'sw_monsoon', 'ne_monsoon', 'winter'] as const;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/ai/status', (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const configured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
    res.json({ configured });
  });

  app.post('/api/ai/director', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured yet. Add it in Settings > Secrets to enable AI Director plans.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      placeName?: string;
      districtName?: string;
      biome?: string;
      elevationM?: number;
      speedKmh?: number;
      currentWeather?: string;
      currentTime?: string;
    };

    const placeName = String(body.placeName ?? 'Thiruvananthapuram').slice(0, 80);
    const districtName = String(body.districtName ?? 'Thiruvananthapuram').slice(0, 60);
    const biome = String(body.biome ?? 'midland_urban').slice(0, 40);
    const elevationM = Number.isFinite(body.elevationM) ? Math.round(Number(body.elevationM)) : 15;
    const speedKmh = Number.isFinite(body.speedKmh) ? Math.round(Number(body.speedKmh)) : 0;
    const currentWeather = String(body.currentWeather ?? 'sunny').slice(0, 20);
    const currentTime = String(body.currentTime ?? 'golden').slice(0, 20);

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `You are the Kerala Driving & Climate Director for the 3D driving game NATTUVERSE.
Current location: ${placeName}, ${districtName} district, Kerala.
Biome: ${biome}. Elevation: ${elevationM}m (ESA Copernicus DEM).
Current speed: ${speedKmh} km/h. Current weather: ${currentWeather}. Current daylight: ${currentTime}.

Choose an authentic, scenic Kerala weather, daylight time, and season shift (different from or enriching the current mood), plus a brief driving tip and vivid one-line narration.`,
        system_instruction:
          'Respond strictly with valid JSON matching the schema. Keep narration under 14 words and tip under 12 words. Use realistic Kerala climate patterns.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              weather: { type: 'string', enum: [...VALID_WEATHER] },
              timePreset: { type: 'string', enum: [...VALID_TIME] },
              season: { type: 'string', enum: [...VALID_SEASON] },
              driveStyle: { type: 'string', enum: ['relaxed', 'scenic', 'monsoon_care'] },
              narration: { type: 'string' },
              tip: { type: 'string' },
            },
            required: ['weather', 'timePreset', 'season', 'driveStyle', 'narration', 'tip'],
          },
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Gemini returned an empty director response.' });
        return;
      }

      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const weather = VALID_WEATHER.includes(parsed.weather as (typeof VALID_WEATHER)[number])
        ? parsed.weather
        : 'sunny';
      const timePreset = VALID_TIME.includes(parsed.timePreset as (typeof VALID_TIME)[number])
        ? parsed.timePreset
        : 'golden';
      const season = VALID_SEASON.includes(parsed.season as (typeof VALID_SEASON)[number])
        ? parsed.season
        : 'summer';

      res.json({
        weather,
        timePreset,
        season,
        driveStyle: String(parsed.driveStyle ?? 'scenic'),
        narration: String(parsed.narration ?? `${placeName} weather updated.`).slice(0, 120),
        tip: String(parsed.tip ?? 'Smooth steering keeps your lane safe.').slice(0, 100),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected Gemini API error';
      res.status(502).json({ error: msg });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NATTUVERSE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
