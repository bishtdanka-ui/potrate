import React from 'react';
import { RotateCcw } from 'lucide-react';
import { CHAR_SETS, COLOR_MODES } from '../engine/presets';

function SliderField({ label, value, min, max, step, unit = '', onChange, format }) {
  const displayValue = format ? format(value) : `${value}${unit}`;
  return (
    <label className="control-row">
      <div className="control-label-row">
        <span className="control-label">{label}</span>
        <span className="control-value">{displayValue}</span>
      </div>
      <input
        type="range"
        className="cyber-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  );
}

export function ControlPanel({
  settings,
  sourceMode,
  onUpdateSetting,
  onReset,
}) {
  return (
    <section className="panel-section">
      <div className="section-header">
        <span className="section-title">03 // ENGINE PARAMETERS</span>
        <button
          type="button"
          className="btn-reset"
          onClick={onReset}
          title="Reset all engine settings to default"
        >
          <RotateCcw size={12} />
          <span>RESET</span>
        </button>
      </div>

      <div className="controls-stack">
        <SliderField
          label="Density"
          value={settings.density}
          min={0.25}
          max={1.0}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => onUpdateSetting('density', v)}
        />

        <SliderField
          label="Resolution"
          value={settings.resolution}
          min={40}
          max={220}
          step={2}
          unit=" cols"
          onChange={(v) => onUpdateSetting('resolution', v)}
        />

        <SliderField
          label="Character Size"
          value={settings.charSize}
          min={6}
          max={20}
          step={0.5}
          unit=" px"
          onChange={(v) => onUpdateSetting('charSize', v)}
        />

        <SliderField
          label="Brightness"
          value={settings.brightness}
          min={0.4}
          max={2.0}
          step={0.02}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => onUpdateSetting('brightness', v)}
        />

        <SliderField
          label="Contrast"
          value={settings.contrast}
          min={0.5}
          max={2.5}
          step={0.05}
          format={(v) => `${v.toFixed(2)}x`}
          onChange={(v) => onUpdateSetting('contrast', v)}
        />

        <SliderField
          label="Animation Speed"
          value={settings.animSpeed}
          min={0.0}
          max={3.0}
          step={0.05}
          format={(v) => `${v.toFixed(2)}x`}
          onChange={(v) => onUpdateSetting('animSpeed', v)}
        />

        <SliderField
          label="Motion Intensity"
          value={settings.motionIntensity}
          min={0.0}
          max={2.5}
          step={0.05}
          format={(v) => `${v.toFixed(2)}x`}
          onChange={(v) => onUpdateSetting('motionIntensity', v)}
        />

        <div className="select-grid">
          <label className="select-field">
            <span className="control-label">Color Mode</span>
            <select
              className="cyber-select"
              value={settings.colorMode}
              onChange={(e) => onUpdateSetting('colorMode', e.target.value)}
            >
              {COLOR_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <label className="select-field">
            <span className="control-label">Character Set</span>
            <select
              className="cyber-select"
              value={settings.charSet}
              onChange={(e) => onUpdateSetting('charSet', e.target.value)}
            >
              {Object.values(CHAR_SETS).map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="toggle-grid">
          <button
            type="button"
            role="switch"
            aria-checked={settings.invert}
            className={`toggle-pill ${settings.invert ? 'active' : ''}`}
            onClick={() => onUpdateSetting('invert', !settings.invert)}
          >
            <span className="toggle-dot" />
            <span>Invert Luminance</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={settings.glow}
            className={`toggle-pill ${settings.glow ? 'active' : ''}`}
            onClick={() => onUpdateSetting('glow', !settings.glow)}
          >
            <span className="toggle-dot" />
            <span>Phosphor Glow</span>
          </button>

          {sourceMode === 'webcam' && (
            <button
              type="button"
              role="switch"
              aria-checked={settings.mirrorWebcam}
              className={`toggle-pill ${settings.mirrorWebcam ? 'active' : ''}`}
              onClick={() => onUpdateSetting('mirrorWebcam', !settings.mirrorWebcam)}
            >
              <span className="toggle-dot" />
              <span>Mirror Webcam</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
