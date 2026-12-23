export function ScenePreview({ rig, systemReducedMotion }) {
  const { lights, settings, presetName, mood } = rig;
  const isStatic = systemReducedMotion || settings.reducedMotion || settings.autoRotateSpeed === 0;
  const spinDuration = settings.autoRotateSpeed > 0
    ? `${Math.max(2.5, 10 / settings.autoRotateSpeed).toFixed(1)}s`
    : '0s';

  const stageStyle = {
    '--bg-hex': lights.backgroundHex,
    '--key-color': lights.keyColor,
    '--fill-color': lights.fillColor,
    '--rim-color': lights.rimColor,
    '--exposure-brightness': Math.min(1.45, Math.max(0.65, lights.exposure)).toFixed(2),
    '--spin-duration': spinDuration
  };

  return (
    <div className="preview-card">
      <div className="preview-header">
        <div>
          <p className="eyebrow">Live Rig Preview</p>
          <h3>{presetName}</h3>
        </div>
        <span className={`source-badge ${rig.meta.source === 'ai' ? 'badge-ai' : 'badge-fallback'}`}>
          {rig.meta.source === 'ai' ? 'Live AI' : rig.meta.source === 'default' ? 'Baseline' : 'Fallback'}
        </span>
      </div>

      <div
        className={`stage ${isStatic ? 'stage-static' : 'stage-animated'}`}
        style={stageStyle}
        role="img"
        aria-label={`Lighting preview for ${presetName}. Mood ${mood}. Key ${lights.keyColor}, fill ${lights.fillColor}, rim ${lights.rimColor}, exposure ${lights.exposure}. Motion ${isStatic ? 'paused' : 'active'}.`}
      >
        <div className="stage-rim" aria-hidden="true" />
        <div className="stage-orb" aria-hidden="true" />
        <div className="stage-pedestal" aria-hidden="true" />
      </div>

      <dl className="metric-grid">
        <div>
          <dt>Mood</dt>
          <dd>{mood}</dd>
        </div>
        <div>
          <dt>Exposure</dt>
          <dd>{lights.exposure.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Max DPR</dt>
          <dd>{settings.maxDpr.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Rotate</dt>
          <dd>{settings.autoRotateSpeed.toFixed(2)} rad/s</dd>
        </div>
        <div>
          <dt>Key</dt>
          <dd>
            <span className="swatch" style={{ backgroundColor: lights.keyColor }} aria-hidden="true" />
            {lights.keyColor}
          </dd>
        </div>
        <div>
          <dt>Fill</dt>
          <dd>
            <span className="swatch" style={{ backgroundColor: lights.fillColor }} aria-hidden="true" />
            {lights.fillColor}
          </dd>
        </div>
      </dl>
    </div>
  );
}