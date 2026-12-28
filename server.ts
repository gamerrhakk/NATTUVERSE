import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  classifyVehicleFilename,
  formatVehicleDisplayName,
  isGlbFilename,
} from './src/vehicles/vehicleRigMath.js';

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

  // Auto-discovers all .glb vehicle models placed in public/models/vehicles/ (cars, buses, trucks, autos, bikes, emergency, etc.)
  app.get('/api/vehicles/models', (_req, res) => {
    const dir = path.resolve(__dirname, 'public', 'models', 'vehicles');
    if (!fs.existsSync(dir)) {
      res.json({ models: [] });
      return;
    }

    let overrides: Record<
      string,
      {
        displayName?: string;
        yawOffsetDeg?: number;
        lengthM?: number;
        category?: string;
        rarity?: string;
        roadAllowed?: boolean;
        soundProfile?: string;
        isPolice?: boolean;
      }
    > = {};
    const manifestPath = path.join(dir, 'manifest.json');
    if (fs.existsSync(manifestPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
          overrides?: Record<
            string,
            {
              displayName?: string;
              yawOffsetDeg?: number;
              lengthM?: number;
              category?: string;
              rarity?: string;
              roadAllowed?: boolean;
              soundProfile?: string;
              isPolice?: boolean;
            }
          >;
        };
        if (parsed && typeof parsed.overrides === 'object' && parsed.overrides) {
          overrides = parsed.overrides;
        }
      } catch {
        // Ignore malformed manifest.json so models still discover cleanly
      }
    }

    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const models = entries
        .filter((e) => e.isFile() && isGlbFilename(e.name))
        .map((e) => {
          const full = path.join(dir, e.name);
          const stat = fs.statSync(full);
          const base = classifyVehicleFilename(e.name);
          const ov = overrides[e.name] ?? {};
          const slug = e.name
            .replace(/\.glb$/i, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
          const rarity =
            typeof ov.rarity === 'string' && ov.rarity.trim() ? ov.rarity.trim() : base.rarity;
          const roadAllowed =
            typeof ov.roadAllowed === 'boolean'
              ? ov.roadAllowed
              : rarity === 'track_only'
                ? false
                : base.roadAllowed;
          return {
            id: `glb-${slug || 'vehicle'}`,
            fileName: e.name,
            url: `/models/vehicles/${encodeURIComponent(e.name)}`,
            displayName:
              typeof ov.displayName === 'string' && ov.displayName.trim()
                ? ov.displayName.trim()
                : formatVehicleDisplayName(e.name),
            category: typeof ov.category === 'string' && ov.category.trim() ? ov.category.trim() : base.category,
            lengthM: Number.isFinite(ov.lengthM) && Number(ov.lengthM) > 1 ? Number(ov.lengthM) : base.lengthM,
            yawOffsetDeg: Number.isFinite(ov.yawOffsetDeg) ? Number(ov.yawOffsetDeg) : 180,
            rarity,
            roadAllowed,
            soundProfile:
              typeof ov.soundProfile === 'string' && ov.soundProfile.trim()
                ? ov.soundProfile.trim()
                : base.soundProfile,
            isPolice: typeof ov.isPolice === 'boolean' ? ov.isPolice : base.isPolice,
            wheelRadiusM: base.wheelRadiusM,
            massKg: base.massKg,
            maxSpeedKmh: base.maxSpeedKmh,
            engineForceN: base.engineForceN,
            brakeForceN: base.brakeForceN,
            byteSize: stat.size,
          };
        });
      res.json({ models });
    } catch {
      res.json({ models: [] });
    }
  });

  // Always serve public/models/vehicles directly (even with Vite file watching disabled)
  app.use(
    '/models/vehicles',
    express.static(path.resolve(__dirname, 'public', 'models', 'vehicles'), {
      setHeaders: (res, filePath) => {
        if (filePath.toLowerCase().endsWith('.glb')) {
          res.setHeader('Content-Type', 'model/gltf-binary');
        }
      },
    })
  );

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
