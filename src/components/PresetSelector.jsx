import React from 'react';
import { PRESETS } from '../engine/presets';

export function PresetSelector({ activePresetId, onSelectPreset }) {
  return (
    <section className="panel-section">
      <div className="section-header">
        <span className="section-title">02 // VISUAL PRESETS</span>
        <span className="section-meta">{PRESETS.length} PROFILES</span>
      </div>

      <div className="preset-grid">
        {PRESETS.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              className={`preset-chip ${isActive ? 'active' : ''}`}
              onClick={() => onSelectPreset(preset)}
              style={{ '--preset-accent': preset.accent }}
            >
              <span className="preset-dot" />
              <span className="preset-info">
                <span className="preset-name">{preset.name}</span>
                <span className="preset-tag">{preset.tag}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
