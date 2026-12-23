export const ALLOWED_MOODS = ['studio', 'aurora', 'sunset'];

export const MOOD_DEFAULTS = {
  studio: {
    keyColor: '#d9ecff',
    keyIntensity: 1.5,
    fillColor: '#7ce8ff',
    fillIntensity: 0.7,
    rimColor: '#98b4ff',
    rimIntensity: 1.1,
    ambientIntensity: 0.45,
    exposure: 1.15,
    backgroundHex: '#060b16'
  },
  aurora: {
    keyColor: '#7ce8ff',
    keyIntensity: 1.4,
    fillColor: '#66f5c8',
    fillIntensity: 0.85,
    rimColor: '#8f7cff',
    rimIntensity: 1.35,
    ambientIntensity: 0.4,
    exposure: 1.1,
    backgroundHex: '#04101c'
  },
  sunset: {
    keyColor: '#ffbe7b',
    keyIntensity: 1.65,
    fillColor: '#ff7fa3',
    fillIntensity: 0.65,
    rimColor: '#ffd9a0',
    rimIntensity: 1.2,
    ambientIntensity: 0.42,
    exposure: 1.18,
    backgroundHex: '#120a18'
  }
};

export const DEFAULT_RIG = {
  presetName: 'Clean Studio Baseline',
  mood: 'studio',
  rationale: 'Balanced cool-white key light with subtle cyan fill for clear silhouette legibility on desktop and mobile.',
  settings: {
    lightingMood: 'studio',
    maxDpr: 1.5,
    autoRotateSpeed: 0.6,
    reducedMotion: false
  },
  lights: { ...MOOD_DEFAULTS.studio },
  accessibilityNotes: [
    'Motion is gentle (0.6 rad/s) and pauses automatically when prefers-reduced-motion is enabled.',
    'maxDpr is capped at 1.5 to balance crisp edges and GPU load.'
  ],
  meta: {
    source: 'default',
    model: 'baseline-config',
    fallbackReason: null
  }
};

export function validatePrompt(input) {
  if (typeof input !== 'string') {
    return { valid: false, value: '', error: 'Enter a short scene description (at least 5 characters).' };
  }
  const value = input.trim();
  if (value.length < 5) {
    return { valid: false, value, error: 'Describe the mood, audience, or device in at least 5 characters.' };
  }
  if (value.length > 500) {
    return { valid: false, value, error: 'Keep your prompt under 500 characters.' };
  }
  return { valid: true, value, error: '' };
}

export function extractJsonObject(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Model response was empty.');
  }
  const stripped = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('No JSON object found in response.');
  }
  return JSON.parse(stripped.slice(start, end + 1));
}

export function clampNumber(value, min, max, fallback) {
  if (value === '' || value === null || value === undefined || typeof value === 'boolean') {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  const clamped = Math.min(max, Math.max(min, parsed));
  return Math.round(clamped * 100) / 100;
}

export function validateHexColor(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toLowerCase() : fallback;
}

function sanitizeText(value, maxLen, fallback) {
  if (typeof value !== 'string') return fallback;
  const clean = value.replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  return clean.slice(0, maxLen);
}

export function computeAccessibilityNotes(settings, lights, incomingNotes = []) {
  const notes = [];
  if (Array.isArray(incomingNotes)) {
    for (const item of incomingNotes) {
      if (typeof item === 'string' && item.trim() && notes.length < 4) {
        notes.push(item.trim().slice(0, 140));
      }
    }
  }
  if (settings.reducedMotion) {
    notes.push('Reduced motion active: autoRotateSpeed is locked to 0.');
  } else if (settings.autoRotateSpeed === 0) {
    notes.push('Static turntable enabled (autoRotateSpeed = 0) for calm viewing.');
  }
  if (settings.maxDpr <= 1.25) {
    notes.push('Mobile-safe DPR cap (<= 1.25) reduces GPU heat and battery drain.');
  }
  if (lights.exposure > 1.75) {
    notes.push('High exposure (> 1.75) may clip bright highlights; verify contrast on small displays.');
  } else if (lights.exposure < 0.85) {
    notes.push('Low exposure (< 0.85) creates darker shadows; check silhouette visibility.');
  }
  return Array.from(new Set(notes));
}

export function validateLightingRig(raw, options = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Lighting spec must be a JSON object.' };
  }

  const settingsRaw = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const lightsRaw = raw.lights && typeof raw.lights === 'object' ? raw.lights : {};
  const candidateMood = typeof raw.mood === 'string'
    ? raw.mood.trim().toLowerCase()
    : typeof settingsRaw.lightingMood === 'string'
      ? settingsRaw.lightingMood.trim().toLowerCase()
      : 'studio';

  const mood = ALLOWED_MOODS.includes(candidateMood) ? candidateMood : 'studio';
  const baseLights = MOOD_DEFAULTS[mood];

  const reducedMotion = typeof settingsRaw.reducedMotion === 'boolean'
    ? settingsRaw.reducedMotion
    : false;
  const rawSpeed = clampNumber(settingsRaw.autoRotateSpeed, 0, 5, 0.6);
  const autoRotateSpeed = reducedMotion ? 0 : rawSpeed;

  const settings = {
    lightingMood: mood,
    maxDpr: clampNumber(settingsRaw.maxDpr, 1, 2, 1.5),
    autoRotateSpeed,
    reducedMotion
  };

  const lights = {
    keyColor: validateHexColor(lightsRaw.keyColor, baseLights.keyColor),
    keyIntensity: clampNumber(lightsRaw.keyIntensity, 0, 4, baseLights.keyIntensity),
    fillColor: validateHexColor(lightsRaw.fillColor, baseLights.fillColor),
    fillIntensity: clampNumber(lightsRaw.fillIntensity, 0, 4, baseLights.fillIntensity),
    rimColor: validateHexColor(lightsRaw.rimColor, baseLights.rimColor),
    rimIntensity: clampNumber(lightsRaw.rimIntensity, 0, 4, baseLights.rimIntensity),
    ambientIntensity: clampNumber(lightsRaw.ambientIntensity, 0, 2, baseLights.ambientIntensity),
    exposure: clampNumber(lightsRaw.exposure, 0.5, 2.2, baseLights.exposure),
    backgroundHex: validateHexColor(lightsRaw.backgroundHex, baseLights.backgroundHex)
  };

  const accessibilityNotes = computeAccessibilityNotes(settings, lights, raw.accessibilityNotes);
  if (!ALLOWED_MOODS.includes(candidateMood)) {
    accessibilityNotes.push(`Unknown mood "${sanitizeText(candidateMood, 24, 'invalid')}" fell back to "studio".`);
  }

  const meta = {
    source: options.source || raw.meta?.source || 'ai',
    model: sanitizeText(options.model || raw.meta?.model, 60, 'unknown'),
    fallbackReason: options.fallbackReason || raw.meta?.fallbackReason || null
  };

  return {
    ok: true,
    rig: {
      presetName: sanitizeText(raw.presetName, 60, `${mood[0].toUpperCase()}${mood.slice(1)} Rig`),
      mood,
      rationale: sanitizeText(
        raw.rationale,
        280,
        'Structured lighting setup tuned for contrast, legibility, and predictable WebGL cost.'
      ),
      settings,
      lights,
      accessibilityNotes,
      meta
    }
  };
}

export function buildLocalStorageSnippet(rig) {
  const payload = JSON.stringify(rig.settings);
  return `localStorage.setItem("flyrank_capstone_settings", ${JSON.stringify(payload)});`;
}