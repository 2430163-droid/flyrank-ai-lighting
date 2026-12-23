import { describe, expect, it } from 'vitest';
import { generateFallbackRig } from './fallbackDirector.js';
import {
  buildLocalStorageSnippet,
  clampNumber,
  extractJsonObject,
  validateHexColor,
  validateLightingRig,
  validatePrompt
} from './lightingSchema.js';

describe('lightingSchema', () => {
  it('validates prompt bounds cleanly', () => {
    expect(validatePrompt('   ').valid).toBe(false);
    expect(validatePrompt('hi').valid).toBe(false);
    expect(validatePrompt('a'.repeat(501)).valid).toBe(false);
    expect(validatePrompt('Warm sunset museum lighting')).toEqual({
      valid: true,
      value: 'Warm sunset museum lighting',
      error: ''
    });
  });

  it('treats 0 as a valid numeric value and clamps out-of-range inputs', () => {
    expect(clampNumber(0, 0, 5, 0.6)).toBe(0);
    expect(clampNumber('0', 0, 5, 0.6)).toBe(0);
    expect(clampNumber('', 0, 5, 0.6)).toBe(0.6);
    expect(clampNumber(9, 1, 2, 1.5)).toBe(2);
    expect(clampNumber(-2, 0, 4, 1)).toBe(0);
  });

  it('validates hex colors and falls back when invalid', () => {
    expect(validateHexColor('#7CE8FF', '#000000')).toBe('#7ce8ff');
    expect(validateHexColor('red', '#123456')).toBe('#123456');
  });

  it('extracts JSON wrapped in markdown fences and rejects empty output', () => {
    const parsed = extractJsonObject('```json\n{"mood":"aurora"}\n```');
    expect(parsed.mood).toBe('aurora');
    expect(() => extractJsonObject('')).toThrow();
    expect(() => extractJsonObject('no json here')).toThrow();
  });

  it('sanitizes full rig and forces autoRotateSpeed to 0 when reducedMotion is true', () => {
    const res = validateLightingRig({
      presetName: 'Calm Demo',
      mood: 'invalid-mood',
      settings: { maxDpr: 4, autoRotateSpeed: 3.5, reducedMotion: true },
      lights: { keyColor: 'bad', exposure: 5 }
    });
    expect(res.ok).toBe(true);
    expect(res.rig.mood).toBe('studio');
    expect(res.rig.settings.maxDpr).toBe(2);
    expect(res.rig.settings.autoRotateSpeed).toBe(0);
    expect(res.rig.lights.exposure).toBe(2.2);
    expect(res.rig.accessibilityNotes.some((n) => n.includes('Unknown mood'))).toBe(true);
  });

  it('rejects non-object rig payloads and builds valid localStorage snippets', () => {
    expect(validateLightingRig(null).ok).toBe(false);
    const rig = generateFallbackRig('Aurora mobile calm museum');
    expect(rig.mood).toBe('aurora');
    expect(rig.settings.maxDpr).toBe(1.25);
    expect(rig.settings.reducedMotion).toBe(true);
    expect(rig.settings.autoRotateSpeed).toBe(0);
    expect(rig.meta.source).toBe('fallback');
    expect(buildLocalStorageSnippet(rig)).toContain('flyrank_capstone_settings');
  });
});