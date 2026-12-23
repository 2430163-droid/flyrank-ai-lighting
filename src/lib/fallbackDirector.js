import { MOOD_DEFAULTS, validateLightingRig } from './lightingSchema.js';

export function generateFallbackRig(prompt, reason = 'Live AI endpoint is unavailable.') {
  const lower = String(prompt || '').toLowerCase();

  let mood = 'studio';
  if (/(aurora|northern|cyan|neon|cyber|cool|teal|ice)/.test(lower)) {
    mood = 'aurora';
  } else if (/(sunset|warm|amber|gold|evening|cozy|dusk|orange)/.test(lower)) {
    mood = 'sunset';
  }

  const isMobile = /(mobile|phone|battery|low power|budget|laptop|60fps)/.test(lower);
  const prefersCalm = /(reduced|motion|calm|static|still|accessible|wcag|vestibular|museum|no spin)/.test(lower);
  const wantsFast = !prefersCalm && /(fast|spin|turntable|showcase|energetic|dynamic)/.test(lower);
  const wantsDramatic = /(dramatic|moody|contrast|noir|spotlight|dark)/.test(lower);
  const wantsBright = /(bright|daylight|high key|gallery|clean|product)/.test(lower);

  const lights = { ...MOOD_DEFAULTS[mood] };

  if (wantsDramatic) {
    lights.keyIntensity = 2.05;
    lights.fillIntensity = 0.35;
    lights.ambientIntensity = 0.25;
    lights.exposure = 1.05;
  } else if (wantsBright) {
    lights.keyIntensity = 1.75;
    lights.fillIntensity = 0.95;
    lights.ambientIntensity = 0.65;
    lights.exposure = 1.3;
  }

  const presetLabel = wantsDramatic
    ? `${mood[0].toUpperCase()}${mood.slice(1)} Spotlight`
    : wantsBright
      ? `${mood[0].toUpperCase()}${mood.slice(1)} Gallery`
      : prefersCalm
        ? `${mood[0].toUpperCase()}${mood.slice(1)} Calm`
        : `${mood[0].toUpperCase()}${mood.slice(1)} Director Preset`;

  const rationaleParts = [
    `Selected "${mood}" lighting palette from prompt keywords.`
  ];
  if (isMobile) rationaleParts.push('Capped maxDpr at 1.25 for mobile battery and frame stability.');
  if (prefersCalm) rationaleParts.push('Enabled reducedMotion and zeroed rotation speed for accessibility.');
  else if (wantsFast) rationaleParts.push('Raised autoRotateSpeed to 1.6 for an active showcase turntable.');
  if (wantsDramatic) rationaleParts.push('Boosted key-to-fill ratio for stronger shadow drama.');
  if (wantsBright) rationaleParts.push('Lifted ambient and fill intensity for clear product readability.');

  const result = validateLightingRig(
    {
      presetName: presetLabel,
      mood,
      rationale: rationaleParts.join(' '),
      settings: {
        lightingMood: mood,
        maxDpr: isMobile ? 1.25 : 1.5,
        autoRotateSpeed: prefersCalm ? 0 : wantsFast ? 1.6 : 0.6,
        reducedMotion: prefersCalm
      },
      lights,
      accessibilityNotes: [
        'Deterministic keyword fallback used; verify creative nuances once live AI is connected.'
      ]
    },
    {
      source: 'fallback',
      model: 'deterministic-local',
      fallbackReason: reason
    }
  );

  return result.rig;
}