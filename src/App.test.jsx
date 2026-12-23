import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) }
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders baseline state and empty saved rigs message', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'AI Lighting Director' })).toBeInTheDocument();
    expect(screen.getByText(/No saved rigs yet/i)).toBeInTheDocument();
  });

  it('shows accessible validation error and moves focus on invalid submit', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByLabelText('Describe your 3D scene goal');
    await user.clear(input);
    await user.type(input, 'hi');
    await user.click(screen.getByRole('button', { name: 'Generate Lighting Rig' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 5 characters/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveFocus();
  });

  it('renders validated live AI response from /api/direct', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          rig: {
            presetName: 'Neon Showcase',
            mood: 'aurora',
            rationale: 'High contrast cyan key with soft rim separation.',
            settings: { lightingMood: 'aurora', maxDpr: 1.5, autoRotateSpeed: 1.1, reducedMotion: false },
            lights: {
              keyColor: '#7ce8ff',
              keyIntensity: 1.5,
              fillColor: '#66f5c8',
              fillIntensity: 0.8,
              rimColor: '#8f7cff',
              rimIntensity: 1.2,
              ambientIntensity: 0.4,
              exposure: 1.1,
              backgroundHex: '#04101c'
            },
            accessibilityNotes: ['Balanced contrast for desktop displays.'],
            meta: { source: 'ai', model: 'test-model', fallbackReason: null }
          }
        })
      })
    );

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Generate Lighting Rig' }));

    expect(await screen.findByText(/Generated with live AI/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Neon Showcase' })).toBeInTheDocument();
  });

  it('shows transparent fallback banner when API fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({ error: 'No live LLM credentials configured on the server.' })
      })
    );

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Aurora showcase' }));
    await user.click(screen.getByRole('button', { name: 'Generate Lighting Rig' }));

    expect(await screen.findByText(/Live AI unavailable/i)).toBeInTheDocument();
    expect(screen.getByText('Fallback')).toBeInTheDocument();
  });

  it('updates JSON when fine-tune controls change and handles reduced motion lock', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('Lighting mood'), 'sunset');
    await user.click(screen.getByLabelText(/Reduced motion/i));

    expect(screen.getByLabelText(/Auto-rotate speed/i)).toBeDisabled();
    expect(screen.getByText(/"lightingMood": "sunset"/)).toBeInTheDocument();
    expect(screen.getByText(/"reducedMotion": true/)).toBeInTheDocument();
  });

  it('saves, loads, deletes presets and copies JSON cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Save Rig' }));
    expect(await screen.findByRole('button', { name: /Load preset Clean Studio Baseline/i })).toBeInTheDocument();

    const writeTextSpy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    await user.click(screen.getByRole('button', { name: 'Copy JSON' }));
    await waitFor(() => {
      expect(writeTextSpy).toHaveBeenCalledTimes(1);
    });

    await user.click(screen.getByRole('button', { name: /Delete preset Clean Studio Baseline/i }));
    expect(screen.getByText(/No saved rigs yet/i)).toBeInTheDocument();
  });

  it('recovers safely from corrupt localStorage', () => {
    localStorage.setItem('ai_lighting_saved_rigs', '{not-json');
    render(<App />);
    expect(screen.getByText(/unavailable or corrupt/i)).toBeInTheDocument();
  });
});