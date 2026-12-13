import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'CAMPUS CREW AI Backend',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

/**
 * POST /api/ai/reschedule
 * Uses Gemini API securely on the server to propose conflict-free timetable alternatives.
 */
app.post('/api/ai/reschedule', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      source: 'local-fallback',
      message: 'GEMINI_API_KEY not configured on server; using deterministic constraint solver.',
      suggestions: null,
    });
  }

  try {
    const { request, affectedClasses, availableLecturers, availableRooms, freePeriods } = req.body;

    const prompt = `You are an AI Academic Timetable Scheduler for UBDT College of Engineering, Davangere.
A lecturer has submitted an unavailability request:
${JSON.stringify(request, null, 2)}

Affected classes:
${JSON.stringify(affectedClasses, null, 2)}

Available substitute lecturers (note: lecturers can teach across multiple departments):
${JSON.stringify(availableLecturers, null, 2)}

Available classrooms/laboratories:
${JSON.stringify(availableRooms, null, 2)}

Student free periods by branch & semester:
${JSON.stringify(freePeriods, null, 2)}

Generate conflict-free rescheduling options for each affected class. For each affected class, provide:
- originalSlotId
- strategy ("substitute_lecturer" or "reschedule_slot")
- newDay
- newPeriod
- newLecturerId
- newLecturerName
- newRoomId
- newRoomName
- reasoning (1 concise sentence)

Return ONLY valid JSON with shape: { "suggestions": [ ... ] }`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return res.status(502).json({ error: 'Gemini API error', details: errText });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return res.json({
      source: 'gemini-api',
      suggestions: parsed.suggestions || [],
    });
  } catch (err) {
    console.error('AI reschedule error:', err);
    return res.status(500).json({ error: 'Failed to generate AI schedule', details: err.message });
  }
});

/**
 * POST /api/ai/recovery
 * Generates campus resilience & recovery recommendations for cascading failures.
 */
app.post('/api/ai/recovery', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      source: 'local-fallback',
      recommendations: null,
    });
  }

  try {
    const { activeFaults, impactedResources } = req.body;
    const prompt = `You are the Campus Resilience Engineer for UBDT College of Engineering, Davangere.
Active infrastructure/academic faults: ${JSON.stringify(activeFaults)}
Impacted campus resources: ${JSON.stringify(impactedResources)}
Provide 4 prioritized, actionable recovery steps in JSON format:
{ "recommendations": [ { "priority": "P1"|"P2"|"P3", "action": "...", "target": "...", "estimatedRecoveryMins": number } ] }`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.25,
          },
        }),
      }
    );

    if (!response.ok) {
      return res.status(502).json({ error: 'Gemini API error' });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return res.json({
      source: 'gemini-api',
      recommendations: parsed.recommendations || [],
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: ROOT_DIR,
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CAMPUS CREW running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
