import {
  extractJsonObject,
  validateLightingRig,
  validatePrompt
} from '../src/lib/lightingSchema.js';

const SYSTEM_PROMPT = `You are a Three.js lighting and accessibility director.
Return ONLY one raw JSON object (no markdown, no explanation outside JSON) with this exact structure:
{
  "presetName": "Short 2-4 word name",
  "mood": "studio" | "aurora" | "sunset",
  "rationale": "1-2 sentences explaining key lighting and performance trade-offs",
  "settings": {
    "lightingMood": "studio" | "aurora" | "sunset",
    "maxDpr": number between 1 and 2,
    "autoRotateSpeed": number between 0 and 5 (0 if reducedMotion is true),
    "reducedMotion": boolean
  },
  "lights": {
    "keyColor": "#rrggbb",
    "keyIntensity": number between 0 and 4,
    "fillColor": "#rrggbb",
    "fillIntensity": number between 0 and 4,
    "rimColor": "#rrggbb",
    "rimIntensity": number between 0 and 4,
    "ambientIntensity": number between 0 and 2,
    "exposure": number between 0.5 and 2.2,
    "backgroundHex": "#rrggbb"
  },
  "accessibilityNotes": ["1-3 concise performance or WCAG/motion notes"]
}
Rules:
- Respect requests for mobile/battery efficiency with maxDpr <= 1.25.
- Respect requests for calm, accessible, WCAG, or reduced motion by setting reducedMotion: true and autoRotateSpeed: 0.
- Keep lighting high-contrast enough that the subject silhouette stays clear against backgroundHex.`;

function readBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    return JSON.parse(req.body);
  }
  return req.body;
}

async function callGemini({ prompt, apiKey, model, signal }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetch(endpoint, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!response.ok) {
    const err = new Error(`Upstream Gemini error (${response.status}).`);
    err.status = response.status;
    throw err;
  }
  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return text || '';
}

async function callOpenAiCompatible({ prompt, apiKey, model, apiUrl, signal }) {
  const endpoint = apiUrl || 'https://api.openai.com/v1/chat/completions';
  const response = await fetch(endpoint, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ]
    })
  });

  if (!response.ok) {
    const err = new Error(`Upstream LLM error (${response.status}).`);
    err.status = response.status;
    throw err;
  }
  const data = await response.json();
  return data?.choices?.[0]?.message?.content || '';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' });
  }

  let body;
  try {
    body = readBody(req);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON request body.', code: 'INVALID_BODY' });
  }

  const promptCheck = validatePrompt(body?.prompt);
  if (!promptCheck.valid) {
    return res.status(400).json({ error: promptCheck.error, code: 'INVALID_PROMPT' });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const geminiModel = process.env.GEMINI_MODEL;
  const openAiKey = process.env.OPENAI_API_KEY;
  const openAiModel = process.env.LLM_MODEL;

  const useGemini = Boolean(geminiKey && geminiModel);
  const useOpenAi = !useGemini && Boolean(openAiKey && openAiModel);

  if (!useGemini && !useOpenAi) {
    return res.status(503).json({
      error: 'No live LLM credentials configured on the server.',
      code: 'AI_NOT_CONFIGURED'
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const activeModel = useGemini ? geminiModel : openAiModel;
    const rawText = useGemini
      ? await callGemini({
          prompt: promptCheck.value,
          apiKey: geminiKey,
          model: geminiModel,
          signal: controller.signal
        })
      : await callOpenAiCompatible({
          prompt: promptCheck.value,
          apiKey: openAiKey,
          model: openAiModel,
          apiUrl: process.env.LLM_API_URL,
          signal: controller.signal
        });

    const parsed = extractJsonObject(rawText);
    const validated = validateLightingRig(parsed, {
      source: 'ai',
      model: activeModel,
      fallbackReason: null
    });

    if (!validated.ok) {
      return res.status(502).json({
        error: 'AI returned JSON that failed schema validation.',
        code: 'INVALID_AI_OUTPUT'
      });
    }

    return res.status(200).json({ rig: validated.rig });
  } catch (err) {
    if (err?.name === 'AbortError') {
      return res.status(504).json({
        error: 'AI request timed out after 12 seconds.',
        code: 'AI_TIMEOUT'
      });
    }
    if (err?.status === 429) {
      return res.status(429).json({
        error: 'AI provider rate limit reached. Try again shortly.',
        code: 'RATE_LIMITED'
      });
    }
    if (err instanceof SyntaxError) {
      return res.status(502).json({
        error: 'AI returned malformed JSON.',
        code: 'INVALID_AI_OUTPUT'
      });
    }
    return res.status(502).json({
      error: 'Upstream AI provider request failed.',
      code: 'UPSTREAM_ERROR'
    });
  } finally {
    clearTimeout(timeout);
  }
}