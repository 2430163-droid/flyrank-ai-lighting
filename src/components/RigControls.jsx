import { ALLOWED_MOODS } from '../lib/lightingSchema.js';

export function RigControls({ settings, onChange }) {
  return (
    <fieldset className="controls-panel">
      <legend>Fine-tune rig settings</legend>

      <div className="control-row">
        <label htmlFor="lighting-mood">Lighting mood</label>
        <select
          id="lighting-mood"
          value={settings.lightingMood}
          onChange={(e) => onChange({ lightingMood: e.target.value })}
        >
          {ALLOWED_MOODS.map((mood) => (
            <option key={mood} value={mood}>
              {mood[0].toUpperCase() + mood.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="control-row">
        <label htmlFor="max-dpr">
          Max DPR <span className="control-value">{settings.maxDpr.toFixed(2)}</span>
        </label>
        <input
          id="max-dpr"
          type="range"
          min="1"
          max="2"
          step="0.05"
          value={settings.maxDpr}
          onChange={(e) => onChange({ maxDpr: Number(e.target.value) })}
        />
      </div>

      <div className="control-row">
        <label htmlFor="auto-rotate-speed">
          Auto-rotate speed <span className="control-value">{settings.autoRotateSpeed.toFixed(2)}</span>
        </label>
        <input
          id="auto-rotate-speed"
          type="range"
          min="0"
          max="5"
          step="0.1"
          value={settings.autoRotateSpeed}
          disabled={settings.reducedMotion}
          onChange={(e) => onChange({ autoRotateSpeed: Number(e.target.value) })}
        />
      </div>

      <div className="checkbox-row">
        <input
          id="reduced-motion"
          type="checkbox"
          checked={settings.reducedMotion}
          onChange={(e) => onChange({ reducedMotion: e.target.checked })}
        />
        <label htmlFor="reduced-motion">Reduced motion (locks auto-rotate to 0)</label>
      </div>
    </fieldset>
  );
}