import { useEffect, useMemo, useRef, useState } from 'react';
import { RigControls } from './components/RigControls.jsx';
import { ScenePreview } from './components/ScenePreview.jsx';
import { generateFallbackRig } from './lib/fallbackDirector.js';
import {
  DEFAULT_RIG,
  MOOD_DEFAULTS,
  buildLocalStorageSnippet,
  computeAccessibilityNotes,
  validateLightingRig,
  validatePrompt
} from './lib/lightingSchema.js';

const STORAGE_KEY = 'ai_lighting_saved_rigs';

const SAMPLE_PROMPTS = [
  {
    label: 'Calm museum (mobile)',
    text: 'Calm museum spotlight for mobile visitors with reduced motion and crisp silhouette contrast.'
  },
  {
    label: 'Aurora showcase',
    text: 'Cool aurora cyan neon lighting for a desktop showcase turntable with balanced fill.'
  },
  {
    label: 'Warm sunset gallery',
    text: 'Warm sunset amber gallery lighting with high brightness and gentle rotation.'
  }
];

function readSavedRigs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { items: [], warning: '' };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { items: [], warning: 'Saved presets were corrupted and ignored safely.' };
    }
    const items = [];
    for (const entry of parsed) {
      const check = validateLightingRig(entry?.rig, {
        source: entry?.rig?.meta?.source || 'fallback',
        model: entry?.rig?.meta?.model || 'saved'
      });
      if (check.ok && typeof entry?.id === 'string') {
        items.push({ id: entry.id, savedAt: entry.savedAt || '', rig: check.rig });
      }
    }
    return { items, warning: '' };
  } catch {
    return { items: [], warning: 'Browser storage is unavailable or corrupt; presets stay in memory for this session.' };
  }
}

export default function App() {
  const [prompt, setPrompt] = useState(SAMPLE_PROMPTS[0].text);
  const [promptError, setPromptError] = useState('');
  const [rig, setRig] = useState(DEFAULT_RIG);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [notice, setNotice] = useState(null);
  const [storageWarning, setStorageWarning] = useState('');
  const [savedRigs, setSavedRigs] = useState([]);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const promptRef = useRef(null);

  useEffect(() => {
    const loaded = readSavedRigs();
    setSavedRigs(loaded.items);
    setStorageWarning(loaded.warning);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemReducedMotion(mq.matches);
    const onChange = (event) => setSystemReducedMotion(event.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const exportJson = useMemo(
    () => JSON.stringify({
      presetName: rig.presetName,
      mood: rig.mood,
      settings: rig.settings,
      lights: rig.lights,
      accessibilityNotes: rig.accessibilityNotes
    }, null, 2),
    [rig]
  );

  const storageSnippet = useMemo(() => buildLocalStorageSnippet(rig), [rig]);

  function persistSavedRigs(nextItems) {
    setSavedRigs(nextItems);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
      setStorageWarning('');
    } catch {
      setStorageWarning('Could not persist to browser storage; saved in memory for this tab.');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const check = validatePrompt(prompt);
    if (!check.valid) {
      setPromptError(check.error);
      setStatusMessage(check.error);
      promptRef.current?.focus();
      return;
    }

    setPromptError('');
    setLoading(true);
    setNotice(null);
    setStatusMessage('Generating lighting rig...');

    try {
      const response = await fetch('/api/direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: check.value })
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const reason = payload?.error || `Server returned status ${response.status}.`;
        throw new Error(reason);
      }

      const validated = validateLightingRig(payload?.rig, {
        source: 'ai',
        model: payload?.rig?.meta?.model || 'live-llm',
        fallbackReason: null
      });
      if (!validated.ok) {
        throw new Error(validated.error);
      }

      setRig(validated.rig);
      setNotice({
        tone: 'ok',
        text: `Generated with live AI (${validated.rig.meta.model}). Schema validated before rendering.`
      });
      setStatusMessage(`Live AI rig ready: ${validated.rig.presetName}.`);
    } catch (err) {
      const reason = err?.message || 'Network request failed.';
      const fallback = generateFallbackRig(check.value, reason);
      setRig(fallback);
      setNotice({
        tone: 'warn',
        text: `Live AI unavailable (${reason}). Showing a deterministic fallback rig instead.`
      });
      setStatusMessage(`Fallback rig ready: ${fallback.presetName}.`);
    } finally {
      setLoading(false);
    }
  }

  function handleSettingChange(patch) {
    setRig((prev) => {
      const nextMood = patch.lightingMood || prev.settings.lightingMood;
      const nextReduced = typeof patch.reducedMotion === 'boolean'
        ? patch.reducedMotion
        : prev.settings.reducedMotion;
      const nextSpeed = nextReduced
        ? 0
        : typeof patch.autoRotateSpeed === 'number'
          ? patch.autoRotateSpeed
          : prev.settings.autoRotateSpeed;
      const nextSettings = {
        ...prev.settings,
        ...patch,
        lightingMood: nextMood,
        reducedMotion: nextReduced,
        autoRotateSpeed: nextSpeed
      };
      const nextLights = patch.lightingMood
        ? { ...MOOD_DEFAULTS[nextMood] }
        : prev.lights;
      return {
        ...prev,
        mood: nextMood,
        settings: nextSettings,
        lights: nextLights,
        accessibilityNotes: computeAccessibilityNotes(nextSettings, nextLights)
      };
    });
  }

  async function handleCopy(text, label) {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(text);
      setStatusMessage(`Copied ${label} to clipboard.`);
    } catch {
      setStatusMessage(`Clipboard blocked. Select and copy the ${label} manually.`);
    }
  }

  function handleSaveRig() {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      savedAt: new Date().toLocaleDateString(),
      rig
    };
    const next = [entry, ...savedRigs].slice(0, 12);
    persistSavedRigs(next);
    setStatusMessage(`Saved preset "${rig.presetName}".`);
  }

  function handleLoadRig(entry) {
    const check = validateLightingRig(entry.rig, entry.rig.meta);
    if (check.ok) {
      setRig(check.rig);
      setStatusMessage(`Loaded preset "${check.rig.presetName}".`);
    }
  }

  function handleDeleteRig(id) {
    const next = savedRigs.filter((item) => item.id !== id);
    persistSavedRigs(next);
    setStatusMessage('Removed saved preset.');
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>

      <header className="site-header">
        <div>
          <p className="eyebrow">Ship It Capstone - Frontend AI Engineering</p>
          <h1>AI Lighting Director</h1>
          <p className="subtitle">
            Turn plain-English scene goals into schema-validated, accessibility-aware JSON rigs for 3D Studio.
          </p>
        </div>
        <a
          className="header-link"
          href="https://github.com/2430163-droid/flyrank-capstone"
          target="_blank"
          rel="noreferrer"
        >
          Companion 3D Studio Repo
        </a>
      </header>

      <main id="main-content" className="layout-grid">
        <div className="stack">
          <section className="panel" aria-labelledby="prompt-heading">
            <h2 id="prompt-heading">1. Describe your scene</h2>
            <form onSubmit={handleSubmit} noValidate>
              <div className="prompt-header">
                <label htmlFor="prompt-input">Describe your 3D scene goal</label>
                <span className="char-count" aria-live="polite">{prompt.length}/500</span>
              </div>
              <textarea
                ref={promptRef}
                id="prompt-input"
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (promptError) setPromptError('');
                }}
                aria-invalid={promptError ? 'true' : undefined}
                aria-describedby={promptError ? 'prompt-hint prompt-error' : 'prompt-hint'}
                placeholder="Example: Calm museum spotlight for mobile visitors with reduced motion."
              />
              <p id="prompt-hint" className="field-hint">
                Include atmosphere (studio, aurora, sunset), device target (mobile or desktop), and motion needs.
              </p>
              {promptError && (
                <p id="prompt-error" className="field-error" role="alert">
                  {promptError}
                </p>
              )}

              <div className="chip-group" aria-label="Quick scene examples">
                {SAMPLE_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      setPrompt(item.text);
                      setPromptError('');
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="actions-row">
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Generating...' : 'Generate Lighting Rig'}
                </button>
                <button type="button" className="btn-secondary" onClick={handleSaveRig}>
                  Save Rig
                </button>
              </div>
            </form>

            {notice && (
              <div
                className={`banner ${notice.tone === 'ok' ? 'banner-ok' : 'banner-warn'}`}
                role="status"
              >
                {notice.text}
              </div>
            )}

            <p className="sr-only" aria-live="polite">{statusMessage}</p>
          </section>

          <section className="panel" aria-labelledby="rationale-heading">
            <h2 id="rationale-heading">2. Direction &amp; accessibility checks</h2>
            <p>{rig.rationale}</p>
            <ul className="notes-list">
              {rig.accessibilityNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
            <div style={{ marginTop: '1rem' }}>
              <RigControls settings={rig.settings} onChange={handleSettingChange} />
            </div>
          </section>
        </div>

        <div className="stack">
          <ScenePreview rig={rig} systemReducedMotion={systemReducedMotion} />

          <section className="panel" aria-labelledby="export-heading">
            <h2 id="export-heading">3. Validated JSON export</h2>
            <div className="actions-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleCopy(exportJson, 'JSON')}
              >
                Copy JSON
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleCopy(storageSnippet, 'localStorage snippet')}
              >
                Copy Snippet
              </button>
            </div>
            <pre className="code-block"><code>{exportJson}</code></pre>
            <pre className="code-block" aria-label="flyrank-capstone localStorage snippet">
              <code>{storageSnippet}</code>
            </pre>
          </section>

          <section className="panel" aria-labelledby="saved-heading">
            <h2 id="saved-heading">4. Saved rigs</h2>
            {storageWarning && (
              <p className="banner banner-warn" role="status">{storageWarning}</p>
            )}
            {savedRigs.length === 0 ? (
              <p className="empty-state">No saved rigs yet. Generate a preset and click Save Rig.</p>
            ) : (
              <ul className="saved-list">
                {savedRigs.map((entry) => (
                  <li key={entry.id} className="saved-item">
                    <div>
                      <strong>{entry.rig.presetName}</strong>
                      <div className="saved-meta">
                        {entry.rig.mood} - DPR {entry.rig.settings.maxDpr} - {entry.rig.meta.source}
                      </div>
                    </div>
                    <div className="actions-row">
                      <button
                        type="button"
                        className="btn-secondary"
                        aria-label={`Load preset ${entry.rig.presetName}`}
                        onClick={() => handleLoadRig(entry)}
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        aria-label={`Delete preset ${entry.rig.presetName}`}
                        onClick={() => handleDeleteRig(entry.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      <footer className="site-footer">
        Built with React, Vite, pure ES module schema validation, and a serverless LLM endpoint with honest fallback mode.
      </footer>
    </div>
  );
}